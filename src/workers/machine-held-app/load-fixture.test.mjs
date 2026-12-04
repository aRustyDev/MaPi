import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chmod, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {captureLifecycleClient, createLoadFixture, readHoldClient, verifyQualification} from './load-fixture.mjs';
import {authenticateQualification, matchRecoveryProfile, qualificationDirectory, qualificationDigest, successorProfile, verifySuccessorQualification} from './load-qualification.mjs';
const raw=JSON.stringify({issue:198,passed:true,deployment:{},evidenceSha256:'a'.repeat(64)});
const hash=createHash('sha256').update(raw).digest('hex');
const issue={state:'closed',state_reason:'completed'};
const comments=[[{author_association:'OWNER',body:`Talos #198 qualification SHA-256: ${hash}`}]];
test('requires closed completed issue and exact OWNER commitment over entire file',async()=>{
 assert.equal((await verifyQualification(raw,issue,comments)).issue,198);
 for(const [r,i,c] of [[raw,{...issue,state:'open'},comments],[raw,{...issue,state_reason:'not_planned'},comments],[raw,issue,[[{...comments[0][0],author_association:'MEMBER'}]]],[raw+' ',issue,comments],[raw,issue,[]],[raw,issue,[[comments[0][0],comments[0][0]]]]]) await assert.rejects(verifyQualification(r,i,c));
});

const issueUrl = 'https://api.github.com/repos/aRustyDev/MaPi/issues/198';
const canonicalIssue = { ...issue, number: 198, url: issueUrl };
const roles = [
  ['app', 'mapi-machine-held-private-staging'],
  ['hold', 'mapi-machine-hold-private-staging'],
  ['talos', 'mapi-talos-staging'],
  ['talosControl', 'mapi-talos-machine-held-control-private-staging'],
  ['keto', 'mapi-keto-machine-held-private-staging'],
  ['tenant', 'mapi-machine-tenant-held-private-staging'],
  ['outage', 'mapi-machine-outage-private-staging'],
];
const versionId = '00000000-0000-4000-8000-000000000000';
const deployment = {
  accountId: 'a'.repeat(32), projects: ['proj_a', 'proj_b'],
  workers: roles.map(([role, name]) => ({ role, name, deploymentId: versionId, versionId, etag: 'etag', traffic: 100 })),
  namespaces: Object.fromEntries(['appOwner', 'appRegistry', 'githubPing', 'hold', 'keto', 'talos', 'outage'].map((role, index) => [role, String(index + 1).repeat(32)])),
  bindingsSha256: 'b'.repeat(64), scopeSha256: 'c'.repeat(64),
};
const oldQualification = { issue: 198, passed: true, evidenceSha256: 'd'.repeat(64), deployment };
const historicalRaw = Buffer.from(JSON.stringify(oldQualification) + '\n');
const provenanceRaw = Buffer.from('{"fixture":"synthetic-provenance"}\n');
const candidateDeployment = structuredClone(deployment);
candidateDeployment.workers[0].versionId = '10000000-0000-4000-8000-000000000000';
const successor = {
  ...oldQualification, profile: successorProfile, deployment: candidateDeployment,
  historicalQualificationSha256: qualificationDigest(historicalRaw), provenanceSha256: qualificationDigest(provenanceRaw),
};
const ownerCommentId = 123;
const historicalComment = { id: 120, issue_url: issueUrl, author_association: 'OWNER', body: `Talos #198 qualification SHA-256: ${qualificationDigest(historicalRaw)}` };
const commentPage = page => `${issueUrl}/comments?per_page=100&page=${page}`;
function approval(data = successor) {
  const raw = Buffer.from(JSON.stringify(data) + '\n');
  const candidateComment = { id: ownerCommentId, issue_url: issueUrl, author_association: 'OWNER', body: `Talos #198 successor qualification SHA-256: ${qualificationDigest(raw)}` };
  return { inputs: { raw, historicalRaw, provenanceRaw, ownerCommentId }, candidateComment };
}

