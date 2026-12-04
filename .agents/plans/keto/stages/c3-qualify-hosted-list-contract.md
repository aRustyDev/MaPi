# Keto MVP C3 · Qualify the list contract on the composed candidate

Act as the MaPi Keto release owner for the hosted list criteria in issues
#207 and #148.

## Context

Local list and cursor cases establish the contract before deployment. The
hosted report gives #207 and #148 evidence from the normal MaPi Admin client on
the assembled private candidate.

## Goals

- Verify hosted list membership and continuation behavior on a single candidate.
- Return a redacted result for each authorized, empty, denied, and restart case.

## Non-goals

Schema patching during the run, public rollout, and closing other integration
criteria in #148.

## Fixture scope

Use the normal MaPi product Admin client on the exact private Woven candidate.
Use the C1 manifest of synthetic viewers, ordered members and control projects.
For evaluator unavailability, use a documented isolated fixture control for this
candidate. If it is unavailable, record that row as blocked and complete the
independent list cases. [Product Admin runbook](../../../../src/workers/keto-admin/README.md#private-staging-split-evaluator)

## Prerequisites

Require reviewed C1/C2 results and an identified, deployable revision containing
the listing changes. Record its SHA, migration and lifecycle review, the manifest,
and the serialized slot after A3. Draft #380 supplies local comparison evidence.
Use its reviewed deployable successor or the reviewed change once released for
private staging. Confirm the actual deployed versions before collecting results.

Sol owns the handoff into this hosted stage. For each new deployable slice,
obtain independent review and passing Admin acceptance on the exact PR head,
squash-merge that head, then deploy the merged artifact in the serialized slot
and run the affected smoke. For an already-deployed slice, verify the existing
review, merge, version and smoke evidence against the running candidate.
[Review and deployment handoff](../keto-a-commit-authority.md#review-and-deploy-each-slice)

## Steps and tasks

1. Match the C1 and C2 fixture manifest, lifecycle findings, and client contract
   to the candidate and approved staging scope.
2. Collect hosted client statuses, page membership, terminal continuations,
   and restart outcomes in the synthetic fixture.
3. Compare each result with the manifest, record both the observed wire error
   and the type the ordinary client exposes, and submit the redacted evidence to the release owner.

## Acceptance criteria

- Observe exact ordered membership, authorized empty HTTP 200 with zero rows
  and no continuation, scoped denial, and fail-closed evaluator unavailability.
- Verify the next expected page for a valid continuation and typed HTTP 409
  with zero rows after graph or policy changes, including a reverted grant
  change. Verify the wire type and the client's list_restart_required mapping.

## Failure criteria

- Declared membership or ordering differs, a denied or unavailable request
  returns rows, or a stale cursor returns rows or the wrong response type.
- Missing candidate provenance or a missing hosted observation blocks that case.

## Example

Project P yields [A, B] once each | authorized
empty project Q yields HTTP 200 and no continuation | stale cursor yields
HTTP 409 list_restart_required with zero rows.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-c3-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Save the manifest and product versions before the run. Checkpoint each completed
traversal and control with the viewer alias, statuses, client/wire types and rows.
On resume, verify the deployment and manifest and restart an interrupted traversal
at its first page. Record restoration and ordinary smoke if a fixture control
changed configuration.

## Stop point

Return the candidate SHA, Worker versions, migration revision, fixture manifest,
and redacted page-by-page results. Link evidence to #207 and #148. Identify
which criteria remain open and stop at the qualification report.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
- [Prerequisite stage C1](c1-qualify-per-page-authorization.md)
- [Prerequisite stage C2](c2-qualify-signed-continuation.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
- [Release-owner integrated functional gate](../keto-d-capacity-qualification.md#integrated-functional-gate)
