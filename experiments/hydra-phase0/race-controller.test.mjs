import assert from 'node:assert/strict'; import {runFixedRace} from './race-controller.mjs';
const pin={caseDigest:'a'.repeat(64),bindingDigest:'b'.repeat(64),hydraVersion:'11111111-1111-1111-1111-111111111111',kratosVersion:'22222222-2222-2222-2222-222222222222'};
function fixture(){let step=0;const calls=[], deferred=Promise.withResolvers();return {calls,inspect:async()=>{calls.push('inspect');return {...pin};},arm:async()=>{calls.push('arm');return 'armed';},refresh:()=>{calls.push('refresh');return deferred.promise;},holdState:async()=>{calls.push('hold');return 'arrived';},revoke:async()=>{calls.push('revoke');return 'revoked';},observe:async()=>{calls.push('observe');return 'unauthenticated';},release:async()=>{calls.push('release');deferred.resolve({status:400,error:'invalid_grant',tokenFree:true});return 'released';},cleanupState:async()=>++step===1?'pending':'complete',control:async()=>{calls.push('control');return 'active';}};}
const opts={stepMs:100,totalMs:1000,intervalMs:10};
for(const field of Object.keys(pin)){const malformed=fixture();assert.deepEqual(await runFixedRace(malformed,{...pin,[field]:[pin[field]]},opts),{status:'unavailable'});assert.equal(malformed.calls.length,0);}const ok=fixture();assert.deepEqual(await runFixedRace(ok,pin,opts),{status:'ok'});assert.deepEqual(ok.calls,['inspect','inspect','arm','inspect','refresh','hold','inspect','revoke','observe','inspect','release','control','inspect']);
const wrong=fixture();wrong.inspect=async()=>({...pin,caseDigest:'c'.repeat(64)});assert.deepEqual(await runFixedRace(wrong,pin,opts),{status:'unavailable'});assert(!wrong.calls.includes('arm'));
const denied=fixture();denied.observe=async()=>{throw Error('synthetic-secret');};assert.deepEqual(await runFixedRace(denied,pin,opts),{status:'unavailable'});assert(!denied.calls.includes('release'));
const early=fixture();early.refresh=async()=>({status:400,error:'invalid_grant',tokenFree:true});assert.deepEqual(await runFixedRace(early,pin,opts),{status:'unavailable'});assert(!early.calls.includes('revoke') && !early.calls.includes('release'));
const changed=fixture(),entered=Promise.withResolvers(),resume=Promise.withResolvers();let current={...pin};changed.inspect=async()=>current;changed.observe=async()=>{entered.resolve();await resume.promise;return 'unauthenticated';};const held=runFixedRace(changed,pin,opts);await entered.promise;current={...current,hydraVersion:'33333333-3333-3333-3333-333333333333'};resume.resolve();assert.deepEqual(await held,{status:'unavailable'});assert(!changed.calls.includes('release'));
const mutable=fixture(), mutablePin={...pin};mutable.inspect=async()=>{mutablePin.caseDigest='c'.repeat(64);return mutablePin;};assert.deepEqual(await runFixedRace(mutable,mutablePin,opts),{status:'unavailable'});assert(!mutable.calls.includes('arm'));
const expired=fixture();let inspections=0;expired.inspect=async()=>{inspections++;await new Promise(r=>setTimeout(r,130));return pin;};assert.deepEqual(await runFixedRace(expired,pin,{stepMs:100,totalMs:100,intervalMs:10}),{status:'unavailable'});await new Promise(r=>setTimeout(r,40));assert.equal(inspections,1);assert(!expired.calls.includes('arm'));
// Give the finalizer plenty of budget to expose a duplicate inspection even
// when the first step times out well before the overall deadline.
const stalled = fixture();
const late = Promise.withResolvers();
stalled.inspect = () => {
  stalled.calls.push('inspect');
  return late.promise;
};
assert.deepEqual(await runFixedRace(stalled, pin, opts), { status: 'unavailable' });
late.resolve(pin);
await Promise.resolve();
assert.deepEqual(stalled.calls, ['inspect']);

// A run that actually armed the barrier still needs a final pin check.
assert.equal(denied.calls.at(-1), 'inspect');
assert.ok(denied.calls.includes('arm'));
console.log('PASS fixed race controller sequencing and fail-closed pins');