test('authenticates a successor and preserves the legacy OWNER commitment', async () => {
  const { inputs, candidateComment } = approval();
  const olderCandidate = { ...candidateComment, id: ownerCommentId - 1 };
  const pages = [[historicalComment], [olderCandidate, candidateComment]];
  assert.deepEqual(await verifyQualification(historicalRaw, canonicalIssue, pages), oldQualification);
  assert.deepEqual(await verifySuccessorQualification(inputs, canonicalIssue, pages), successor);
  await assert.rejects(verifyQualification(inputs.raw, canonicalIssue, pages));
  const calls = [];
  const result = await authenticateQualification(successorProfile, inputs, undefined, async (url, options) => {
    calls.push(url);
    assert.equal(options.method, 'GET');
    assert.equal(options.redirect, 'error');
    assert.equal(options.credentials, 'omit');
    assert.deepEqual(options.headers, { accept: 'application/vnd.github+json' });
    assert.ok(options.signal instanceof AbortSignal);
    if (url === issueUrl) return Response.json(canonicalIssue);
    // A next link can use a repository-ID alias. It must never supply the destination.
    if (url === commentPage(1)) return Response.json(pages[0], { headers: { link: '<https://other.example/not-followed>; rel="next"' } });
    assert.equal(url, commentPage(2));
    return Response.json(pages[1]);
  });
  assert.deepEqual(result, successor);
  assert.deepEqual(calls, [issueUrl, commentPage(1), commentPage(2)]);
  assert.notEqual(qualificationDirectory(), qualificationDirectory(successorProfile));
  assert.throws(() => qualificationDirectory('unknown-profile'));
});

test('rejects the wrong issue, raw files, selector, or OWNER line', async () => {
  const { inputs, candidateComment } = approval();
  const pages = [[historicalComment, candidateComment]];
  for (const data of [
    { ...canonicalIssue, number: 199 }, { ...canonicalIssue, url: `${issueUrl}/comments` },
    { ...canonicalIssue, state: 'open' }, { ...canonicalIssue, state_reason: 'not_planned' },
  ]) await assert.rejects(verifySuccessorQualification(inputs, data, pages));
  for (const change of [
    { ownerCommentId: ownerCommentId + 1 }, { ownerCommentId: String(ownerCommentId) },
    { raw: Buffer.concat([inputs.raw, Buffer.from('\n')]) }, { raw: historicalRaw },
    { historicalRaw: Buffer.concat([historicalRaw, Buffer.from('\n')]) },
    { provenanceRaw: Buffer.concat([provenanceRaw, Buffer.from('\n')]) },
  ]) await assert.rejects(verifySuccessorQualification({ ...inputs, ...change }, canonicalIssue, pages));
  for (const comment of [
    { ...candidateComment, issue_url: issueUrl.replace('198', '199') },
    { ...candidateComment, author_association: 'MEMBER' },
    { ...candidateComment, body: `${candidateComment.body}\n${candidateComment.body}` },
    { ...candidateComment, body: candidateComment.body.replace(/.$/, 'Z') },
    { ...candidateComment, body: historicalComment.body },
  ]) await assert.rejects(verifySuccessorQualification(inputs, canonicalIssue, [[historicalComment, comment]]));
  await assert.rejects(verifySuccessorQualification(inputs, canonicalIssue, [pages[0], [candidateComment]]));
  await assert.rejects(verifySuccessorQualification(inputs, canonicalIssue, [pages[0], [historicalComment]]));
});

test('rejects a re-labeled historical deployment and changes to the held account or project order', async () => {
  for (const changed of [
    deployment, { ...candidateDeployment, accountId: 'b'.repeat(32) },
    { ...candidateDeployment, projects: ['proj_b', 'proj_a'] },
  ]) {
    const { inputs, candidateComment } = approval({ ...successor, deployment: changed });
    await assert.rejects(verifySuccessorQualification(inputs, canonicalIssue, [[historicalComment, candidateComment]]));
  }
});

test('binds recovery to the selected profile, raw qualification and OWNER comment', () => {
  const predecessor = { qualificationSha256: qualificationDigest(historicalRaw) };
  const selected = { qualificationSha256: qualificationDigest(approval().inputs.raw), ownerCommentId };
  const record = { event: 'profile', qualificationProfile: successorProfile, ...selected };
  assert.equal(matchRecoveryProfile(record, successorProfile, selected, false), true);
  assert.equal(matchRecoveryProfile({ event: 'profile', ...predecessor }, undefined, predecessor, false), true);
  assert.equal(matchRecoveryProfile({}, undefined, predecessor, true), false);
  assert.throws(() => matchRecoveryProfile({}, successorProfile, selected, true));
  assert.throws(() => matchRecoveryProfile(record, undefined, predecessor, true));
  assert.throws(() => matchRecoveryProfile(record, successorProfile, predecessor, false));
  assert.throws(() => matchRecoveryProfile(record, successorProfile, { ...selected, ownerCommentId: ownerCommentId + 1 }, false));
});

