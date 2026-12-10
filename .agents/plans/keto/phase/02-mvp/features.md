# Keto MVP features

One identified private hosted Admin candidate supports create, revoke and list through normal clients, with per-page authorization, committed product audit and scoped receipts. Pass the declared isolation, restart, concurrency and capacity gates on the qualifying candidate.

The [delivery roadmap](../../delivery-roadmap/index.md#stage-gates) selects SQLite Durable Objects for the Prototype and private MVP. Retain the Postgres capability record for the comparison lane.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Scoped permission checks and OPL](f-001-permission-check.md) | Measure hosted Keto isolation, contention, and telemetry. |
| [F-002 Delegated grant creation and revocation](f-002-grant-mutation.md) | Resolve ambiguous delegated-grant writes with scoped receipts. |
| [F-003 Scoped administrator list and continuation](f-003-administrator-list.md) | Verify scoped Admin list completeness, empties, and continuation · Measure hosted Keto isolation, contention, and telemetry. |
| [C-001 Pinned Go/Wasm and OPL runtime](c-001-runtime-and-policy.md) | Measure hosted Keto isolation, contention, and telemetry. |
| [C-002 Private tenant and project permission adapter](c-002-private-permission-adapter.md) | Resolve ambiguous delegated-grant writes with scoped receipts · Verify scoped Admin list completeness, empties, and continuation. |
| [C-003 Postgres transactions, freshness and receipts](c-003-transactions-and-receipts.md) | Resolve ambiguous delegated-grant writes with scoped receipts. |
| [C-004 HTTP fixtures and scoped cursor validation](c-004-wire-and-pagination.md) | Verify scoped Admin list completeness, empties, and continuation. |
| [C-005 Recovery and current-authority fencing](c-005-recovery-authority.md) | Resolve ambiguous delegated-grant writes with scoped receipts. |
| [C-006 Observability, benchmarking and release evidence](c-006-qualification.md) | Measure hosted Keto isolation, contention, and telemetry. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
