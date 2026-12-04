import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAuditHistory } from './check-hydra-audit-history.mjs';

const input = { account: 'a'.repeat(32), token: 'synthetic-token', workers: ['app-staging', 'issuer-staging'], since: '2026-11-18', before: '2026-12-05' };
const page = (result, cursor) => new Response(JSON.stringify({ success: true, result, result_info: { count: result.length, cursor } }));
test('reads cursor pages and emits only redacted matching metadata', async () => {
  let n = 0;
  const result = await searchAuditHistory({ ...input, fetchPage: async (_, options) => {
    assert.equal(options.redirect, 'error');
    return ++n === 1 ? page([{ id: 'private-id', action: { time: '2026-12-01T00:00:00Z', type: 'create', result: 'success' }, raw: { uri: '/workers/scripts/issuer-staging', user_agent: 'private' }, actor: { email: 'private@example.com' } }], 'cursor-1') : page([], null);
  } });
  assert.equal(result.pages, 2); assert.equal(result.matches.length, 1);
  assert.equal(result.matches[0].worker, 'issuer-staging');
  assert.doesNotMatch(JSON.stringify(result), /private-id|private@example.com|synthetic-token|cursor-1/);
  assert.match(result.scope, /does not prove namespace identity/);
});
test('rejects repeated cursors, malformed pages and missing match fields', async () => {
  const entry = { id: 'x', action: { time: 't', type: 'create', result: 'success' }, raw: { uri: '/workers/scripts/issuer-staging' } };
  await assert.rejects(searchAuditHistory({ ...input, fetchPage: async () => page([entry], 'same') }), /cursor/);
  await assert.rejects(searchAuditHistory({ ...input, fetchPage: async () => new Response(JSON.stringify({ success: true, result: [], result_info: { count: 1 } })) }), /page/);
  await assert.rejects(searchAuditHistory({ ...input, fetchPage: async () => page([{ raw: entry.raw }]) }), /matching/);
  await assert.rejects(searchAuditHistory({ ...input, fetchPage: async () => page([], 0) }), /cursor/);
  await assert.rejects(searchAuditHistory({ ...input, fetchPage: async () => page([], 'same') }), /cursor/);
});

test('continues through an empty page with a cursor', async () => {
  const entry = { id: 'x', action: { time: 't', type: 'create', result: 'success' }, raw: { uri: '/workers/scripts/issuer-staging' } };
  let n = 0;
  const result = await searchAuditHistory({ ...input, fetchPage: async url => {
    if (++n === 1) return page([], 'after-empty');
    assert.equal(url.searchParams.get('cursor'), 'after-empty');
    return page([entry], null);
  } });
  assert.equal(result.pages, 2); assert.equal(result.entriesExamined, 1); assert.equal(result.matches.length, 1);
});
