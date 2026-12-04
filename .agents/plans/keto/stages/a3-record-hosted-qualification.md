# Keto MVP A3 · Record hosted qualification

Act as the MaPi Keto release owner for the first private Woven qualification
window. Record evidence for issue #148 and the relevant criterion in #67.

## Context

The earlier #360 smoke established fresh post-revoke denial on its own
candidate. The hosted synthetic Admin report carries separate regression
evidence. Qualify the exact candidate that will feed the integrated matrix.

## Goals

- Obtain hosted evidence for pending-create denial and the independent controls.
- Close the staging window with the ordinary configurations and smoke verified.

## Non-goals

Product code changes, production traffic, receipt and list qualification,
and broader cross-owner closure in #67.

## Fixture scope

Use the private Woven MaPi product Admin ingress, its password-issued fixture
sessions and the target project's product owner observer. The runbook scopes the
control to one declared synthetic project and operation in a serialized window.
The separate component fixture supplies historical evidence about its own owner.
[Product Admin runbook](../../../../src/workers/keto-admin/README.md#private-held-delegation-race)

## Prerequisites

Require the A2 handoff, reviewed candidate SHA, approved staging configuration,
declared synthetic scope and first release slot. Identify the operator responsible
for restoration and the ordinary owner, evaluator and control versions before
starting. Compare prior product evidence by route, owner and version.
[Product baseline](../../../../docs/src/reports/keto-owner-snapshot-local.md#hosted-private-admin-split)

Sol owns the handoff into this hosted stage. For each new deployable slice,
obtain independent review and passing Admin acceptance on the exact PR head,
squash-merge that head, then deploy the merged artifact in the serialized slot
and run the affected smoke. For an already-deployed slice, verify the existing
review, merge, version and smoke evidence against the running candidate.
[Review and deployment handoff](../keto-a-commit-authority.md#review-and-deploy-each-slice)

## Steps and tasks

1. Match each A2 row to a product route and observer. Record candidate, Worker
   versions, owner namespace alias, baseline counts and ordinary configurations.
2. Execute the documented product regression in the agreed window with fixture
   sessions. Record the acknowledged revoke, held-create denial, owner deltas,
   fresh denial, valid session and still-authorized stale-revision control separately.
3. Restore ordinary bindings and control settings, stop the fixture caller and
   record the ordinary Admin smoke on the restored versions, including on failure.

## Acceptance criteria

- Record separately the pending-create denial after an acknowledged revoke,
  observed owner grant and audit counts, the stale-revision control, the first
  fresh denial, and continued session validity. Require zero target grants and
  zero create-success audits for the denied create and one committed revoke audit.
- Restore ordinary bindings and control configuration if the fixture changed
  them. Verify those versions with a passing ordinary Admin smoke.

## Failure criteria

- A pending create is accepted after acknowledged revoke, owner counts differ
  from the expected values, or the ordinary smoke fails.
- Staging or fixture provenance is unclear, or a required observation is absent.
  Treat the affected criterion as blocked and leave it open.

## Example

Pending create denied on candidate X, owner counts
match | first fresh request denied on X | original session valid on X |
ordinary configuration verified on restored version Y.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-a3-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Before changing bindings, save the baseline versions, cleanup owner and restoration
steps. On interruption, the release owner checks actual versions and completes
restoration and ordinary smoke before releasing the slot. If a run stopped mid-case,
retain its observations and start a fresh scoped case when the slot is available. A
timeout, unavailable response or failed observer query leaves the affected denial or
count unproven.

## Stop point

Return redacted results, fixture scope, candidate SHA, deployed Worker versions,
policy and artifact digests, and SQLite migration revision. Record any missing
assertion as open on #148 or #67. Hand off evidence for the assembled two-tenant,
two-project functional matrix. Stop with this qualification result.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
- [Prerequisite stage A2](a2-verify-local-commit-behavior.md)
- [Release-owner integrated functional gate](../keto-d-capacity-qualification.md#integrated-functional-gate)
