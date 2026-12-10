# ADR 0012 · Pinned native oracle

**Status** · Decided for the Keto PoC and Prototype.

Use the native SQLite server and the Worker built from Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3`. Give both the same OPL policy, evaluator bounds and synthetic tuples. Compare direct and nested decisions, a mixed invalid write, grant and revoke. Send the first fresh check to the Worker immediately after its revoke acknowledgment, before consulting the oracle. Restart each runtime on its retained store and repeat the check. This ordering exposes a stale allow that a sleep, retry or intervening oracle call could hide. [PoC validation plan](../phase/00-poc/plan.md) · [Pinned inputs and observed results](../../../../docs/reports/keto/sqlite-do-poc.md#checks-and-results)

Carry the oracle forward when the Prototype expands the supported graph. Record injected Worker failures separately from parity cases. Same-store restart establishes retained-state behavior for the recorded fixture. Hosted capacity and recovery after loss of the primary each have a separate gate. [Prototype plan](../phase/01-prototype/plan.md) · [Production recovery proposal](0001-acknowledged-writes-and-primary-loss.md)
