import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { emitScopedObservation, persistScopedWitness } from './scoped-observation.js';
import { parseScopedRecords } from './scoped-record-parser.mjs';

test('records use the trusted local console and failures are contained', t => {
  const lines = [];
  t.mock.method(console, 'log', line => lines.push(line));
  const record = { event: 'keto.fixture.metric', outcome: 'deny', stage: 'scope' };
  emitScopedObservation(record);
  assert.deepEqual(parseScopedRecords(lines.join('\n'), ''), [record]);
  console.log.mock.mockImplementation(() => { throw Error('unavailable'); });
  assert.doesNotThrow(() => emitScopedObservation(record));
});

test('untrusted callbacks are not accepted or invoked', () => {
  const moduleUrl = new URL('./scoped-observation.js', import.meta.url).href;
  const program = `import { emitScopedObservation } from ${JSON.stringify(moduleUrl)};\n` +
    `for (const sink of [() => { throw Error('private-sentinel'); }, async () => { throw Error('private-sentinel'); }, () => { for (;;) {} }]) emitScopedObservation(sink, {});\n` +
    `await new Promise(resolve => setTimeout(resolve, 10));`;
  const result = spawnSync(process.execPath, ['--unhandled-rejections=strict', '--input-type=module', '-e', program],
    { encoding: 'utf8', timeout: 2000 });
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stderr, /private-sentinel/);
});

test('witness write failures do not escape into the protected operation', async () => {
  await assert.doesNotReject(persistScopedWitness(() => { throw Error('failed'); }));
  await assert.doesNotReject(persistScopedWitness(async () => { throw Error('failed'); }));
  let persisted = false;
  await persistScopedWitness(() => { persisted = true; });
  assert.equal(persisted, true);
});


test('drops unexpected fields and unsafe identifiers from local telemetry', t => {
  const lines = [];
  t.mock.method(console, 'log', line => lines.push(line));
  emitScopedObservation({ event: 'keto.fixture.metric', outcome: 'deny', stage: 'scope', authorization: 'secret-marker' });
  emitScopedObservation({ event: 'keto.fixture.ingress', trace: 'secret-marker', outcome: 'deny', stage: 'scope', durationMs: 1, lookups: 0, dispatches: 0 });
  emitScopedObservation({ event: 'keto.fixture.settlement', source: 'observer', ref: 'secret-marker', status: 'failed' });
  assert.deepEqual(lines, []);
});


test('does not serialize objects, inherited serializers or changing getters', t => {
  const lines = [];
  t.mock.method(console, 'log', line => lines.push(line));
  const metric = { event: 'keto.fixture.metric', outcome: 'deny', stage: 'scope' };
  emitScopedObservation({ event: 'keto.fixture.graph', phase: 'dispatch', trace: { toString() { return '11111111-1111-4111-8111-111111111111'; }, marker: 'private-marker' } });
  emitScopedObservation(Object.assign(Object.create({ toJSON() { return { marker: 'private-marker' }; } }), metric));
  let reads = 0;
  emitScopedObservation({ ...metric, get stage() { return ++reads === 1 ? 'scope' : 'private-marker'; } });
  assert.equal(reads, 0);
  assert.equal(lines.length, 1);
  assert.doesNotMatch(lines[0], /private-marker/);
  assert.deepEqual(parseScopedRecords(lines[0], ''), [metric]);
});

test('an ordinary rejected runtime console return is handled in a strict child', () => {
  const moduleUrl = new URL('./scoped-observation.js', import.meta.url).href;
  const program = `import { emitScopedObservation } from ${JSON.stringify(moduleUrl)};\n` +
    `console.log = () => Promise.reject(Error('private-marker'));\n` +
    `emitScopedObservation({ event:'keto.fixture.metric', outcome:'deny', stage:'scope' });\n` +
    `await new Promise(r => setTimeout(r, 10));`;
  const result = spawnSync(process.execPath, ['--unhandled-rejections=strict', '--input-type=module', '-e', program], { encoding: 'utf8', timeout: 2000 });
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stderr, /private-marker/);
});


test('a revoked proxy cannot escape the diagnostic boundary', () => {
  const value = Proxy.revocable({}, {});
  value.revoke();
  assert.doesNotThrow(() => emitScopedObservation(value.proxy));
});
