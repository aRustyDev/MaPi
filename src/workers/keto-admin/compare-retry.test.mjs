import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareRetry } from './compare-retry.mjs';

function log(patched) {
  const lines = ['phase1-owner.js','phase1-owner.wasm','evaluator-worker.js','reactor.wasm']
    .map((name,i) => name + ' ' + (i === 0 && patched ? 'a' : 'b').repeat(64));
  for (const host of ['a.keto-admin.invalid','127.0.0.1']) {
    lines.push('PASS four routes, six private RPC guards, evaluator denials and positive controls ' + host);
  }
  const base = Array.from({length:30},(_,i)=>({status:200,rows:i}));
  const retry = [
    {label:'contention first page',status:200,rows:2,members:['A','B'],decisions:2},
    {label:'contention old continuation',status:409,rows:0,wire:'mapi.admin_list_restart',decisions:2},
    {label:'contention revoked viewer',status:404,rows:0},
    {label:'contention exhausted',status:503,rows:0,attempts:3},
  ];
  const add = cases => lines.push(JSON.stringify({cases}));
  add(patched ? base.concat(retry.slice(0,3)) : base);
  add([{status:503,rows:0}]);
  if (patched) add(base.concat(retry));
  return lines.join('\n');
}

test('the comparison rejects unrelated package drift and missing host evidence', () => {
  const main = log(false), patched = log(true);
  assert.equal(compareRetry(main,patched).unchangedCursorCases,30);
  assert.throws(()=>compareRetry(main,patched.replace('reactor.wasm b','reactor.wasm a')));
  assert.throws(()=>compareRetry(main,patched.replace('127.0.0.1','missing')));
  assert.throws(()=>compareRetry(main,patched.replace('phase1-owner.js '+'a'.repeat(64),'phase1-owner.js '+'b'.repeat(64))));
});

test('denial, reauthorization and exhaustion are enforced independently', () => {
  const main = log(false), patched = log(true);
  for (const [from,to] of [
    ['"decisions":2','"decisions":1'], ['"attempts":3','"attempts":4'],
    ['"status":404,"rows":0','"status":404,"rows":1'],
    ['"status":409,"rows":0','"status":409,"rows":0,"members":["leak"]'],
    ['"status":503,"rows":0','"status":503,"rows":0,"next":true'],
  ]) assert.throws(()=>compareRetry(main,patched.replace(from,to)));
});

test('CLI failure never prints private input, assertion diffs or paths', t => {
  const dir = mkdtempSync(join(tmpdir(),'private-retry-'));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const base = join(dir,'base'), candidate = join(dir,'candidate');
  writeFileSync(base,log(false));
  const script = fileURLToPath(new URL('./compare-retry.mjs',import.meta.url));
  for (const data of [undefined, '{"cases":private-marker', log(true).replace('"A"','"private-marker"')]) {
    if (data !== undefined) writeFileSync(candidate,data);
    const result = spawnSync(process.execPath,[script,base,candidate],{encoding:'utf8'});
    assert.equal(result.status,1);
    assert.equal(result.stdout,'');
    assert.equal(result.stderr.trim(),'Retry comparison failed. Inspect the private inputs locally.');
  }
});
