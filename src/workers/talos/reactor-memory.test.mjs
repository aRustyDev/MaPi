import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { bootDiagnostics,callReactor,startReactor } from './reactor-memory.mjs';

test('startup diagnostics are bounded and stop collecting after startup',()=>{
 const diag=bootDiagnostics(6), enc=new TextEncoder();
 diag.write(enc.encode('abc'));diag.write(enc.encode('defghij'));assert.equal(diag.take(),'abcdef');
 for(let i=0;i<100;i++)diag.write(enc.encode('sensitive runtime output'));
 assert.equal(diag.take(),'');
});
function stub(result='{"ok":true}') {
 const memory=new ArrayBuffer(512), bytes=new TextEncoder().encode(result);new Uint8Array(memory,128,bytes.length).set(bytes);
 let releases=0;const reactor={mapi_alloc(){return 8;},mapi_release(){releases++;},invoke(){return (128n<<32n)|BigInt(bytes.length);}};
 return {reactor,memory:()=>memory,releases:()=>releases};
}
test('releases allocations after successful and invalid result calls',()=>{
 for(const [payload,valid] of [['{"ok":true}',true],['broken',false],['{"error":"fixed"}',false]]){
  const s=stub(payload);if(valid)assert.deepEqual(callReactor(s.reactor,s.memory,'invoke',{credential:'secret'}),{ok:true});
  else assert.throws(()=>callReactor(s.reactor,s.memory,'invoke',{credential:'secret'}));
  assert.equal(s.releases(),1);
 }
});
test('releases on allocation, copy, reactor failures and preserves the original error',()=>{
 for(const stage of ['alloc','copy','invoke']){
  const s=stub(), original=Error(stage);
  if(stage==='alloc')s.reactor.mapi_alloc=()=>{throw original;};
  if(stage==='copy')s.reactor.mapi_alloc=()=>10000;
  if(stage==='invoke')s.reactor.invoke=()=>{throw original;};
  assert.throws(()=>callReactor(s.reactor,s.memory,'invoke',{secret:'synthetic'}),stage==='copy'?RangeError:e=>e===original);
  assert.equal(s.releases(),1);
 }
 const s=stub(), original=Error('first');s.reactor.invoke=()=>{throw original;};s.reactor.mapi_release=()=>{throw Error('second');};
 assert.throws(()=>callReactor(s.reactor,s.memory,'invoke',{}),e=>e===original);
});


test('release failure never replaces a falsy thrown value',()=>{
 for(const original of [undefined,null,false,0,'']){
  const s=stub();s.reactor.invoke=()=>{throw original;};s.reactor.mapi_release=()=>{throw Error('release');};
  let caught=false, value='not-thrown';try{callReactor(s.reactor,s.memory,'invoke',{});}catch(error){caught=true;value=error;}
  assert.equal(caught,true);assert.equal(value,original);
 }
 const s=stub();s.reactor.mapi_release=()=>{throw Error('release');};
 assert.throws(()=>callReactor(s.reactor,s.memory,'invoke',{}),/release/);
});


test('failed initializer drops memory and reactor references and preserves the failure',()=>{
 const owner={reactor:undefined,memory:undefined}, diagnostic=bootDiagnostics(3), original=Error('trap'), messages=[];
 assert.throws(()=>startReactor(owner,()=>{owner.memory=()=>new ArrayBuffer(16);diagnostic.write(new TextEncoder().encode('abcdef'));throw original;},diagnostic,x=>messages.push(x)),error=>error===original);
 assert.equal(owner.memory,undefined);assert.equal(owner.reactor,undefined);assert.deepEqual(messages,['abc']);
 diagnostic.write(new TextEncoder().encode('later'));assert.equal(diagnostic.take(),'');
 const trapped={};const failed=bootDiagnostics();let caught=false;
 try{startReactor(trapped,()=>{trapped.memory=()=>{};throw undefined;},failed,()=>{throw Error('logging');});}catch(error){caught=true;assert.equal(error,undefined);}
 assert.equal(caught,true);assert.equal(trapped.memory,undefined);assert.equal(trapped.reactor,undefined);
});
