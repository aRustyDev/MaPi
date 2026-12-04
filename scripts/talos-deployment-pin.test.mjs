import {test} from 'node:test';
import assert from 'node:assert/strict';
import {verifyDeploymentPin} from './talos-deployment-pin.mjs';
import {buildAnalyticsQueries, partitionInvocationMetrics} from './talos-hosted-analytics.mjs';
const names=['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
const roles=['app','hold','talos','talosControl','keto','tenant','outage'];
const version='00000000-0000-4000-8000-000000000000';
const deployment={accountId:'a'.repeat(32),projects:['proj_a','proj_b'],workers:roles.map((role,i)=>({role,name:names[i],deploymentId:version,versionId:version,etag:'b'.repeat(64),traffic:100})),namespaces:{appOwner:'1'.repeat(32),appRegistry:'2'.repeat(32),githubPing:'6'.repeat(32),hold:'3'.repeat(32),keto:'4'.repeat(32),talos:'5'.repeat(32),outage:'7'.repeat(32)},bindingsSha256:'c'.repeat(64),scopeSha256:'d'.repeat(64)};
const qualified={issue:198,passed:true,evidenceSha256:'e'.repeat(64),deployment};
test('only exact complete deployment matches accepted qualification pin',()=>{
 assert.equal(verifyDeploymentPin(qualified,structuredClone(deployment)),true);
 for(const change of [x=>x.workers[0].versionId='10000000-0000-4000-8000-000000000000',x=>x.workers[1].traffic=50,x=>delete x.workers[2],x=>delete x.projects[0],x=>x.workers[3].versionId='10000000-0000-4000-8000-000000000000',x=>x.workers[6].versionId='10000000-0000-4000-8000-000000000000',x=>x.workers[3].etag='other',x=>x.workers[3].etag='bad\nvalue',x=>x.workers[3].etag='x'.repeat(257),x=>x.accountId='b'.repeat(32),x=>x.projects.reverse(),x=>x.namespaces.appOwner='6'.repeat(32),x=>delete x.namespaces.githubPing,x=>delete x.namespaces.outage,x=>delete x.namespaces.talos,x=>x.namespaces.talos=x.namespaces.keto,x=>{[x.namespaces.keto,x.namespaces.talos]=[x.namespaces.talos,x.namespaces.keto]},x=>x.bindingsSha256='a'.repeat(64),x=>x.scopeSha256='f'.repeat(64),x=>x.workers.pop()]) {const live=structuredClone(deployment);change(live);assert.throws(()=>verifyDeploymentPin(qualified,live));}
 assert.throws(()=>verifyDeploymentPin({...qualified,passed:false},deployment));assert.throws(()=>verifyDeploymentPin({...qualified,evidenceSha256:''},deployment));
});

test('accepts exact bounded opaque ETags',()=>{const q=structuredClone(qualified);q.deployment.workers[3].etag='W/\"opaque-tag\"';assert.equal(verifyDeploymentPin(q,structuredClone(q.deployment)),true);});


test('invocation metrics use owner versions and storage metrics keep namespace scope', () => {
  const pin = structuredClone(deployment);
  const start = '2026-12-04T17:00:00.000Z';
  const end = '2026-12-04T17:30:00.000Z';
  for (const [i, worker] of pin.workers.entries()) worker.versionId = `${i}${version.slice(1)}`;
  const groups = buildAnalyticsQueries(pin, start, end);
  for (const worker of pin.workers) {
    assert.ok(groups.workers.includes(`scriptName:"${worker.name}",scriptVersion:"${worker.versionId}"`));
  }
  const owners = {
    appOwner: 0, appRegistry: 0, githubPing: 0,
    hold: 1, keto: 4, talos: 2, outage: 6,
  };
  for (const [role, namespaceId] of Object.entries(pin.namespaces)) {
    assert.ok(groups.objects.includes(`namespaceId:"${namespaceId}",scriptVersion:"${pin.workers[owners[role]].versionId}"`));
    assert.ok(groups.storage.includes(`namespaceId:"${namespaceId}"`));
  }
  assert.doesNotMatch(groups.storage, /scriptVersion/);
  assert.throws(() => buildAnalyticsQueries(pin, '2026-13-04T17:00:00.000Z', end), /Invalid analytics window/);
  pin.workers[2].versionId = [pin.workers[2].versionId];
  assert.throws(() => buildAnalyticsQueries(pin, start, end), /Invalid deployment pin/);
});


test('drops invocation rows with missing or mismatched version labels', () => {
  const expected = { app: 'aaaaaaaa-0000-4000-8000-000000000000', talos: version, keto: version, hold: version };
  const valid = { dimensions: { scriptVersion: expected.app.toUpperCase() } };
  const result = partitionInvocationMetrics({
    app: [valid],
    talos: [{ dimensions: { scriptVersion: [version] } }],
    keto: [{ dimensions: { scriptVersion: expected.app } }],
    hold: [{ dimensions: {} }],
  }, expected);
  assert.deepEqual(result, { accepted: { app: [valid] }, mismatched: ['talos', 'keto', 'hold'] });
  assert.throws(() => buildAnalyticsQueries({ ...deployment, accountId: [deployment.accountId] },
    '2026-12-04T17:00:00.000Z', '2026-12-04T17:30:00.000Z'), /Invalid deployment pin/);
});
