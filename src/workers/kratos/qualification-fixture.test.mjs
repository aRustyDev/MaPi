import test from 'node:test';
import assert from 'node:assert/strict';
import {createCapacitySeedLane,createQualificationFixture} from './qualification-fixture.mjs';

const proof={counts:[4,4],isolationVerified:true,stockArgon2:{algorithm:'argon2id'},observedArgon2:{algorithm:'argon2id'}};
function setup() {
  const calls=[],state={close:{contextsClosed:true,cleanupComplete:true}};
  const lanes=[0,1].map(i=>({async seed(){calls.push('seed'+i);return {count:4};},async cleanup(){calls.push('clean'+i);return {count:0};}}));
  const traffic={close:async()=>{calls.push('close');return state.close;}};
  for(const name of ['warm','session','password','browser','management'])traffic[name]=async(input,signal)=>{calls.push(name);return {input,signal};};
  const inspect=async({phase})=>{calls.push(phase);return phase==='prepared'?proof:{verified:true};};
  const fixture=createQualificationFixture({lanes,trafficOptions:{marker:1},inspect,observe:async()=>({pin:true}),metrics:async()=>({}),originUnavailable:async()=>({}),characterize:async()=>({}),trafficFactory:async options=>{assert.deepEqual(options,{marker:1});calls.push('traffic');return traffic;}});
  return {fixture,calls,state,lanes};
}

test('orders preparation, traffic closure and independently repeated cleanup',async()=>{
  const {fixture,calls}=setup();const signal=new AbortController().signal;
  assert.deepEqual(await fixture.observe(),{pin:true});assert.deepEqual(await fixture.prepare({identitiesPerProject:4},signal),proof);
  assert.deepEqual(await fixture.session({project:0},signal),{input:{project:0},signal});
  assert.deepEqual(await fixture.cleanup(),{verified:true});assert.deepEqual(await fixture.cleanup(),{verified:true});
  assert.deepEqual(calls,['seed0','seed1','prepared','traffic','session','close','clean0','clean1','cleaned','close','clean0','clean1','cleaned']);
  await assert.rejects(fixture.session({project:0},signal));
});
test('cleans both lanes after partial preparation and redacts adapter errors',async()=>{
  const {fixture,calls,lanes}=setup();lanes[1].seed=async()=>{calls.push('seed1');throw Error('SECRET');};
  await assert.rejects(fixture.prepare({identitiesPerProject:4}),error=>!error.message.includes('SECRET'));
  assert.deepEqual(await fixture.cleanup(),{verified:true});assert.deepEqual(calls,['seed0','seed1','clean0','clean1','cleaned']);
});
test('closes traffic before cleanup and fails closed on uncertain closure or incomplete logout',async()=>{
  const {fixture,calls,state}=setup();await fixture.prepare({identitiesPerProject:4});state.close={contextsClosed:false,cleanupComplete:false};
  assert.deepEqual(await fixture.cleanup(),{verified:false});assert(!calls.includes('clean0'));
  state.close={contextsClosed:true,cleanupComplete:false};assert.deepEqual(await fixture.cleanup(),{verified:false});assert(calls.includes('clean1'));
});
test('cleanup waits for an in-flight partial seed and prevents next lane',async()=>{
  const {fixture,calls,lanes}=setup();let release,entered;const ready=new Promise(r=>entered=r);
  lanes[0].seed=async()=>{calls.push('seed0');entered();await new Promise(r=>release=r);return {count:4};};
  const preparing=fixture.prepare({identitiesPerProject:4});await ready;const cleaning=fixture.cleanup();release();
  await assert.rejects(preparing);assert.deepEqual(await cleaning,{verified:true});assert.deepEqual(calls,['seed0','clean0','clean1','cleaned']);
});
test('abort and inspection failure stop provisioning and cleanup signal is independent',async()=>{
  const {fixture,calls}=setup();const controller=new AbortController();controller.abort();
  await assert.rejects(fixture.prepare({identitiesPerProject:4},controller.signal));assert.deepEqual(await fixture.cleanup(undefined,new AbortController().signal),{verified:true});assert.deepEqual(calls,['clean0','clean1','cleaned']);
});
test('refuses a manifest count mismatch before touching the database',()=>{
  const lane=createCapacitySeedLane({db:{},admin:{},manifest:{count:10000},journal:{afterLock(){},beforeDispatch(){},afterDispatch(){}}});
  assert.throws(()=>lane.seed({identitiesPerProject:4}),/Private qualification fixture failed/);
});
