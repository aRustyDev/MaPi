# Talos Prototype specification

Private synthetic operator and project services demonstrate scoped lifecycle and inventory. A lost reply or same-object restart preserves one terminal outcome.

**Admin.** Replace the PoC project token with a project-, principal- and action-scoped authorization fixture. Model two distinct paths. List and detail use an approved bounded read projection. Issue, rotate, revoke and rotation receipt lookup require an owner-prepared command. Binding a receipt lookup to its initiating principal and predecessor protects rotation history. The owner must recheck the current route and grant projection after the policy evaluation returns. [Worker specification](workers/admin.md)

**Authority.** Commit the lifecycle effect, requester/digest receipt, intent disposition and scoped audit in one project transaction. Stable issue replay returns only metadata and Location. A fresh repeated revoke conflicts, while resolution of the original nonce returns its recorded outcome. List/detail returns only approved metadata, ordered by descending key ID, with authenticated project/filter-bound cursors. Read current status and trusted expiry synchronously. The optional direct-only usage fixture may update version-checked last-used metadata. [Worker specification](workers/authority.md)

**Jobs.** Unlike PoC harness observations, the audit row is part of each authorized lifecycle transaction. Retain the scoped operation identity, type, key generation and disposition needed for later observation. Derive a redacted export fixture with the v1 fields for version, opaque event ID, opaque project reference, operation, sequence and UTC timestamp. Raw keys, principals, grants and request bodies stay out of the projection. [Worker specification](workers/jobs.md)

**Recovery.** Move beyond PoC restart evidence by specifying how a project journal distinguishes applied, rejected, cancelled and still-uncertain operations. A missing journal row after a timeout cannot clear the owner barrier. Record the identity needed by a future independent seal, including the project, admitted writer/generation, nonce, canonical argument digest, expected sequence and prior head. Design checkpoint and redo fixtures containing redacted receipts, epoch references and terminal history. [Worker specification](workers/recovery.md)

## Acceptance

The approved artifact passes the lifecycle cases, including lost replies and concurrent rotations. Identical issue retries reveal metadata only. Rotation and revoke establish the intended deny boundary, and namespace, pagination and no-history fixtures pass.

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Talos OBS-v1](../../observability.md#task-observe).
