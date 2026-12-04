import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { issueMatrix } from './issue-matrix.mjs';

test('lost issue replay, owner/body conflicts and foreign issue are retired', async () => {
  const records = [], rows = new Map(), revoked = [];
  const id = project => project ? '11111111-1111-4111-8111-111111111112' : '11111111-1111-4111-8111-111111111111';
  const issue = async (project, session, body) => {
    const prior = rows.get(project);
    if (prior && (prior.session !== session || prior.name !== body.name)) return {status:409};
    const key = id(project), location = '/keys/' + key;
    rows.set(project,{session,name:body.name});
    return {status:201,location,body:{issued_api_key:{key_id:key},...(prior ? {} : {secret:'synthetic'})}};
  };
  const client = { issue, async loseIssue(project,session,body) { const result=await issue(project,session,body); return {state:'dropped',status:201,location:result.location}; }, async revoke(project,session,keyId) {revoked.push({project,session,keyId});return {status:204};} };
  assert.deepEqual(await issueMatrix(client,async row => records.push(row)),{projects:2,admins:3,issueReplay:1,conflicts:2,isolatedForeignIssue:1});
  assert.deepEqual(revoked.map(row => row.project),[0,1]);
  assert.equal(records.filter(row => row.event === 'issue-request').length,2);
  assert.ok(!JSON.stringify(records).includes('synthetic-secret'));
});

test('failed issue resolves same request before cleanup', async () => {
  let revoked=false, request;
  const client={async loseIssue(_p,_s,body){request=body;throw Error('transport');}, async issue(_p,_s,body){assert.deepEqual(body,request);return {status:201,location:'/key/id',body:{issued_api_key:{key_id:'11111111-1111-4111-8111-111111111111'}}};}, async revoke(){revoked=true;return {status:204};}};
  await assert.rejects(issueMatrix(client,async()=>{}),/transport/);
  assert.equal(revoked,true);
});
