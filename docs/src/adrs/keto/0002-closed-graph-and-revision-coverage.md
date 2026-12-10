---
status: accepted
scope: Synthetic per-project SQLite graphs in the enumerated private indexed and split Admin fixtures
qualification: open for extensions
date: 2026-12-08
---

# Keto ADR 0002 · Bounded project graph and revision coverage

## Approved decision

**Approved December 8, 2026 by the project decision-maker** for the private SQLite scope below. [Project register](../../../../.agents/plans/keto/adrs/README.md)

Approve owner-scoped evaluation for the enumerated synthetic graphs under the pinned policy. Use the project’s authoritative state and fail closed when the reader cannot establish a bounded decision. On the split Admin path, recheck the covered project revision at the protected operation so a grant followed by a revoke cannot revive an earlier allow. Each reader’s approval applies to its own inputs and limits.

## Evidence for this scope

**Indexed graph.** The private `KetoGraph` SQLite DO (migration `v1`) ran Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3`, with OPL policy SHA-256 `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`. Indexed candidate `23af8f3c3a1334a10e898997f212a9d98cde2041` persisted the graph across upgrade and denied the next check after revoke. The component fixture at Worker version `05cf058d-8933-4a8b-85a9-2338f7bfc2c9` rejected a 101-parent graph with 503 while a neighboring project authorized the same identifiers. The closed transaction and graph qualifications cover the enumerated nested and cyclic cases. [Private staging manifest and observations][indexed] · [Transaction evidence][204] · [Graph evidence][205]

**Split Admin projection.** This fixture bounds each query at 100 rows and the serialized projection at 64 KiB. On the private `ae4ac16` assembly, a held create returned 404 with zero target assignments or audits after the delegation was revoked. A grant followed by a revoke invalidated an earlier roster cursor even when the active rows again matched. The published manifest pins the separate list and mutation policy digests, owner/evaluator versions and SQLite migrations `v1`/`v2`. [Observed Admin matrix][admin] · [Reader-specific limits][readers]

## Remaining qualification

| Open scope or evidence gap | Phase task and exit criteria |
| --- | --- |
| The local differential fixture still needs to send its first check immediately after the candidate’s revoke acknowledgment, before consulting the oracle. | [PoC · K04 · first check after revoke](../../../../.agents/plans/keto/phase/00-poc/tasks.md#qualify-immediate-check) |
| Qualify each additional dependency and writer, including shared teams/catalogs, tuple-to-userset traversal and expiry at commit. Verify failure under negation, indexed byte limits before materialization, split projection limits and cancellation through the actual binding. | [Prototype · K07 · per-reader graph qualification](../../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-graph-readers) |
| Measure churn, isolation and headroom for the declared graph and reader at the offered private D3 workload. | [MVP · K18/K19 · private capacity verdict](../../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3) |
| Qualify mixed reader and policy versions and rollback at a fresh revision. | [Production · K23/K36 · release pair](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-release-pair) |
| Prove every covered writer can be replayed under hold after primary loss, with fresh denial and fencing on reversal. | [Production · K28–K30 · restore and reversal](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore) |
| Wider backend adoption and the strong-write load budget require a separate decision on the chosen deployment. | [Production · K33/K34/K38 · adoption disposition](../../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-adoption) |

## Context

A protected read, mutation or continuation depends on the same current graph, policy, identity scope and expiry. The indexed tuple reader and the split Admin projection have different input bounds and different evidence. The recorded split projection caps each query at 100 rows and the serialized projection at 64 KiB. Expansion to active expiring grants, catalog-derived permissions or tuple-to-userset paths needs owner-side freshness coverage. ADR 0001 requires including the same dependencies in recoverable history for strong acknowledgments. [Authority SPEC](../../keto/workers/project-authority.md#stateful-release-rollback-and-cleanup) · [Phase evidence](../../../reports/keto/phase-roadmap-review.md) · [ADR 0001](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md)

## Options for wider use

| Option | Trade-off |
| --- | --- |
| Allow only explicitly enumerated closed per-project profiles. Admit only writers and dependency types covered by the local revision and final expiry check. | Smallest ownership and replay surface. Some catalog, team and shared-role paths would remain unavailable until separately qualified. |
| Keep project ownership and add a consistent dependency revision or equivalent provider-backed validity mechanism for each shared input. Revalidate at final release or commit. | Can preserve more native semantics while retaining project placement. Adds coordination, stale-window and replay obligations. Every change, including change-and-revert and time-driven expiry, needs a verifiable order with the protected effect. |
| Move the closed consistency scope to the actual shared authority. Compare owner-local indexed evaluation and a qualifying transactional backend for this profile. | The common authority can cover more graph dependencies. It increases migration, hot-scope contention and blast radius, and changes the capacity and loss evidence required. Backend selection goes through the existing adoption decision. |

[204]: https://github.com/aRustyDev/MaPi/issues/204#issuecomment-7402202198
[205]: https://github.com/aRustyDev/MaPi/issues/205#issuecomment-7402384959
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
[indexed]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-private-staging.md
[readers]: ../../../reports/keto/phase-roadmap-review.md
