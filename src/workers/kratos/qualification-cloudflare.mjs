// Independent Control Plane observations for private qualification.
import { createHash } from 'node:crypto';
import { open, readFile } from 'node:fs/promises';
import { isIP } from 'node:net';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const id = /^[a-f0-9]{32}$/;
const versionId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const workerName = /^[a-z][a-z0-9-]{0,62}$/;
const targetKinds = ['durable_object_namespace', 'hyperdrive', 'service', 'vpc_service'];
const variableKinds = ['plain_text', 'json'];
const roles = ['engine', 'ingress', 'verifier', 'operator', 'browser', 'scope', 'owner', 'courier', 'authority', 'transport', 'reader', 'cookie'];
const digest = parts => createHash('sha256').update(JSON.stringify(parts)).digest('hex');
const number = value => Number.isFinite(value) && value >= 0;
const requireCondition = (test, message) => { if (!test) throw new Error(message); };

function bindings(specs, name) {
  requireCondition(Array.isArray(specs), 'Missing reviewed bindings');
  const items = Array.from(specs, item => {
    requireCondition(item && typeof item.name === 'string' && targetKinds.includes(item.type),
      'Invalid routing binding');
    const base = { name: item.name, type: item.type };
    if (item.type === 'service') {
      requireCondition(workerName.test(item.service ?? ''), 'Invalid service binding');
      return { ...base, service: item.service, entrypoint: item.entrypoint ?? null, environment: item.environment ?? 'production' };
    }
    if (item.type === 'hyperdrive') {
      requireCondition(id.test(item.id ?? ''), 'Invalid Hyperdrive binding');
      return { ...base, id: item.id };
    }
    if (item.type === 'vpc_service') {
      requireCondition(versionId.test(item.service_id ?? ''), 'Invalid Workers VPC binding');
      return { ...base, service_id: item.service_id };
    }
    requireCondition(typeof item.class_name === 'string' && (id.test(item.namespace_id ?? '') || versionId.test(item.namespace_id ?? '')), 'Invalid Durable Object binding');
    return { ...base, class_name: item.class_name, namespace_id: item.namespace_id, script_name: item.script_name ?? name };
  });
  requireCondition(new Set(items.map(item => item.name)).size === items.length, 'Duplicate routing binding');
  return items.sort((a, b) => a.name.localeCompare(b.name));
}

function versionProof(worker) {
  requireCondition(worker && typeof worker.name === 'string' && workerName.test(worker.name) &&
    typeof worker.version === 'string' && versionId.test(worker.version) && number(worker.startupMs), 'Invalid reviewed Worker version');
  const proof = { name: worker.name, version: worker.version, startupMs: worker.startupMs, bindings: bindings(worker.bindings, worker.name) };
  if (worker.vars !== undefined) {
    requireCondition(worker.vars && Object.getPrototypeOf(worker.vars) === Object.prototype, 'Invalid reviewed Worker variables');
    proof.vars = structuredClone(worker.vars);
  }
  return proof;
}

function verifyVersion(worker, version) {
  const resources = version?.resources;
  requireCondition(version?.id === worker.version &&
    typeof resources?.script?.etag === 'string' && resources.script.etag.length > 0 &&
    Array.isArray(resources.bindings) &&
    (version.startup_time_ms === undefined || version.startup_time_ms === worker.startupMs),
    'Unexpected Worker version details');
  const observed = bindings(resources.bindings.filter(binding => targetKinds.includes(binding?.type)), worker.name);
  requireCondition(isDeepStrictEqual(observed, worker.bindings), 'Unexpected Worker routing bindings');
  if (worker.vars !== undefined) {
    const names = resources.bindings.map(binding => binding?.name);
    requireCondition(names.every(name => typeof name === 'string' && name.length > 0) &&
      new Set(names).size === names.length, 'Unexpected Worker variables');
    const rows = resources.bindings.filter(binding => variableKinds.includes(binding?.type));
    const values = rows.map(binding => {
      const expectedKind = typeof worker.vars[binding.name] === 'string' ? 'plain_text' : 'json';
      const value = binding.type === 'plain_text' ? binding.text : binding.json;
      requireCondition(Object.hasOwn(worker.vars, binding.name) && binding.type === expectedKind &&
        value !== undefined, 'Unexpected Worker variables');
      return [binding.name, value];
    });
    requireCondition(isDeepStrictEqual(Object.fromEntries(values), worker.vars), 'Unexpected Worker variables');
  }
  return digest([resources.script.etag, observed]);
}

