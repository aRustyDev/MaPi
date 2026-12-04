# Talos workstream index

**Current dispatch** W-005-D private commitment review, W-006-A local load preparation and W-006-C offline observation planning can run in parallel. [Stage-by-stage readiness](phase/INDEX.md) · [MVP evidence used](refs/mvp-evidence.md)

| Workstream | Milestone | Tracker | Stages | Snapshot |
| --- | --- | --- | ---: | --- |
| [W-001](phase/0001-provenance-and-wire-contract/PLAN.md) | PoC | [#194](https://github.com/aRustyDev/MaPi/issues/194) | 2 | Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot. |
| [W-002](phase/0002-lifecycle-replay/PLAN.md) | Prototype | [#195](https://github.com/aRustyDev/MaPi/issues/195) | 3 | Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay. |
| [W-003](phase/0003-scoped-inventory/PLAN.md) | Prototype | [#196](https://github.com/aRustyDev/MaPi/issues/196) | 2 | Combined prototype evidence exists. #196 remained open in the issue snapshot. |
| [W-004](phase/0004-expiry-and-maintenance/PLAN.md) | Prototype | [#197](https://github.com/aRustyDev/MaPi/issues/197) | 2 | Combined local prototype evidence exists. #197 remained open in the issue snapshot. |
| [W-005](phase/0005-hosted-admission/PLAN.md) | MVP | [#198](https://github.com/aRustyDev/MaPi/issues/198) | 4 | The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review. |
| [W-006](phase/0006-capacity-and-redaction/PLAN.md) | MVP | [#199](https://github.com/aRustyDev/MaPi/issues/199) | 4 | The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted. |
| [W-007](phase/0007-replacement-primary-recovery/PLAN.md) | Production | [#200](https://github.com/aRustyDev/MaPi/issues/200) | 2 | Open. Local restart and hosted MVP verification do not prove survival after primary loss. |
| [W-008](phase/0008-handoff-and-release/PLAN.md) | Production | [#201](https://github.com/aRustyDev/MaPi/issues/201) | 2 | Open. Depends on accepted recovery and the wider MaPi release gates. |

[All 21 individual stage plans and prompts](phase/INDEX.md) · [Roadmap](ROADMAP.md) · [Program plan](PLAN.md) · [Specification](SPEC.md) · [PRD](PRD.md) · [Authorization](AUTH.md)

[Cloudflare](refs/cloudflare.md) · [Other Workers](refs/other-workers.md) · [Authority boundaries](refs/boundaries.md)

[Plan template](templates/prompts/plan.md) · [Orchestration template](templates/prompts/orchestrate.md) · [Implementation template](templates/prompts/implement.md) · [Review template](templates/prompts/review.md)
