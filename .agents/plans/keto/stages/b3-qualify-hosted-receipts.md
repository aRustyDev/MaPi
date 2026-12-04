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

## Scope

Qualify the normal createGrant and deleteGrant paths on the reviewed private
Woven candidate with synthetic grants and the private owner observer.

## Prerequisites

Require reviewed B1 and B2 results, migration and relocation findings, the
serialized staging slot after A3, and the exact candidate and fixture scope.
Review docs/src/reports/keto-private-staging.md for prior hosted evidence.

## Steps and tasks

1. Match the B1 and B2 results and migration findings to the reviewed candidate.
2. Use the existing private synthetic Admin fixture and observer to collect
   results for the normal create and delete routes. Review restart evidence
   and record the observed effect, receipt, and audit totals per operation.
3. Record each remaining criterion and link the candidate-specific report.

## Acceptance criteria

- Record independent results for create and delete after a lost reply and
  restart. Verify the original terminal result, one product effect, one
  terminal receipt, and one success audit for each action.
- Record changed-body conflict, independent owner scope, current authorization,
  rollback, and unresolved-identifier HTTP 202 for each action. Identify any
  assertion for which the candidate lacks hosted evidence.

## Failure criteria

- Either action duplicates or changes its product effect or success audit,
  returns the wrong result, or exposes a receipt outside authorized scope.
- An uncovered restart or rollback assertion, unverified candidate identity,
  or unavailable authoritative counts blocks the associated criterion.

## Example

Create replay passed and delete replay passed on candidate
X, with separate one-effect/one-audit rows. A missing hosted rollback result is
listed as blocked with its local evidence linked.

## Stop point

Return redacted expected and observed responses and owner counts, reviewed SHA,
Worker versions, and migration revision. Link the evidence to #206 and the
integrated functional gate in #148. Stop at the qualification report and keep
any unsupported issue criterion open.

## Related plans

- [Workstream B](../keto-b-transactional-receipts.md)
- [Prerequisite stage B1](b1-qualify-create-receipts.md)
- [Prerequisite stage B2](b2-qualify-delete-receipts.md)
- [Prerequisite stage A3](a3-record-hosted-qualification.md)
