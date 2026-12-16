// Consume private local run logs, emitting only package hashes and bounded counts.
// In each tree capture verify-split-package, normal cursor and evaluator-outage
// stdout in that order. Append the exhaustion run only on the retry candidate.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

function input(text, candidate) {
  const lines = text.split(/\r?\n/);
  const packages = {};
  for (const name of ['phase1-owner.js','phase1-owner.wasm','evaluator-worker.js','reactor.wasm']) {
    const matches = lines.filter(line => line.split(' ')[0].replace(/^[a-f0-9]{40}-/, '') === name);
    assert.equal(matches.length, 1, 'missing or duplicate module ' + name);
    const digest = matches[0].split(' ')[1];
    assert.match(digest, /^[a-f0-9]{64}$/);
    packages[name] = digest;
  }
  for (const host of ['a.keto-admin.invalid', '127.0.0.1']) {
    assert.equal(lines.filter(line => line ===
      'PASS four routes, six private RPC guards, evaluator denials and positive controls ' + host).length, 1);
  }
  const suites = lines.filter(line => line.startsWith('{"cases":')).map(line => JSON.parse(line).cases);
  assert.deepEqual(suites.map(rows => rows.length), candidate ? [33,1,34] : [30,1]);
  assert.equal(suites[1][0].status,503);
  for (const row of suites.flat()) {
    if (row.status >= 400) {
      assert.equal(row.rows,0,'denied result returned rows');
      if (row.members !== undefined) assert.deepEqual(row.members,[]);
      assert.ok(!row.next);
    }
  }
  return { packages, suites };
}

export function compareRetry(main, patched) {
  const base = input(main,false);
  const candidate = input(patched,true);
  const owner = 'phase1-owner.js';
  assert.notEqual(base.packages[owner],candidate.packages[owner]);
  assert.deepEqual({...base.packages,[owner]:candidate.packages[owner]},candidate.packages);
  const expected = [
    ['contention first page',200,2,2],
    ['contention old continuation',409,0,2],
    ['contention revoked viewer',404,0,undefined],
    ['contention exhausted',503,0,3],
  ];
  for (const index of [0,2]) {
    const rows = candidate.suites[index];
    const checks = rows.filter(row => row.label?.startsWith('contention '));
    assert.deepEqual(checks.map(row => [row.label,row.status,row.rows,row.decisions ?? row.attempts]),
      expected.slice(0, index === 0 ? 3 : 4));
    assert.deepEqual(checks[0].members,['A','B']);
    assert.equal(checks[1].wire,'mapi.admin_list_restart');
    assert.deepEqual(rows.filter(row => !row.label?.startsWith('contention ')),base.suites[0]);
  }
  assert.deepEqual(candidate.suites[1],base.suites[1]);
  return {scope:'local-only', baseline:base.packages, candidate:candidate.packages,
    unchangedCursorCases:base.suites[0].length, exhaustionLimit:3, outageRows:0};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length,4,'Supply baseline and retry logs');
  try {
    const logs = await Promise.all(process.argv.slice(2).map(file=>readFile(file,'utf8')));
    console.log(JSON.stringify(compareRetry(...logs),null,2));
  } catch {
    // Parser errors and assertion diffs can contain private input or paths.
    console.error('Retry comparison failed. Inspect the private inputs locally.');
    process.exitCode = 1;
  }
}
