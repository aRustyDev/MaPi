# Keto MVP workstream B · Transactional grant receipts

**Owner** Sol 6.2 implements B1 and B2 in one isolated worktree. Start B1 in parallel with commit authority and Admin listing. Use separate acceptance results for create and delete, even if both land in one PR.

**Goal** An authorized retry of `createGrant` or `deleteGrant` after a lost reply returns the original terminal result with one product effect and one success audit. Start from #379, `scripts/test-admin-grant-receipts.mjs`, the Admin owner handler, and the SQLite receipt migration. Refresh the PR head and reuse matching acceptance evidence. [Receipt contract #206](https://github.com/aRustyDev/MaPi/issues/206) · [Implementation #379](https://github.com/aRustyDev/MaPi/pull/379)

## B1. Qualify create receipts

Trace the optional `Idempotency-Key` from the normal Admin create route through the owner transaction. Scope the receipt to the tenant, project, logical dataset epoch, verified stable principal, action, and key. Match a canonical body digest and verify current authority before returning a saved result. Record the committing owner generation. Commit the receipt, grant, and success audit together and preserve the behavior for callers that omit the optional key.

| Case | Required observation |
| --- | --- |
| Lost reply and restart | The fixture suppresses the reply after commit and restarts the owner. The same authorized request returns the original terminal result. The owner reports one grant, one terminal receipt, and one create-success audit. |
| Changed body | Reusing the same key for a different body yields a conflict. |
| Independent owners | A second synthetic owner uses its own session and the same key. It receives only its own result. |
| Current authority | A fixture principal whose grant was revoked cannot read the prior result. |
| Atomic rollback | An audit or receipt persistence failure leaves the grant, receipt, and audit in their prior state. |
| Unresolved identifier | The client receives the existing empty, privacy-safe `202`. |

Record the exact responses and owner counts for the real split path. Cite passing checks at the reviewed SHA for cases #379 already covers.

## B2. Qualify delete receipts

Start with a committed synthetic grant and exercise the normal `deleteGrant` route. Run the same acceptance cases as B1. After an authorized retry of a committed delete, verify the original terminal result, an absent grant, one revoke effect, one terminal delete receipt, and exactly one revoke-success audit across both attempts. A failed delete transaction leaves the grant, receipt, and audit in their prior state. Confirm that create and delete have separate receipt identities when a caller uses the same key for both.

**Exit** Provide the reviewer with the PR SHA, test commands, fixture scope, before and after counts for both operations, and SQLite migration and relocation findings. Coordinate changes to the shared owner handler, schema, and CI with the other workstreams. Give the release owner the two hosted smoke cases for the composed candidate. Keep #206 open until it has the required hosted evidence. [Integration gate #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375)
