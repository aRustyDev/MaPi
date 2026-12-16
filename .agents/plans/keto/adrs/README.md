# Keto plan architecture decisions

Plan decisions are recorded here. Approved project-wide decisions are promoted to the project ADR register (local source: `docs/src/adrs/README.md`).

The [project storage decision](../../../../docs/src/adrs/keto/private-staging.md) covers the Prototype and private-staging MVP. The [Keto ADR review](../../../../docs/reports/keto/adr-review.md) links each open gap to the phased tasks, evidence and existing issues.

The shared MaPi audit contract sets the tenant-visible 90-day read window. Private archive retention, diagnostic retention and physical purge timing have separate approval gates. [Project audit retention](../../../../docs/src/adrs/tenant-visible-audit-retention.md)

## Recorded plan decisions

| Decision | Where it applies |
| --- | --- |
| [0012 · Pinned native oracle](0012-pinned-native-oracle.md) | PoC comparison and Prototype graph qualification. |
| [0013 · Private Admin assembly](0013-private-admin-assembly.md) | Prototype owner boundary and the three private MVP Admin operations. |
| [0014 · Same-candidate capacity gate](0014-same-candidate-capacity-gate.md) | Private MVP D3 entry and repeat qualification with Production durability enabled. |
| [0015 · Indexed staging fixture lifecycle](0015-indexed-fixture-lifecycle.md) | Indexed smoke and soak fixture disposition in private staging. |

<a id="approval-readiness"></a>
## Approved accepted-history qualification

