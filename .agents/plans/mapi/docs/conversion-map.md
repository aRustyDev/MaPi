# Conversion map

| Source or service boundary | Workers-first placement | Tradeoff or proof |
| --- | --- | --- |
| Nextgen official login, Console and client-facing protocol | Static Assets and Worker routes backed by explicit MaPi adapters | Pin real browser and SDK calls, compare scoped capabilities and aliases. The Nextgen reference remains usable during transition. |
| Nextgen Go, exact SQL and audit | Go/Wasm and one strongly consistent SQLite Durable Object per project for the retained MaPi-owned state | Preserve type/transaction semantics, writer fences and ownership. Keep asset serving outside the object queue. Cross-owner operations need an explicit coordination proof. |
| Hydra issuer and OAuth state | Private Go/Wasm Worker with hosted PostgreSQL via Hyperdrive | Keep one connection per transaction. Denote hosted PostgreSQL as a retained external store. Validate cancellations, release fencing, and independent recovery. |
| Kratos identity and session authority | Approved private Worker/Wasm and qualified session persistence | Retain existing Nextgen session authority during the guarded bridge. Prove normal frontend use, live session revocation and recovery before switching. |
| Keto relationship decisions | Approved permission adapter, authoritative qualified backend | Preserve MaPi tenant and delegated-grant checks at commit. Existing authorization stays available until decision and evidence are recorded. |
| Talos key lifecycle and optional Oathkeeper | Approved Talos edition/store on private binding. Selected-route edge policy only if approved. | Compare edition, exact key behavior and revocation/reissue before ingress rollout. Key material and authorization decisions need authoritative storage. |
| Audit and selected async effects | Owner transaction for audit and durable intent. Alarms and private Queues for deferred work where selected. | Queues may redeliver. Scope and deduplicate effects and reconcile due work after restart or restore. |
| Independent recovery | Owner fencing, verified archives, versioned state and independent journal/custody where required | DO PITR supports a bookmark recovery domain. Establish independent history and validation before an assembled production restart. |
| Resource pressure | Measure Workers, Wasm, connections and regional data first. | Consider isolated container fallback only for a measured incompatible workload. Keep owner commits and observable evidence consistent. |

[Cloudflare SQLite storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) · [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Hyperdrive architecture](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/) · [Queue delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) · [Ory rollout plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md)

## Cross-authority contracts

The current composition and cutover gates are mapped in [Engineering plan](../PLAN.md). Keep [Hyperdrive query caching disabled](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/) on freshness-sensitive authority reads. Talos verifies the machine credential and Keto supplies any separate resource decision. Kratos invalidates the owning session, MaPi coordinates the fenced release condition, and Hydra reconciles the linked grant. ZITADEL renders the authorized results and handles unavailable or stale browser state. [Cross-workstream blockers](workstream-dependencies.md)
