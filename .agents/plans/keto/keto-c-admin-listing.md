# Keto MVP workstream C · Admin listing and cursors

Every `listProjectAdmins` page uses current Keto authority and the project owner’s indexed read. A signed continuation identifies the authorized view it can resume. Terra 6.1 takes C1 and C2 in one isolated checkout. Sol 6.2 owns C3. Start C1 alongside authority and receipts. [Listing contract #207](https://github.com/aRustyDev/MaPi/issues/207) · [Implementation #380](https://github.com/aRustyDev/MaPi/pull/380) · [Predecessor #367](https://github.com/aRustyDev/MaPi/pull/367)

## C1. Qualify per-page authorization and membership

```text
Act as the MaPi Keto list implementer for issue #207.

Context
Issue #207 covers which administrators are visible in an authorized project.
A correct list has deterministic ordering across pages and must distinguish
an authorized empty project from a denied or unavailable request.

Goals
- Qualify per-page authorization and exact indexed membership.
- Produce a fixture manifest and separate results for empty, denied, and
  unavailable requests.

Non-goals
Cursor invalidation rules, hosted rollout, and graph policy redesign.

Scope
Own the normal listProjectAdmins route, scoped owner index, and local list
fixture. Verify the pinned Keto evaluator authorizes every page, including
continuation requests.

Prerequisites
Start from PR #380 or a reviewed successor containing it. Use
scripts/test-admin-cursor.mjs and applicable fixtures from draft #367. Declare
the synthetic fixture's ordered membership before testing. Include equal sort
keys and overlapping IDs in separate projects or tenants.

Steps and tasks
1. Trace the list route through the verified viewer, Keto decision, and owner index.
2. Declare a synthetic ordered manifest and its control viewers. Exercise the
   normal client through every page and record the source of each decision.
3. Verify empty success, scoped denial, and unavailability separately. Record
   both status and rows for each case.

Acceptance criteria
- Traversing all pages yields the exact ordered manifest with each expected
  member appearing once.
- An authorized empty project returns HTTP 200, zero rows, and no continuation.
  Record the viewer's authorization independently.
- A viewer without project access receives scoped denial and zero rows.
  A separate point check denies the known ungranted fixture principal.
- Evaluator unavailability releases zero rows.

Failure criteria
- Any omission, duplicate, unexpected row, or order mismatch fails membership.
- Empty success returns a continuation, denial or unavailability releases a row,
  or continuation skips per-page authorization. A missing manifest or decision
  observation blocks the relevant assertion.

Example
The fixture manifest contains members A, B, C. Pages [A, B] and [C] exhaust it.
The authorized empty-project control returns HTTP 200, [], and no continuation.

Stop point
Return the candidate SHA, local test command, fixture manifest, and expected
and observed page and denial results. Record C1 separately even if C1 and C2
share a PR. Stop before cursor contract changes or hosted qualification.
```

## C2. Qualify signed continuation and restart behavior

```text
Act as the MaPi Keto cursor implementer for issue #207.

Context
A signed cursor represents a specific view of the graph. Visible membership
can return to its previous value after a change, while the graph revision still
requires a restart. The client-visible restart type is part of #207.

Goals
- Qualify view binding and revision checks inside the owner read transaction.
- Establish the typed restart contract through the normal Admin client.

Non-goals
A public API expansion, evaluator policy redesign, and shared-staging changes.

Scope
Own signed continuation, its client-visible restart result, and validation
inside the SQLite owner read transaction. Coordinate shared owner and schema
changes with the receipts lane.

Prerequisites
Use the reviewed C1 path from PR #380 or its successor and the local fixture
in scripts/test-admin-cursor.mjs. Review the migration and owner restart,
recovery, and relocation behavior before proposing a deployable slice.

Steps and tasks
1. Trace the signed claims and the revision read inside the SQLite transaction.
2. Verify the valid continuation, invalid-cursor controls, revision changes,
   and owner generation cases in the existing local synthetic fixture.
3. Observe the restart type at the client boundary and document any mapping.
   Review restart, migration, recovery, and relocation implications.

Acceptance criteria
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

Failure criteria
- A mismatched cursor returns rows or resumes an old view. A revision change
  returns rows or fails to yield the required typed restart.
- The ordinary client reports a different type or the candidate cannot tie
  revision validation to the read transaction.

Example
A continuation for fixture revision R1 cannot
resume at R3, even when the ordered membership matches R1. The expected response
is HTTP 409 list_restart_required with zero rows.

Stop point
Return the reviewed SHA, local cursor results, migration and lifecycle findings,
and a staging smoke for C3. Leave the restart criterion open if the client
assertion is missing. Stop before changing the shared staging environment.
```

## C3. Qualify the list contract on the composed candidate

```text
Act as the MaPi Keto release owner for the hosted list criteria in issues
#207 and #148.

Context
Local list and cursor cases establish the contract before deployment. The
hosted report gives #207 and #148 evidence from the normal MaPi Admin client on
the assembled private candidate.

Goals
- Verify hosted list membership and continuation behavior on a single candidate.
- Return a redacted result for each authorized, empty, denied, and restart case.

Non-goals
Schema patching during the run, public rollout, and closing other integration
criteria in #148.

Scope
Use the normal Admin client on the reviewed private Woven candidate with
synthetic viewers, lists, and expected membership.

Prerequisites
Require reviewed C1 and C2 results, migration and lifecycle findings, a
serialized staging slot after A3, and the exact assembled candidate. Review
docs/src/reports/keto-private-staging.md for earlier hosted list evidence.

Steps and tasks
1. Match the C1 and C2 fixture manifest, lifecycle findings, and client contract
   to the candidate and approved staging scope.
2. Collect hosted client statuses, page membership, terminal continuations,
   and restart outcomes in the synthetic fixture.
3. Compare each result with the manifest, preserve the exact observed error
   type, and submit the redacted evidence to the integrated gate.

Acceptance criteria
- Observe exact ordered membership, authorized empty HTTP 200 with zero rows
  and no continuation, scoped denial, and fail-closed evaluator unavailability.
- Verify the next expected page for a valid continuation and typed HTTP 409
  list_restart_required with zero rows after graph or policy changes, including
  a reverted grant change.

Failure criteria
- Declared membership or ordering differs, a denied or unavailable request
  returns rows, or a stale cursor returns rows or the wrong response type.
- Missing candidate provenance or a missing hosted observation blocks that case.

Example
Project P yields [A, B] once each | authorized
empty project Q yields HTTP 200 and no continuation | stale cursor yields
HTTP 409 list_restart_required with zero rows.

Stop point
Return the candidate SHA, Worker versions, migration revision, fixture manifest,
and redacted page-by-page results. Link evidence to #207 and #148. Identify
which criteria remain open and stop at the qualification report.
```

[Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
