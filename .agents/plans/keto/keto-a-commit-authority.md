# Keto MVP workstream A · Commit authority and revocation

**Owner** Terra 6.1 implements and verifies A1. Sol 6.2 owns A2 and the shared private-staging release queue. Start A1 in parallel with receipts and Admin listing. A2 has the first hosted slot.

**Goal** The SQLite-backed MaPi project owner verifies current authorization in the transaction that commits a grant and its success audit. Once a revoke is acknowledged, a pending create under the revoked authority cannot commit. Track the MaPi Admin integration in #148 and the owner commit gate in #67. [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Owner commit gate #67](https://github.com/aRustyDev/MaPi/issues/67)

## A1. Verify the owner transaction locally

Start from a current main containing #377. Review `upstream/overlay/apps/api/internal/api/mapi_admin_owner_wasip1.go` and the existing split-owner regression results. Compare the owner-side assertions with the local split fixture in #379. Check that the owner validates the authority revision at the committing SQLite transaction. Make a focused change only where an assertion lacks coverage or fails. Use synthetic projects, authorized fixture principals, and the existing private owner observer. Preserve the normal MaPi Admin session and CSRF checks. [Merged regression fixture #377](https://github.com/aRustyDev/MaPi/pull/377) · [Receipt fixture #379](https://github.com/aRustyDev/MaPi/pull/379)

| Case | Required observation |
| --- | --- |
| Acknowledged revoke takes precedence | The pending create is denied once the revoke has returned `204`. The owner reports zero target grants, zero create-success audits, and exactly one audit for the committed revoke. Where receipts are enabled, the denied create leaves zero success receipts. The original session remains valid. |
| Project revision changes while the actor remains authorized | The owner rejects the decision for the old revision with zero target grants and zero create-success audits. A fresh authorized operation confirms the actor still has grant authority. |
| Missing CSRF | A cookie-authenticated write fails before mutation. |

Give Sol the reviewed SHA, local fixture results with expected and observed owner counts, and the assertions available through the hosted observer. Flag any changes to the owner handler, Wasm bridge, or SQLite transaction so they can be reconciled with the receipts and listing lanes.

## A2. Record hosted qualification

Sol verifies the reviewed candidate, private Woven configuration, and synthetic fixture scope before the hosted qualification. Record the owner counts and separate results for the pending write after revoke, the stale-revision control, the first fresh request after revoke, and session validity. Verify restoration of the ordinary evaluator binding and control configuration and record the ordinary Admin smoke on the restored versions. The 40-status baseline and five audit assertions in #360 are evidence for the earlier candidate. [Hosted baseline #360](https://github.com/aRustyDev/MaPi/pull/360)

**Exit** Return the redacted results, candidate SHA, deployed Worker versions, policy and artifact digests, SQLite migration revision, and fixture scope. Link the report to #148 and the relevant criterion in #67. Identify each case that still lacks hosted evidence. Hand the verified outcomes to Sol for the assembled two-tenant, two-project qualification.
