import { test } from 'node:test';
import assert from 'node:assert/strict';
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
  assert.deepEqual(summary.reasons.initial, { attempts: 4, ready: 0, failed: 0, unresolved: 4, maxReadyLinearMemoryBytes: null });
  assert.equal(summary.orphanOutcomes, 1);
  assert.equal(summary.invalidPairs, 3);
  assert.equal(summary.unattributedEnvelopes, 2);
  assert.equal(summary.truncatedEnvelopes, 1);
  assert.equal(summary.invalidEnvelopes, 1);
  assert.equal(summary.invalidMarkers, 5);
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
