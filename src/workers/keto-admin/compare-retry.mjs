// Consume private local run logs, emitting only package hashes and bounded counts.
// In each tree capture verify-split-package, normal cursor and evaluator-outage
// stdout in that order. Append the exhaustion run only on the retry candidate.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { lstat, readFile, readdir } from 'node:fs/promises';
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
    ['contention first page',200,2,2,undefined],
    ['contention old continuation',409,0,2,undefined],
    ['contention revoked viewer',404,0,undefined,undefined],
    ['contention exhausted',503,0,undefined,3],
  ];
  for (const index of [0,2]) {
    const rows = candidate.suites[index];
    const checks = rows.filter(row => row.label?.startsWith('contention '));
    // Authorization decisions and the retry budget are different witnesses.
    // A matching number in the wrong counter cannot establish either one.
    assert.deepEqual(checks.map(row => [row.label,row.status,row.rows,row.decisions,row.attempts]),
      expected.slice(0, index === 0 ? 3 : 4));
    assert.deepEqual(checks[0].members,['A','B']);
    assert.equal(checks[1].wire,'mapi.admin_list_restart');
    assert.deepEqual(rows.filter(row => !row.label?.startsWith('contention ')),base.suites[0]);
  }
  assert.deepEqual(candidate.suites[1],base.suites[1]);
  return {scope:'local-only', baseline:base.packages, candidate:candidate.packages,
    unchangedCursorCases:base.suites[0].length, exhaustionLimit:3, outageRows:0};
}

// Supply the private dry-run roots and corresponding worktrees as a second
// witness. Do not treat matching log text alone as readback of package bytes.
export async function readback(expected, output, tree) {
  const components = [
    ['owner', 'phase1-owner.js', 'phase1-owner.wasm', 'src/workers/keto-admin/wrangler.split-staging.jsonc'],
    ['evaluator', 'evaluator-worker.js', 'reactor.wasm', 'src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc'],
  ];
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  const bindings = {};
  for (const [part, script, binary, config] of components) {
    const dir = join(output, part);
    assert.ok((await lstat(dir)).isDirectory());
    const modules = (await readdir(dir)).filter(name => !['README.md', script+'.map'].includes(name));
    const normalize = name => name.replace(/^[a-f0-9]{40}-/, '');
    assert.deepEqual(modules.map(normalize).sort(), [script, binary].sort());
    assert.ok(modules.includes(script));
    for (const name of modules) {
      const file = join(dir, name);
      assert.ok((await lstat(file)).isFile());
      assert.equal(sha(await readFile(file)), expected[normalize(name)]);
    }
    const path = join(tree, config);
    assert.ok((await lstat(path)).isFile());
    const bytes = await readFile(path);
    const worker = JSON.parse(bytes);
    assert.equal(worker.workers_dev, false);
    assert.equal(worker.preview_urls, false);
    assert.ok(!['route','routes','env'].some(k => Object.hasOwn(worker,k)));
    bindings[part] = sha(bytes);
  }
  return bindings;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // BASE_LOG RETRY_LOG [BASE_OUTPUT BASE_TREE RETRY_OUTPUT RETRY_TREE]
  try {
    assert.ok([4,8].includes(process.argv.length));
    const logs = await Promise.all(process.argv.slice(2,4).map(file=>readFile(file,'utf8')));
    const report = compareRetry(...logs);
    if (process.argv.length === 8) {
      const [baseDir, baseTree, patchDir, patchTree] = process.argv.slice(4);
      report.configDigests = await readback(report.baseline, baseDir, baseTree);
      assert.deepEqual(await readback(report.candidate, patchDir, patchTree), report.configDigests);
    }
    console.log(JSON.stringify(report,null,2));
  } catch {
    // Parser errors and assertion diffs can contain private input or paths.
    console.error('Retry comparison failed. Inspect the private inputs locally.');
    process.exitCode = 1;
  }
}

// The local candidate must match the previously verified package pair.
// Hash both private build inputs. Matching package output alone does not
// establish that the same frozen fixture was supplied to both builds.
// Read the PR head independently at comparison time. Identical patches
// can be attached to different revisions after a rebase or a metadata edit.
export function shortlist(report, pins, patch, baseInput, candidateInput, observedHead) {
  assert.match(observedHead, /^[a-f0-9]{40}$/);
  assert.equal(observedHead, pins.head, 'candidate revision changed');
  assert.match(pins.baselineInputSha256, /^[a-f0-9]{64}$/);
  for (const input of [baseInput, candidateInput]) {
    assert.ok(input instanceof Uint8Array && input.byteLength > 0);
    assert.equal(createHash('sha256').update(input).digest('hex'), pins.baselineInputSha256);
  }
  // The frozen decision must describe the same controls as the rebuilt pair.
  // Identical binaries alone cannot establish the tested retry policy.
  for (const key of ['scope','unchangedCursorCases','exhaustionLimit','outageRows']) {
    assert.equal(report[key], pins[key], 'frozen comparison controls changed');
  }
  assert.equal(report.scope, 'local-only');
  assert.equal(report.unchangedCursorCases, 30);
  assert.equal(report.exhaustionLimit, 3);
  assert.equal(report.outageRows, 0);
  for (const key of ['baseline', 'candidate', 'configDigests']) {
    const names = key === 'configDigests' ? ['evaluator','owner']
      : ['evaluator-worker.js','phase1-owner.js','phase1-owner.wasm','reactor.wasm'];
    assert.deepEqual(Object.keys(pins[key]).sort(), names);
    for (const hash of Object.values(pins[key])) assert.match(hash, /^[a-f0-9]{64}$/);
    assert.deepEqual(report[key], pins[key]);
  }
  // A matching pair of reports and pins can still describe a no-op or an
  // unrelated reactor change. Only the owner JavaScript may differ.
  const owner = 'phase1-owner.js';
  assert.notEqual(report.baseline[owner],report.candidate[owner]);
  assert.deepEqual({...report.baseline,[owner]:report.candidate[owner]},report.candidate);
  assert.ok(patch instanceof Uint8Array && patch.byteLength > 0);
  assert.equal(createHash('sha256').update(patch).digest('hex'), pins.patchSha256);
  return {candidate:pins.head, patchSha256:pins.patchSha256, baselineInputSha256:pins.baselineInputSha256,
    scope:'local-comparison',
    requiresIndependentReview:true, hostedQualified:false};
}

// Keep the restart check separate from package identity. These bounded
// summaries omit the private grant. The harness checks its identity in memory.
export function checkRestartEvidence(text) {
  const failure = () => { throw new Error('invalid local grant restart evidence'); };
  if (typeof text !== 'string' || text.length > 4096) failure();
  const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
  const cycles = [98, 99, 99, 100];
  if (lines.length !== cycles.length) failure();
  for (const [i, line] of lines.entries()) {
    // The producer uses canonical JSON.stringify output. Reject duplicate
    // keys and unexpected private fields without including input in errors.
    const expected = {
      ...(i === 2 ? { restart: 99, sameGrant: true } : {}),
      cycle: cycles[i], create: 201, revoke: 204, audit: { creates: 1, revokes: 1 }, fresh: 404,
    };
    if (line !== JSON.stringify(expected)) failure();
  }
  return { restart: 99, fresh: 404, auditedOnce: true, scope: 'local-only' };
}
