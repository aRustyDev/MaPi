# Keto MVP workstream A · Commit authority and revocation

The SQLite-backed MaPi project owner verifies current authorization in the transaction that commits a grant and its success audit. Terra 6.1 takes A1 and A2, starting in parallel with receipts and Admin listing. Sol 6.2 takes A3 in the first hosted slot. [Owner commit gate #67](https://github.com/aRustyDev/MaPi/issues/67) · [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148)

## A1. Map the owner commit check

```text
Act as the workstream A reviewer for MaPi Keto issues #67 and #148.

Scope
Read the Admin grant path and its existing local verification. Trace current
authority from the evaluator decision through the project owner's SQLite commit
to the grant and success audit. This stage is read-only.

Prerequisites
Use a checkout containing merged PR #377. Start at
upstream/overlay/apps/api/internal/api/mapi_admin_owner_wasip1.go. Compare
the split-owner regression with the acceptance evidence from PR #379.

Acceptance criteria
- Identify the file and symbol that validate authority at the committing
  transaction and the point where the mutation and success audit are recorded.
- Map existing coverage and gaps for acknowledged revoke, stale revision while
  the actor remains authorized, session validity, and missing CSRF.

Stop point
Return the inspected SHA, code references, and coverage gaps. Hand the report
to A2. If a prerequisite is missing, report the missing revision or evidence
and stop at the read-only boundary.
```

## A2. Verify local commit behavior

```text
Act as the workstream A implementer for MaPi Keto issues #67 and #148.

Scope
Use the existing local split-owner fixture with synthetic projects and
principals. Make focused changes to the owner commit check or fixture where
coverage or behavior is missing. Preserve normal session and CSRF checks.

Prerequisites
Use a checkout containing PR #377, the A1 coverage report, and the fixture's
existing local owner observer. Use PR #379 as comparison evidence for receipts.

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

Scope
Use the reviewed private-staging candidate and the established synthetic Admin
fixture and owner observer. Keep the existing release queue serialized.

Prerequisites
Require the A2 results, reviewed candidate SHA, approved staging configuration,
and declared fixture scope. Review the earlier PR #360 baseline and the hosted
synthetic Admin evidence in docs/src/reports/keto-private-staging.md. Credit
prior results only where the report establishes the exact candidate and scope.

Acceptance criteria
- Record separately the pending-create denial after an acknowledged revoke,
  observed owner grant and audit counts, the stale-revision control, the first
  fresh denial, and continued session validity. Require zero target grants and
  zero create-success audits for the denied create and one committed revoke audit.
- Restore ordinary bindings and control configuration if the fixture changed
  them. Verify those versions with a passing ordinary Admin smoke.

Stop point
Return redacted results, fixture scope, candidate SHA, deployed Worker versions,
policy and artifact digests, and SQLite migration revision. Record any missing
assertion as open on #148 or #67. Hand off evidence for the assembled two-tenant,
two-project functional matrix. Stop with this qualification result.
```

[Merged fixture #377](https://github.com/aRustyDev/MaPi/pull/377) · [Earlier hosted baseline #360](https://github.com/aRustyDev/MaPi/pull/360) · [Hosted synthetic Admin evidence](../../../docs/src/reports/keto-private-staging.md#hosted-synthetic-admin)
