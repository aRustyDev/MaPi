# Talos Authority · PoC SPEC

**First needed at PoC.** The local experiment Worker and its project object perform Authority’s job. The dedicated private service name and callers arrive at MVP.

**PoC** → [Prototype](../../01-prototype/workers/authority.md) → [MVP](../../02-mvp/workers/authority.md) → [Production](../../../../../../docs/src/talos/workers/authority.md)

## Stage contract

The pinned Talos OSS v26.2.0 Go/Wasm handler must agree with the native oracle on the selected issue, direct verify, rotate and revoke calls. A fresh issue returns 201, the key’s Location and its one-time secret. Repeating the client request ID returns the same ID with the secret omitted. A completed rotation immediately retires the predecessor. Define success here as a committed change on the local project primary.

## Callers, bindings and state

The generated SDK and HTTP harness call the loopback Worker. Synthetic project tokens select one of two named `TalosProject` SQLite DOs via the experiment’s `PROJECTS` binding. The per-project object owns key rows and the transaction. The experiment provides a disposable HMAC and temporary local storage. Fixture code may hold a credential in memory for verification. Record only redacted results, versions and artifact digests. No Recovery RPC or broker participates. [Local experiment and results](../../../../../../docs/reports/talos/local-poc.md)

## Qualification for Prototype

Match the native and Worker responses, reject a credential in the neighboring project, then inject a failure between successor insertion and predecessor retirement. The predecessor must still verify and the row count must match the baseline. Restart workerd with the same storage and check that the revoked key still denies and the neighbor remains usable. W-001 evidence may be reused for the matching pin and profile. Prototype adds requester-bound receipts, durable audit, inventory and trusted-time expiry.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#runtime-provenance-and-isolation) · [Owning task](../../../delivery/implementation-tasks.md#task-runtime) · [Stage gate](../../../delivery/implementation-tasks.md#gate-poc)
