# Talos Recovery · PoC SPEC

**PoC placement.** Recovery is deferred. The experiment harness observes the local primary. Independent control first needs a private Worker for MVP staging drills.

**PoC** → [Prototype](../../01-prototype/workers/recovery.md) → [MVP](../../02-mvp/workers/recovery.md) → [Production](../../../../../../docs/src/talos/workers/recovery.md)

## Stage contract

The only recovery claim is rollback within one SQLite transaction and restart of the same project object using the same storage. The witness is the test driver’s before/after observation of key eligibility and row counts. Preserve the source and artifact revisions, project scope and fault point with those results.

## Callers, bindings and state

The local harness requests a controlled rotation failure and restarts workerd. Authority’s SQLite DO is the sole durable state. There is no Recovery caller, `RECOVERY_FENCE` binding, Control DO, R2 backup, custody key or Workflow. Losing the only copy of the project data is outside this experiment. [PoC fault model and evidence](../../../../../../docs/reports/talos/local-poc.md)

## Qualification for Prototype

After injected failure, verify the original key is usable and no successor was committed. After restart, verify an already-revoked key still denies and the neighbor remains usable. These observations qualify the same-primary baseline for Prototype journal/reconstruction fixtures. W-001 can close without a Recovery deployment.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#key-custody-and-recovery) · [Owning task](../../../delivery/implementation-tasks.md#task-runtime) · [Stage gate](../../../delivery/implementation-tasks.md#gate-poc)
