import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { observeQualificationCloudflare, verifyQualificationWorkerVersion } from './qualification-cloudflare.mjs';
import { createQualificationObserver } from './qualification-fixture.mjs';

const account = 'a'.repeat(32);
const configId = 'b'.repeat(32);
const version = '11111111-1111-1111-1111-111111111111';
const deployment = '22222222-2222-2222-2222-222222222222';
const ca = '33333333-3333-3333-3333-333333333333';
const host = 'db.synthetic.invalid';
const token = 'synthetic-read-token';
const bindings = [
  { type: 'service', name: 'KRATOS', service: 'private-engine', entrypoint: 'KratosPublic' },
  { type: 'hyperdrive', name: 'POSTGRES', id: configId },
  { type: 'durable_object_namespace', name: 'SESSION_STORE', class_name: 'SessionStore', namespace_id: 'c'.repeat(32) },
];
const pin = {
  account, workers: [{ name: 'private-fixture', role: 'browser', version, deployment, uploadBytes: 30_000, startupMs: 3, bindings }],
  hyperdrive: [{ id: configId, host, database: 'synthetic_kratos', port: 5432, user: 'runtime', ca }],
};
function endpoints() {
  return {
    '/workers/scripts/private-fixture/deployments': { deployments: [
      { id: deployment, created_on: '2026-12-04T12:01:00Z', versions: [{ version_id: version, percentage: 100 }] },
      { id: version, created_on: '2026-12-04T12:00:00Z', versions: [{ version_id: deployment, percentage: 100 }] },
    ] },
    ['/workers/scripts/private-fixture/versions/' + version]: { id: version, resources: {
      script: { etag: 'synthetic-etag' }, bindings: [
        { type: 'secret_text', name: 'SECRET_BINDING', text: 'sensitive-value' },
        ...bindings.map(row => ({ ...row })),
      ],
    } },
    '/workers/scripts/private-fixture/subdomain': { enabled: false, previews_enabled: false },
    '/workers/domains?service=private-fixture': [],
    ['/hyperdrive/configs/' + configId]: {
      id: configId, origin: { scheme: 'postgresql', host, port: 5432, database: 'synthetic_kratos', user: 'runtime' },
      caching: { disabled: true }, mtls: { sslmode: 'verify-full', ca_certificate_id: ca },
    },
  };
}
const base = '/client/v4/accounts/' + account;
const read = records => async (href, init) => {
  const url = new URL(href);
  assert.equal(url.origin, 'https://api.cloudflare.com');
  assert(url.pathname.startsWith(base + '/'));
  assert.equal(init.redirect, 'error');
  assert.equal(init.headers.authorization, 'Bearer ' + token);
  const route = url.pathname.slice(base.length) + url.search;
  assert(Object.hasOwn(records, route));
  return Response.json({ success: true, result: records[route] });
};

test('reads exact latest deployment, binding topology and redacted PostgreSQL destination', async () => {
  const value = await observeQualificationCloudflare(pin, { token, fetcher: read(endpoints()) });
  assert.deepEqual({ ...value.workers[0], topology: undefined }, {
    role: 'browser', name: 'private-fixture', version, deployment, traffic: 100,
    uploadBytes: 30_000, startupMs: 3, topology: undefined,
  });
  assert.match(value.workers[0].topology, /^[a-f0-9]{64}$/);
  assert.equal(value.hyperdrive[0].configuration, createHash('sha256').update(configId).digest('hex'));
  for (const secret of [configId, host, token, 'SECRET_BINDING', 'sensitive-value']) assert(!JSON.stringify(value).includes(secret));
});

