import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createReactorReducer } from './talos-reactor-observations.mjs';
import { createSampler } from './talos-telemetry-sampler.mjs';

const script = 'synthetic-talos';
const version = 'aaaaaaaa-aaaa-4000-8000-aaaaaaaaaaaa';
const start = 1_700_000_000_000;
const end = start + 1000;
const reducer = (role = 'talos') => createReactorReducer({ role, script, version, start, end });
const log = (phase, reason, timestamp, extra, role = 'talos') => ({
  timestamp, message: [JSON.stringify({ event: `mapi.${role}.reactor`, phase, reason, ...extra })],
});
const envelope = (logs, extra) => ({
  scriptName: script, scriptVersion: { id: version.toUpperCase() }, executionModel: 'durableObject', logs, ...extra,
});

test('pairs within one invocation and attributes an outcome to its attempt time', () => {
  const output = reducer();
  const sampler = createSampler([], output.observe);
  const events = [
    envelope([log('start', 'initial', start - 1), log('ready', 'initial', start)]),
    envelope([log('start', 'initial', start), log('ready', 'initial', end, { linearMemoryBytes: 42 * 1024 * 1024 })]),
    envelope([log('start', 'retry', start + 1), log('failed', 'retry', start + 2)]),
    envelope([log('start', 'initial', end), log('ready', 'initial', end + 1)]),
  ];
  const capture = events.map(event => JSON.stringify(event, null, 2)).join('\n');
  for (let i = 0; i < capture.length; i += 11) sampler.push(capture.slice(i, i + 11));
  assert.equal(sampler.finish().events, 4);
  assert.deepEqual(output.summary().reasons, {
    initial: { attempts: 1, ready: 1, failed: 0, unresolved: 0, maxReadyLinearMemoryBytes: 42 * 1024 * 1024 },
    retry: { attempts: 1, ready: 0, failed: 1, unresolved: 0, maxReadyLinearMemoryBytes: null },
  });
});

test('separates unmatched, truncated, unrelated-version and invalid observations without copying content', () => {
  const output = reducer();
  const secret = 'synthetic-private-log-value';
  const initial = () => log('start', 'initial', start);
  output.observe(envelope([initial()]));
  output.observe(envelope([initial(), log('ready', 'initial', undefined)]));
  output.observe({ event: { type: 'overload' } });
  output.observe(envelope([log('ready', 'initial', start)]));
  output.observe(envelope([initial(), log('ready', 'retry', start + 1)]));
  output.observe(envelope([initial(), log('ready', 'initial', start + 1), log('ready', 'initial', start + 2)]));
  output.observe(envelope([initial(), log('ready', 'initial', start - 1)]));
  output.observe(envelope([initial()], { scriptVersion: { id: secret } }));
  output.observe(envelope([initial()], { executionModel: 'stateless' }));
  output.observe(envelope([initial()], { truncated: true }));
  output.observe(envelope([log('start', 'initial', start, { error: secret })]));
  output.observe(envelope([log('start', 'initial', undefined)]));
  output.observe(envelope([log('start', 'initial', start, undefined, 'keto')]));
  output.observe(envelope([{ message: ['{"event":"mapi.talos.reactor"'] }]));
  output.observe(envelope([{ ...initial(), message: [...initial().message, secret] }]));
  output.observe({ logs: {} });
  const summary = output.summary();
  assert.deepEqual(summary.reasons.initial, { attempts: 5, ready: 0, failed: 0, unresolved: 5, maxReadyLinearMemoryBytes: null });
  assert.equal(summary.orphanOutcomes, 1);
  assert.equal(summary.invalidPairs, 3);
  assert.equal(summary.unattributedEnvelopes, 2);
  assert.equal(summary.truncatedEnvelopes, 1);
  assert.equal(summary.invalidEnvelopes, 1);
  assert.equal(summary.invalidMarkers, 6);
  assert.equal(summary.overloadNotifications, 1);
  assert.ok(!JSON.stringify(summary).includes(secret));
  assert.ok(!JSON.stringify(summary).includes(version));
});

test('keeps Keto quota starts distinct from initial and retry observations', () => {
  const output = reducer('keto');
  output.observe(envelope([log('start', 'quota', start, undefined, 'keto'), log('ready', 'quota', start + 1, { linearMemoryBytes: 62 * 1024 * 1024 }, 'keto')]));
  assert.equal(output.summary().reasons.quota.ready, 1);
  assert.equal(output.summary().reasons.initial.attempts, 0);
  assert.equal(output.summary().reasons.retry.attempts, 0);
});


test('CLI writes private summaries and preserves observations on incomplete framing', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'talos-reactor-observation-'));
  try {
    const files = name => join(dir, name);
    const protectedFile = (name, value) => writeFile(files(name), value, { mode: 0o600 });
    const workers = [
      ['app', 'mapi-machine-held-private-staging'], ['hold', 'mapi-machine-hold-private-staging'],
      ['talos', 'mapi-talos-staging'], ['talosControl', 'mapi-talos-machine-held-control-private-staging'],
      ['keto', 'mapi-keto-machine-held-private-staging'], ['tenant', 'mapi-machine-tenant-held-private-staging'],
      ['outage', 'mapi-machine-outage-private-staging'],
    ].map(([role, name]) => ({ role, name, versionId: version, deploymentId: version, etag: 'test', traffic: 100 }));
    const namespaces = Object.fromEntries(['appOwner', 'appRegistry', 'githubPing', 'hold', 'keto', 'talos', 'outage']
      .map((role, index) => [role, String(index).repeat(32)]));
    await protectedFile('pin', JSON.stringify({
      accountId: 'f'.repeat(32), projects: ['proj_a', 'proj_b'], workers, namespaces,
      bindingsSha256: 'b'.repeat(64), scopeSha256: 'c'.repeat(64),
    }));
    const capture = role => JSON.stringify(envelope(
      [log('start', 'initial', start, undefined, role), log('ready', 'initial', start + 1, undefined, role)],
      { scriptName: workers.find(worker => worker.role === role).name },
    ), null, 2);
    await protectedFile('talos', capture('talos'));
    await protectedFile('keto', capture('keto'));
    await protectedFile('broken', capture('keto') + '\n{');
    await symlink(files('talos'), files('link'));
    const run = (talos, keto, output) => spawnSync(process.execPath, ['scripts/talos-reactor-observations.mjs',
      files('pin'), new Date(start).toISOString(), new Date(end).toISOString(), files(talos), files(keto), files(output),
    ], { encoding: 'utf8', timeout: 5000 });
    assert.equal(run('talos', 'keto', 'output').status, 0);
    const raw = await readFile(files('output'), 'utf8');
    const result = JSON.parse(raw);
    assert.equal(result.coverage, 'unverified');
    assert.equal(result.observations.talos.reasons.initial.ready, 1);
    assert.equal(result.observations.keto.reasons.initial.ready, 1);
    assert.equal((await stat(files('output'))).mode & 0o777, 0o600);
    assert.ok(!raw.includes(version));
    assert.equal(run('talos', 'broken', 'partial').status, 1);
    const partial = JSON.parse(await readFile(files('partial'), 'utf8'));
    assert.equal(partial.observations.keto.framingComplete, false);
    assert.equal(partial.observations.keto.reasons.initial.ready, 1);
    assert.equal(run('link', 'keto', 'discarded').status, 1);
    await assert.rejects(readFile(files('discarded')), { code: 'ENOENT' });
  } finally { await rm(dir, { recursive: true, force: true }); }
});
