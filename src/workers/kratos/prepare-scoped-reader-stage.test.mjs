import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { prepareScopedReaderStage, validateScopedReaderStagePin } from './prepare-scoped-reader-stage.mjs';
import { stageALane } from './stage-a-lanes.mjs';

const uuid = end => 'ec578070-aabb-419e-9496-00000000000' + end;
const pin = {
  account: 'a'.repeat(32), sourceRevision: 'a'.repeat(40), readerHyperdrive: '5'.repeat(32),
  engine: {version: uuid('1'), deployment: uuid('2'), artifact:'a'.repeat(64), identitySchema:'b'.repeat(64)},
  rollback: {
    version: uuid('3'), deployment: uuid('4'),
    namespaces: {BROWSER:'1'.repeat(32), SESSIONS:'2'.repeat(32), REGISTRY:'3'.repeat(32), BINDINGS:'4'.repeat(32)},
  },
  existingHyperdrives: {primaryEngine:'1'.repeat(32), secondaryEngine:'2'.repeat(32), primaryOwner:'3'.repeat(32), secondaryOwner:'4'.repeat(32)},
};

test('the primary candidate requires fresh Hyperdrive and exact engine, rollback, and namespace pins', () => {
  validateScopedReaderStagePin(pin);
  for (const id of Object.values(pin.existingHyperdrives)) {
    assert.throws(() => validateScopedReaderStagePin({...pin, readerHyperdrive:id}), /separate/);
  }
  assert.throws(() => validateScopedReaderStagePin({...pin, readerHyperdrive:'0'.repeat(32)}), /reviewed primary/);
  assert.throws(() => validateScopedReaderStagePin({...pin, password:'synthetic-never-persisted'}), /reviewed primary/);
  assert.throws(() => validateScopedReaderStagePin({...pin, engine:{...pin.engine, artifact:null}}), /artifact and schema/);
  assert.throws(() => validateScopedReaderStagePin({...pin, rollback:{...pin.rollback, version:pin.engine.version}}), /rollback version/);
  assert.throws(() => validateScopedReaderStagePin({...pin, rollback:{...pin.rollback, namespaces:{...pin.rollback.namespaces, SESSIONS:pin.rollback.namespaces.BROWSER}}}), /distinct browser namespace/);
  const sameNamespace = '11111111-1111-1111-1111-111111111111';
  assert.throws(() => validateScopedReaderStagePin({...pin, rollback:{...pin.rollback, namespaces:{...pin.rollback.namespaces, SESSIONS:sameNamespace}}}), /distinct browser namespace/);
});

test('both configs stay private and the browser retains its service and Durable Object identities', async () => {
  const temporary = await mkdtemp(join(tmpdir(), 'mapi-reader-stage-'));
  const output = join(temporary, 'review');
  try {
    await assert.rejects(prepareScopedReaderStage(pin, output, {sourceRevision:'b'.repeat(40)}), /reviewed source/);
    const manifest = await prepareScopedReaderStage(pin, output, {sourceRevision:pin.sourceRevision});
    const load = async path => JSON.parse(await readFile(join(output, path), 'utf8'));
    const [browser, reader, stored] = await Promise.all(['browser.json', 'reader.json', 'manifest.json'].map(load));
    const baseline = JSON.parse(await readFile(new URL('./wrangler.private-browser-staging.jsonc', import.meta.url), 'utf8'));
    assert.deepEqual(manifest, stored);
    assert.deepEqual(stored.rollback, pin.rollback);
    for (const config of [browser, reader]) {
      assert.equal(config.workers_dev, false);
      assert.equal(config.preview_urls, false);
      assert.ok(!('route' in config) && !('routes' in config) && !('env' in config));
      assert.deepEqual(config.vars.KRATOS_SESSION_SCOPE, stageALane().scope);
    }
    assert.equal(browser.name, baseline.name);
    assert.deepEqual(browser.durable_objects, baseline.durable_objects);
    assert.deepEqual(browser.migrations, baseline.migrations);
    assert.deepEqual(browser.services, [
      ...baseline.services,
      {binding:'KRATOS_COOKIE_DIGEST', service:'mapi-kratos-staging-cookie-digest-227', entrypoint:'KratosCookieDigest'},
      {binding:'KRATOS_LIVE_SESSION_READER', service:reader.name, entrypoint:'KratosLiveSessionReader'},
    ]);
    assert.deepEqual(reader.hyperdrive, [{binding:'KRATOS_SESSION_POSTGRES', id:pin.readerHyperdrive}]);
    assert.equal(reader.vars.KRATOS_SESSION_REQUIRED_AAL, 'highest_available');
    assert.equal(browser.vars.KRATOS_SESSION_READ_PROFILE, 'kratos-v26.2.0-password-highest-available-v1');
    for (const file of ['browser.json', 'reader.json', 'assets/zitadel-login.mjs']) {
      const fileDigest = createHash('sha256').update(await readFile(join(output, file))).digest('hex');
      assert.equal(fileDigest, manifest.sha256[file === 'assets/zitadel-login.mjs' ? 'loginAsset' : file]);
      assert.equal((await stat(join(output, file))).mode & 0o777, 0o600);
    }
    await assert.rejects(prepareScopedReaderStage(pin, output, {sourceRevision:pin.sourceRevision}), {code:'EEXIST'});
  } finally {
    await rm(temporary, {recursive:true, force:true});
  }
});