// A version can be checked after upload and before it receives traffic.
export function verifyQualificationWorkerVersion(worker, response) {
  return verifyVersion(versionProof(worker), response);
}

function workerProof(worker) {
  requireCondition(worker && roles.includes(worker.role) && versionId.test(worker.deployment ?? '') &&
    Number.isSafeInteger(worker.uploadBytes) && worker.uploadBytes > 0,
    'Invalid reviewed Worker upload or deployment');
  return {
    ...versionProof(worker), role: worker.role, deployment: worker.deployment, traffic: 100, uploadBytes: worker.uploadBytes,
  };
}

function originProof(origin) {
  requireCondition(origin && id.test(origin.id ?? '') && typeof origin.host === 'string' &&
    Number.isInteger(origin.port) && origin.port >= 1 && origin.port <= 65535 &&
    typeof origin.database === 'string' && typeof origin.user === 'string' && versionId.test(origin.ca ?? ''),
    'Invalid Hyperdrive review pin');
  if (origin.vpc !== undefined) {
    const vpc = origin.vpc;
    requireCondition(vpc && Object.keys(vpc).sort().join(',') === 'resolverIps,service,tunnel' &&
      versionId.test(vpc.service ?? '') && versionId.test(vpc.tunnel ?? '') &&
      Array.isArray(vpc.resolverIps) && vpc.resolverIps.every(value => typeof value === 'string' && isIP(value) !== 0) &&
      origin.host.length > 0 && isIP(origin.host) === 0, 'Invalid Hyperdrive VPC review pin');
  }
  return origin;
}

