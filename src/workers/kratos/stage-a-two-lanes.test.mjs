import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';
import { prepareSQL, stageAGuard } from './stage-a-synthetic.mjs';
import browserProxy from './synthetic-browser-local-proxy.mjs';

const read = async path => JSON.parse(await readFile(path, 'utf8'));
const scopeFile = 'src/workers/kratos/wrangler.synthetic-scope-staging.jsonc';
const browserFile = 'src/workers/kratos/wrangler.private-browser-staging.jsonc';
const secondary = stageALane('secondary');
const primary = stageALane();
const ownerId = 'a'.repeat(32);
const network = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const pin = { account: 'b'.repeat(32), ownerHyperdrive: ownerId, primaryOwnerHyperdrive: 'c'.repeat(32), network };
const temp = await mkdtemp(join(tmpdir(), 'mapi-stage-a-lanes-'));
const config = join(temp, 'config');
let runtime;

try {
  await writeFile(join(temp, 'pin.json'), JSON.stringify(pin));
  await writeFile(join(temp, 'bad-pin.json'), JSON.stringify({ ...pin, primaryOwnerHyperdrive: ownerId.toUpperCase() }));
  const prepare = 'src/workers/kratos/prepare-stage-a-secondary.mjs';
  assert.throws(() => execFileSync(process.execPath, [prepare, join(temp, 'bad-pin.json'), join(temp, 'bad')],
    { stdio: 'pipe' }), /distinct primary and secondary/);
  execFileSync(process.execPath, [prepare, join(temp, 'pin.json'), config], { stdio: 'pipe' });
  assert.equal((await stat(config)).mode & 0o777, 0o700);

  const names = ['owner', 'scope', 'browser', 'proxy-browser', 'proxy-bootstrap', 'proxy-admin'];
  const configs = {};
  for (const name of names) {
    const file = join(config, name + '.json');
    const cfg = configs[name] = await read(file);
    assert.equal((await stat(file)).mode & 0o777, 0o600);
    assert.equal(cfg.account_id, pin.account);
    assert.equal(cfg.workers_dev, false);
    assert.equal(cfg.preview_urls, false);
    assert.equal(cfg.routes, undefined);
    assert.equal(cfg.route, undefined);
  }
  const laneManifest = await read(join(config, 'lane.json'));
  assert.deepEqual(laneManifest.scope, secondary.scope);
  assert.deepEqual(configs.owner.hyperdrive, [{ binding: 'KRATOS_POSTGRES', id: ownerId }]);
  assert.deepEqual(configs.owner.vars, {
    OWNER_ORGANIZATION: secondary.scope.orgId, OWNER_DATABASE: secondary.scope.database, OWNER_NETWORK: network,
  });
  assert.deepEqual(configs.browser.services.map(({ binding, service }) => [binding, service]), [
    ['KRATOS', 'mapi-kratos-staging-secondary-ingress'], ['IDENTITY_OWNERS', configs.owner.name],
  ]);
  assert.deepEqual(configs.browser.durable_objects.bindings.map(({ name, script_name }) => [name, script_name]), [
    ['REGISTRY', configs.scope.name], ['BINDINGS', configs.scope.name], ['SESSIONS', undefined], ['BROWSER', undefined],
  ]);
  assert.equal(configs['proxy-browser'].services[0].service, configs.browser.name);
  assert.equal(configs['proxy-bootstrap'].services[0].service, configs.scope.name);
  assert.equal(configs['proxy-admin'].services[0].service, 'mapi-kratos-staging-secondary-engine');

  const secondaryHost = new URL(secondary.scope.origin).hostname;
  assert.notEqual(secondaryHost, new URL(primary.scope.origin).hostname);
  let upstream;
  const service = { fetch(req) { upstream = req.url; return new Response(null, { status: 204 }); } };
  const browserEnv = { ...configs['proxy-browser'].vars, BROWSER: service };
  assert.equal((await browserProxy.fetch(new Request(loopbackOrigin(secondary.ports.browser) + '/login'), browserEnv)).status, 204);
  assert.equal(upstream, secondary.scope.origin + '/login');
  assert.equal((await browserProxy.fetch(new Request(loopbackOrigin(primary.ports.browser) + '/login'), browserEnv)).status, 404);

  const physical = secondary.dedicatedDatabase;
  const env = {
    SYNTHETIC_STAGE_LANE: 'secondary', MAPI_STAGE_A_SYNTHETIC: secondary.guard, KRATOS_SYNTHETIC_DB_NAME: physical,
    KRATOS_DB_NAME: physical, KRATOS_OWNER_ROLE: secondary.ownerRole, KRATOS_NETWORK_ID: network,
    KRATOS_DB_ORIGIN: 'db.example.invalid:5432', KRATOS_MIGRATION_ROLE: 'migrator', KRATOS_RUNTIME_ROLE: 'runtime',
    KRATOS_MIGRATION_DSN: 'postgres://migrator:synthetic@db.example.invalid:5432/' + physical + '?sslmode=verify-full&sslrootcert=%2Ftmp%2Fca',
    STAGE_A_PROVISION_URL: loopbackOrigin(secondary.ports.stockAdmin), STAGE_A_REVOKE_URL: loopbackOrigin(secondary.ports.revoke),
  };
  assert.equal(stageAGuard(env).pathname, '/' + physical);
  for (const changes of [
    { SYNTHETIC_STAGE_LANE: 'other' }, { STAGE_A_REVOKE_URL: loopbackOrigin(primary.ports.revoke) },
    { KRATOS_OWNER_ROLE: primary.ownerRole }, { MAPI_STAGE_A_SYNTHETIC: primary.guard },
    { KRATOS_DB_NAME: 'mapi_kratos_staging', KRATOS_SYNTHETIC_DB_NAME: 'mapi_kratos_staging' },
  ]) assert.throws(() => stageAGuard({ ...env, ...changes }));
  const email = 'stage-a-0123456789abcdef0123456789abcdef@example.invalid';
  const sql = prepareSQL(network, email, network, physical, 'secondary');
  assert(sql.includes(secondary.scope.projectId));
  assert(sql.includes(secondary.scope.orgId));
  assert(sql.includes('GRANT CONNECT ON DATABASE "' + physical + '" TO ' + secondary.ownerRole));
  assert.throws(() => prepareSQL(network, email, network, 'mapi_kratos_staging', 'secondary'));
  assert.throws(() => prepareSQL(network, email, network, physical));
  assert.throws(() => stageAGuard({
    ...env, SYNTHETIC_STAGE_LANE: undefined, MAPI_STAGE_A_SYNTHETIC: primary.guard, KRATOS_OWNER_ROLE: primary.ownerRole,
    STAGE_A_PROVISION_URL: loopbackOrigin(primary.ports.stockAdmin), STAGE_A_REVOKE_URL: loopbackOrigin(primary.ports.revoke),
  }));

  const bundle = async entry => (await build({
    entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'browser', external: ['cloudflare:workers'],
  })).outputFiles[0].text;
  const [browserBundle, scopeBundle] = await Promise.all([bundle(configs.browser.main), bundle(configs.scope.main)]);
  const primaryScope = await read(scopeFile), primaryBrowser = await read(browserFile);
  const modules = (name, contents) => [{ type: 'ESModule', path: name + '.mjs', contents }];
  const bindings = cfg => Object.fromEntries(cfg.durable_objects.bindings.map(({ name, class_name, script_name }) => [
    name, script_name ? { className: class_name, scriptName: script_name } : { className: class_name, useSQLite: true },
  ]));
  const token = name => 'local-test-token-has-sufficient-length-' + name;
  const instance = (cfg, contents, stageBindings, serviceBindings) => ({
    name: cfg.name, compatibilityDate: cfg.compatibility_date, modules: modules(cfg.name, contents),
    bindings: { ...cfg.vars, ...stageBindings }, serviceBindings, durableObjects: bindings(cfg),
  });
  const caller = `
export default { async fetch(request, env) {
  const [lane, action] = new URL(request.url).pathname.slice(1).split('/');
  const boot = lane === 'primary' ? env.BOOT_P : env.BOOT_S;
  const browser = lane === 'primary' ? env.BROWSER_P : env.BROWSER_S;
  if (action === 'login') {
    return browser.fetch(new Request((await request.text()) + '/login'));
  }
  try { return Response.json(await boot.initialize(await request.text())); }
  catch { return new Response(null, {status: 403}); }
}};`;
  const appService = { ASSETS: async () => new Response('asset'), KRATOS: async () => new Response(null, { status: 404 }),
    IDENTITY_OWNERS: { name: 'local-mock-owner', entrypoint: 'Owner' } };
  runtime = new Miniflare(convertV4MiniflareOptions({ host: '127.0.0.1', port: 0, durableObjectsPersist: join(temp, 'state'),
    telemetry: { enabled: false }, workers: [
      { name: 'caller', compatibilityDate: '2026-11-25', modules: modules('caller', caller), serviceBindings: {
        BOOT_P: { name: primaryScope.name, entrypoint: 'SyntheticBootstrap' }, BOOT_S: { name: configs.scope.name, entrypoint: 'SyntheticBootstrap' },
        BROWSER_P: primaryBrowser.name, BROWSER_S: configs.browser.name,
      } },
      { name: 'local-mock-owner', compatibilityDate: '2026-11-25',
        modules: modules('owner', "import { WorkerEntrypoint } from 'cloudflare:workers'; export class Owner extends WorkerEntrypoint { lookup() { return null; } } export default { fetch() { return new Response(null, {status:404}); } };") },
      instance(primaryScope, scopeBundle, { SYNTHETIC_BOOTSTRAP_TOKEN: token('primary') }),
      instance(configs.scope, scopeBundle, { SYNTHETIC_BOOTSTRAP_TOKEN: token('secondary') }),
      instance(primaryBrowser, browserBundle, {}, appService),
      instance(configs.browser, browserBundle, {}, appService),
    ],
  }));
  await runtime.ready;
  const request = (lane, action, body) => runtime.dispatchFetch('http://fixture.test/' + lane + '/' + action, { method: 'POST', body });
  assert.equal((await request('primary', 'init', token('primary'))).status, 200);
  assert.equal((await request('secondary', 'init', token('primary'))).status, 403);
  assert.equal((await request('secondary', 'login', secondary.scope.origin)).status, 403);
  assert.equal((await request('secondary', 'init', token('secondary'))).status, 200);
  assert.equal((await request('secondary', 'init', token('secondary'))).status, 200);
  for (const [name, own, other] of [['primary', primary, secondary], ['secondary', secondary, primary]]) {
    const login = await request(name, 'login', own.scope.origin);
    assert.equal(login.status, 200);
    assert((await login.text()).includes(own.scope.projectId));
    assert.equal((await request(name, 'login', other.scope.origin)).status, 403);
  }
  console.log('PASS second package wiring, loopback guards, two-stage bootstrap and origin isolation');
} finally {
  await runtime?.dispose();
  await rm(temp, { recursive: true, force: true });
}