test('checks staged browser variables before deployment and rechecks them when serving', async () => {
  const scope = { generation: 1, database: 'a3_primary', orgId: 'synthetic-organization' };
  const vars = { KRATOS_DATABASE: 'a3_primary', KRATOS_BROWSER_PARALLEL_FLOWS: 'true', KRATOS_SESSION_SCOPE: scope };
  const worker = { ...pin.workers[0], vars };
  const path = '/workers/scripts/private-fixture/versions/' + version;
  const records = endpoints();
  records[path].resources.bindings.push(
    { type: 'plain_text', name: 'KRATOS_DATABASE', text: 'a3_primary' },
    { type: 'plain_text', name: 'KRATOS_BROWSER_PARALLEL_FLOWS', text: 'true' },
    { type: 'json', name: 'KRATOS_SESSION_SCOPE', json: { orgId: scope.orgId, database: scope.database, generation: 1 } },
  );
  const { deployment: _, ...staged } = worker;
  const topology = verifyQualificationWorkerVersion(staged, records[path]);
  const current = await observeQualificationCloudflare({ ...pin, workers: [worker] }, { token, fetcher: read(records) });
  assert.equal(current.workers[0].topology, topology);
  assert(!JSON.stringify(current).includes(scope.orgId));
  assert(!JSON.stringify(current).includes('KRATOS_BROWSER_PARALLEL_FLOWS'));

  for (const alter of [
    rows => { rows.splice(-2, 1); },
    rows => { rows.at(-2).text = 'false'; },
    rows => { rows.at(-2).type = 'json'; rows.at(-2).json = true; },
    rows => { rows.at(-2).type = 'json'; rows.at(-2).json = 'true'; },
    rows => { rows.at(-1).json.database = 'a3_neighbor'; },
    rows => { rows.push({ type: 'plain_text', name: 'UNREVIEWED', text: 'value' }); },
    rows => { rows.push({ type: 'secret_text', name: 'KRATOS_DATABASE' }); },
    rows => { rows.push({ type: 'secret_text', name: '' }); },
  ]) {
    const drift = structuredClone(records[path]);
    alter(drift.resources.bindings);
    assert.throws(() => verifyQualificationWorkerVersion(staged, drift), /Worker variables/);
  }
  await assert.rejects(observeQualificationCloudflare({ ...pin, workers: [{ ...worker, vars: {} }] },
    { token, fetcher: read(records) }), /Worker variables/);
  assert.doesNotThrow(() => verifyQualificationWorkerVersion(pin.workers[0], records[path]));
});

test('checks private VPC browser and revoke service IDs on a native transport version', async () => {
  const browser = { type: 'vpc_service', name: 'KRATOS_BROWSER_VPC', service_id: '44444444-4444-4444-4444-444444444444' };
  const revoke = { type: 'vpc_service', name: 'KRATOS_REVOKE_VPC', service_id: '55555555-5555-5555-5555-555555555555' };
  const worker = { ...pin.workers[0], role: 'transport', bindings: [...bindings, browser, revoke] };
  const path = '/workers/scripts/private-fixture/versions/' + version;
  const records = endpoints();
  records[path].resources.bindings.push(browser, revoke);
  const result = await observeQualificationCloudflare({ ...pin, workers: [worker] }, { token, fetcher: read(records) });
  assert.equal(result.workers[0].role, 'transport');
  assert(!JSON.stringify(result).includes(browser.service_id));
  const drift = structuredClone(records[path]);
  drift.resources.bindings.at(-1).service_id = browser.service_id;
  assert.throws(() => verifyQualificationWorkerVersion(worker, drift), /Worker routing bindings/);
});

test('composition joins live Cloudflare readback to independent ordered database observations', async () => {
  const second='d'.repeat(32), secondHost='other.synthetic.invalid', owner='e'.repeat(32), operator='f'.repeat(32);
  const extra={type:'hyperdrive',name:'OTHER_POSTGRES',id:second};
  const additional=[{type:'hyperdrive',name:'OWNER_POSTGRES',id:owner},{type:'hyperdrive',name:'OPERATOR_POSTGRES',id:operator}];
  const two={...pin,workers:[{...pin.workers[0],bindings:[...bindings,extra,...additional]}],hyperdrive:[pin.hyperdrive[0],{...pin.hyperdrive[0],id:owner},{...pin.hyperdrive[0],id:second,host:secondHost},{...pin.hyperdrive[0],id:operator}]};
  const records=endpoints();records['/workers/scripts/private-fixture/versions/'+version].resources.bindings.push(extra,...additional);
  records['/hyperdrive/configs/'+second]={...records['/hyperdrive/configs/'+configId],id:second,origin:{...records['/hyperdrive/configs/'+configId].origin,host:secondHost}};
  for(const id of [owner,operator])records['/hyperdrive/configs/'+id]={...records['/hyperdrive/configs/'+configId],id};
  const readback=await observeQualificationCloudflare(two,{token,fetcher:read(records)});
  const deployment={account,workers:readback.workers.map(({topology,...worker})=>worker),projects:[readback.hyperdrive[0],readback.hyperdrive[2]].map(row=>({hyperdrive:row.configuration,database:row.database}))};
  const options={cloudflarePin:two,runtimeHyperdriveIds:[configId,second],credentials:{token},fetcher:read(records),inspectDeployment:async()=>deployment};
  const observe=createQualificationObserver(options);
  assert.deepEqual(await observe(),deployment);
  const changed=createQualificationObserver({...options,inspectDeployment:async()=>({...deployment,projects:[...deployment.projects].reverse()})});
  await assert.rejects(changed(),/Private qualification fixture failed/);
  await assert.rejects(createQualificationObserver({...options,runtimeHyperdriveIds:[owner,second]})(),/Private qualification fixture failed/);
  await assert.rejects(createQualificationObserver({...options,runtimeHyperdriveIds:[second,configId]})(),/Private qualification fixture failed/);
  for(const ids of [[configId,configId],[configId,'0'.repeat(32)],[]])assert.throws(()=>createQualificationObserver({...options,runtimeHyperdriveIds:ids}));
});

