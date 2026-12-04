# Keto MVP A2 · Verify local commit behavior

Act as the workstream A implementer for MaPi Keto issues #67 and #148.

## Context

Issue #67 concerns ownership at the actual commit. A session can remain valid
while the session holder loses grant authority. The local checks distinguish
that case from a changed project revision with an actor who retains authority.

## Goals

- Verify zero product effects for a denied create and one audit for the revoke.
- Close local coverage gaps identified by A1 and prepare the evidence for A3.

## Non-goals

Shared-staging deployment, list semantics, and receipt replay implementation.

## Fixture scope

Use the loopback split-owner caller `src/workers/keto-admin/held-local.mjs` and
its local evaluator with disposable workerd state and run-scoped synthetic projects
and sessions. Use the local revoked-actor regression from #379 where available.
Read the selected local config, confirm its persistence directory, and use the
fixture's deterministic ordering and ordinary Admin client. Own focused fixes to
the product commit check or its local coverage.

## Prerequisites

Use a checkout containing PR #377, the A1 coverage report, and the fixture's
existing local owner observer. Use PR #379 as comparison evidence for receipts.

## Steps and tasks

1. Read the A1 map. Record the fixture scripts, persistence directory alias,
   effective local bindings and baseline owner counts.
2. Use separate cases for the revoked actor and the still-authorized actor whose
   revision changed. For the revoked actor, record the pending operation's status, the original session check and the
   owner counts as three separate observations.
3. Run the fixture's missing-CSRF control and record denial before mutation.
   Fix gaps within this stage and rerun affected cases.
4. Identify the observations the release owner can repeat with the product observer.

## Acceptance criteria

- Once a revoke is acknowledged with HTTP 204, a pending create under the
  revoked authority is denied. The owner records zero target grants, zero
  create-success audits, and one revoke audit. With receipts enabled, it also
  records zero success receipts for the denied create.
- Verify separately that the original delegate session remains valid.
- The separate stale-revision control rejects the old decision with zero target
  grants and zero create-success audits. A fresh operation confirms the actor
  retains authority.
- A cookie-authenticated write missing CSRF is rejected before mutation.

## Failure criteria

- The denied create changes a target grant, creates a success audit or receipt,
  or the revoke lacks exactly one audit.
- Missing CSRF allows a mutation, the old revision is accepted, or the session
  and authorization observations cannot be distinguished. A missing observer
  is an evidence blocker.

## Example

Revoke 204 | pending create denied | target grants 0 |
create-success audits 0 | revoke audits 1 | original session valid.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-a2-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Record the last completed fixture case, count baseline and pending source changes.
On resume, compare the checkout and fixture state with the record. If state was
discarded or an operation's outcome is uncertain, start the affected case with fresh
disposable state and keep the earlier evidence separately.

## Stop point

Return the reviewed SHA, fixture scope, test results, expected and observed
counts, and any remaining gaps. Identify which results the private observer
can establish. Flag owner handler, Wasm bridge, or SQLite changes for the
receipts and listing lanes. Hand off to Sol before hosted qualification.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
- [Prerequisite stage A1](a1-map-owner-commit-check.md)
