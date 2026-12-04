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

## Scope

Own signed continuation, its client-visible restart result, and validation
inside the SQLite owner read transaction. Coordinate shared owner and schema
changes with the receipts lane.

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

- The cursor binds the viewer, tenant and project, filters and page bounds,
  position, owner generation, graph revision, and policy digest. The owner
  validates the revision within the transaction that returns rows.
- A valid continuation returns the next expected page. Malformed input and
  viewer, scope, or filter mismatches each return zero rows.
- A graph or policy change returns typed HTTP 409 list_restart_required and zero
  rows, including when a grant changes and is later restored. An old owner
  generation cannot resume the view.
- Verify the wire contract through the normal Admin client. PR #380 reported
  mapi.admin_list_restart. Confirm the mapping required for the typed restart
  result and document the private wire contract.

## Failure criteria

- A mismatched cursor returns rows or resumes an old view. A revision change
  returns rows or fails to yield the required typed restart.
- The ordinary client reports a different type or the candidate cannot tie
  revision validation to the read transaction.

## Example

A continuation for fixture revision R1 cannot
resume at R3, even when the ordered membership matches R1. The expected response
is HTTP 409 list_restart_required with zero rows.

## Stop point

Return the reviewed SHA, local cursor results, migration and lifecycle findings,
and a staging smoke for C3. Leave the restart criterion open if the client
assertion is missing. Stop before changing the shared staging environment.

## Related plans

- [Workstream C](../keto-c-admin-listing.md)
- [Prerequisite stage C1](c1-qualify-per-page-authorization.md)
