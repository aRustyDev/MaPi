import test from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { qualificationDigest as digest } from '../../workers/machine-held-app/load-qualification.mjs';
import { reviewKeeper } from './keeper-review.mjs';

const url = 'https://api.github.com/repos/aRustyDev/MaPi/issues/198';
const roles = ['app','hold','talos','talosControl','keto','tenant','outage'];
const names = ['machine-held-private','machine-hold-private','talos','talos-machine-held-control-private',
  'keto-machine-held-private','machine-tenant-held-private','machine-outage-private'];
const uuid = i => i.toString(16).padStart(8,'0') + '-0000-4000-8000-000000000000';
const time = n => '2026-12-01T00:00:0' + n + '.000Z';
const sha = data => digest(JSON.stringify(data));
function fixture() {
  const {privateKey,publicKey} = generateKeyPairSync('ed25519');
  const deployment = {
    accountId:'1'.repeat(32),projects:['proj_a','proj_b'],
    workers:roles.map((role,i) => ({role,name:'mapi-' + names[i] + '-staging',
      deploymentId:uuid(i+1),versionId:uuid(i+11),etag:'local',traffic:100})),
    namespaces:Object.fromEntries(['appOwner','appRegistry','githubPing','hold','keto','talos','outage']
      .map((role,i) => [role,String(i+1).repeat(32)])),
    bindingsSha256:sha('bindings'), scopeSha256:sha('scope'),
  };
  const historical = {issue:198,passed:true,evidenceSha256:sha('prior'),deployment:structuredClone(deployment)};
  historical.deployment.workers[0].versionId = uuid(99);
  const build = {revision:'1'.repeat(40),artifacts:sha('wasm'),policy:sha('policy')};
  const historicalRaw = JSON.stringify(historical) + '\n';
  const provenanceRaw = JSON.stringify({build,accountId:deployment.accountId,projects:deployment.projects,
    scopeSha256:deployment.scopeSha256,versions:Object.fromEntries(deployment.workers.map(w => [w.role,w.versionId]))});
  const raw = JSON.stringify({issue:198,passed:true,evidenceSha256:sha('current'),deployment,
    profile:'successor-v1',historicalQualificationSha256:digest(historicalRaw),provenanceSha256:digest(provenanceRaw)});
  const inputs = {raw,historicalRaw,provenanceRaw,ownerCommentId:2};
  const comments = [historicalRaw,raw].map((bytes,i) => ({
    id:i+1,issue_url:url,author_association:'OWNER',
    body:'Talos #198 ' + (i ? 'successor ' : '') + 'qualification SHA-256: ' + digest(bytes),
  }));
  const expected = {...build,operation:{startedAt:time(3),endedAt:time(6)},qualification:digest(raw),
    ownerCommentId:2,owners:[sha('owner-a'),sha('owner-b')]};
  const archive = new Map();
  const before = deployment.projects.map((project,i) => {
    let chain = sha([]);
    const entries = ['issue','rotate','revoke'].map((operation,j) => {
      const receipt = sha([project,j]);
      chain = sha([chain,project,j+1,operation,receipt]);
      return {project,id:j+1,operation,receipt};
    });
    archive.set(project,entries.map((entry,k) => ({entries:[entry],next:k===2 ? null : String(k+1)})));
    return {project,owner:expected.owners[i],boot:sha(['boot',i]),registry:sha('first'),
      route:sha(['route',i]),schema:sha('schema'),generation:1,alarm:null,auditHead:3,auditDigest:chain};
  });
  const reader = sha('independent-local-reader');
  const receipt = {reader,context:'talos-local-quiet-v1',scope:structuredClone(expected),before,
    after:before.map(row => ({...row,registry:sha('last')}))};
  const anchors = before.map(({registry,...owner}) => owner);
  const args = {trusted:{expected,anchors,keeperKey:publicKey,reader,writer:sha('writer'),
    grant:{role:'archive-read',scope:expected.qualification}},inputs,
    pre:{startedAt:time(1),endedAt:time(2),deployment:structuredClone(deployment)},
    post:{startedAt:time(7),endedAt:time(8),deployment:structuredClone(deployment)},
    fetchIssue:async path => {
      if (path === url) return Response.json({url,number:198,state:'closed',state_reason:'completed'});
      assert.equal(path,url + '/comments?per_page=100&page=1');
      return Response.json(comments);
    },
    getHistory:async path => {
      const w = deployment.workers.find(worker => path.includes('/'+worker.name+'/'));
      return {success:true,result:{deployments:path.includes('since=') ? [] : [
        {id:w.deploymentId,created_on:time(0),versions:[{version_id:w.versionId,percentage:100}]}]}};
    },
    readPage:async (project,cursor) => archive.get(project)?.[Number(cursor)],
  };
  function seal() {
    args.statement = JSON.stringify(receipt);
    args.signature = sign(null,Buffer.from(args.statement),privateKey);
  }
  seal();
  return {args,receipt,seal,comments,pages:archive.get('proj_b')};
}

