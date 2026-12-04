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

## Fixture scope

Use `scripts/test-admin-grant-receipts.mjs` on #379 or its reviewed successor
with disposable local workerd SQLite state. Use two fixture owners, their own
sessions and known synthetic targets. The fixture discards its own response after
commit. Retry through the normal createGrant route. Coordinate shared owner,
schema and CI changes with the other workstreams.

## Prerequisites

Start from PR #379 or a reviewed successor containing it. Read
scripts/test-admin-grant-receipts.mjs, the Admin owner handler, and the SQLite
receipt migration. Reuse results at the verified candidate SHA.

## Steps and tasks

1. Trace the optional header, canonical request, current authority and SQLite writes.
2. Exercise a keyed ID- or team-based create, restarting the local owner over
   the same state before retrying. Compare the original HTTP 201 body, replay
   body, grant count, receipt count and create-success audit count.
3. Check identifier-based create separately. Resolution, duplicate and unresolved
   cases each return empty HTTP 202. Retry the unresolved case after creating the
   missing fixture identity and verify that the retry leaves it ungranted.
4. Run the no-key compatibility control on a fresh target. Verify the ordinary
   create response and effect. Exercise changed body, independent owner, revoked
   actor and fixture-supported rollback using per-case count baselines.

## Acceptance criteria

- Scope the receipt to tenant, project, logical dataset epoch, verified stable
  principal, action, and key. Match the canonical body digest, verify current
  authority before returning a saved result, and record the committing owner
  generation. Commit the receipt, grant, and success audit together.
- For an ID- or team-based create, the original and authorized post-restart retry
  return HTTP 201 with the same body. Observe one grant, one terminal receipt
  and one create-success audit. Omitting the key preserves the ordinary create
  response, grant and audit behavior.
- A changed body with the same key conflicts. A second synthetic owner using
  its own session and the same key sees only its own result. A revoked
  principal cannot retrieve its previous result.
- Audit or receipt persistence failure leaves the grant, receipt, and audit
  in their prior state. Identifier-based create preserves empty HTTP 202 for
  resolved, duplicate and unresolved identifiers, including replay.

## Failure criteria

- A retry adds a second effect or success audit, changes the terminal result,
  or returns a result without current authority or the same scoped request.
- A failed transaction leaves partial state, or the empty HTTP 202 changes.
  Missing outcome or owner-count evidence leaves the case blocked.

## Example

Fixture owner A retries key create-01 for the same authorized
request. The stored result is returned and totals remain one grant, one
receipt, and one create-success audit.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-b1-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Save the before/after counts and response-equivalence verdict for each create
variant. On resume, verify the same local state and candidate before continuing a
restart case. If either changed, repeat the paired attempts on fresh fixture data.
Record only the comparison result for response bodies.

## Stop point

Return the candidate SHA, local test commands and outcomes, fixture scope, and
before-and-after counts for the split path. Record remaining failures. Stop
before delete qualification or shared staging.

## Related plans

- [Workstream B](../keto-b-transactional-receipts.md)
