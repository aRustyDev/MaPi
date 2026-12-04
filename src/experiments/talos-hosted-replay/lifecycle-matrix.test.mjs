import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { lifecycleMatrix } from './lifecycle-matrix.mjs';
const ids=['11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222','33333333-3333-4333-8333-333333333333'];
test('concurrent lost rotation and lost revoke preserve terminal outcomes and cleanup',async()=>{
 let next=0,rotateCalls=0,retries=0;const keys=new Map(),events=[];
 const client={
  async issue(_p,_s,body){const id=ids[next++];keys.set(id,{secret:'secret-'+id,state:1});return {status:201,body:{issued_api_key:{key_id:id},secret:'secret-'+id}};},
  async verify(_p,secret){const entry=[...keys.values()].find(x=>x.secret===secret);return {decision:entry?.state===1?'allow':'deny'};},
  async loseRotation(_p,_s,id){rotateCalls++;if(rotateCalls===1){keys.get(id).state=2;keys.set(ids[2],{state:1});return {state:'dropped',status:201};}return {state:'unexpected-status',status:503};},
  async receipt(_p,_s,id){return {status:200,body:{predecessor:id,successor:ids[2]}};},
  async rotate(){return {status:++retries===1?503:409};},
  async loseRevoke(_p,_s,id){keys.get(id).state=2;return {state:'dropped',status:204};},
  async revoke(_p,_s,id){const key=keys.get(id);if(!key||key.state===2)return {status:409};key.state=2;return {status:204};},
  async detail(_p,id){return {status:keys.get(id).state};},
  async audit(_p,id){return id===ids[0]?{issue:1,rotate:1,revoke:0}:{issue:1,rotate:0,revoke:1};},
 };
 assert.deepEqual(await lifecycleMatrix(client,async x=>events.push(x)),{rotationRaces:1,lostRotations:1,lostRevokes:1,terminalRetries:2});
 assert.equal(keys.get(ids[2]).state,2);
 assert.equal(retries,2);
 assert.equal(events.filter(x=>x.event==='rotation-receipt').length,1);
 assert.ok(!JSON.stringify(events).includes('secret-'));
});
