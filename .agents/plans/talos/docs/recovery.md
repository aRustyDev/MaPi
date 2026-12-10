# Recovery, acknowledgments and handoff

## Failure objectives

| Stage | Acknowledgment and authority | Qualification |
| --- | --- | --- |
| Prototype and hosted shadow | The selected SQLite or database transaction records the lifecycle result and its scoped replay metadata before success. Fresh issue/rotate may deliver the secret once. | Process/Worker restart with the same persistent storage loses zero acknowledged writes in the fixture. Primary replacement remains fenced at this stage. |
| Production issued-key profile | Success for issue, revoke, rotation or any access-affecting scope change means current eligibility, durable redacted receipt and committed policy generation can be recovered. | RPO zero acknowledged access-affecting mutations for loss of one project primary while independent backup/log and the key authority survive. RTO ≤60 minutes from detection and fence to verified reopen at the approved cohort limit. |

The receipt contains opaque operation ID, project owner, result/key metadata digest, lifecycle and policy generation, and acknowledgment observation. It contains no raw key or signing data. A receipt can justify the expected outcome during the drill. The recovery store must hold enough state to reproduce it. Defer reopening if policy history, lineage, backup or required verification key epochs cannot be authenticated.

## Select the mechanism with the edition

- For qualified PostgreSQL, prove that the primary failover or WAL retention/restore configuration contains every acknowledged lifecycle transaction after the base backup. Verify provider and endpoint behavior with a real isolated fault and application-level receipts.
- For DO SQLite, choose a verified snapshot and a separately permissioned authenticated redo journal containing lifecycle data, request receipts, scoped ownership and pinned secret references. Before production acknowledgment, seal the redo record and its ordered head outside the graph primary. Verify write ordering, retry after ambiguous seal responses and stale generation rejection. An R2 implementation uses create-only immutable records and conditional head compare-and-swap, with a recovery authority that survives the scoped fault. Keep signing material in the approved secret authority.
- Use the approved off-primary control boundary to fence ingress and generation changes during interruption and cutover. Keep one writer for each project. A mismatch between the control generation and recovered data keeps the project unavailable. A same-object recovery capability alone does not prove replacement-primary survival.

## Isolated recovery drill

Take an authenticated backup of a project with two usable keys. Acknowledge a later revoke on the first and a atomic rotation to narrower scopes on the second. Collect the successful receipts independently in the test driver. Fence and replace the primary, restore from the snapshot and the sealed mutations, and compare project, key identity, lifecycle and policy generation against the receipts. Verify the first key and old rotation key deny, and the new key only authorizes its retained scope, when verifying the replacement before and after reopening and a neighboring project remains isolated. Re-run with missing or corrupt redo, inaccessible key epoch, and a stale control generation. Expect unavailable verification and zero reopened dispatches.

Rehearse rollback after acknowledged mutations, with only one authorized writer. Fence ingress during authority transfer and reconcile all accepted mutations before activating the replacement or rollback candidate. Retain terminal states and administrative evidence. Cite the Talos evidence in the combined MaPi readiness process.

[Recovery issue](github-issues.md#w-007) · [Handoff issue](github-issues.md#w-008) · [Cloudflare SQLite recovery](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) · [R2 consistency](https://developers.cloudflare.com/r2/reference/consistency/)
