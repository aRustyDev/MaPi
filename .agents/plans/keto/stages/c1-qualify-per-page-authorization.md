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

## Fixture scope

Use the normal listProjectAdmins client against the local split-owner fixture in
`scripts/test-admin-cursor.mjs` on #380 or its reviewed successor. Declare all
viewer, project and member aliases, equal sort keys, overlapping IDs, page size
and expected order before traversal. Use the fixture's separate local configuration
for evaluator unavailability for its dependency control.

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
- A viewer without project access receives the product's scoped denial
  (HTTP 404 for the concealed-denial fixture) and zero rows.
  A separate point check denies the known ungranted fixture principal.
- The evaluator-unavailable control returns HTTP 503 and zero rows.

## Failure criteria

- Any omission, duplicate, unexpected row, or order mismatch fails membership.
- Empty success returns a continuation, denial or unavailability releases a row,
  or continuation skips per-page authorization. A missing manifest or decision
  observation blocks the relevant assertion.

## Example

The fixture manifest contains members A, B, C. Pages [A, B] and [C] exhaust it.
The authorized empty-project control returns HTTP 200, [], and no continuation.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-c1-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Save the declared manifest before the first page. After each case, record the viewer
alias, ordered member aliases, expected/observed status, row count and whether a
continuation was present. On resume, verify the candidate and manifest. Restart an
interrupted traversal at page one from the same fixture baseline.

## Stop point

Return the candidate SHA, local test command, fixture manifest, and expected
and observed page and denial results. Record C1 separately even if C1 and C2
share a PR. Stop before cursor contract changes or hosted qualification.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
