# Keto MVP C1 · Qualify per-page authorization and membership

Act as the MaPi Keto list implementer for issue #207.

## Context

Issue #207 covers which administrators are visible in an authorized project.
A correct list has deterministic ordering across pages and must distinguish
an authorized empty project from a denied or unavailable request.

## Goals

- Qualify per-page authorization and exact indexed membership.
- Produce a fixture manifest and separate results for empty, denied, and
  unavailable requests.

## Non-goals

Cursor invalidation rules, hosted rollout, and graph policy redesign.

## Scope

Own the normal listProjectAdmins route, scoped owner index, and local list
fixture. Verify the pinned Keto evaluator authorizes every page, including
continuation requests.

## Prerequisites

Start from PR #380 or a reviewed successor containing it. Use
scripts/test-admin-cursor.mjs and applicable fixtures from draft #367. Declare
the synthetic fixture's ordered membership before testing. Include equal sort
keys and overlapping IDs in separate projects or tenants.

## Steps and tasks

1. Trace the list route through the verified viewer, Keto decision, and owner index.
2. Declare a synthetic ordered manifest and its control viewers. Exercise the
   normal client through every page and record the source of each decision.
3. Verify empty success, scoped denial, and unavailability separately. Record
   both status and rows for each case.

## Acceptance criteria

- Traversing all pages yields the exact ordered manifest with each expected
  member appearing once.
- An authorized empty project returns HTTP 200, zero rows, and no continuation.
  Record the viewer's authorization independently.
- A viewer without project access receives scoped denial and zero rows.
  A separate point check denies the known ungranted fixture principal.
- Evaluator unavailability releases zero rows.

## Failure criteria

- Any omission, duplicate, unexpected row, or order mismatch fails membership.
- Empty success returns a continuation, denial or unavailability releases a row,
  or continuation skips per-page authorization. A missing manifest or decision
  observation blocks the relevant assertion.

## Example

The fixture manifest contains members A, B, C. Pages [A, B] and [C] exhaust it.
The authorized empty-project control returns HTTP 200, [], and no continuation.

## Stop point

Return the candidate SHA, local test command, fixture manifest, and expected
and observed page and denial results. Record C1 separately even if C1 and C2
share a PR. Stop before cursor contract changes or hosted qualification.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
