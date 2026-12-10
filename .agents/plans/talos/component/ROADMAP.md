# Talos conversion roadmap

Talos is MaPi's API-key workstream. The target is a Workers-first key authority and private verification binding for scoped machine routes. ZITADEL supplies the frontend. Hydra, Kratos and Keto remain separate workstreams, with the permission adapter as a Talos integration dependency. The first qualified route set runs with Oathkeeper disabled.

MaPi already tracks the Talos port in [#131](https://github.com/aRustyDev/MaPi/issues/131), with qualification, adoption, runtime and integration split across existing work. This roadmap starts with the reported in-flight implementation and establishes its observable release evidence. The December 1 provenance review confirmed the MaPi design baseline at `a02dceee98eae1d1d5a1036d2885776f91423f03`. The available MaPi chats, worktrees and GitHub records did not identify the reported implementation revision or a build tied to it. Capturing both remains the first gate. [Provenance review](../docs/assessment.md#implementation-provenance) · [#194](https://github.com/aRustyDev/MaPi/issues/194)

| Milestone | Outcome |
| --- | --- |
| [Talos · PoC](../milestone/00-poc.md) | Pin the actual implementation, client and edition. Reconcile the hosted proof and adoption record. |
| [Talos · Prototype](../milestone/01-prototype.md) | Prove scoped issuance, retry behavior, replacement, revoke, metadata reads and restart. |
| [Talos · MVP](../milestone/02-mvp.md) | Qualify the two-project machine-ingress profile, dependency failures, and hosted performance. |
| [Talos · Production](../milestone/03-production.md) | Pass replacement-primary and handoff drills before handing off a Talos go or hold to the MaPi program. |

[Engineering plan](PLAN.md) · [Features](../FEATURES.md) · [Capabilities](../CAPABILITIES.md) · [Source contract](../docs/source-spec.md)
