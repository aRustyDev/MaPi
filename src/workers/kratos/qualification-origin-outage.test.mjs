import test from 'node:test';
import assert from 'node:assert/strict';
import {createOriginUnavailable,createDisposablePostgresController,validateOutagePin} from './qualification-origin-outage.mjs';
const run='a'.repeat(24),id='b'.repeat(64),uuid='11111111-1111-1111-1111-111111111111';
const pin={confirmation:'disposable-kratos-origin-outage-227',run,containerId:id,containerName:'mapi-outage-'+run,dockerSocket:'/tmp/docker.sock',port:15432,hostname:`db-${run}.outage.invalid`,tunnel:uuid,vpcService:uuid,ca:uuid,hyperdrive:'c'.repeat(32),neighborHyperdrive:'d'.repeat(32),engineVersionDigest:'e'.repeat(64),neighborVersionDigest:'f'.repeat(64)};
function setup() {
  const calls=[],state={down:false,issued:false,changed:false,verify:true};
  const controller={async stop(dispatch){dispatch();calls.push('stop');state.down=true;},async restore(){calls.push('restore');state.down=false;}};
  const verifyPin=async()=>{calls.push('verify');return state.verify;};
  const session=async lane=>{calls.push('session'+lane);return {status:lane===0&&state.down?'unavailable':'active'};};
  const password=async()=>{calls.push('password');return {status:'unavailable',sessionIssued:state.issued};};
  const preparePassword=async()=>{calls.push('prepare');return {};};
  const sessionCount=async()=>{calls.push('count');return state.changed?2:1;};
  const waitReady=async()=>{calls.push('ready');};
  const probe=createOriginUnavailable({pin,controller,verifyPin,session,password,preparePassword,sessionCount,waitReady});
  return {probe,calls,state,controller,session,password,verifyPin,preparePassword,sessionCount,waitReady};
}
test('checks typed denial, no mint, isolated neighbor and same-origin recovery',async()=>{
  const {probe,calls}=setup();assert.deepEqual(await probe(),{session:'unavailable',password:'unavailable',sessionIssued:false,neighborActive:true,restored:true});
  assert.deepEqual(calls,['verify','session0','session1','prepare','count','stop','session0','password','session1','restore','ready','verify','session0','session1','count']);
});
test('wrong pin prevents stop and uncertainty restores without success',async()=>{
  const x=setup();x.state.verify=false;await assert.rejects(x.probe());assert(!x.calls.includes('stop'));
  const y=setup();y.state.issued=true;await assert.rejects(y.probe());assert(y.calls.includes('restore'));
  const z=setup();z.state.changed=true;let n=0;const probe=createOriginUnavailable({...z,pin,sessionCount:async()=>++n===1?1:2});await assert.rejects(probe());assert(z.calls.includes('restore'));
});
test('abort during stop restores using a fresh signal',async()=>{
  const x=setup(),abort=new AbortController();x.controller.stop=async dispatch=>{dispatch();abort.abort();throw Error('uncertain stop');};
  const probe=createOriginUnavailable({...x,pin,waitReady:async(_pin,signal)=>{assert.equal(signal.aborted,false);x.calls.push('ready');}});
  await assert.rejects(probe(undefined,abort.signal));assert(x.calls.includes('restore'));assert(x.calls.includes('ready'));
});
test('a rejected stop preflight never triggers restoration',async()=>{
  const x=setup();x.controller.stop=async()=>{x.calls.push('preflight');throw Error('already stopped');};
  await assert.rejects(createOriginUnavailable({...x,pin})());assert(x.calls.includes('preflight'));assert(!x.calls.includes('restore'));
});
test('controller requires exact immutable identity, label and loopback port',async()=>{
  const item={Id:id,Name:'/mapi-outage-'+run,Config:{Image:'postgres:17-alpine',Labels:{'mapi.fixture':'origin-outage-227','mapi.run':run}},HostConfig:{NetworkMode:'bridge',PortBindings:{'5432/tcp':[{HostIp:'127.0.0.1',HostPort:'15432'}]}},State:{Running:true}};
  const calls=[];const docker=async(_cmd,args)=>{calls.push(args);const action=args[2];if(action==='inspect')return {stdout:JSON.stringify([item])};item.State.Running=action==='start';return {stdout:''};};
  const controller=createDisposablePostgresController(pin,{docker});await controller.stop(()=>{});await controller.restore();
  assert.deepEqual(calls.map(x=>x[2]),['inspect','stop','inspect','inspect','inspect','start','inspect']);
  item.HostConfig.PortBindings['5432/tcp'][0].HostIp='0.0.0.0';await assert.rejects(controller.stop(()=>{}));assert.equal(item.State.Running,true);
  item.HostConfig.PortBindings['5432/tcp'][0].HostIp='127.0.0.1';item.State.Running=false;
  let dispatched=false;await assert.rejects(controller.stop(()=>{dispatched=true;}));assert.equal(dispatched,false);
  item.Id='9'.repeat(64);const before=calls.length;await assert.rejects(controller.restore());assert(!calls.slice(before).some(args=>args[2]==='start'));
  for(const change of [{neighborHyperdrive:pin.hyperdrive},{dockerSocket:'tcp://remote'},{containerName:'other'},{hostname:'shared.invalid'}])assert.throws(()=>validateOutagePin({...pin,...change}));
});
