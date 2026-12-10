# Keto private staging storage decision

**SQLite Durable Objects are the selected backend for the Keto Prototype and private-staging MVP.** The selected upstream is Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3`.

## Approval record

Repository owner **@aRustyDev** confirmed the selection on **December 3, 2026 (EST)**. It covers per-project SQLite Durable Objects for the synthetic Prototype and private-staging MVP and the pinned indexed candidate. Broader adoption and operational ownership remain open in #150. Capacity qualification and product cutover have their own gates. [Original owner approval on #150](https://github.com/aRustyDev/MaPi/issues/150#issuecomment-7401790842)

The hosted SQLite candidate ran the pinned evaluator, persisted tuple writes through redeployment, and denied the first check after an acknowledged revoke. A dedicated object owns each synthetic project graph. The local comparison uses the pinned native SQLite oracle and the same pinned OPL policy. [Hosted staging evidence](https://github.com/aRustyDev/MaPi/blob/994f7d63ad350d12f6bd963d6328e170715a7cd3/docs/src/reports/keto-private-staging.md) · [Oracle and candidate evidence](https://github.com/aRustyDev/MaPi/blob/994f7d63ad350d12f6bd963d6328e170715a7cd3/docs/src/reports/keto-sqlite-do-poc.md)

## Prototype gate mapping

| Existing PostgreSQL criterion | Selected SQLite criterion |
| --- | --- |
| Runtime and migration roles, connection affinity, and pool cleanup | Verify private service binding admission and the `KetoGraph` SQLite class and migration. Resolve graphs from trusted scope, keep transaction and evaluation reads in their owning object, and prove overlapping identifiers cannot cross objects. |
| Mixed transaction rollback and unknown commit outcome | Inject failure after the mixed writes and prove rollback. Resolve an ambiguous acknowledgment through a durable scoped marker committed with the batch. Verify exact replay and changed-body rejection after workerd restart. |
| Fresh authoritative reads over uncached Hyperdrive | Read indexed tuples synchronously from the owning object. Acknowledge the revoke after durable storage synchronization. Assert the first follow-up check denies, including while another scope authorizes. |
| Query timeout, request cancellation and unavailable storage | Verify bounded evaluator reads and no allow on invalid policy, exhausted budget, canceled decision or unavailable authority. Verify that a known cancel before transaction admission leaves the graph and mutation marker unchanged and produces no success acknowledgment. If a caller disconnects after admission, resolve the result from the durable mutation marker. |

The PostgreSQL configuration and connection-role criteria apply to the alternate hosted profile. Retain their existing evidence and track selected-profile gaps through [transaction verification #204](https://github.com/aRustyDev/MaPi/issues/204) and [scoped evaluator qualification #205](https://github.com/aRustyDev/MaPi/issues/205). The real MaPi Admin owner and session integration remains a separate acceptance milestone. [Product Admin #148](https://github.com/aRustyDev/MaPi/issues/148)

[Original decision record](https://github.com/aRustyDev/MaPi/blob/994f7d63ad350d12f6bd963d6328e170715a7cd3/docs/src/decisions/keto-private-staging.md)