test('keeper binds both exact quiet owner records, paginated audits and the successor pin offline',async () => {
  assert.deepEqual(await reviewKeeper(fixture().args),{reconstructed:true,owners:2,pages:6,hostedQualified:false});
});
for (const [reason,change] of Object.entries({
  'shared writer and reader': f => f.args.trusted.writer = f.args.trusted.reader,
  'unapproved signer role': f => f.args.trusted.grant.role = 'archive-write',
  'unrelated reader grant': f => f.args.trusted.grant.scope = sha('other'),
  'wrong keeper': f => f.args.trusted.keeperKey = generateKeyPairSync('ed25519').publicKey,
  'changed signed bytes': f => f.args.statement += ' ',
  'changed commitment': f => f.args.inputs.raw += '\n',
  'changed provenance': f => f.args.inputs.provenanceRaw += ' ',
  'wrong OWNER selector': f => f.args.inputs.ownerCommentId = 1,
  'non-OWNER': f => f.comments[1].author_association = 'MEMBER',
  'stale policy': f => f.args.trusted.expected.policy = sha('stale'),
  'changed build': f => f.args.trusted.expected.artifacts = sha('stale'),
  'expired window': f => f.args.trusted.expected.operation.startedAt = time(2),
  'serving drift': f => f.args.post.deployment.workers[3].versionId = uuid(89),
  'missing middle page': f => delete f.pages[1],
  'repeated cursor': f => f.pages[1].next = '1',
  'early end': f => f.pages[0].next = null,
  'cross-project page': f => f.pages[1].entries[0].project = 'proj_a',
  'inconsistent receipt': f => f.pages[0].entries[0].receipt = sha('different'),
  'extra audit effect': f => f.pages[2].entries.push(f.pages[1].entries[0]),
  'duplicate event': f => f.pages[1].entries[0].id = 1,
  'unknown capture field': f => f.pages[0].entries[0].body = 'sentinel',
})) test('keeper rejects ' + reason, async () => {
  const f = fixture(); change(f);
  await assert.rejects(reviewKeeper(f.args));
});
for (const field of ['registry','owner','route','generation','alarm','schema','boot','auditHead','auditDigest']) {
  test('even a signed observation cannot excuse changing ' + field, async () => {
    const f=fixture();
    const row=f.receipt.after[1];
    row[field] = ['alarm','generation','auditHead'].includes(field) ? 7 : sha('different');
    f.seal();
    await assert.rejects(reviewKeeper(f.args));
  });
}

for (const field of ['generation','route','schema','auditHead','owner','boot']) {
  test('reject consistently stale signed ' + field + ' across both boundaries',async () => {
    const f=fixture();
    for (const rows of [f.receipt.before,f.receipt.after]) {
      rows[0][field] = ['generation','auditHead'].includes(field) ? 8 : sha('stale');
    }
    f.seal();
    await assert.rejects(reviewKeeper(f.args));
  });
}

test('a withdrawn OWNER commitment after archive traversal fails closed',async () => {
  const f=fixture(), read=f.args.readPage;
  f.args.readPage=async (...args) => {
    f.comments[1].author_association='MEMBER';
    return read(...args);
  };
  await assert.rejects(reviewKeeper(f.args));
});

// Exercise the real scheduler with a virtual clock and an in-memory target.
// No real keys, HTTP calls, timed waits, claims of latency or operator grants.
import { run } from '../../../scripts/talos-load-runner.mjs';
test('W-006 dry schedule covers 180,000 slots and exactly 18 uses of each key position', async () => {
  const {args} = fixture();
  const qualified = JSON.parse(args.inputs.raw);
  const visits = [new Uint8Array(7000),new Uint8Array(3000)];
  let now = 0, next = 0, cleaned = false;
  const data = await run({
    target:'local',revision:args.trusted.expected.revision,
    preflight:async () => ({verified:true,qualified,live:args.pre.deployment}),
    prepare:async ({projectKeys}) => ({isolated:true,projectKeys}),
    verify:async ({project,keyIndex,sequence}) => {
      assert.equal(sequence,next++);
      assert.equal(project,sequence % 10 < 7 ? 0 : 1);
      assert.ok(keyIndex >= 0 && keyIndex < visits[project].length);
      visits[project][keyIndex]++;
      return {expected:'allow',decision:'allow',dispatches:1,mutations:0,successAudits:0};
    },
    cleanup:async () => { cleaned = true; },
  }, {}, {now:() => now,sleep:async ms => { now += ms; }});
  assert.ok(cleaned && data.passed);
  assert.equal(now,1800000);
  assert.equal(data.buckets.length,1800);
  assert.ok(data.buckets.every(b => b.scheduled === 100 && b.completed === 100));
  assert.equal(data.scheduled,180000);
  assert.equal(next,180000);
  assert.ok(visits.every(project => project.every(n => n === 18)));
});