test('fails closed on noncanonical, oversized, invalid, or redirected GitHub responses', async () => {
  const { inputs, candidateComment } = approval();
  const comments = [historicalComment, candidateComment];
  const wrongIssue = { ...canonicalIssue, url: issueUrl.replace('api.github.com', 'api.github.example') };
  for (const profile of [undefined, successorProfile]) {
    await assert.rejects(authenticateQualification(profile, inputs, undefined, async url => Response.json(url === issueUrl ? wrongIssue : comments)));
  }
  for (const badPage of [
    () => new Response('', {status:302,headers:{location:'https://other.example/'}}),
    () => new Response('', {status:429}),
    () => Response.json(comments, {headers:{'content-length':'262145'}}),
    () => new Response('not JSON'),
    () => Response.json({comments}),
    () => Response.json([...comments, historicalComment]),
    () => Response.json([{ ...historicalComment, issue_url: wrongIssue.url }, candidateComment]),
  ]) {
    await assert.rejects(authenticateQualification(successorProfile, inputs, undefined, async url => url === issueUrl ? Response.json(canonicalIssue) : badPage()));
  }
  assert.deepEqual(await authenticateQualification(undefined, { raw: historicalRaw }, undefined, async url => Response.json(url === issueUrl ? canonicalIssue : comments)), oldQualification);
});

test('rejects an incomplete or aborted canonical comment scan', async () => {
  const { inputs } = approval();
  let pages = 0;
  await assert.rejects(authenticateQualification(successorProfile, inputs, undefined, async url => {
    if (url === issueUrl) return Response.json(canonicalIssue);
    assert.equal(url, commentPage(++pages));
    return Response.json([{ ...historicalComment, id: 1000 + pages }], {headers:{link:'<https://api.github.com/unused>; rel="next"'}});
  }), /page limit/);
  assert.equal(pages, 10);

  const controller = new AbortController();
  controller.abort();
  let fetched = false;
  await assert.rejects(authenticateQualification(successorProfile, inputs, controller.signal, async () => { fetched = true; }), { name: 'AbortError' });
  assert.equal(fetched, false);
});

test('recovery uses the captured relay clients even after another profile is loaded', async () => {
  const sent = [];
  const send = async (port, path, headers, body, signal) => {
    assert.ok(signal instanceof AbortSignal);
    sent.push({ port, path, headers, body });
    return { status: 204 };
  };
  const verified = captureLifecycleClient('synthetic-original-talos', 'synthetic-original-keto', send);
  const other = captureLifecycleClient('synthetic-new-talos', 'synthetic-new-keto', send);
  const receipt = { fixture: 0, keyId: versionId };

  assert.deepEqual(Object.keys(verified), ['key', 'grant']);
  assert.throws(() => verified.key('rotate', receipt));
  assert.throws(() => verified.grant(2, false));
  await verified.key('revoke', receipt);
  await verified.grant(0, false);
  await other.grant(1, false);
  assert.deepEqual(sent, [
    { port: 8795, path: '/revoke', headers: { authorization: 'Bearer synthetic-original-talos' }, body: receipt },
    { port: 8796, path: '/fixture/grant', headers: { 'x-fixture-gate': 'synthetic-original-keto' }, body: { index: 0, grant: false } },
    { port: 8796, path: '/fixture/grant', headers: { 'x-fixture-gate': 'synthetic-new-keto' }, body: { index: 1, grant: false } },
  ]);
});


test('only the full successor fixture exposes hosted hold probes', () => {
  assert.equal(createLoadFixture().heldProbes, undefined);
  assert.equal(createLoadFixture({qualificationProfile: successorProfile}).heldProbes, undefined);
  assert.equal(typeof createLoadFixture({qualificationProfile: successorProfile, hostedHeldProbes: true}).heldProbes, 'function');
  assert.throws(() => createLoadFixture({hostedHeldProbes: true}));
  assert.throws(() => createLoadFixture({qualificationProfile: successorProfile, configuredKeyCount: 1000, hostedHeldProbes: true}));
});

test('hold client binds fixed loopback operations to the approved project order', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'mapi-held-control-'));
  try {
    const config = join(directory, 'hold-loopback.env');
    const fixtures = ['synthetic-a', 'synthetic-b'];
    const token = 'd'.repeat(64);
    await writeFile(config, `HOLD_LOOPBACK_TOKEN=${token}\nHOLD_LOOPBACK_PROJECTS='${JSON.stringify(fixtures)}'\n`, {mode: 0o600});
    const calls = [];
    const client = await readHoldClient(directory, fixtures, async (...args) => {calls.push(args); return {status: 200};});
    const signal = new AbortController().signal;
    const request = {fixture: 0, keyId: 'disposable'};
    assert.equal((await client('arm', request, signal)).status, 200);
    assert.deepEqual(calls, [[8794, '/arm', {authorization: `Bearer ${token}`}, request, signal]]);
    assert.throws(() => client('other', request, signal));
    await assert.rejects(readHoldClient(directory, [...fixtures].reverse()));
    await chmod(config, 0o644);
    await assert.rejects(readHoldClient(directory, fixtures));
  } finally { await rm(directory, {recursive: true, force: true}); }
});
