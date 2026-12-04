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

## Scope

Use the existing local split-owner fixture with synthetic projects and
principals. Make focused changes to the owner commit check or fixture where
coverage or behavior is missing. Preserve normal session and CSRF checks.

## Prerequisites

Use a checkout containing PR #377, the A1 coverage report, and the fixture's
existing local owner observer. Use PR #379 as comparison evidence for receipts.

## Steps and tasks

1. Read A1's gap list and pin the local split-owner fixture and persistence path.
2. Check the fixture assertions for commit authority, CSRF, session status,
   and the still-authorized revision control. Fix only gaps within this scope.
3. Run the focused local fixture and collect owner counts and response statuses.
4. Mark which observations the private observer can supply to the release owner.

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

## Stop point

Return the reviewed SHA, fixture scope, test results, expected and observed
counts, and any remaining gaps. Identify which results the private observer
can establish. Flag owner handler, Wasm bridge, or SQLite changes for the
receipts and listing lanes. Hand off to Sol before hosted qualification.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
- [Prerequisite stage A1](a1-map-owner-commit-check.md)
