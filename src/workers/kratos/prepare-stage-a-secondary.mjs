// Prepare only the separate, private secondary Stage A package.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stageALane } from './stage-a-lanes.mjs';
import { hyperdriveId, syntheticOwnerConfig } from './prepare-synthetic-owner.mjs';
import { stagingWorkers } from './staging-smoke-deployment.mjs';

const [input, output] = process.argv.slice(2);
if (process.argv.length !== 4 || !isAbsolute(input ?? '') || !isAbsolute(output ?? '')) {
  throw new Error('Supply an absolute reviewed pin file and a new absolute package directory');
}
const pin = JSON.parse(await readFile(input, 'utf8'));
if (!hyperdriveId.test(pin?.account ?? '') || !hyperdriveId.test(pin.primaryOwnerHyperdrive ?? '') ||
    !hyperdriveId.test(pin.ownerHyperdrive ?? '') || pin.ownerHyperdrive.toLowerCase() === pin.primaryOwnerHyperdrive.toLowerCase()) {
  throw new Error('Expected distinct primary and secondary owner Hyperdrive bindings');
}
const lane = stageALane('secondary');
const workers = stagingWorkers('secondary');
const assetHash = '4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36';
const assetDirectory = new URL('../../../worker/assets/', import.meta.url);
if (createHash('sha256').update(await readFile(new URL('zitadel-login.mjs', assetDirectory))).digest('hex') !== assetHash) {
  throw new Error('Secondary Stage A requires the retained ZITADEL 0.7.0 browser asset');
}

async function template(file) {
  const url = new URL(file, import.meta.url);
  const config = JSON.parse(await readFile(url, 'utf8'));
  if (config.workers_dev !== false || config.preview_urls !== false || config.route || config.routes) {
    throw new Error('Stage A templates must be private');
  }
  config.main = fileURLToPath(new URL(config.main, url));
  config.account_id = pin.account;
  return config;
}

const scope = await template('./wrangler.synthetic-scope-staging.jsonc');
scope.name = 'mapi-kratos-synthetic-scope-secondary-staging';
scope.vars = { SYNTHETIC_STAGE_LANE: 'secondary' };

const owner = syntheticOwnerConfig(pin.ownerHyperdrive, pin.network, 'secondary');
owner.account_id = pin.account;

const browser = await template('./wrangler.private-browser-staging.jsonc');
browser.name = 'mapi-kratos-private-browser-secondary-staging';
browser.vars = { ...browser.vars, KRATOS_DATABASE: lane.scope.database };
browser.services.find(binding => binding.binding === 'KRATOS').service = workers.ingress;
browser.services.find(binding => binding.binding === 'IDENTITY_OWNERS').service = owner.name;
for (const binding of browser.durable_objects.bindings) {
  if (binding.name === 'REGISTRY' || binding.name === 'BINDINGS') binding.script_name = scope.name;
}
browser.assets.directory = fileURLToPath(assetDirectory);

async function proxy(kind, service) {
  const config = await template('./wrangler.synthetic-' + kind + '-local.jsonc');
  config.name = 'mapi-kratos-secondary-' + kind + '-local';
  config.vars = { SYNTHETIC_STAGE_LANE: 'secondary' };
  config.services[0].service = service;
  return config;
}

const files = {
  'owner.json': owner,
  'scope.json': scope,
  'browser.json': browser,
  'proxy-browser.json': await proxy('browser', browser.name),
  'proxy-bootstrap.json': await proxy('bootstrap', scope.name),
  'proxy-admin.json': await proxy('admin', workers.engine),
  'lane.json': { ...lane, network: pin.network, assetHash, workers: { ...workers, scope: scope.name, owner: owner.name, browser: browser.name } },
};

await mkdir(output, { mode: 0o700 });
for (const [file, content] of Object.entries(files)) {
  await writeFile(join(output, file), JSON.stringify(content, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
}