On December 8, 2026, the project decision-maker approved D1-first development and staging qualification for loss of one active project Owner database. The approved custody roles, retention windows, maximum restore age and recovery objectives apply to this scope. Production still requires the exact-candidate staging drill and separate release approval. [Project ADR 0001](../../../../docs/src/adrs/keto/0001-acknowledged-writes-and-primary-loss.md) · [Qualification protocol](0001-acknowledged-writes-and-primary-loss.md#gate-primary-loss)

## Approved private decisions

On December 8, 2026, the project decision-maker approved the private SQLite clauses of [0002](../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md), [0007](../../../../docs/src/adrs/keto/0007-native-admin-admission.md), [0008](../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md), [0009](../../../../docs/src/adrs/keto/0009-live-roster-continuation.md). The project register records their scope and evidence. Each canonical ADR links the remaining gaps to phase tasks. [Project register](README.md) · [Decision dependencies](../../../../docs/reports/keto/adr-approval-readiness.md#decisions-in-dependency-order)

## Recommendations by phase

The table tracks the outstanding gates for ADRs 0001–0011. ADR 0001 has development and staging qualification approval. The four private SQLite approvals retain their fixture limits. The other six decisions await approval.

| ADR | Recommended decision | First capability gated | What depends on it | Evidence before approval |
| --- | --- | --- | --- | --- |
| [0001 · Primary loss](../../../../docs/src/adrs/keto/0001-acknowledged-writes-and-primary-loss.md#production-release-gate) | D1-first development and staging qualification approved. Journal protected transitions before success or export. | Production · strong write acknowledgment | Accepted outbox, replacement recovery, strong-write D3, handoff. | Passing loss-before-fencing staging drill and measured recovery and capacity on the exact candidate, followed by a production decision. |
| [0002 · Graph coverage](../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification) | Admit closed per-project graphs with every writer and expiry covered. | Prototype · expansion of the supported graph | Wider mutation, roster and machine policies, then replay of the same dependencies. | Native oracle parity, stale and expired decisions rejected, bounded cost for the actual reader. |
| [0003 · Machine PointCheck](0003-machine-point-check-trust-boundary.md#recommendation-for-approval) | Use a dedicated binding and order covered Keto revokes with dispatch at the MaPi resource owner. | Production split · optional machine-route enrollment | Talos/MaPi private route and release-pair verification for the enrolled caller. | Both dispatch/revoke orderings, separate Talos key revoke, zero rejected handler starts. |
| [0004 · Control custody](0004-control-evidence-and-custody.md#recommendation-for-approval) | Keep Control coordinated in one service with independently enforced custody. | Production · durable lifecycle acceptance and reopen | Recovery of accepted jobs, exclusion of retired writers, restore and reversal. | Control loss restores the original intent and one applied step. Effective grants prove independent reopen authority. |
| [0005 · Archive coverage](0005-private-audit-archive-coverage.md#recommendation-for-approval) | Start private export at a signed cut-in for each scope. | Production · private business archive activation | Queue settlement, DLQ redrive, sink recovery and retirement. | Boundary counts, exactly matching bytes on redelivery and sink rebuild, verified retention holds. |
| [0006 · Wider adoption](0006-wider-delivery-profile.md#recommendation-for-approval) | Qualify per-project SQLite for bounded wider Admin use. Defer cutover to #150. | Production · adoption beyond private staging | Backend-specific loss and capacity proofs, wider Admin release disposition. | Native comparison, explicit backend disposition, D3 on the chosen path, recovery and named ownership. |
| [0007 · Browser Admin admission](../../../../docs/src/adrs/keto/0007-native-admin-admission.md#remaining-qualification) | Keep native session and CSRF validation at the owner across the Ingress split. | Prototype · scoped browser admission | Private hosted create/delete/list, then public route qualification. | Real client, overlapping projects, negative credential and CSRF cases on each admitted composition. |
| [0008 · Grant receipts](../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification) | Keep optional caller keys and replay exact owner receipts after fresh authorization. | Prototype · atomic grant outcome and keyed replay | Hosted replay, product audit, recovery of original outcomes. | Lost replies, both privacy outcomes, key conflicts, restart and same-epoch transfer. |
| [0009 · Roster continuation](../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification) | Use short-lived authenticated keyset cursors and restart on view changes. | MVP · complete multi-page roster | Client paging, hot-list capacity and restart across handoff. | Exact roster and authorized empties, stale cursor 409, measured completion under churn. |
| [0010 · Release compatibility](0010-mixed-version-release-and-rollback.md#recommendation-for-approval) | Promote pinned compatible compositions. Hold and reconcile incompatible state changes. | MVP entry · private package promotion | Policy activation, cohort fallback, safe reversal and retirement. | Both reader/writer directions, retained Queue and Workflow work, failed fallback and reversal. |
| [0011 · Diagnostic coverage](0011-diagnostic-data-and-coverage.md#recommendation-for-approval) | Enable allowlisted telemetry on every deployment and independently monitor diagnostic R2 delivery. | First Worker deployment · safe telemetry | Hosted fault attribution, capacity verdict, operational sign-off. | Per-version redaction, missing export and missing heartbeat alerts, named responder and clearing. |

The [extraction inventory](../../../../docs/reports/keto/adr-extraction.md) also identifies the candidate approvals and future amendments that belong in existing ADRs.

## Approval provenance

| Decision or gate | Documented authority and disposition |
| --- | --- |
| Private-staging storage | Repository owner **@aRustyDev** confirmed the synthetic Prototype and private-staging MVP SQLite scope on December 3, 2026 (EST). [Original approval](https://github.com/aRustyDev/MaPi/issues/150#issuecomment-7401790842) · [Project ADR](../../../../docs/src/adrs/keto/private-staging.md#approval-record) |
| ADR 0006 · Wider delivery | **@aRustyDev** owns the pending #150 decision. [Wider delivery ADR](0006-wider-delivery-profile.md) · [#150](https://github.com/aRustyDev/MaPi/issues/150) |
| ADR 0014 · Private MVP D3 | **Sol** owns the hold-lift and final private capacity verdict. The named assignment leaves the verdict open. [Capacity ADR](0014-same-candidate-capacity-gate.md) |
| December 8 scoped approvals | The canonical records identify the **project decision-maker** by role for D1-first development and staging qualification (0001) and the four private SQLite clauses (0002, 0007, 0008 and 0009). A personal approver name or attributable approval reference is still needed for these records. Their recorded scope governs. [Accepted-history approval](../../../../docs/src/adrs/keto/0001-acknowledged-writes-and-primary-loss.md#decision) · [Scoped SQLite approvals](README.md) |

Capture the named signatories, date, exact scope and decision reference as the remaining approvals are recorded. Track joint machine approval, Control and recovery custody, archive, release, diagnostics and wider profile decisions in the [ADR review](../../../../docs/reports/keto/adr-decision-review.md#decision-inventory-and-open-approvals).

<!-- OBS-v1 -->
## Worker observability acceptance

OBS-v1 is the portfolio development requirement. Retain stronger service-specific restrictions. Any prohibited signal needs a reviewed alternative with an owner, test receipt and review trigger. Existing proposed sink and release decisions keep their status. See [Keto OBS-v1](../observability.md#dec-obs-v1).
