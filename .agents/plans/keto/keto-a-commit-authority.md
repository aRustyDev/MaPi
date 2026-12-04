# Keto MVP workstream A · Commit authority and revocation

The SQLite-backed MaPi project owner verifies current authorization in the transaction that commits a grant and its success audit. Terra 6.1 takes A1 and A2, starting in parallel with receipts and Admin listing. Sol 6.2 takes A3 in the first hosted slot. [Owner commit gate #67](https://github.com/aRustyDev/MaPi/issues/67) · [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148)

## A1. Map the owner commit check

```text
Act as the workstream A reviewer for MaPi Keto issues #67 and #148.

Context
MaPi admits a grant request before the SQLite project owner commits it. The
review must locate the current-authority check at the committing transaction.
PR #377 supplies local regression evidence. PR #379 adds receipt coverage.

Goals
- Produce a code-path map from the evaluator decision through the owner commit.
- Give A2 an evidence matrix that distinguishes passing assertions, uncovered
  assertions, and assertions the fixture cannot observe.

Non-goals
Source edits, new fixture code, and hosted qualification.

Scope
Read the Admin grant path and its existing local verification. Trace current
authority from the evaluator decision through the project owner's SQLite commit
to the grant and success audit. This stage is read-only.

Prerequisites
Use a checkout containing merged PR #377. Start at
upstream/overlay/apps/api/internal/api/mapi_admin_owner_wasip1.go. Compare
the split-owner regression with the acceptance evidence from PR #379.

Steps and tasks
1. Record the checkout SHA and read the grant owner handler and fixture results.
2. Trace decision provenance, revision comparison, and the point that records
   the grant and audit. Record symbols and file locations for each transition.
3. Match the existing assertions to the four cases in the acceptance criteria.
   Classify each as covered, missing, or blocked, with supporting references.

Acceptance criteria
- Identify the file and symbol that validate authority at the committing
  transaction and the point where the mutation and success audit are recorded.
- Map existing coverage and gaps for acknowledged revoke, stale revision while
  the actor remains authorized, session validity, and missing CSRF.

Failure criteria
- The trace ends at admission and leaves commit authority unverified.
- A verdict lacks a code reference or a corresponding test or evidence gap. Record an unavailable revision or fixture as blocked.

Example
Acknowledged revoke | owner transaction reference |
fixture and SHA | target grant and success audit counts covered | session
observation still required.

Stop point
Return the inspected SHA, code references, and coverage gaps. Hand the report
to A2. If a prerequisite is missing, report the missing revision or evidence
and stop at the read-only boundary.
```

## A2. Verify local commit behavior

```text
Act as the workstream A implementer for MaPi Keto issues #67 and #148.

Context
Issue #67 concerns ownership at the actual commit. A session can remain valid
while the session holder loses grant authority. The local checks distinguish
that case from a changed project revision with an actor who retains authority.

Goals
- Verify zero product effects for a denied create and one audit for the revoke.
- Close local coverage gaps identified by A1 and prepare the evidence for A3.

Non-goals
Shared-staging deployment, list semantics, and receipt replay implementation.

Scope
Use the existing local split-owner fixture with synthetic projects and
principals. Make focused changes to the owner commit check or fixture where
coverage or behavior is missing. Preserve normal session and CSRF checks.

Prerequisites
Use a checkout containing PR #377, the A1 coverage report, and the fixture's
existing local owner observer. Use PR #379 as comparison evidence for receipts.

Steps and tasks
1. Read A1's gap list and pin the local split-owner fixture and persistence path.
2. Check the fixture assertions for commit authority, CSRF, session status,
   and the still-authorized revision control. Fix only gaps within this scope.
3. Run the focused local fixture and collect owner counts and response statuses.
4. Mark which observations the private observer can supply to the release owner.

Acceptance criteria
- Once a revoke is acknowledged with HTTP 204, a pending create under the
  revoked authority is denied. The owner records zero target grants, zero
  create-success audits, and one revoke audit. With receipts enabled, it also
  records zero success receipts for the denied create.
- Verify separately that the original delegate session remains valid.
- The separate stale-revision control rejects the old decision with zero target
  grants and zero create-success audits. A fresh operation confirms the actor
  retains authority.
- A cookie-authenticated write missing CSRF is rejected before mutation.

Failure criteria
- The denied create changes a target grant, creates a success audit or receipt,
  or the revoke lacks exactly one audit.
- Missing CSRF allows a mutation, the old revision is accepted, or the session
  and authorization observations cannot be distinguished. A missing observer
  is an evidence blocker.

Example
Revoke 204 | pending create denied | target grants 0 |
create-success audits 0 | revoke audits 1 | original session valid.

Stop point
Return the reviewed SHA, fixture scope, test results, expected and observed
counts, and any remaining gaps. Identify which results the private observer
can establish. Flag owner handler, Wasm bridge, or SQLite changes for the
receipts and listing lanes. Hand off to Sol before hosted qualification.
```

## A3. Record hosted qualification

```text
Act as the MaPi Keto release owner for the first private Woven qualification
window. Record evidence for issue #148 and the relevant criterion in #67.

Context
The earlier #360 smoke established fresh post-revoke denial on its own
candidate. The hosted synthetic Admin report carries separate regression
evidence. Qualify the exact candidate that will feed the integrated matrix.

Goals
- Obtain hosted evidence for pending-create denial and the independent controls.
- Close the staging window with the ordinary configurations and smoke verified.

Non-goals
Product code changes, production traffic, receipt and list qualification,
and broader cross-owner closure in #67.

Scope
Use the reviewed private-staging candidate and the established synthetic Admin
fixture and owner observer. Keep the existing release queue serialized.

Prerequisites
Require the A2 results, reviewed candidate SHA, approved staging configuration,
and declared fixture scope. Review the earlier PR #360 baseline and the hosted
synthetic Admin evidence in docs/src/reports/keto-private-staging.md. Credit
prior results only where the report establishes the exact candidate and scope.

Steps and tasks
1. Match each A2 assertion to a private fixture or dated observation. Record
   the release owner, candidate, Worker versions, and ordinary configurations.
2. Review the established hosted fixture results and authoritative owner
   observations for the declared synthetic project. Record each criterion
   independently for the candidate under qualification.
3. Confirm the ordinary configuration and smoke when the window ends. Record
   cleanup and smoke results when a qualification assertion fails.

Acceptance criteria
- Record separately the pending-create denial after an acknowledged revoke,
  observed owner grant and audit counts, the stale-revision control, the first
  fresh denial, and continued session validity. Require zero target grants and
  zero create-success audits for the denied create and one committed revoke audit.
- Restore ordinary bindings and control configuration if the fixture changed
  them. Verify those versions with a passing ordinary Admin smoke.

Failure criteria
- A pending create is accepted after acknowledged revoke, owner counts differ
  from the expected values, or the ordinary smoke fails.
- Staging or fixture provenance is unclear, or a required observation is absent.
  Treat the affected criterion as blocked and leave it open.

Example
Pending create denied on candidate X, owner counts
match | first fresh request denied on X | original session valid on X |
ordinary configuration verified on restored version Y.

Stop point
Return redacted results, fixture scope, candidate SHA, deployed Worker versions,
policy and artifact digests, and SQLite migration revision. Record any missing
assertion as open on #148 or #67. Hand off evidence for the assembled two-tenant,
two-project functional matrix. Stop with this qualification result.
```

[Merged fixture #377](https://github.com/aRustyDev/MaPi/pull/377) · [Earlier hosted baseline #360](https://github.com/aRustyDev/MaPi/pull/360) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
