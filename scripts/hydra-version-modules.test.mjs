import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyVersionModules } from './hydra-version-modules.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const id = '22222222-3333-4444-8888-555555555555';
const manifest = JSON.parse(await readFile('docs/src/reports/hydra-browser-candidate.json'));
const fixture = () => {
  const candidate = structuredClone(manifest);
  const modules = [
    { name: 'worker.js', content_type: 'application/javascript+module', content_base64: Buffer.from('export default {}').toString('base64') },
    { name: 'issuer.wasm', content_type: 'application/wasm', content_base64: Buffer.alloc(1024 * 1024, 17).toString('base64') },
  ];
  candidate.packages.issuer.modules = Object.fromEntries(modules.map(x => [x.name, hash(Buffer.from(x.content_base64, 'base64'))]));
  return { candidate, envelope: { success: true, result: { id, compatibility_date: candidate.toolchain.compatibilityDate, main_module: 'worker.js', modules } } };
};

test('accepts exact named module bytes and expected version', () => {
  const { candidate, envelope } = fixture();
  assert.deepEqual(verifyVersionModules(candidate, 'issuer', id, envelope), { package: 'issuer', versionIdSha256: hash(id), moduleCount: 2, compatibilityDate: '2026-11-18' });
});

test('rejects changed version, date, entrypoint, module set, content, and invalid encoding', () => {
  for (const mutate of [
    e => { e.result.id = '11111111-3333-4444-8888-555555555555'; },
    e => { e.result.compatibility_date = '2026-01-01'; },
    e => { e.result.main_module = 'issuer.wasm'; },
    e => { e.result.modules.pop(); },
    e => { e.result.modules.push(structuredClone(e.result.modules[0])); },
    e => { e.result.modules[0].name = 'different.js'; },
    e => { e.result.modules[0].content_type = 'text/plain'; },
    e => { e.result.modules[0].content_base64 = Buffer.from('changed').toString('base64'); },
    e => { e.result.modules[0].content_base64 = 'Zh=='; },
    e => { e.result.modules[0].content_base64 = '%%%='; },
    e => { e.success = false; },
  ]) {
    const { candidate, envelope } = fixture(); mutate(envelope);
    assert.throws(() => verifyVersionModules(candidate, 'issuer', id, envelope));
  }
});

