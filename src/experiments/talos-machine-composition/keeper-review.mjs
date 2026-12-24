// Offline exercise of the protected handoff. The release owner supplies the
// trust root and expected scope separately. This module has no network default,
// no keys on disk, and no capability to authorize W-006.
import { verify } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';
import { captureFilteredContinuity } from '../../../scripts/talos-deployment-continuity.mjs';
import { authenticateQualification, qualificationDigest, successorProfile } from '../../workers/machine-held-app/load-qualification.mjs';

const check = ok => { if (!ok) throw Error('Unverified continuity evidence'); };
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const positive = value => Number.isSafeInteger(value) && value > 0;
const keys = (value, list) => value && equal(Object.keys(value).sort(), list.split(' ').sort());
const sha = value => qualificationDigest(JSON.stringify(value));

// Synthetic contract for one quiet interval. Each signed owner anchor covers
// a complete ordered audit prefix. No lifecycle writes are allowed in it.
// Do not reuse this no-write rule for the two in-load revokes in W-006.
async function audit(owner, readPage) {
  const visited = new Set();
  let cursor = null, count = 0, chain = sha([]);
  do {
    const page = await readPage(owner.project, cursor);
    check(keys(page,'entries next') && Array.isArray(page.entries) &&
      page.entries.length > 0 && page.entries.length <= 256);
    for (const entry of page.entries) {
      check(keys(entry,'project id operation receipt') && entry.project === owner.project &&
        entry.id === ++count && count <= owner.auditHead &&
        ['issue','rotate','revoke'].includes(entry.operation) && digest(entry.receipt));
      chain = sha([chain, entry.project, entry.id, entry.operation, entry.receipt]);
    }
    cursor = page.next;
    if (cursor !== null) {
      check(count < owner.auditHead && typeof cursor === 'string' && cursor.length > 0 &&
        cursor.length <= 256 && !visited.has(cursor));
      visited.add(cursor);
    }
  } while (cursor !== null);
  check(count === owner.auditHead && chain === owner.auditDigest);
  return visited.size + 1;
}

export async function reviewKeeper({trusted, inputs, statement, signature, pre, post, fetchIssue, getHistory, readPage}) {
  check([fetchIssue,getHistory,readPage].every(fn => typeof fn === 'function'));
  const key = trusted.keeperKey;
  // The local trust fixture models a custodian with a distinct reader grant.
  // No grant is inferred from the statement, its signer or an issue comment.
  const {reader, writer, grant} = trusted;
  check(digest(reader) && digest(writer) && reader !== writer &&
    equal(grant, {role:'archive-read', scope:trusted.expected.qualification}));
  check(key?.type === 'public' && key.asymmetricKeyType === 'ed25519' &&
    typeof statement === 'string' && Buffer.byteLength(statement) <= 65536 &&
    verify(null, Buffer.from(statement), key, signature));
  const receipt = JSON.parse(statement);
  // Freeze independently supplied inputs before invoking any reader.
  const expected = structuredClone(trusted.expected);
  const committed = { raw:Buffer.from(inputs.raw), historicalRaw:Buffer.from(inputs.historicalRaw),
    provenanceRaw:Buffer.from(inputs.provenanceRaw), ownerCommentId:inputs.ownerCommentId };
  const bracket = structuredClone({pre,post});
  // Compare even a consistently stale pair to separately pinned owner state.
  const anchors = structuredClone(trusted.anchors);
  check(Array.isArray(anchors) && anchors.length === 2);
  check(keys(receipt,'context reader scope before after') && receipt.reader === reader && receipt.context === 'talos-local-quiet-v1' &&
    equal(receipt.scope,expected) && keys(expected,'operation revision artifacts policy qualification ownerCommentId owners') &&
    /^[a-f0-9]{40}$/.test(expected.revision) && digest(expected.policy) && digest(expected.artifacts) &&
    expected.qualification === qualificationDigest(committed.raw) && expected.ownerCommentId === committed.ownerCommentId &&
    Array.isArray(expected.owners) && expected.owners.length === 2 &&
    expected.owners.every(digest) && expected.owners[0] !== expected.owners[1]);
  const qualified = await authenticateQualification(successorProfile,committed,undefined,fetchIssue);
  const deployment = qualified.deployment;
  check(qualified.issue === 198 && qualified.passed === true && digest(qualified.evidenceSha256));
  const provenance = JSON.parse(committed.provenanceRaw);
  check(provenance.accountId === deployment.accountId && equal(provenance.projects,deployment.projects) &&
    provenance.scopeSha256 === deployment.scopeSha256 &&
    equal(provenance.versions,Object.fromEntries(deployment.workers.map(w => [w.role,w.versionId]))) &&
    equal(provenance.build,{revision:expected.revision,artifacts:expected.artifacts,policy:expected.policy}));
  await captureFilteredContinuity({qualified,...bracket,operation:expected.operation,get:getHistory});

  for (const side of [receipt.before,receipt.after]) {
    check(Array.isArray(side) && side.length === 2);
    for (const [i, row] of side.entries()) {
      check(equal(row, {...anchors[i], registry:row.registry}) && !Object.hasOwn(anchors[i], 'registry'));
      check(keys(row,'project owner boot registry generation route schema alarm auditHead auditDigest') &&
        row.project === deployment.projects[i] && row.owner === expected.owners[i] &&
        [row.boot,row.registry,row.route,row.schema,row.auditDigest].every(digest) &&
        positive(row.generation) && positive(row.auditHead) && row.alarm === null);
    }
    check(side[0].boot !== side[1].boot && side[0].route !== side[1].route &&
      side[0].registry === side[1].registry);
  }
  let pages = 0;
  for (const i of [0,1]) {
    const before = receipt.before[i], after = receipt.after[i];
    check(equal({...before,registry:after.registry},after));
    pages += await audit(before,readPage);
  }
  // Recheck authority after all reads. A stale selection must invalidate
  // even a perfectly signed report and an unchanged deployment history.
  const confirmed = await authenticateQualification(successorProfile,committed,undefined,fetchIssue);
  check(equal(qualified,confirmed));
  return { reconstructed:receipt.before[0].registry !== receipt.after[0].registry,
    owners:2, pages, hostedQualified:false };
}
