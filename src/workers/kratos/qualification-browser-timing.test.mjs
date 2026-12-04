import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createBrowserTimingReducer} from './qualification-browser-timing.mjs';
const pin={script:'mapi-test-browser',version:'11111111-1111-1111-1111-111111111111',startMs:1000,endMs:2000};
const sample=(boundary,count=0,extra={})=>({event:'mapi.kratos.timing.v1',boundary,supported:1,observed:count,count,failed:0,rejected:0,duration_ms:count?2:0,...extra});
const event=rows=>({scriptName:pin.script,scriptVersion:{id:pin.version},eventTimestamp:1200,truncated:false,event:{cookie:'SECRET_INPUT'},logs:rows.map(row=>({message:[JSON.stringify(row)]}))});
const group=(proof,stock,fence=sample(14,1))=>[sample(13,1),fence,proof,stock];
test('reduces only numeric fixed boundaries without retaining raw logs',()=>{
 const reducer=createBrowserTimingReducer(pin);
 reducer.push(event(group(sample(15,1),sample(16))));
 reducer.push(event(group(sample(15,1),sample(16,1))));
 reducer.push(event(group(sample(15,1,{rejected:1}),sample(16),sample(14))));
 reducer.push(event(group(sample(15,1,{failed:1}),sample(16),sample(14))));
 reducer.push(event(group(sample(15,1),sample(16,1,{failed:1}),sample(14))));
 reducer.push(event([sample(13),sample(14),sample(15),sample(16)]));
 reducer.push(event([sample(13,1),sample(14,1)]));
 reducer.push({...event([]),logs:[{message:['SECRET_LOG']} ]});
 const out=reducer.result();assert.deepEqual([out.events,out.proofEvents,out.proofOnly,out.fallback,out.denied,out.unavailable,out.stockOnlyEvents,out.noTimingEvents],[8,6,1,2,1,1,1,1]);
 assert.equal(out.proofUnobserved,1);assert.equal(out.boundaries[15].count,5);
 assert.deepEqual(out.boundaries[16],{count:2,failed:1,rejected:0,durationMs:4});assert.equal(out.coverageProven,false);assert(!JSON.stringify(out).includes('SECRET'));
 out.boundaries[16].count=999;assert.equal(reducer.result().boundaries[16].count,2);
});
test('rejects coercible mutable script and version pins',()=>{
 for(const field of ['script','version']) {
  let value=pin[field];const mutable={toString(){return value;}};
  assert.throws(()=>createBrowserTimingReducer({...pin,[field]:mutable}),/Invalid browser timing observation/);
  value='foreign';
 }
});
test('rejects foreign or malformed events and impossible numeric combinations',()=>{
 const valid=event(group(sample(15,1),sample(16)));
 for(const bad of [{...valid,scriptName:'foreign'},{...valid,scriptVersion:{id:'22222222-2222-2222-2222-222222222222'}},{...valid,eventTimestamp:2000},{...valid,truncated:true},{...valid,logs:null},event([sample(13,1),sample(14),sample(15,1)]),event(group(sample(15,1,{extra:'SECRET'}),sample(16))),event(group(sample(15,1,{duration_ms:NaN}),sample(16))),event(group(sample(15,1,{rejected:1}),sample(16,1),sample(14))),event(group(sample(15,1),sample(16),sample(14))),event(group(sample(15,1),sample(16),sample(14,1,{observed:0})))]) {
   const reducer=createBrowserTimingReducer(pin);assert.throws(()=>reducer.push(bad),/Invalid browser timing observation/);assert.throws(()=>reducer.result());
 }
});
test('rejects unknown timing boundaries and malformed timing JSON',()=>{
 const reducer=createBrowserTimingReducer(pin);assert.throws(()=>reducer.push(event([sample(17,1)])));assert.throws(()=>reducer.result());const second=createBrowserTimingReducer(pin);assert.throws(()=>second.push({...event([]),logs:[{message:['{"event":"mapi.kratos.timing.v1"']}]}));assert.throws(()=>second.result());
});
test('no proof observations are not usable evidence',()=>{const reducer=createBrowserTimingReducer(pin);reducer.push(event([]));reducer.push(event([sample(13),sample(14),sample(15),sample(16)]));assert.throws(()=>reducer.result());});
test('private line collector emits only aggregate output and fails closed',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'mapi-browser-tail-')),file=join(dir,'pin.json');
 try {
  await writeFile(file,JSON.stringify(pin),{mode:0o600});
  const input=JSON.stringify(event(group(sample(15,1),sample(16))))+'\n';
  const call=data=>spawnSync(process.execPath,['src/workers/kratos/qualification-browser-timing-cli.mjs',file],{input:data,encoding:'utf8'});
  const good=call(input);assert.equal(good.status,0);assert.equal(JSON.parse(good.stdout).proofOnly,1);assert(!good.stdout.includes('SECRET'));assert.equal(good.stderr,'');
  const bad=call(input+'not-json-SECRET\n');assert.equal(bad.status,1);assert.equal(bad.stdout,'');assert(!bad.stderr.includes('SECRET'));
 } finally {await rm(dir,{recursive:true,force:true});}
});