test('CLI rejects missing inputs without exposing a token or contacting an API', () => {
  const result = spawnSync(process.execPath, ['scripts/check-hydra-version-modules.mjs'], {
    env: { PATH: process.env.PATH, CLOUDFLARE_API_TOKEN: 'synthetic-secret-do-not-print' }, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /failed during configuration/);
  assert.doesNotMatch(result.stdout + result.stderr, /synthetic-secret-do-not-print/);
});

test('CLI checks both authenticated version responses and redacts mismatches', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hydra-version-test-'));
  try {
    const { candidate, envelope } = fixture();
    const appVersion = '11111111-3333-4444-8888-555555555555';
    const appModule = { name: 'app.js', content_type: 'application/javascript+module', content_base64: Buffer.from('app').toString('base64') };
    candidate.packages.app.modules = { 'app.js': hash(Buffer.from('app')) };
    const appEnvelope = { success: true, result: { id: appVersion, compatibility_date: '2026-11-18', main_module: 'app.js', modules: [appModule], secret: 'synthetic-secret-do-not-print' } };
    const candidatePath = join(dir, 'candidate.json'), mockPath = join(dir, 'mock.mjs'), responsePath = join(dir, 'responses.json');
    await writeFile(candidatePath, JSON.stringify(candidate));
    await writeFile(responsePath, JSON.stringify({ issuer: envelope, app: appEnvelope }));
    await writeFile(mockPath, `import { readFileSync } from 'node:fs';\nconst input = JSON.parse(readFileSync(process.env.TEST_RESPONSES));\nglobalThis.fetch = async (url, options) => {\n  if (options.headers.authorization !== 'Bearer synthetic-secret-do-not-print' || options.redirect !== 'error' || !url.startsWith('https://api.cloudflare.com/client/v4/accounts/') || !url.endsWith('?include=modules')) throw Error('bad request');\n  const value = url.includes('/issuer/') ? input.issuer : input.app;\n  if (process.env.TEST_MISMATCH === '1' && url.includes('/app/')) value.result.modules[0].content_base64 = 'Y2hhbmdlZA==';\n  return new Response(JSON.stringify(value), { status: 200 });\n};\n`);
    const env = { PATH: process.env.PATH, NODE_OPTIONS: `--import=${mockPath}`, TEST_RESPONSES: responsePath,
      CLOUDFLARE_API_TOKEN: 'synthetic-secret-do-not-print', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), MAPI_HYDRA_CANDIDATE_MANIFEST: candidatePath,
      MAPI_HYDRA_APP_WORKER: 'app', MAPI_HYDRA_ISSUER_WORKER: 'issuer', MAPI_HYDRA_APP_VERSION: appVersion, MAPI_HYDRA_ISSUER_VERSION: id };
    const good = spawnSync(process.execPath, ['scripts/check-hydra-version-modules.mjs'], { env, encoding: 'utf8', timeout: 10000 });
    assert.equal(good.status, 0, good.stderr); assert.equal(JSON.parse(good.stdout).versions.length, 2);
    const bad = spawnSync(process.execPath, ['scripts/check-hydra-version-modules.mjs'], { env: { ...env, TEST_MISMATCH: '1' }, encoding: 'utf8', timeout: 10000 });
    assert.equal(bad.status, 1); assert.match(bad.stderr, /app module comparison/);
    assert.doesNotMatch(good.stdout + good.stderr + bad.stdout + bad.stderr, /synthetic-secret-do-not-print/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('CLI compares retained full-size package modules through synthetic API responses', { skip: !process.env.MAPI_HYDRA_TEST_RETAIN_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hydra-version-large-'));
  try {
    const mockPath = join(dir, 'mock.mjs');
    await writeFile(mockPath, `import { readFile } from 'node:fs/promises';\nimport { resolve } from 'node:path';\nconst manifest = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));\nglobalThis.fetch = async url => {\n  const label = url.includes('/issuer/') ? 'issuer' : 'app';\n  const id = label === 'issuer' ? process.env.MAPI_HYDRA_ISSUER_VERSION : process.env.MAPI_HYDRA_APP_VERSION;\n  const modules = [];\n  for (const name of Object.keys(manifest.packages[label].modules)) {\n    const bytes = await readFile(resolve(process.env.MAPI_HYDRA_TEST_RETAIN_DIR, 'bundle-' + label, name));\n    modules.push({ name, content_type: name.endsWith('.wasm') ? 'application/wasm' : 'application/javascript+module', content_base64: bytes.toString('base64') });\n  }\n  return new Response(JSON.stringify({success:true,result:{id,compatibility_date:manifest.toolchain.compatibilityDate,main_module:label === 'issuer' ? 'worker.js' : 'app.js',modules}}), {status:200});\n};\n`);
    const env = { PATH: process.env.PATH, NODE_OPTIONS: `--import=${mockPath}`, CLOUDFLARE_API_TOKEN: 'synthetic-secret-do-not-print', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
      MAPI_HYDRA_CANDIDATE_MANIFEST: process.env.MAPI_HYDRA_CANDIDATE_MANIFEST, MAPI_HYDRA_TEST_RETAIN_DIR: process.env.MAPI_HYDRA_TEST_RETAIN_DIR,
      MAPI_HYDRA_APP_WORKER: 'app', MAPI_HYDRA_ISSUER_WORKER: 'issuer', MAPI_HYDRA_APP_VERSION: '11111111-3333-4444-8888-555555555555', MAPI_HYDRA_ISSUER_VERSION: id };
    const result = spawnSync(process.execPath, ['scripts/check-hydra-version-modules.mjs'], { env, encoding: 'utf8', timeout: 60000 });
    assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).versions.length, 2);
    assert.doesNotMatch(result.stdout + result.stderr, /synthetic-secret-do-not-print/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});
