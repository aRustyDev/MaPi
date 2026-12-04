import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

// One disposable fixture project, one real authorized session. Secrets remain in memory.
export async function lifecycleMatrix(client, journal) {
  const project=0, session=0, pending=[], keys=new Set();
  let rotation;
  async function create(name) {
    const input={name,actor_id:'synthetic-replay-actor',scopes:['fixture:read'],request_id:randomUUID(),ttl:'3600s'};
    await journal({event:'issue-request',project,session,body:input});
    pending.push(input);
    const result=await client.issue(project,session,input);
    assert.equal(result.status,201); const keyId=result.body?.issued_api_key?.key_id, secret=result.body?.secret;
    assert.match(keyId,uuid); assert.equal(typeof secret,'string'); assert.ok(secret);
    keys.add(keyId); await journal({event:'issued',project,session,requestId:input.request_id,keyId});
    pending.splice(pending.indexOf(input),1); return {keyId,secret};
  }
  async function receipt(predecessor) {
    const result=await client.receipt(project,session,predecessor);
    assert.equal(result.status,200); assert.deepEqual(Object.keys(result.body).sort(),['predecessor','successor']);
    assert.equal(result.body.predecessor,predecessor); assert.match(result.body.successor,uuid);
    return result.body.successor;
  }
  let failure;
  try {
    const source=await create('hosted-rotate-fixture');
    assert.deepEqual(await client.verify(project,source.secret),{decision:'allow'});
    await journal({event:'rotate-pending',project,session,keyId:source.keyId});
    rotation=source.keyId;
    // Each competing response has its own one-shot proxy. Whichever commits
    // is therefore lost before headers; a pending loser may be unavailable.
    const settled=await Promise.allSettled([client.loseRotation(project,session,source.keyId),client.loseRotation(project,session,source.keyId)]);
    if(settled.some(r=>r.status==='rejected')) throw Error('Rotation transport failed');
    const results=settled.map(r=>r.value);
    assert.equal(results.filter(r=>r.state==='dropped'&&r.status===201).length,1);
    assert.ok(results.some(r=>r.state==='unexpected-status'&&[409,503].includes(r.status)));
    const successor=await receipt(source.keyId); keys.add(successor);
    await journal({event:'rotation-receipt',project,session,keyId:source.keyId,successor}); rotation=undefined;
    let retry=await client.rotate(project,session,source.keyId);
    if(retry.status===503) retry=await client.rotate(project,session,source.keyId);
    assert.equal(retry.status,409); assert.ok(!retry.body?.secret);
    assert.deepEqual(await client.verify(project,source.secret),{decision:'deny'});
    assert.deepEqual(await client.detail(project,source.keyId),{status:2});
    assert.deepEqual(await client.detail(project,successor),{status:1});
    assert.deepEqual(await client.audit(project,source.keyId),{issue:1,rotate:1,revoke:0});
    const revoke=await create('hosted-revoke-fixture');
    assert.deepEqual(await client.verify(project,revoke.secret),{decision:'allow'});
    await journal({event:'revoke-pending',project,session,keyId:revoke.keyId});
    const lost=await client.loseRevoke(project,session,revoke.keyId);
    assert.equal(lost.state,'dropped'); assert.equal(lost.status,204);
    assert.equal((await client.revoke(project,session,revoke.keyId)).status,409);
    assert.deepEqual(await client.detail(project,revoke.keyId),{status:2});
    assert.deepEqual(await client.verify(project,revoke.secret),{decision:'deny'});
    assert.deepEqual(await client.audit(project,revoke.keyId),{issue:1,rotate:0,revoke:1});
    keys.delete(revoke.keyId); await journal({event:'revoked',project,session,keyId:revoke.keyId});
  } catch(error) {failure=error;}
  finally {
    let incomplete=false;
    for(const input of [...pending]) try {
      const replay=await client.issue(project,session,input); const keyId=replay.body?.issued_api_key?.key_id;
      assert.equal(replay.status,201); assert.match(keyId,uuid); keys.add(keyId);
      await journal({event:'issued',project,session,requestId:input.request_id,keyId});
    } catch {incomplete=true;}
    if(rotation) try { const successor=await receipt(rotation);keys.add(successor);await journal({event:'rotation-receipt',project,session,keyId:rotation,successor}); } catch {incomplete=true;}
    for(const keyId of keys) try {assert.ok([204,409].includes((await client.revoke(project,session,keyId)).status));await journal({event:'revoked',project,session,keyId});}catch{incomplete=true;}
    if(incomplete) throw Error('Private fixture cleanup incomplete',{cause:failure});
    if(failure) throw failure;
  }
  return {rotationRaces:1,lostRotations:1,lostRevokes:1,terminalRetries:2};
}