export async function observeQualificationCloudflare({ account, workers, hyperdrive }, { token, fetcher = fetch, signal } = {}) {
  requireCondition(id.test(account ?? '') && Array.isArray(workers) && workers.length > 0 && workers.length <= 32 &&
    Array.isArray(hyperdrive) && hyperdrive.length > 0 && hyperdrive.length <= 8 &&
    typeof token === 'string' && token.trim(), 'Expected a private qualification pin and Cloudflare credential');
  const expectedWorkers = Array.from(workers, workerProof);
  const expectedOrigins = Array.from(hyperdrive, originProof);
  requireCondition(new Set(expectedWorkers.map(worker => worker.name)).size === expectedWorkers.length &&
    new Set(expectedOrigins.map(origin => origin.id)).size === expectedOrigins.length,
    'Duplicate reviewed Cloudflare target');
  const boundHyperdrive = new Set(expectedWorkers.flatMap(worker =>
    worker.bindings.filter(binding => binding.type === 'hyperdrive').map(binding => binding.id)));
  requireCondition(boundHyperdrive.size === expectedOrigins.length &&
    expectedOrigins.every(origin => boundHyperdrive.has(origin.id)), 'Hyperdrive origin pins do not cover the exact Worker bindings');

  const base = 'https://api.cloudflare.com/client/v4/accounts/' + account + '/';
  const read = async path => {
    try {
      const timeout = AbortSignal.timeout(15_000);
      const response = await fetcher(base + path, {
        headers: { authorization: 'Bearer ' + token }, redirect: 'error',
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) throw new Error();
      const body = await response.json();
      if (body.success !== true || body.result == null) throw new Error();
      return body.result;
    } catch {
      throw new Error('Cloudflare qualification readback failed');
    }
  };

  async function observeWorker(worker) {
    const script = 'workers/scripts/' + worker.name;
    const [history, version, hostname, domains] = await Promise.all([
      read(script + '/deployments'), read(script + '/versions/' + worker.version),
      read(script + '/subdomain'), read('workers/domains?' + new URLSearchParams({ service: worker.name })),
    ]);
    requireCondition(Array.isArray(history.deployments) && history.deployments.length > 0 &&
      history.deployments.every(item => Number.isFinite(Date.parse(item?.created_on))),
      'Missing Worker deployment history');
    const deployed = history.deployments.reduce((a, b) => Date.parse(a.created_on) > Date.parse(b.created_on) ? a : b);
    requireCondition(deployed.id === worker.deployment && Array.isArray(deployed.versions) &&
      deployed.versions.length === 1 && deployed.versions[0].version_id === worker.version &&
      deployed.versions[0].percentage === 100 && version.id === worker.version,
      'Unexpected active Worker deployment');
    requireCondition(hostname.enabled === false && hostname.previews_enabled === false &&
      Array.isArray(domains) && domains.length === 0, 'Unexpected Worker exposure');
    const topology = verifyVersion(worker, version);
    const { bindings: _, vars: _vars, ...pin } = worker;
    return { ...pin, topology };
  }

  async function observeOrigin(expected) {
    const config = await read('hyperdrive/configs/' + expected.id);
    const origin = config.origin;
    requireCondition(config.id === expected.id && origin?.database === expected.database &&
      origin?.user === expected.user && config.caching?.disabled === true, 'Unexpected Hyperdrive origin, role or cache');
    if (expected.vpc) {
      requireCondition(['postgres', 'postgresql'].includes(origin.scheme) && origin.service_id === expected.vpc.service &&
        origin.host == null && origin.port == null && config.mtls == null, 'Unexpected Hyperdrive VPC origin');
      const service = await read('connectivity/directory/services/' + expected.vpc.service);
      const resolver = service.host?.resolver_network;
      const tls = service.tls_settings;
      requireCondition(service.service_id === expected.vpc.service && service.type === 'tcp' &&
        service.app_protocol === 'postgresql' && service.tcp_port === expected.port &&
        service.host?.hostname === expected.host && resolver?.tunnel_id === expected.vpc.tunnel &&
        isDeepStrictEqual(resolver?.resolver_ips ?? [], expected.vpc.resolverIps) &&
        tls?.cert_verification_mode === 'verify_full' && tls?.certificate_authority === expected.ca &&
        tls?.client_certificate == null, 'Unexpected Workers VPC origin or TLS');
    } else {
      requireCondition(origin.scheme === 'postgresql' && origin.service_id == null && origin.host === expected.host &&
        origin.port === expected.port && config.mtls?.sslmode === 'verify-full' && config.mtls?.ca_certificate_id === expected.ca,
        'Unexpected Hyperdrive origin or TLS');
    }
    return {
      configuration: createHash('sha256').update(expected.id).digest('hex'),
      database: digest([expected.host, expected.port, expected.database]),
    };
  }

  const observed = [];
  for (const worker of expectedWorkers) observed.push(await observeWorker(worker));
  const origins = [];
  for (const origin of expectedOrigins) origins.push(await observeOrigin(origin));
  return { workers: observed, hyperdrive: origins };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 4) throw new Error();
    const [, , input, output] = process.argv;
    const pin = JSON.parse(await readFile(input, 'utf8'));
    const result = await observeQualificationCloudflare(pin, { token: process.env.CLOUDFLARE_API_TOKEN });
    const evidence = await open(output, 'wx', 0o600);
    try { await evidence.writeFile(JSON.stringify(result, null, 2) + '\n'); }
    finally { await evidence.close(); }
  } catch {
    console.error('Could not verify the pinned private Cloudflare deployment.');
    process.exitCode = 1;
  }
}
