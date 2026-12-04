import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

// The supplied snapshot checks must validate candidate and provider identities.
// Never return the raw snapshots or journey output to the caller.
export async function bracketQualification({ snapshot, journey, fingerprint }) {
  const initial = await fingerprint();
  const before = await snapshot();
  let result, journeyError;
  try { result = await journey(); } catch (error) { journeyError = error; }
  const after = await snapshot();
  assert.deepEqual(after, before, 'qualification provenance changed');
  assert.deepEqual(await fingerprint(), initial, 'qualification inputs changed');
  if (journeyError) throw journeyError;
  assert.equal(result?.result, 'passed');
  return { snapshotSha256: createHash('sha256').update(JSON.stringify(before)).digest('hex'), fingerprint: initial, result };
}
