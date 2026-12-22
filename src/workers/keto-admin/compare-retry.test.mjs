import assert from 'node:assert/strict';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, symlinkSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareRetry, readback, shortlist, checkRestartEvidence } from './compare-retry.mjs';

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

test('retry attempts cannot substitute for authorization decisions or mask exhaustion', () => {
  const main = log(false), patched = log(true);
  for (const [from,to] of [
    ['"decisions":2','"attempts":2'],
    ['"attempts":3','"decisions":3'],
    ['"attempts":3','"decisions":3,"attempts":4'],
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

test('readback requires original module bytes, one binary and ordinary files', async t => {
  const root = mkdtempSync(join(tmpdir(),'retry-readback-'));
  t.after(() => rmSync(root,{recursive:true,force:true}));
  const tree = fileURLToPath(new URL('../../../',import.meta.url));
  const expected = {};
  for (const [part, js, wasm] of [['owner','phase1-owner.js','phase1-owner.wasm'],
    ['evaluator','evaluator-worker.js','reactor.wasm']]) {
    mkdirSync(join(root,part));
    for (const name of [js,wasm]) {
      const file = name === js ? js : 'a'.repeat(40)+'-'+wasm;
      writeFileSync(join(root,part,file),name);
      expected[name] = createHash('sha256').update(name).digest('hex');
    }
  }
  const verify = () => readback(expected,root,tree);
  assert.deepEqual(Object.keys(await verify()),['owner','evaluator']);
  const config = 'src/workers/keto-admin/wrangler.split-staging.jsonc';
  mkdirSync(join(root,'src/workers/keto-admin'),{recursive:true});
  symlinkSync(join(tree,config),join(root,config));
  await assert.rejects(() => readback(expected,root,root),{code:'ERR_ASSERTION'});
  const entry = join(root,'owner','phase1-owner.js');
  writeFileSync(entry,'drift');
  await assert.rejects(verify);
  writeFileSync(entry,'phase1-owner.js');
  const extra = join(root,'evaluator','reactor.wasm');
  writeFileSync(extra,'reactor.wasm');
  await assert.rejects(verify);
  rmSync(extra);
  const target = join(root,'copy');
  writeFileSync(target,'phase1-owner.js');
  rmSync(entry);
  symlinkSync(target,entry);
  await assert.rejects(verify);
});

test('candidate selection requires the reviewed patch, packages and binding pins', () => {
  const report = compareRetry(log(false),log(true));
  const patch = Buffer.from('local delta');
  const input = Buffer.from('frozen baseline');
  const head = '1'.repeat(40);
  const pins = {...structuredClone(report), head,
    baselineInputSha256:createHash('sha256').update(input).digest('hex'),
    patchSha256:createHash('sha256').update(patch).digest('hex'),
    configDigests:{owner:'3'.repeat(64),evaluator:'4'.repeat(64)}};
  assert.throws(() => shortlist(report,pins,patch,input,input,head));
  report.configDigests = structuredClone(pins.configDigests);
  for (const other of [undefined, '1'.repeat(39), '2'.repeat(40)]) {
    assert.throws(() => shortlist(report,pins,patch,input,input,other));
  }
  for (const key of ['baseline','candidate','configDigests']) {
    const mislabeled = structuredClone(pins);
    const [name] = Object.keys(mislabeled[key]);
    mislabeled[key].unknown = mislabeled[key][name];
    delete mislabeled[key][name];
    assert.throws(() => shortlist(mislabeled,mislabeled,patch,input,input,head));
  }
  // Model a bad comparison and its matching pin set, independent of the
  // log parser. A valid head and matching digests are insufficient here.
  for (const name of Object.keys(report.candidate)) {
    const bad = structuredClone(pins);
    bad.candidate[name] = name === 'phase1-owner.js' ? bad.baseline[name] : 'c'.repeat(64);
    assert.throws(() => shortlist(bad,bad,patch,input,input,head));
  }
  const empty = Buffer.alloc(0);
  const emptyPins = {...pins,patchSha256:createHash('sha256').update(empty).digest('hex')};
  assert.throws(() => shortlist(report,emptyPins,empty,input,input,head));
  for (const [name, value] of Object.entries({
    scope:'hosted',unchangedCursorCases:29,exhaustionLimit:4,outageRows:1,
  })) {
    for (const changed of [value, undefined]) {
      assert.throws(() => shortlist(report,{...pins,[name]:changed},patch,input,input,head),
        /frozen comparison controls changed/);
    }
  }
  const selected = shortlist(report,pins,patch,input,Buffer.from(input),head);
  assert.equal(selected.baselineInputSha256,pins.baselineInputSha256);
  for (const invalid of [undefined,Buffer.alloc(0),Buffer.from('drift')]) {
    assert.throws(() => shortlist(report,pins,patch,input,invalid,head));
    assert.throws(() => shortlist(report,pins,patch,invalid,input,head));
  }
  assert.throws(() => shortlist(report,{...pins,baselineInputSha256:undefined},patch,input,input,head));
  assert.equal(selected.candidate,pins.head);
  assert.equal(selected.hostedQualified,false);
  assert.equal(selected.requiresIndependentReview,true);
  assert.throws(() => shortlist(report,pins,'different patch',input,input,head));
  for (const key of ['configDigests','candidate','baseline']) {
    const changed = structuredClone(report);
    changed[key][Object.keys(changed[key])[0]] = '0'.repeat(64);
    assert.throws(() => shortlist(changed,pins,patch,input,input,head));
  }
});

test('restart proof requires both sides of cycle 99 and a fresh denial without exposing raw rows', () => {
  const row = cycle => ({ cycle, create:201, revoke:204, audit:{creates:1, revokes:1}, fresh:404 });
  const lines = [row(98),row(99),{restart:99, sameGrant:true,...row(99)},row(100)].map(r => JSON.stringify(r));
  assert.equal(checkRestartEvidence(lines.join('\n') + '\n').fresh,404);
  const valid = lines.join('\n');
  for (const bad of [lines.slice(1).join('\n'), lines.toReversed().join('\n'), valid+'\n'+lines[3],
    valid.replace('true','false'), valid.replace('"revokes":1','"revokes":2'),
    valid.replace('404','200'), valid.replace('404','200,"fresh":404'),
    valid.replace('404','404,"id":"private"')]) {
    assert.throws(() => checkRestartEvidence(bad), error => error.message === 'invalid local grant restart evidence');
  }
});