test('refuses preview exposure, deployment drift, and a mixed version split', async () => {
  const exposure = endpoints();
  exposure['/workers/scripts/private-fixture/subdomain'].previews_enabled = true;
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(exposure) }), /Worker exposure/);

  const mixed = endpoints();
  mixed['/workers/scripts/private-fixture/deployments'].deployments[0].versions[0].percentage = 50;
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(mixed) }), /active Worker deployment/);

  const drift = endpoints();
  drift['/workers/scripts/private-fixture/deployments'].deployments[0].id = version;
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(drift) }), /active Worker deployment/);
});

test('refuses retargeted routing bindings, cache-enabled origins and a changed reader', async () => {
  const foreign = endpoints();
  foreign['/workers/scripts/private-fixture/versions/' + version].resources.bindings[1].service = 'foreign-engine';
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(foreign) }), /Worker routing bindings/);

  const cached = endpoints();
  cached['/hyperdrive/configs/' + configId].caching.disabled = false;
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(cached) }), /Hyperdrive origin/);

  const incorrectRole = endpoints();
  incorrectRole['/hyperdrive/configs/' + configId].origin.user = 'shared-runtime';
  await assert.rejects(observeQualificationCloudflare(pin, { token, fetcher: read(incorrectRole) }), /Hyperdrive origin/);
});

test('rejects an unrelated protected origin even when the bound configuration has a valid ID', async () => {
  await assert.rejects(observeQualificationCloudflare({
    ...pin, hyperdrive: [{ ...pin.hyperdrive[0], id: 'd'.repeat(32) }],
  }, { token, fetcher: () => assert.fail('Uncovered Worker binding reached the Cloudflare API') }), /exact Worker bindings/);
});

test('attests VPC-backed Hyperdrive and rejects service, tunnel, resolver and TLS drift', async () => {
  const service = '44444444-4444-4444-4444-444444444444';
  const tunnel = '55555555-5555-5555-5555-555555555555';
  const resolverIps = ['10.9.0.53'];
  const vpcPin = { ...pin, hyperdrive: [{ ...pin.hyperdrive[0], vpc: { service, tunnel, resolverIps } }] };
  const records = endpoints();
  const servicePath = '/connectivity/directory/services/' + service;
  const hyperdrivePath = '/hyperdrive/configs/' + configId;
  records[hyperdrivePath] = {
    id: configId, origin: { scheme: 'postgresql', service_id: service, database: 'synthetic_kratos', user: 'runtime' },
    caching: { disabled: true },
  };
  records[servicePath] = {
    service_id: service, type: 'tcp', app_protocol: 'postgresql', tcp_port: 5432,
    host: { hostname: host, resolver_network: { tunnel_id: tunnel, resolver_ips: [...resolverIps] } },
    tls_settings: { cert_verification_mode: 'verify_full', certificate_authority: ca },
  };
  const result = await observeQualificationCloudflare(vpcPin, { token, fetcher: read(records) });
  const direct = await observeQualificationCloudflare(pin, { token, fetcher: read(endpoints()) });
  assert.deepEqual(result.hyperdrive, direct.hyperdrive);
  for (const value of [service, tunnel, host, ca, ...resolverIps]) assert(!JSON.stringify(result).includes(value));

  const wrongBinding = structuredClone(records);
  wrongBinding[hyperdrivePath].origin.service_id = version;
  await assert.rejects(observeQualificationCloudflare(vpcPin, { token, fetcher: read(wrongBinding) }), /Hyperdrive VPC origin/);
  for (const change of [
    s => { s.service_id = deployment; },
    s => { s.tcp_port = 5433; },
    s => { s.host.hostname = 'other.synthetic.invalid'; },
    s => { s.host.resolver_network.tunnel_id = version; },
    s => { s.host.resolver_network.resolver_ips = []; },
    s => { s.tls_settings.certificate_authority = version; },
    s => { s.tls_settings.cert_verification_mode = 'verify_ca'; },
  ]) {
    const drift = structuredClone(records);
    change(drift[servicePath]);
    await assert.rejects(observeQualificationCloudflare(vpcPin, { token, fetcher: read(drift) }), /Workers VPC origin or TLS/);
  }
});
