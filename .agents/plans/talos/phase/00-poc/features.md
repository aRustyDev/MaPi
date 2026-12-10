# Talos PoC features

A disposable local Worker, project SQLite DOs and the pinned native Talos oracle demonstrate one synthetic issued-key lifecycle.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Issue, rotate and revoke machine keys](f-001-issued-key-lifecycle.md) | Mint a synthetic key once and verify it. Keep plaintext out of storage and evidence. Roll back an interrupted rotation. After successful rotation or revoke the predecessor denies. |
| [F-002 List and inspect issued key metadata](f-002-key-inventory.md) | Seed local data and compare selected fields. Pagination can wait. |
| [C-001 Pinned release, client and route conformance](c-001-wire-provenance.md) | Pin Talos OSS v26.2.0, native server, generated SDK, Wasm and workerd. Compare one synthetic lifecycle. Pin one wire/schema version and retain redacted example requests and results. |
| [C-002 Project-scoped durable key and policy authority](c-002-project-authority.md) | Route each synthetic project to a separate SQLite DO and roll back a failed transaction. |

[Cross-phase feature tracks](../../delivery/feature-tracks.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md) · [Delivery feature tracks](../../delivery/index.md)
