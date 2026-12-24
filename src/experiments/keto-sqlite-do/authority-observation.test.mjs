import {test} from 'node:test';
import assert from 'node:assert/strict';
import {observeMutation} from './authority-observation.js';

test('bounded mutation observations preserve success, ambiguous failure and recovery',async()=>{
 const events=[],emit=e=>events.push(e), secret='private-sentinel';
 for (const status of [201,204,503,204,409,400]) {
  const response={status,body:secret};
  assert.equal(await observeMutation(true,()=>response,emit),response);
 }
 assert.deepEqual(events.map(e=>e.outcome),['acknowledged','acknowledged','unavailable','acknowledged','conflict','invalid']);
 assert.ok(events.every(e=>Number.isFinite(e.duration_ms)&&e.duration_ms>=0));
 assert.doesNotMatch(JSON.stringify(events),/private-sentinel/);
 const error=Error(secret);
 await assert.rejects(observeMutation(true,()=>{throw error;},emit), e=>e===error);
 assert.equal(events.at(-1).outcome,'unavailable');
 assert.equal((await observeMutation(true,()=>({status:204}),()=>{throw error;})).status,204);
 assert.equal((await observeMutation(true,()=>({status:204}),()=>Promise.reject(error))).status,204);
 await new Promise(resolve=>setImmediate(resolve));
 let called=false;await observeMutation(false,()=>({status:204}),()=>{called=true;});assert.equal(called,false);
});
