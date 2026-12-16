# Hydra execution roadmap

| Milestone | Execution stages | Exit artifact |
| --- | --- | --- |
| Feasibility and adoption | H00 | Recorded SQLite PoC and selected architecture; PostgreSQL remains reference evidence. |
| SQLite Prototype | H01–H14 | Fixture-free reproducible package under 55 MiB, exact local and hosted proof with real Nextgen, lifecycle and migration evidence or a reviewed allowed disposition. |
| Hosted bearer MVP | H15–H18 | Approved signed bearer profile, two independent RPs on two projects, conformance and exact hosted operational qualification. |
| Production readiness and handoff | H19–H21 | Emergency key/verifier bounds, independent revocation recovery and single-writer rehearsal with a separate live decision. |

## Evidence checkpoint · December 4, 2026

Two same-host builds reproduced the issuer Wasm and all three package inventories with shared caches and a normalized empty baseline. The issuer upload is 56,057.32 KiB against a 56,320 KiB limit. The retained opaque-token pair has local S256, strict refresh, 128-grant revocation, logout and migration-fault evidence. The public app bootstrap has verified hosted Nextgen login, logout and a fail-closed authority probe on a real session with Hydra disabled. The namespace/event decision, enabled issuer, authentic prior-schema release or first-release disposition, and signed-bearer qualification remain open. [Build and migration evidence](../../../docs/src/reports/hydra-staging-review-local.md) · [Pair rebuild receipt](../../../docs/src/reports/hydra-clean-pair-rebuild.json) · [Current dispatch](phase/INDEX.md)

## Tracking

H-stage IDs are execution references. The canonical [features](../mapi/hydra/FEATURES.md), [capabilities](../mapi/hydra/CAPABILITIES.md), [W-issue register](../mapi/hydra/docs/github-issues.md), and [existing issues](../mapi/hydra/docs/existing-work.md) keep their owners and IDs. Production adoption is part of the assembled MaPi release and its [dependency register](../mapi/docs/workstream-dependencies.md).

Use [all stages](phase/INDEX.md) to locate implementation and review work.

<!-- OBS-v1 -->
## Worker observability acceptance

Each active role inherits the stage-specific signal contract and operation proof. Embedded work uses the serving host. Preserve explicitly disabled roles and document their activation gate. See [Hydra OBS-v1](observability.md#task-observe).
