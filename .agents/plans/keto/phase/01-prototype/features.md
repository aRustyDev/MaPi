# Keto Prototype features

A bounded private evaluator and project owner exercise authenticated scope, current graph, transaction guard, fail-closed failures and local lost-result recovery. Compare supported policy and wire cases against the pinned oracle.

The [delivery roadmap](../../delivery-roadmap/index.md#stage-gates) selects SQLite Durable Objects for the Prototype and private MVP. Retain the Postgres capability record for the comparison lane.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Scoped permission checks and OPL](f-001-permission-check.md) | Qualify scoped OPL evaluation against the upstream graph oracle. |
| [F-002 Delegated grant creation and revocation](f-002-grant-mutation.md) | Verify Keto Postgres transaction and freshness boundaries. |
| [C-001 Pinned Go/Wasm and OPL runtime](c-001-runtime-and-policy.md) | Verify Keto Postgres transaction and freshness boundaries · Qualify scoped OPL evaluation against the upstream graph oracle. |
| [C-002 Private tenant and project permission adapter](c-002-private-permission-adapter.md) | Qualify scoped OPL evaluation against the upstream graph oracle. |
| [C-003 Postgres transactions, freshness and receipts](c-003-transactions-and-receipts.md) | Verify Keto Postgres transaction and freshness boundaries. |

[Cross-phase feature tracks](../../delivery/index.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md)
