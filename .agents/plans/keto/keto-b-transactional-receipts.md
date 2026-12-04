# Keto MVP workstream B · Transactional grant receipts

An authorized retry of `createGrant` or `deleteGrant` after a lost reply returns the original terminal result with one product effect and one success audit. Sol 6.2 takes B1 and B2 in one isolated checkout, then owns B3 as release owner. Start B1 in parallel with commit authority and listing. [Receipt contract #206](https://github.com/aRustyDev/MaPi/issues/206) · [Implementation #379](https://github.com/aRustyDev/MaPi/pull/379)

## B1. Qualify create receipts

```text
Act as the MaPi Keto create-receipt implementer for issue #206.

Scope
Own the normal createGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Preserve existing behavior for clients without the optional
Idempotency-Key. Coordinate changes to the shared owner handler, schema, or CI
with the other workstreams.

Prerequisites
Start from PR #379 or a reviewed successor containing it. Read
scripts/test-admin-grant-receipts.mjs, the Admin owner handler, and the SQLite
receipt migration. Reuse results at the verified candidate SHA.

Acceptance criteria
- Scope the receipt to tenant, project, logical dataset epoch, verified stable
  principal, action, and key. Match the canonical body digest, verify current
  authority before returning a saved result, and record the committing owner
  generation. Commit the receipt, grant, and success audit together.
- After a lost reply following commit and an owner restart, an authorized retry
  returns the original terminal result. Observe one grant, one terminal receipt,
  and one create-success audit.
- A changed body with the same key conflicts. A second synthetic owner using
  its own session and the same key sees only its own result. A revoked
  principal cannot retrieve its previous result.
- Audit or receipt persistence failure leaves the grant, receipt, and audit
  in their prior state. An unresolved identifier still returns the empty
  privacy-safe HTTP 202.

Stop point
Return the candidate SHA, local test commands and outcomes, fixture scope, and
before-and-after counts for the split path. Record remaining failures. Stop
before delete qualification or shared staging.
```

## B2. Qualify delete receipts

```text
Act as the MaPi Keto delete-receipt implementer for issue #206.

Scope
Own the normal deleteGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Start with a committed synthetic grant and preserve behavior
for callers that omit Idempotency-Key.

Prerequisites
Use the reviewed B1 receipt implementation from PR #379 or its successor and
its fixture in scripts/test-admin-grant-receipts.mjs. Bring the B1 result and
the candidate's SQLite migration and relocation notes.

Acceptance criteria
- Verify tenant, project, epoch, principal, action, and key scoping, canonical
  body matching, current authority, and atomic revoke, receipt, and audit.
  Record the committing owner generation. The same key has distinct create
  and delete receipt identities.
- After a lost reply following commit and restart, an authorized retry returns
  the original result. Observe the absent grant, one revoke effect, one terminal
  delete receipt, and one revoke-success audit across both attempts.
- A changed body conflicts. A second synthetic owner sees only its own result.
  A revoked principal cannot retrieve its previous result. An unresolved
  identifier returns the empty privacy-safe HTTP 202.
- An audit or receipt persistence failure leaves the grant, receipt, and audit
  in their prior state.

Stop point
Return separate create and delete acceptance results, test commands, the SHA,
fixture scope, owner counts, and migration and relocation findings. Hand Sol
the two hosted smoke cases. Stop before shared staging.
```

## B3. Qualify receipts on the composed candidate

```text
Act as the MaPi Keto release owner for transactional receipt qualification in
issues #206 and #148.

Scope
Qualify the normal createGrant and deleteGrant paths on the reviewed private
Woven candidate with synthetic grants and the private owner observer.

Prerequisites
Require reviewed B1 and B2 results, migration and relocation findings, the
serialized staging slot after A3, and the exact candidate and fixture scope.
Review docs/src/reports/keto-private-staging.md for prior hosted evidence.

Acceptance criteria
- Record independent results for create and delete after a lost reply and
  restart. Verify the original terminal result, one product effect, one
  terminal receipt, and one success audit for each action.
- Record changed-body conflict, independent owner scope, current authorization,
  rollback, and unresolved-identifier HTTP 202 for each action. Identify any
  assertion for which the candidate lacks hosted evidence.

Stop point
Return redacted expected and observed responses and owner counts, reviewed SHA,
Worker versions, and migration revision. Link the evidence to #206 and the
integrated functional gate in #148. Stop at the qualification report and keep
any unsupported issue criterion open.
```

[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
