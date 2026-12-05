import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, writeFile, chmod, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { reconcile } from './reconcile-load.mjs';

const requestId = '11111111-1111-1111-1111-111111111111';
const keyId = '22222222-2222-2222-2222-222222222222';
const name = `load-recovery-${requestId}.jsonl`;
const profile = { event: 'profile', qualificationSha256: 'digest', ownerCommentId: 1 };
const prefix = [profile, { event: 'grant-pending', fixture: 0 }, { event: 'issue-request', fixture: 0, kind: 'allowed', requestId }, { event: 'issued', fixture: 0, requestId, keyId }].map(JSON.stringify).join('\n') + '\n';
const args = ['node', 'reconcile', '--private-retire-load', name];

async function fixture(t, raw = prefix + '{"event":') {
  const directory = await mkdtemp(join(tmpdir(), 'mapi-reconcile-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await writeFile(join(directory, name), raw, { mode: 0o600 });
  const calls = [];
  const client = { grant: async (...args) => { calls.push(['grant', ...args]); return { status: 204 }; }, key: async (...args) => { calls.push(['key', ...args]); return { status: 204 }; } };
  const options = { directoryOverride: directory, preflight: async () => ({ verified: true, qualificationSha256: 'digest', ownerCommentId: 1, lifecycleClient: client }) };
  return { directory, calls, options, client, raw };
}

test('torn tail retires complete prefix, preserves source, and each retry binds a new attempt', async t => {
  const f = await fixture(t);
  for (let i = 0; i < 2; i++) assert.equal(await reconcile(args, f.options), false);
  assert.equal(await readFile(join(f.directory, name), 'utf8'), f.raw);
  assert.equal(f.calls.filter(call => call[0] === 'grant').length, 2);
  assert.equal(f.calls.filter(call => call[0] === 'key' && call[1] === 'revoke').length, 2);
  const attempts = (await readdir(f.directory)).filter(x => x.startsWith('load-recovery-attempt-'));
  assert.equal(attempts.length, 2);
  for (const attempt of attempts) {
    const rows = (await readFile(join(f.directory, attempt), 'utf8')).trim().split('\n').map(JSON.parse);
    assert.deepEqual(rows[0], { event: 'source', sha256: createHash('sha256').update(f.raw).digest('hex'), prefixLength: Buffer.byteLength(prefix) });
    assert.deepEqual(rows.slice(1).map(x => x.event), ['grant-cleared', 'revoked']);
  }
});

test('invalid complete rows, profile mismatch, and file permissions fail before mutations', async t => {
  for (const raw of [prefix + 'bad\n' + '{', JSON.stringify({ ...profile, qualificationSha256: 'wrong' }) + '\n' + '{', prefix + JSON.stringify({ event: 'unknown', fixture: 0 }) + '\n' + '{']) {
    const f = await fixture(t, raw);
    await assert.rejects(reconcile(args, f.options));
    assert.deepEqual(f.calls, []);
  }
  const f = await fixture(t);
  await chmod(join(f.directory, name), 0o644);
  await assert.rejects(reconcile(args, f.options));
  assert.deepEqual(f.calls, []);
});

test('failed retirement never passes and preserves original', async t => {
  const f = await fixture(t);
  f.client.key = async () => ({ status: 403 });
  assert.equal(await reconcile(args, f.options), false);
  assert.equal(await readFile(join(f.directory, name), 'utf8'), f.raw);
});

test('torn prefix rejects blank or whitespace rows before preflight', async t => {
  for (const whitespace of ['', '  ', '\t']) {
    const f = await fixture(t, prefix + whitespace + '\n' + '{');
    let preflightCalled = false;
    f.options.preflight = async () => { preflightCalled = true; throw Error('unexpected'); };
    await assert.rejects(reconcile(args, f.options));
    assert.equal(preflightCalled, false);
    assert.deepEqual(f.calls, []);
  }
});

test('torn prefix rejects unrelated retirement and grant records before mutation', async t => {
  for (const row of [
    { event: 'revoked', fixture: 1, keyId },
    { event: 'grant-set', fixture: 1 },
    { event: 'grant-cleared', fixture: 1 },
  ]) {
    const f = await fixture(t, prefix + JSON.stringify(row) + '\n' + '{');
    await assert.rejects(reconcile(args, f.options));
    assert.deepEqual(f.calls, []);
  }
});


test('symlinked CLI executes and rejects invalid arguments', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'mapi-cli-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const link = join(directory, 'checkout');
  await symlink(fileURLToPath(new URL('../../../', import.meta.url)), link, 'dir');
  const entry = join(link, 'src', 'workers', 'machine-held-app', 'reconcile-load.mjs');
  for (const flags of [[], ['--preserve-symlinks-main']]) {
    const result = spawnSync(process.execPath, [...flags, entry], { encoding: 'utf8', env: {} });
    assert.equal(result.status, 1);
    assert.match(result.stderr, /Private load recovery incomplete/);
  }
});

test('torn prefix rejects coerced identifiers and hold receipts', async t => {
  for (const row of [
    { event: 'revoked', fixture: 0, keyId: [keyId] },
    { event: 'issue-request', fixture: 0, kind: 'allowed', requestId: [requestId] },
    { event: 'hold-intent', fixture: 0, keyId: [keyId] },
    { event: 'hold-armed', fixture: 0, keyId, receipt: [requestId] },
    { event: ['grant-cleared'], fixture: 0 },
  ]) {
    const f = await fixture(t, prefix + JSON.stringify(row) + '\n' + '{');
    await assert.rejects(reconcile(args, f.options));
    assert.deepEqual(f.calls, []);
  }
});
