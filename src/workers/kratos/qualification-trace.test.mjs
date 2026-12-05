import { test } from 'node:test'; import assert from 'node:assert/strict'; import { reduceLiveWorkerTail, reduceWorkerTrace } from './qualification-trace.mjs';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
const pin={script:'mapi-test',version:'11111111-1111-1111-1111-111111111111',startMs:1000,endMs:2000,expectedInvocations:2};
const row={ScriptName:pin.script,ScriptVersion:{id:pin.version,message:'synthetic-secret'},EventTimestampMs:1500,CPUTimeMs:5,WallTimeMs:20,Outcome:'ok',Event:{cookie:'synthetic-secret'},Logs:[{message:'synthetic-secret'}],Exceptions:[]};
test('reduces version-pinned documented fields without retaining raw data',()=>{const result=reduceWorkerTrace([row,{...row,Outcome:'exception',CPUTimeMs:8}],pin);assert.equal(result.cpuP95Ms,8);assert.equal(result.outcomes.exception,1);assert.equal(result.countMatchesExpected,true);assert.equal(result.coverageProven,false);assert(!JSON.stringify(result).includes('synthetic-secret'));});
test('rejects foreign versions, out-of-window and incomplete event fields',()=>{for(const bad of [{...row,ScriptVersion:{id:'22222222-2222-2222-2222-222222222222'}},{...row,EventTimestampMs:2000},{...row,CPUTimeMs:null},{...row,Outcome:'other'}])assert.throws(()=>reduceWorkerTrace([bad],pin));assert.equal(reduceWorkerTrace([row],pin).countMatchesExpected,false);});

const live = {
  scriptName: pin.script, scriptVersion: {id: pin.version}, eventTimestamp: 1500,
  outcome: 'ok', event: {request: {cookie: 'synthetic-secret'}},
};
test('retains live resource outcomes and transport overload without claiming coverage', () => {
  const result = reduceLiveWorkerTail([
    {...live, outcome:'exceededMemory', truncated: true},
    {...live, outcome:'exceededCpu'},
    {outcome:'ok', event:{type:'overload', message:'synthetic-secret'}},
    {outcome:'ok', event:{type:'overload-stop', message:'synthetic-secret'}},
  ], pin);
  assert.equal(result.observed, 2);
  assert.equal(result.outcomes.ok, 0);
  assert.equal(result.outcomes.exceededMemory, 1);
  assert.equal(result.outcomes.exceededCpu, 1);
  assert.deepEqual(result.transport, {overload:1, overloadStop:1, truncatedInvocations:1});
  assert.equal(result.countMatchesExpected, true);
  assert.equal(result.coverageProven, false);
  assert(!JSON.stringify(result).includes('synthetic-secret'));
});
test('rejects unattributed invocations, foreign versions and invalid control messages', () => {
  for (const event of [
    {...live, scriptVersion: undefined}, {...live, eventTimestamp: pin.endMs},
    {...live, truncated: 'false'},
    {...live, event:{type:'overload'}},
    {...live, scriptName:'other', event:{type:'overload',message:'synthetic-secret'}},
    {...live, eventTimestamp:pin.endMs, event:{type:'overload',message:'synthetic-secret'}},
  ]) assert.throws(() => reduceLiveWorkerTail([event], pin));
  assert.equal(reduceLiveWorkerTail([], pin).countMatchesExpected, false);
  assert.throws(() => reduceLiveWorkerTail([], {...pin, script:[pin.script]}));
  assert.throws(() => reduceLiveWorkerTail([], {...pin, version:[pin.version]}));
});
test('reduces live Tail input to a redacted CLI receipt and fails closed on broken input', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'mapi-worker-tail-'));
  try {
    const pinPath = join(directory, 'pin.json');
    await writeFile(pinPath, JSON.stringify(pin), { mode: 0o600 });
    const run = input => spawnSync(process.execPath, [
      fileURLToPath(new URL('./qualification-trace.mjs', import.meta.url)), pinPath,
    ], { input, encoding: 'utf8' });
    const input = [live, {event:{type:'overload', message:'synthetic-secret'}}];
    const result = run(input.map(event=>JSON.stringify(event)).join('\n'));
    assert.equal(result.status, 0);
    assert.equal(JSON.parse(result.stdout).transport.overload, 1);
    assert(!result.stdout.includes('synthetic-secret'));
    const invalid = run('[{"cookie":"synthetic-secret"');
    assert.equal(invalid.status, 1);
    assert.equal(invalid.stdout, '');
    assert(!invalid.stderr.includes('synthetic-secret'));
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
