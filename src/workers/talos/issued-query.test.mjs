import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execute } from '../../../worker/sql.js';
import { executeIssuedQuery, issuedQuery } from './issued-query.mjs';

const input = () => ({ statement: issuedQuery, query: true, args: [{ kind: '', value: 'synthetic-network' }, { kind: '', value: 'synthetic-key' }] });
function storage() {
  const calls = [];
  const names = Array.from({ length: 20 }, (_, i) => `column_${i}`);
  return { calls, sql: { exec: (statement, ...args) => {
    calls.push({ statement, args });
    return { columnNames: names, raw: () => ({ toArray: () => [], *[Symbol.iterator]() {} }) };
  } } };
}

test('pinned query uses the identical two precomputed SQL statements', () => {
  const fast = storage(), generic = storage();
  assert.deepEqual(executeIssuedQuery(fast, input()), execute(generic, input()));
  assert.deepEqual(fast.calls, generic.calls);
  assert.equal(fast.calls.length, 2);
});

test('all other query shapes and argument types use the generic path', () => {
  const db = storage();
  const mismatches = [
    { ...input(), query: false }, { ...input(), statement: issuedQuery.trim() },
    { ...input(), args: [] }, { ...input(), args: [...input().args, input().args[0]] },
    { ...input(), args: [{ kind: 'int', value: '1' }, input().args[1]] },
    { ...input(), args: [{ kind: '', value: 1 }, input().args[1]] },
  ];
  for (const query of mismatches) assert.equal(executeIssuedQuery(db, query), null);
  assert.equal(db.calls.length, 0);
});
