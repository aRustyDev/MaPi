// Prepare only the primary private Stage A lane. This never uploads a version or
// writes provider credentials. A rollback restores the captured version ID.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { stageALane } from './stage-a-lanes.mjs';

const accountId = /^[a-f0-9]{32}$/;
const versionId = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const digest = /^[a-f0-9]{64}$/;
const revision = /^[a-f0-9]{40}$/;
const assetDigest = '4cd4ca98f561ef8d3d9fbc0aea0a8c617ba549291caadcabbd7f9cbfd5271a36';
const browserName = 'mapi-kratos-private-browser-staging';
const readerName = 'mapi-kratos-staging-live-session-reader-227';
const cookieName = 'mapi-kratos-staging-cookie-digest-227';
const privateBrowser = new URL('./wrangler.private-browser-staging.jsonc', import.meta.url);
const asset = new URL('../../../worker/assets/zitadel-login.mjs', import.meta.url);
const repo = fileURLToPath(new URL('../../../', import.meta.url));
const highestProfile = 'kratos-v26.2.0-password-highest-available-v1';

const isId = (pattern, value) => typeof value === 'string' && pattern.test(value);
const isNonzero = (pattern, value) => isId(pattern, value) && /[1-9a-f]/.test(value);
const hasExactFields = (object, fields) => object && typeof object === 'object' && !Array.isArray(object) &&
  Object.keys(object).length === fields.length && fields.every(field => Object.hasOwn(object, field));
const isNamespace = value => isNonzero(accountId, value) || isNonzero(versionId, value);
const sha256 = value => createHash('sha256').update(value).digest('hex');

export function validateScopedReaderStagePin(pin) {
  if (!hasExactFields(pin, ['account', 'sourceRevision', 'readerHyperdrive', 'engine', 'rollback', 'existingHyperdrives']) ||
      !isNonzero(accountId, pin.account) || !isNonzero(revision, pin.sourceRevision) ||
      !isNonzero(accountId, pin.readerHyperdrive) ||
      !hasExactFields(pin.existingHyperdrives, ['primaryEngine', 'primaryOwner', 'secondaryEngine', 'secondaryOwner'])) {
    throw new Error('Expected the reviewed primary Stage A pin');
  }
  const hyperdrives = Object.values(pin.existingHyperdrives);
  if (!hyperdrives.every(id => isNonzero(accountId, id)) ||
      new Set([...hyperdrives, pin.readerHyperdrive]).size !== 5) {
    throw new Error('Reader Hyperdrive must be separate from both engine and owner bindings');
  }
  if (!hasExactFields(pin.engine, ['version', 'deployment', 'artifact', 'identitySchema']) ||
      !isNonzero(versionId, pin.engine.version) || !isNonzero(versionId, pin.engine.deployment) ||
      !isId(digest, pin.engine.artifact) || !isId(digest, pin.engine.identitySchema)) {
    throw new Error('Expected an exact engine artifact and schema pin');
  }
  if (!hasExactFields(pin.rollback, ['version', 'deployment', 'namespaces']) ||
      !isNonzero(versionId, pin.rollback.version) || !isNonzero(versionId, pin.rollback.deployment) ||
      !hasExactFields(pin.rollback.namespaces, ['BROWSER', 'SESSIONS', 'REGISTRY', 'BINDINGS']) ||
      !Object.values(pin.rollback.namespaces).every(isNamespace) ||
      new Set(Object.values(pin.rollback.namespaces).map(id => id.replaceAll('-', ''))).size !== 4 ||
      pin.rollback.version === pin.engine.version) {
    throw new Error('Expected immutable rollback version and distinct browser namespace pins');
  }
}

export async function prepareScopedReaderStage(pin, output, {sourceRevision} = {}) {
  validateScopedReaderStagePin(pin);
  if (!isAbsolute(output) || sourceRevision !== pin.sourceRevision) throw new Error('Expected the reviewed source revision and an absolute output path');
  const [baseText, loginAsset] = await Promise.all([readFile(privateBrowser, 'utf8'), readFile(asset)]);
  const template = JSON.parse(baseText);
  const {scope} = stageALane();
  if (sha256(loginAsset) !== assetDigest || template.name !== browserName || template.workers_dev !== false ||
      template.preview_urls !== false || 'route' in template || 'routes' in template ||
      'env' in template || 'account_id' in template || 'hyperdrive' in template ||
      !hasExactFields(template.vars, ['KRATOS_DATABASE']) || template.vars.KRATOS_DATABASE !== scope.database) {
    throw new Error('Expected the retained asset and private primary browser template');
  }
  const browser = {
    ...template, account_id: pin.account, main: fileURLToPath(new URL(template.main, privateBrowser)),
    vars: {...template.vars, KRATOS_SESSION_READ_PROFILE: highestProfile, KRATOS_SESSION_SCOPE: scope},
    services: [
      ...template.services,
      {binding: 'KRATOS_COOKIE_DIGEST', service: cookieName, entrypoint: 'KratosCookieDigest'},
      {binding: 'KRATOS_LIVE_SESSION_READER', service: readerName, entrypoint: 'KratosLiveSessionReader'},
    ],
    assets: {...template.assets, directory: './assets'},
  };
  const reader = {
    name: readerName, account_id: pin.account, main: fileURLToPath(new URL('./live-session-reader.mjs', import.meta.url)),
    compatibility_date: template.compatibility_date, compatibility_flags: ['nodejs_compat'],
    workers_dev: false, preview_urls: false,
    vars: {KRATOS_SESSION_REQUIRED_AAL: 'highest_available', KRATOS_SESSION_SCOPE: scope},
    hyperdrive: [{binding: 'KRATOS_SESSION_POSTGRES', id: pin.readerHyperdrive}],
  };
  const files = Object.fromEntries(Object.entries({'browser.json': browser, 'reader.json': reader})
    .map(([name, json]) => [name, JSON.stringify(json, null, 2) + '\n']));
  const manifest = {
    sourceRevision, profile: highestProfile, workers: {browser: browserName, reader: readerName, cookie: cookieName},
    engine: pin.engine, rollback: pin.rollback, existingHyperdrives: pin.existingHyperdrives,
    readerHyperdrive: pin.readerHyperdrive,
    sha256: {...Object.fromEntries(Object.entries(files).map(([name, value]) => [name, sha256(value)])), loginAsset: assetDigest},
  };

  await mkdir(output, {mode: 0o700});
  await mkdir(join(output, 'assets'), {mode: 0o700});
  for (const [name, value] of Object.entries({...files, 'manifest.json': JSON.stringify(manifest, null, 2) + '\n', 'assets/zitadel-login.mjs': loginAsset})) {
    await writeFile(join(output, name), value, {flag: 'wx', mode: 0o600});
  }
  return manifest;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [pinFile, output] = process.argv.slice(2);
  try {
    if (process.argv.length !== 4 || !isAbsolute(pinFile)) throw new Error();
    const git = args => execFileSync('git', args, {cwd: repo, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']}).trim();
    const sourceRevision = git(['rev-parse', 'HEAD']);
    if (git(['status', '--porcelain', '--untracked-files=all', '--', 'src/workers/kratos', 'worker/login-ui.js', 'package.json', 'package-lock.json'])) {
      throw new Error('Expected a clean staging source tree');
    }
    await prepareScopedReaderStage(JSON.parse(await readFile(pinFile, 'utf8')), output, {sourceRevision});
  } catch {
    console.error('Could not prepare the private primary Stage A session reader package');
    process.exitCode = 1;
  }
}
