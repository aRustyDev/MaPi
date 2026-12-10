# Keto PoC plan

Pin the native oracle, SQLite Worker, policy and synthetic scopes. Replay the same tuple corpus against both. After a revoke, make the first check directly against the candidate before calling the oracle. Record the remaining PostgreSQL comparison separately.

## Exit criteria

Replay the same direct/nested allow and deny, invalid mixed write, fresh check immediately after revoke, and same-store restart. Capture source, artifact and policy digests, fixture bounds and raw-list oracle cases. The existing local report establishes its recorded fixture. [PoC evidence](../../../../../docs/reports/keto/sqlite-do-poc.md) · [Canonical PoC gate](../../milestone/00-poc.md#exit-gate)

## Decisions

Use the pinned native oracle to interpret local parity, revoke freshness and same-store restart results. [0012 · Pinned native oracle](../../adrs/0012-pinned-native-oracle.md)

[Feature allocations](features.md) · [Worker contracts](spec.md) · [Implementation tasks](tasks.md) · [Milestone and issue ownership](../../milestone/00-poc.md) · [Workstream roadmap](../../ROADMAP.md) · [Delivery sequence](../../delivery/index.md)
