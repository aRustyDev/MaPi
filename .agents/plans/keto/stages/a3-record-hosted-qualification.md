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

## Scope

Use the reviewed private-staging candidate and the established synthetic Admin
fixture and owner observer. Keep the existing release queue serialized.

## Prerequisites

Require the A2 results, reviewed candidate SHA, approved staging configuration,
and declared fixture scope. Review the earlier PR #360 baseline and the hosted
synthetic Admin evidence in docs/src/reports/keto-private-staging.md. Credit
prior results only where the report establishes the exact candidate and scope.

## Steps and tasks

1. Match each A2 assertion to a private fixture or dated observation. Record
   the release owner, candidate, Worker versions, and ordinary configurations.
2. Review the established hosted fixture results and authoritative owner
   observations for the declared synthetic project. Record each criterion
   independently for the candidate under qualification.
3. Confirm the ordinary configuration and smoke when the window ends. Record
   cleanup and smoke results when a qualification assertion fails.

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

## Stop point

Return redacted results, fixture scope, candidate SHA, deployed Worker versions,
policy and artifact digests, and SQLite migration revision. Record any missing
assertion as open on #148 or #67. Hand off evidence for the assembled two-tenant,
two-project functional matrix. Stop with this qualification result.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
- [Prerequisite stage A2](a2-verify-local-commit-behavior.md)
