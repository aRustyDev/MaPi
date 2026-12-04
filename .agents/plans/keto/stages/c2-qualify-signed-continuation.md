# Keto MVP C2 · Qualify signed continuation and restart behavior

Act as the MaPi Keto cursor implementer for issue #207.

## Context

A signed cursor represents a specific view of the graph. Visible membership
can return to its previous value after a change, while the graph revision still
requires a restart. The client-visible restart type is part of #207.

## Goals

- Qualify view binding and revision checks inside the owner read transaction.
- Establish the typed restart contract through the normal Admin client.

## Non-goals

A public API expansion, evaluator policy redesign, and shared-staging changes.

## Fixture scope

Use the normal client and the checked-in cursor cases in the local
`scripts/test-admin-cursor.mjs` fixture. Obtain the continuation from the
synthetic viewer's ordinary first page. Use fixed viewer, project, filter and
revision cases from the C1 manifest. Record response types and row counts.
Coordinate owner and schema changes with the receipts lane.

## Prerequisites

Use the reviewed C1 path from PR #380 or its successor and the local fixture
in scripts/test-admin-cursor.mjs. Review the migration and owner restart,
recovery, and relocation behavior before proposing a deployable slice.

## Steps and tasks

1. Trace the signed claims and the revision read inside the SQLite transaction.
2. Verify the valid continuation, invalid-cursor controls, revision changes,
   and owner generation cases in the existing local synthetic fixture.
3. Observe the restart type at the client boundary and document any mapping.
   Review restart, migration, recovery, and relocation implications.

## Acceptance criteria

- The cursor binds viewer, tenant and project, filters and page bounds, position,
  owner generation, graph revision and policy digest. The owner validates the
  revision in the transaction that returns rows.
- A valid continuation returns the next expected page. The malformed and
  wrong-scope controls return HTTP 400 with zero rows. Viewer and filter mismatches
  release zero rows. Record the actual status for each.
- A graph or policy change, including a reverted grant change, requires HTTP 409
  with zero rows. An old owner generation cannot resume the view.
- Assert both boundaries in one ordinary-client test. Capture the private wire
  error (`mapi.admin_list_restart` on #380) and verify the client exposes
  `list_restart_required`. Record a missing mapping or differing type as an
  open contract discrepancy and link the failing assertion.

## Failure criteria

- A mismatched cursor returns rows or resumes an old view. A revision change
  returns rows or fails to yield the required typed restart.
- The ordinary client reports a different type or the candidate cannot tie
  revision validation to the read transaction.

## Example

A continuation for fixture revision R1 cannot
resume at R3, even when the ordered membership matches R1. The expected response
is HTTP 409 list_restart_required with zero rows.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-c2-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Checkpoint each cursor case by fixture alias and graph revision, recording HTTP
status, wire type, client type and row count. On resume, recreate the starting view
and obtain a new fixture-issued continuation for an interrupted case. Persist only
the assertions and aliases.

## Stop point

Return the reviewed SHA, local cursor results, migration and lifecycle findings,
and a staging smoke for C3. Leave the restart criterion open if the client
assertion is missing. Stop before changing the shared staging environment.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
- [Prerequisite stage C1](c1-qualify-per-page-authorization.md)
