# Keto MVP B3 · Qualify receipts on the composed candidate

Act as the MaPi Keto release owner for transactional receipt qualification in
issues #206 and #148.

## Context

B1 and B2 establish local behavior. Issue #206 needs separate hosted create
and delete observations tied to the assembled candidate and integration #148.

## Goals

- Qualify both mutation results and their authoritative counts in private staging.
- Leave a clear issue-by-issue record of passed, failed, and blocked assertions.

## Non-goals

Receipt feature development, broad recovery exercises, and closing other parts
of the assembled functional gate.

## Fixture scope

Use the reviewed Woven product Admin createGrant and deleteGrant routes with
run-scoped synthetic grants and sessions. Read counts from the target MaPi
project owner. Use the private product smoke for access and the reviewed
receipt fixture for supported scenarios. Component-fixture counts describe a
different owner. [Product Admin runbook](../../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

## Prerequisites

Require reviewed B1 and B2 results, migration and relocation findings, the
serialized staging slot after A3, and the exact candidate and fixture scope.
Use the product Admin runbook for candidate evidence. The historical component
report can establish only what its dedicated synthetic owner observed.

Sol owns the handoff into this hosted stage. For each new deployable slice,
obtain independent review and passing Admin acceptance on the exact PR head,
squash-merge that head, then deploy the merged artifact in the serialized slot
and run the affected smoke. For an already-deployed slice, verify the existing
review, merge, version and smoke evidence against the running candidate.
[Review and deployment handoff](../keto-a-commit-authority.md#review-and-deploy-each-slice)

## Steps and tasks

1. Match B1/B2 results, migration and relocation findings to this candidate.
2. Open a row per operation and case. Record product route, owner alias, local
   evidence, hosted evidence, lifecycle event, original/retry status and body
   comparison, and before/after grant, receipt and product audit counts.
3. Use the reviewed product fixture's response-discard and lifecycle controls
   where available. Label process restart, eviction and redeployment separately.
   If the hosted observer or control is missing, mark just that row blocked and
   continue independent cases. Publish the report for the release owner.

## Acceptance criteria

| Product operation | Original and authorized retry after lost reply and restart | Product owner evidence |
| --- | --- | --- |
| Create by ID or team | HTTP 201 with the same body | One grant, one terminal create receipt and one create-success audit |
| Create by identifier | Empty HTTP 202 for resolved, duplicate and unresolved identifiers | One terminal receipt per keyed operation. Replay preserves the original counts. An unresolved identifier and its retry create zero grants and zero create-success audits |
| Delete a known grant | Empty HTTP 204 on initial success and replay | Grant absent, one revoke effect, one terminal delete receipt and one revoke-success audit |

Record changed-body conflict, independent owner scope, current authorization
and rollback separately for create and delete. Attach local and hosted outcomes
with their own provenance. Missing hosted restart or rollback evidence leaves
that criterion open.

## Failure criteria

- Either action duplicates or changes its product effect or success audit,
  returns the wrong result, or exposes a receipt outside authorized scope.
- An uncovered restart or rollback assertion, unverified candidate identity,
  or unavailable authoritative counts blocks the associated criterion.

## Example

Create replay passed and delete replay passed on candidate
X, with separate one-effect/one-audit rows. A missing hosted rollback result is
listed as blocked with its local evidence linked.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-b3-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

After each create/delete case, record what committed, the last count observation and
the lifecycle event actually witnessed. On resume, verify candidate, namespace and
ordinary bindings. Use observer counts to reconcile any pending mutation before
deciding whether its documented retry is due. Hand the matrix and any restoration
still owed to the release owner.

## Stop point

Return redacted expected and observed responses and owner counts, reviewed SHA,
Worker versions, and migration revision. Link the evidence to #206 and the
integrated functional gate in #148. Stop at the qualification report and keep
any unsupported issue criterion open.

## Receipt lifecycle fixture handoff

Local fixture and restart evidence is ready at executable commit
`ba29f8d19475580ff0d1dc85cea0cfe38e970b8d` on
`codex/keto-b3-receipt-lifecycle-6bb93b5` in
`/private/tmp/mapi-keto-release-098eece.rAxvnV/b3-receipt-lifecycle`.
Hosted attribution, replay, receipt counts and rollback remain pending on
the assembled, reviewed candidate.
[Local results and staging handoff](../../../../docs/src/reports/keto-b3-receipt-lifecycle-6bb93b5.md)

## Related plans

- [Workstream B](../keto-b-transactional-receipts.md)
- [Prerequisite stage B1](b1-qualify-create-receipts.md)
- [Prerequisite stage B2](b2-qualify-delete-receipts.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
- [Release-owner integrated functional gate](../keto-d-capacity-qualification.md#integrated-functional-gate)
