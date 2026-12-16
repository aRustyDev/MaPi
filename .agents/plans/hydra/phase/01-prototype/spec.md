# Hydra Prototype specification

Retained, fixture-free pair with real Nextgen browser/login/consent, S256, opaque grant regression, local fences and alarms. Verify actual staging identity, exercise host-level failure behavior, and resolve the prior-release or first-release disposition.

**Control.** Scoped operator procedures provision synthetic projects and clients through the current state owners. [Worker specification](../../../../../docs/src/hydra/workers/control.md#prototype)

**Edge.** The public MaPi app performs the Edge role and calls the private Issuer. Session code in the app resolves the registered origin and owner. The app serves the pinned login asset. [Worker specification](../../../../../docs/src/hydra/workers/edge.md#prototype)

**Issuer.** The private Issuer uses real Nextgen authority and owns clients, grants, receipts, release fences and bounded alarm cleanup in its SQLite DO. [Worker specification](../../../../../docs/src/hydra/workers/issuer.md#prototype)

**Jobs.** The Issuer DO commits closure and cleanup work together, persists its cursor and resumes through alarms. [Worker specification](../../../../../docs/src/hydra/workers/jobs.md#prototype)

**Session.** Nextgen in the public MaPi app owns project registry, browser and session state. Private calls provide the B04 and B05 equivalents, with B06-equivalent owner access. [Worker specification](../../../../../docs/src/hydra/workers/session.md#prototype)

## Acceptance

Link the reviewed implementation and pinned prototype to transaction affinity, denied runtime DDL, hosted login and consent, strict rotation, and unavailable-authority evidence for its storage design. W-001 requires matching build evidence for each candidate. The SQLite equivalents use one DO transaction and startup-only schema migrations.

For changed private contracts, qualify caller/reader compatibility and deadlines. Exercise keyed logout completion on the serving composition before promising repeatable cookie clearing. For the next namespace, record exclusive creation or a reviewed predecessor migration and drain. H14 joins H13 hosted results to W-001 evidence on the exact opaque pair. [Prototype approval sequence](../../delivery-roadmap/index.md#approvals-during-prototype)

[Qualification tasks](tasks.md) · [Phase plan](plan.md) · [Workstream specification](../../SPEC.md) · [Delivery contracts](../../delivery/index.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Hydra OBS-v1](../../observability.md#task-observe).
