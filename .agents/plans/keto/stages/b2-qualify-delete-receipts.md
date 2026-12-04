# Keto MVP B2 · Qualify delete receipts

Act as the MaPi Keto delete-receipt implementer for issue #206.

## Context

An authorized retry of a committed delete must resolve through the receipt
when the grant is already absent. The create and delete actions have distinct
receipt identities even if the key string is identical.

## Goals

- Qualify delete receipt replay and atomic revoke, receipt, and audit writes.
- Give the release owner independently reviewable results for both operations.

## Non-goals

Hosted qualification, create-path redesign, and unrelated schema changes.

## Scope

Own the normal deleteGrant path, its SQLite receipt transaction, and its local
synthetic fixture. Start with a committed synthetic grant and preserve behavior
for callers that omit Idempotency-Key.

## Prerequisites

Use the reviewed B1 receipt implementation from PR #379 or its successor and
its fixture in scripts/test-admin-grant-receipts.mjs. Bring the B1 result and
the candidate's SQLite migration and relocation notes.

## Steps and tasks

1. Find the delete path and identify its action identity and transaction boundary.
2. Verify the delete cases in the local fixture, including absence of the grant
   after restart replay and prior state after an interrupted transaction.
3. Compare create and delete identities for the same fixture key. Review the
   receipt migration and relocation notes and attach both operation results.

## Acceptance criteria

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

## Failure criteria

- Delete replay returns a different result or adds a revoke effect, receipt,
  or success audit. Create and delete share a receipt identity.
- A failed delete changes the prior grant, receipt, or audit. Any changed-body,
  scope, current-authorization, or empty HTTP 202 mismatch fails the case.

## Example

After authorized delete replay
Grants 0 | delete receipts 1 |
revoke-success audits 1. The original receipt for a create using the same key
remains separately identifiable.

## Stop point

Return separate create and delete acceptance results, test commands, the SHA,
fixture scope, owner counts, and migration and relocation findings. Hand Sol
the two hosted smoke cases. Stop before shared staging.

## Related plans

- [Workstream B](../keto-b-transactional-receipts.md)
- [Prerequisite stage B1](b1-qualify-create-receipts.md)
