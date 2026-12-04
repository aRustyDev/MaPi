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

## Scope

Use the normal Admin client on the reviewed private Woven candidate with
synthetic viewers, lists, and expected membership.

## Prerequisites

Require reviewed C1 and C2 results, migration and lifecycle findings, a
serialized staging slot after A3, and the exact assembled candidate. Review
docs/src/reports/keto-private-staging.md for earlier hosted list evidence.

## Steps and tasks

1. Match the C1 and C2 fixture manifest, lifecycle findings, and client contract
   to the candidate and approved staging scope.
2. Collect hosted client statuses, page membership, terminal continuations,
   and restart outcomes in the synthetic fixture.
3. Compare each result with the manifest, preserve the exact observed error
   type, and submit the redacted evidence to the integrated gate.

## Acceptance criteria

- Observe exact ordered membership, authorized empty HTTP 200 with zero rows
  and no continuation, scoped denial, and fail-closed evaluator unavailability.
- Verify the next expected page for a valid continuation and typed HTTP 409
  list_restart_required with zero rows after graph or policy changes, including
  a reverted grant change.

## Failure criteria

- Declared membership or ordering differs, a denied or unavailable request
  returns rows, or a stale cursor returns rows or the wrong response type.
- Missing candidate provenance or a missing hosted observation blocks that case.

## Example

Project P yields [A, B] once each | authorized
empty project Q yields HTTP 200 and no continuation | stale cursor yields
HTTP 409 list_restart_required with zero rows.

## Stop point

Return the candidate SHA, Worker versions, migration revision, fixture manifest,
and redacted page-by-page results. Link evidence to #207 and #148. Identify
which criteria remain open and stop at the qualification report.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
- [Prerequisite stage C1](c1-qualify-per-page-authorization.md)
- [Prerequisite stage C2](c2-qualify-signed-continuation.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
