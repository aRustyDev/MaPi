import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

// Private test driver contract: callers must provide real session-authenticated
// operations and a single-use loopback response-loss adapter, never secrets in logs.
export async function issueMatrix(client, journal) {
  const requestId = randomUUID();
  const input = { name:'hosted-replay-fixture', actor_id:'synthetic-replay-actor', scopes:['fixture:read'], request_id:requestId, ttl:'3600s' };
  const pending = [];
  const issued = [];
  let failed;
  async function prepare(project, session, body) {
    await journal({event:'issue-request',project,session,body});
    const entry = {project,session,body}; pending.push(entry); return entry;
  }
  function validate(result) {
    assert.equal(result.status,201);
    const id = result.body?.issued_api_key?.key_id;
    assert.match(id, /^[a-f0-9-]{36}$/);
    assert.equal(typeof result.location,'string');
    return id;
  }
  async function remember(entry, result) {
    const id = validate(result);
    issued.push({project:entry.project,session:entry.session,keyId:id});
    await journal({event:'issued',project:entry.project,session:entry.session,requestId:entry.body.request_id,keyId:id});
    pending.splice(pending.indexOf(entry),1);
    return id;
  }
  try {
    const first = await prepare(0,0,input);
    const lost = await client.loseIssue(0,0,input);
    assert.equal(lost.state,'dropped'); assert.equal(lost.status,201);
    assert.equal(typeof lost.location,'string');
    const replay = await client.issue(0,0,input);
    const original = await remember(first,replay);
    assert.equal(replay.location,lost.location);
    assert.ok(!replay.body.secret);
    for (const result of [await client.issue(0,0,{...input,name:'changed'}), await client.issue(0,1,input)]) {
      assert.equal(result.status,409); assert.ok(!result.location); assert.ok(!JSON.stringify(result.body ?? {}).includes(original));
      assert.ok(!result.body?.secret);
    }
    const foreign = await prepare(1,2,input);
    const result = await client.issue(1,2,input);
    const other = await remember(foreign,result);
    assert.notEqual(other,original); assert.ok(result.body.secret);
  } catch (error) { failed = error; }
  finally {
    let cleanupFailed = false;
    for (const entry of pending) {
      try { await remember(entry,await client.issue(entry.project,entry.session,entry.body)); }
      catch { cleanupFailed = true; }
    }
    for (const item of issued) {
      try {
        assert.ok([204,409].includes((await client.revoke(item.project,item.session,item.keyId)).status));
        await journal({event:'revoked',...item});
      } catch { cleanupFailed = true; }
    }
    if (cleanupFailed) throw Error('Private fixture cleanup incomplete', {cause:failed});
    if (failed) throw failed;
  }
  return {projects:2,admins:3,issueReplay:1,conflicts:2,isolatedForeignIssue:1};
}
