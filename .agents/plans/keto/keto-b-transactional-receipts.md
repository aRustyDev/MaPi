# Keto MVP workstream B · Transactional grant receipts

An authorized retry of `createGrant` or `deleteGrant` after a lost reply returns the original terminal result with one product effect and one success audit. Sol 6.2 takes B1 and B2 in one isolated checkout, then owns B3 as release owner. Start B1 in parallel with commit authority and listing. [Receipt contract #206](https://github.com/aRustyDev/MaPi/issues/206) · [Implementation #379](https://github.com/aRustyDev/MaPi/pull/379)

## B1. Qualify create receipts

```text
Act as the MaPi Keto create-receipt implementer for issue #206.

Context
A committed create can outlive its HTTP response. The owner transaction must
preserve enough information for an authorized retry while keeping the grant,
receipt, and product audit consistent.

Goals
- Qualify create receipt scoping, current authorization, and atomicity on #379.
- Preserve the create contract for callers with and without Idempotency-Key.

Non-goals
Delete receipt qualification, hosted rollout, and migration of unrelated data.

Scope
Own the normal createGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Preserve existing behavior for clients without the optional
Idempotency-Key. Coordinate changes to the shared owner handler, schema, or CI
with the other workstreams.

Prerequisites
Start from PR #379 or a reviewed successor containing it. Read
scripts/test-admin-grant-receipts.mjs, the Admin owner handler, and the SQLite
receipt migration. Reuse results at the verified candidate SHA.

Steps and tasks
1. Trace the header, canonical request, authority check, and SQLite writes.
2. Add or verify create coverage in the existing split-owner fixture, including
   restart, same-key changed body, scope isolation, and rollback.
3. Record the normal and empty HTTP 202 outcomes for the fixture. Compare the
   persisted grant, receipt, and audit totals before and after each case.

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

Failure criteria
- A retry adds a second effect or success audit, changes the terminal result,
  or returns a result without current authority or the same scoped request.
- A failed transaction leaves partial state, or the empty HTTP 202 changes.
  Missing outcome or owner-count evidence leaves the case blocked.

Example
Fixture owner A retries key create-01 for the same authorized
request. The stored result is returned and totals remain one grant, one
receipt, and one create-success audit.

Stop point
Return the candidate SHA, local test commands and outcomes, fixture scope, and
before-and-after counts for the split path. Record remaining failures. Stop
before delete qualification or shared staging.
```

## B2. Qualify delete receipts

```text
Act as the MaPi Keto delete-receipt implementer for issue #206.

Context
An authorized retry of a committed delete must resolve through the receipt
when the grant is already absent. The create and delete actions have distinct
receipt identities even if the key string is identical.

Goals
- Qualify delete receipt replay and atomic revoke, receipt, and audit writes.
- Give the release owner independently reviewable results for both operations.

Non-goals
Hosted qualification, create-path redesign, and unrelated schema changes.

Scope
Own the normal deleteGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Start with a committed synthetic grant and preserve behavior
for callers that omit Idempotency-Key.

Prerequisites
Use the reviewed B1 receipt implementation from PR #379 or its successor and
its fixture in scripts/test-admin-grant-receipts.mjs. Bring the B1 result and
the candidate's SQLite migration and relocation notes.

Steps and tasks
1. Find the delete path and identify its action identity and transaction boundary.
2. Verify the delete cases in the local fixture, including absence of the grant
   after restart replay and prior state after an interrupted transaction.
3. Compare create and delete identities for the same fixture key. Review the
   receipt migration and relocation notes and attach both operation results.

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

Failure criteria
- Delete replay returns a different result or adds a revoke effect, receipt,
  or success audit. Create and delete share a receipt identity.
- A failed delete changes the prior grant, receipt, or audit. Any changed-body,
  scope, current-authorization, or empty HTTP 202 mismatch fails the case.

Example
After authorized delete replay
Grants 0 | delete receipts 1 |
revoke-success audits 1. The original receipt for a create using the same key
remains separately identifiable.

Stop point
Return separate create and delete acceptance results, test commands, the SHA,
fixture scope, owner counts, and migration and relocation findings. Hand Sol
the two hosted smoke cases. Stop before shared staging.
```

## B3. Qualify receipts on the composed candidate

```text
Act as the MaPi Keto release owner for transactional receipt qualification in
issues #206 and #148.

Context
B1 and B2 establish local behavior. Issue #206 needs separate hosted create
and delete observations tied to the assembled candidate and integration #148.

Goals
- Qualify both mutation results and their authoritative counts in private staging.
- Leave a clear issue-by-issue record of passed, failed, and blocked assertions.

Non-goals
Receipt feature development, broad recovery exercises, and closing other parts
of the assembled functional gate.

Scope
Qualify the normal createGrant and deleteGrant paths on the reviewed private
Woven candidate with synthetic grants and the private owner observer.

Prerequisites
Require reviewed B1 and B2 results, migration and relocation findings, the
serialized staging slot after A3, and the exact candidate and fixture scope.
Review docs/src/reports/keto-private-staging.md for prior hosted evidence.

Steps and tasks
1. Match the B1 and B2 results and migration findings to the reviewed candidate.
2. Use the existing private synthetic Admin fixture and observer to collect
   results for the normal create and delete routes. Review restart evidence
   and record the observed effect, receipt, and audit totals per operation.
3. Record each remaining criterion and link the candidate-specific report.

Acceptance criteria
- Record independent results for create and delete after a lost reply and
  restart. Verify the original terminal result, one product effect, one
  terminal receipt, and one success audit for each action.
- Record changed-body conflict, independent owner scope, current authorization,
  rollback, and unresolved-identifier HTTP 202 for each action. Identify any
  assertion for which the candidate lacks hosted evidence.

Failure criteria
- Either action duplicates or changes its product effect or success audit,
  returns the wrong result, or exposes a receipt outside authorized scope.
- An uncovered restart or rollback assertion, unverified candidate identity,
  or unavailable authoritative counts blocks the associated criterion.

Example
Create replay passed and delete replay passed on candidate
X, with separate one-effect/one-audit rows. A missing hosted rollback result is
listed as blocked with its local evidence linked.

Stop point
Return redacted expected and observed responses and owner counts, reviewed SHA,
Worker versions, and migration revision. Link the evidence to #206 and the
integrated functional gate in #148. Stop at the qualification report and keep
any unsupported issue criterion open.
```

[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
