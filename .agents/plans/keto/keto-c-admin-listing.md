# Keto MVP workstream C · Admin listing and cursors

**Owner** Terra 6.1 implements C1 and C2 in one isolated worktree. Start C1 in parallel with commit authority and transactional receipts. Sol 6.2 owns shared staging and the composed qualification.

**Goal** Each `listProjectAdmins` page uses current Keto authority and the project owner’s indexed read. Each signed continuation identifies the authorized view it can resume. Start from #380 and `scripts/test-admin-cursor.mjs`. Reuse relevant fixtures from predecessor draft #367 and confirm passing results at the reviewed SHA. [Listing contract #207](https://github.com/aRustyDev/MaPi/issues/207) · [Implementation #380](https://github.com/aRustyDev/MaPi/pull/380) · [Predecessor #367](https://github.com/aRustyDev/MaPi/pull/367)

## C1. Qualify per-page authorization and membership

Follow the normal MaPi Admin list route from the verified viewer through the pinned Keto evaluator to the scoped owner index. Verify authorization on every page, including continuations. Declare the expected member IDs and order in the synthetic fixture before testing. Include equal sort keys and overlapping IDs in separate scopes.

| Case | Required observation |
| --- | --- |
| Populated project | Traversing all pages yields the exact ordered manifest, with each member appearing once. |
| Authorized empty project | The client receives `200`, zero rows, and no continuation. Record that the viewer was authorized. |
| Viewer lacks project access | The normal client receives scoped denial and zero rows. An independent point check denies the known ungranted principal. |
| Evaluator unavailable | The request releases zero rows. |

Record the fixture manifest and each page’s expected and observed membership. Give C1 its own acceptance result even if it shares a PR with C2.

## C2. Qualify signed continuation and the restart response

Bind the signed cursor to the viewer, tenant and project, filters and page bounds, position, owner generation, graph revision, and policy digest. Verify the recorded revision in the same owner read transaction that returns rows. Review the SQLite migration and restart, recovery, and relocation behavior before marking the slice ready for deployment.

| Case | Required observation |
| --- | --- |
| Valid continuation | The client receives the next expected page. |
| Invalid or mismatched continuation | Malformed input and a mismatch in viewer, scope, or filter each return zero rows. |
| Graph or policy revision changes | The client receives typed `409 list_restart_required` with zero rows. A grant change followed by restoration also requires restart. |
| Owner generation changes | The old continuation cannot resume its view. |

Draft #380 reported `mapi.admin_list_restart`. Verify the mapping to `list_restart_required` at the normal client, cover it with the cursor fixture, and document the private extension’s wire contract. Keep the criterion open until that client assertion passes.

**Exit** Return the reviewed SHA, test commands, fixture manifest, page and error outcomes, and migration and lifecycle findings. Hand Sol a private-staging listing smoke and identify open criteria in #207. Coordinate owner and SQLite changes with the receipts lane before shared review. [Admin integration #148](https://github.com/aRustyDev/MaPi/issues/148) · [Real Admin CI #375](https://github.com/aRustyDev/MaPi/pull/375)
