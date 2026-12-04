# Keto MVP B1 · Qualify create receipts

Act as the MaPi Keto create-receipt implementer for issue #206.

## Context

A committed create can outlive its HTTP response. The owner transaction must
preserve enough information for an authorized retry while keeping the grant,
receipt, and product audit consistent.

## Goals

- Qualify create receipt scoping, current authorization, and atomicity on #379.
- Preserve the create contract for callers with and without Idempotency-Key.

## Non-goals

Delete receipt qualification, hosted rollout, and migration of unrelated data.

## Scope

Own the normal createGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Preserve existing behavior for clients without the optional
Idempotency-Key. Coordinate changes to the shared owner handler, schema, or CI
with the other workstreams.

## Prerequisites

Start from PR #379 or a reviewed successor containing it. Read
scripts/test-admin-grant-receipts.mjs, the Admin owner handler, and the SQLite
receipt migration. Reuse results at the verified candidate SHA.

## Steps and tasks

1. Trace the header, canonical request, authority check, and SQLite writes.
2. Add or verify create coverage in the existing split-owner fixture, including
   restart, same-key changed body, scope isolation, and rollback.
3. Record the normal and empty HTTP 202 outcomes for the fixture. Compare the
   persisted grant, receipt, and audit totals before and after each case.

## Acceptance criteria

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

## Failure criteria

- A retry adds a second effect or success audit, changes the terminal result,
  or returns a result without current authority or the same scoped request.
- A failed transaction leaves partial state, or the empty HTTP 202 changes.
  Missing outcome or owner-count evidence leaves the case blocked.

## Example

Fixture owner A retries key create-01 for the same authorized
request. The stored result is returned and totals remain one grant, one
receipt, and one create-success audit.

## Stop point

Return the candidate SHA, local test commands and outcomes, fixture scope, and
before-and-after counts for the split path. Record remaining failures. Stop
before delete qualification or shared staging.

## Related plans

- [Workstream B](../keto-b-transactional-receipts.md)
