import assert from 'node:assert/strict';
import { test } from 'node:test';
import { FRAME, parseScopedRecords } from './scoped-record-parser.mjs';

const row = { event: 'keto.fixture.graph', trace: 'synthetic', phase: 'dispatch' };
const encoded = FRAME + JSON.stringify(row);

test('accepts the reserved frame and ignores unrelated diagnostics', () => {
  assert.deepEqual(parseScopedRecords(`diagnostic {"other": true}\n${encoded}\n`, '{"diagnostic": true}\n'), [row]);
});

test('rejects truncated, escaped, duplicate and wrapped observation frames', () => {
  for (const record of [
    '{"\\u0065vent":"keto.fixture.graph"',
    '{"event":"keto.fixture.graph","event":"other"}',
    '{"nested":{"event":"keto.fixture.graph"}}',
    '{"\\u0065vent":"keto.fixture.graph"}',
    '[{"event":"keto.fixture.graph"}]',
  ]) assert.throws(() => parseScopedRecords(FRAME + record, ''), /invalid fixture frame/);
});

test('rejects wrong stream and multiple frames on one line', () => {
  assert.throws(() => parseScopedRecords('', encoded), /invalid fixture frame/);
  assert.throws(() => parseScopedRecords(encoded + encoded, ''), /invalid fixture frame/);
  assert.throws(() => parseScopedRecords(JSON.stringify(row) + encoded, ''), /invalid fixture frame/);
  assert.throws(() => parseScopedRecords('{"\\u0065vent":"\\u006beto.fixture.graph"' + encoded, ''), /invalid fixture frame/);
});

test('rejects unframed observations including truncated escaped records', () => {
  for (const raw of [JSON.stringify(row), '{"\\u0065vent":"\\u006beto.fixture.graph"',
    '{"outer":{"event":"keto.fixture.graph"}}']) {
    assert.throws(() => parseScopedRecords(raw, ''), /unframed fixture observation/);
    assert.throws(() => parseScopedRecords('', raw), /unframed fixture observation/);
  }
});
