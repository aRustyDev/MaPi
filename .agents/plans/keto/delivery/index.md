<a id="app-keto"></a>
# Keto delivery variants from PoC to Production

**Assessment · December 8, 2026.** Trace the local PoC forward to the five proposed Worker specifications and v1 contracts. This is a delivery design, with independently verifiable feature tracks. The existing Keto workstream owns milestone status, issue IDs and accepted evidence. The milestones below describe recommended variants and do not mark work complete. [Worker seams](../../../../docs/diagrams/keto-cloudflare/worker-seams/index.md) · [Service and event contracts](../../../../docs/src/keto/service-contracts.md) · [Canonical roadmap at reviewed main](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/mapi/keto/ROADMAP.md) · [Temporary work and retirement](transitional-work.md)

Use the [unified Worker delivery roadmap](../delivery-roadmap/index.md) for the agreed sequence, per-Worker deliverables and evidence required to advance. The [backward plan](production-backwards.md) explains which production promises can wait.

[Worker phase specifications](worker-specs.md) · [Implementation roadmap](implementation-roadmap.md) · [December 8 implementation and issue review](../../../../docs/reports/keto/phase-roadmap-review.md)

The Wasm assessment ranks compute stages across the five Workers. The split Admin benchmark carries the local reactor evidence into Prototype and the private MVP capacity decision. [Stage assessment](../../../../docs/src/keto/wasm-assessment/index.md) · [Fresh versus prepared benchmark](../../../../docs/src/keto/wasm-assessment/split-admin-benchmark.md) · [K07 fixtures, K18 instrumentation and K19 staging evidence](split-admin-evidence-plan.md)

## Priority and variant boundaries

Establish the pinned oracle, a bounded current graph, verified scope and one authority first. Check authorization at the protected read or commit. A variant that accepts a real product write must keep the effect and product audit atomic and must resolve ambiguous keyed outcomes under current authorization.

The hosted MVP uses the existing MaPi admission and project-owner paths with a private Keto evaluator. It requires the committed product audit, scoped checks, create, revoke and administrator list. The separate Audit Delivery Worker, Queue and R2 export qualify on their own track before the proposed production deployment. Fixed policy and bindings and a scoped manual operator path suffice initially. Flagship cohorts, automated policy publishing, Control deployment and lifecycle Workflows follow the verified manual contracts.

Capture recovery inputs with the first protected writes. For the projected SQLite owner, develop the independent journal in shadow, then qualify its synchronous acknowledgment barrier on an isolated candidate. [ADR 0001](../adrs/0001-acknowledged-writes-and-primary-loss.md) Do not imply that same-object point-in-time recovery or an asynchronous audit queue preserves every acknowledged write after primary loss. K2, Basin, D1, MoQ, KV, broad raw Keto compatibility and machine-permission adoption require separate scope decisions. [Recovery source](../docs/recovery.md) · [Machine fixture scope](../../../../docs/reports/keto/worker-seams.md#revision-and-environment)

| Variant | Coherent result and exit | Later work |
| --- | --- | --- |
| <a id="mil-poc"></a>PoC | A disposable local worker and SQLite graph execute the pinned evaluator against synthetic allow, deny, nested membership, grant, revoke, rollback and restart cases. Record source, toolchain, policy, schema and native oracle comparisons. | Product identity, hosted capacity, release and primary-loss guarantees. [Canonical PoC](../milestone/00-poc.md) |
| <a id="mil-prototype"></a>Prototype | A bounded private evaluator and project owner exercise authenticated scope, current graph, transaction guard, fail-closed failures and local lost-result recovery. Compare supported policy and wire cases against the pinned oracle. | Hosted product qualification, capacity and independently durable recovery. [Canonical Prototype](../milestone/01-prototype.md) |
| <a id="mil-mvp"></a>MVP | One identified private hosted Admin candidate supports create, revoke and list through normal clients, with per-page authorization, committed product audit and scoped receipts. Pass the declared isolation, restart, concurrency and capacity gates on the qualifying candidate. | Queue export, standalone Control and Workflow orchestration, Flagship cohorts and production-loss recovery qualify separately. [Canonical MVP](../milestone/02-mvp.md) |
| <a id="mil-production"></a>Production | Qualify the five-role target, the selected versioned bindings and event paths, durable audit delivery, independent accepted-history recovery, fenced cutover and reversal, observability, custody and approved retention. | Extended API parity and non-project-local graphs require separate adoption. [Canonical Production](../milestone/03-production.md) |

## Evidence baseline

[Accepted-history qualification plan](accepted-history-qualification.md) · [Storage, custody and replay design](../../../../docs/src/keto/accepted-history.md)

The workspace is based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. This assessment also uses the locally available `origin/main` snapshot `f382595459cedc4b289d1512dd964b4c812aaeb4`. The local DO proof is limited to its synthetic bounded fixture. The December 5 private integrated Admin matrix passed on `ae4ac16c20529141101d2f83daf95cf87d685dfe`, with the exact Worker, policy and schema provenance in its report. It is functional evidence for that assembly. The subsequent grant-churn fix passed its local fixture on `f5e788cc0f655d21978b49deeca30e083a91c96b`; the change merged as `ceb5241`. The D3 hold requires new hosted evidence on the merged assembly. Reconcile newer candidate and evidence before claiming a milestone exit. [DO PoC](../../../../docs/reports/keto/sqlite-do-poc.md) · [Admin evidence and D3 sources](../../../../docs/reports/keto/worker-seams.md#revision-and-environment)

The selected Prototype and private-staging MVP use SQLite Durable Objects. The earlier worktree plan describes the alternate PostgreSQL/Hyperdrive profile. The private decision maps the transaction and freshness criteria to SQLite, and #204 and #205 closed on that evidence. #203 still tracks the remaining PostgreSQL goldens. Production adoption and independent primary-loss recovery require decisions and drills on the selected production profile. [Private decision](../../../../docs/src/adrs/keto/private-staging.md) · [Issue states and dependencies](../delivery-roadmap/issue-tasks.md#issue-mapping-and-native-blockers)

## Forward stage handoffs

| Transition | Entry and next usable result | Exit evidence and retained handoff |
| --- | --- | --- |
| PoC → Prototype | Start with the pinned native oracle and local SQLite DO graph. Replace fixed selectors with a private scoped owner path and qualify the selected graph reader and policy. | Record the PoC's two routes, synthetic graph, 100-tuple cap and local-only fault scope. Compare broader scoped cases against the pinned oracle. Inspect the candidate package for fixture controls and prove protected scope, fail-closed behavior and owner transaction rollback. [PoC transition](transitional-work.md#poc-to-prototype) |
| Prototype → MVP | Start with a reviewed owner/evaluator pair and the real MaPi product admission path. Bootstrap isolated synthetic owners, then exercise the deployed split using a fresh relay. | Capture actual versions, policy and Wasm digests, migration IDs and declared fixture manifest. Qualify create, revoke, list, empty results, keyed retry, held-write revocation and fault behavior on the selected assembly. Restore ordinary versions and confirm smoke before releasing the slot. [Hosted transition](transitional-work.md#prototype-to-mvp) |
| MVP → Production qualification | Start after functional evidence and the qualifying capacity gate. Preserve the existing owner audit while qualifying independent recovery and the separate export path. | Rehearse a post-checkpoint revoke and grant, replay, stale-writer exclusion and forward/reverse handoff on scoped synthetic state. Qualify Queue settlement and idempotent archive independently. Record approved retention, key custody and supported restore age before the strong production acknowledgment. [Production rehearsal](transitional-work.md#mvp-to-production) |

The December 5 hosted functional result and the later local churn fix apply to their recorded candidates. They support the relevant cases, while the reviewed D3 plan retains an open capacity disposition. Candidate identity and fixture controls must be reconciled before reusing their evidence. [Recorded integrated result](../../../../docs/reports/keto/worker-seams.md#revision-and-environment)

## Progressive feature tracks

Read each row left to right. Every track retains an independent evidence record with candidate and fixture provenance. The named responsibility is the proposed role. The actual accountable person remains open unless the canonical tracker assigns one.

<a id="task-evaluation"></a>
### 1. Runtime and scoped evaluation

**First usable stage** · PoC. **Prerequisites** · Pinned source and native oracle can be gathered in parallel. **Responsibility** · Evaluation and Authority. **Sources** · [F-001](../FEATURES.md#f-001) · [C-001](../CAPABILITIES.md#c-001) · [Evaluation spec](../../../../docs/src/keto/workers/evaluation.md).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Pin OPL and Wasm, run direct and nested synthetic allow/deny and record artifact, schema and policy fingerprints. | Differential-test supported OPL, subject sets, bounds, cancellation and error propagation, including errors under negation. Measure snapshot transfer and reject unsupported policy. | Run the pinned evaluator via the actual private Admin binding and prove denial versus unavailable on the qualifying candidate under contention. | Qualify current policy pins and compatible evaluator rollout with measured cold/warm and hot-graph resource limits. |

**Exit evidence** · Matching pinned oracle cases, bounded failures and no allow on evaluator error or stale view. [Permission flow](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-check) · [W-004](../docs/github-issues.md#w-004)

<a id="task-scope"></a>
### 2. Admission, scope and graph ownership

**First usable stage** · PoC scope fixture, then private Prototype path. **Prerequisites** · [Evaluation](#task-evaluation), verified identity and graph closure. **Responsibility** · Ingress and Authority. **Sources** · [C-002](../CAPABILITIES.md#c-002) · [Ingress spec](../../../../docs/src/keto/workers/ingress.md) · [Authority spec](../../../../docs/src/keto/workers/project-authority.md).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Use synthetic graphs with overlapping IDs and reject foreign scope. | Verify caller context, route, local fence and generation at a private entrypoint. Prove direct untrusted access and stale generations fail. | Use normal MaPi admission, native authentication, cookie CSRF and fixed private bindings across two tenants and projects. | Serve through approved public ingress and private named entrypoints. Verify registry route and local fence agree. Flagship selects only an already qualified same-environment composition. |

**Exit evidence** · No foreign graph or protected rows are exposed, and held or unavailable authority blocks the affected operation. Graph closure, including team, catalog and expiry dependencies, is a production gate. [Admission](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-admission)

<a id="task-grants"></a>
### 3. Grants, revocation and receipts

**First usable stage** · Synthetic PoC mutation, then protected Prototype transaction. **Prerequisites** · [Evaluation](#task-evaluation) and [scope and ownership](#task-scope). **Responsibility** · Project Authority. **Sources** · [F-002](../FEATURES.md#f-002) · [C-003](../CAPABILITIES.md#c-003) · [W-005](../docs/github-issues.md#w-005).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Apply one synthetic grant and revoke, abort a write and verify a fresh post-revoke check denies. | Recheck current authority inside the owner transaction. Commit effect and audit together, test rollback, same-key retry and ambiguous outcomes locally. | Qualify real create/delete, held create after acknowledged revoke, restart and lost reply. Verify one effect, terminal receipt and success audit per eligible operation, with scoped replay and changed-body conflict. | Preserve acknowledged effect, original receipt and audit across the approved primary-loss and rollback scenarios. Enforce current authorization before receipt disclosure. |

**Exit evidence** · Held stale proof and a grant-and-revert interleaving cannot commit. Failure of audit or receipt persistence rolls back the effect. Fresh checks see acknowledged revocation. [Create](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-create) · [Revoke](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-delete)

<a id="task-list"></a>
### 4. Administrator listing and continuation

**First usable stage** · Oracle PoC, then authorized Prototype first page. **Prerequisites** · [Scope and ownership](#task-scope), [evaluation](#task-evaluation) and revision coverage. **Responsibility** · Project Authority. **Sources** · [F-003](../FEATURES.md#f-003) · [C-004](../CAPABILITIES.md#c-004) · [W-006](../docs/github-issues.md#w-006).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Capture pinned raw-list and empty-list wire cases. | Return an authorized first page in stable order against one current graph view. Fail closed on evaluator or storage failure. | Verify every page, authorized empty, equal sort keys, exact membership, wrong viewer/scope/filter and typed restart after graph or policy change, including grant-and-revert. | Reauthorize each page. Honor a compatible cursor while its bound scope, viewer, generation, revision, policy and page contract remain current. A changed owner generation requires a typed restart with zero rows. Retire cursor keys only after their supported lifetime. |

**Exit evidence** · A denied, unavailable or stale page returns zero rows. Authorized empties return 200 without a continuation. [List flow](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-list)

<a id="task-control"></a>
### 5. Policy and operator control

**First usable stage** · Bundled PoC policy, then manual private Prototype control. **Prerequisites** · [Evaluation](#task-evaluation), [scope and ownership](#task-scope) and compatible versioned contracts. **Responsibility** · Authority, then Control. **Sources** · [C-001](../CAPABILITIES.md#c-001) · [C-005](../CAPABILITIES.md#c-005) · [Control spec](../../../../docs/src/keto/workers/control.md).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Bundle one fixed policy and record its digest. | Reject unsupported digest and stale generation. Exercise scoped manual control and duplicate or failed commands on synthetic state. | Use pinned policy and private operator procedures. Record durable operation IDs and reconcile uncertain outcomes. | Use separately authorized Control capabilities and idempotent PolicyRelease and Recovery Workflows. Validate artifacts and evaluator readiness before owner activation, and roll back through a new revision. |

**Exit evidence** · Repeated intent has one effect, stale approval cannot advance a graph, and failure leaves the affected scope in its verified state. [Policy flow](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-policy) · [Lifecycle](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-lifecycle)

<a id="task-recovery"></a>
### 6. Recovery, custody and stateful release

**First usable stage** · Disposable PoC restart, with recovery design in Prototype. **Prerequisites** · [Grants and receipts](#task-grants), [scope and fencing](#task-scope), [control](#task-control) for automation and [independent recovery decision](#gate-recovery) for production loss. **Responsibility** · Authority and Control, with independent evidence and key custodians to be appointed. **Sources** · [F-004](../FEATURES.md#f-004) · [C-005](../CAPABILITIES.md#c-005) · [W-008–W-010](../docs/github-issues.md#w-008).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Restart disposable SQLite and verify commit and rollback persistence. | Exercise startup/migration failures and synthetic hold, old-writer rejection and replay. Design the independent acknowledgment barrier, record formats and key custody. | Qualify same-store hosted restart and deterministic authorized replay. Record source, artifact, policy, schema, namespace, fence and release identities. Rehearse a synthetic hold and drain. | Prove independent accepted history survives the approved failure, fence the old writer, restore and replay through a sealed high-water mark, verify receipts and sentinels, then rehearse cutover and reconciled reversal. |

**Exit evidence** · After a backup, acknowledge a revoke and unrelated grant, lose the primary, restore both effects and exact audit/receipt outcomes, and verify revoked deny. Missing history, key, custody or fence keeps the scope held. [Recovery flow](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-recovery)

<a id="task-audit"></a>
### 7. Product audit and asynchronous export

**First usable stage** · Owner-side audit with the first product mutation. **Prerequisites** · [Grants and receipts](#task-grants) for a committed source event. **Responsibility** · Authority for source audit and outbox, Audit Delivery for export and settlement. **Sources** · [Audit Delivery spec](../../../../docs/src/keto/workers/audit-delivery.md) · [Event contract](../../../../docs/src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Inspect the durable synthetic audit where the fixture exposes it. | Verify mutation and product audit commit or roll back together. Design stable event identity and versioned export. | Verify one owner-side product audit per effect through authoritative readback. Queue export is a separate track. | Persist the source outbox with the owner effect. In the strong profile, release the stable event reference only after independent acceptance and local readback. Process at-least-once Queue delivery, conditionally write or verify R2, confirm at the owner, acknowledge, and operate DLQ redrive. |

**Exit evidence** · Lost send, duplicate/reordered delivery, sink mismatch, broker expiry, failed confirmation and approved redrive preserve one sink record and recoverable source state. [Relay](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-relay) · [Delivery](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-delivery)

<a id="task-operations"></a>
### 8. Observability, qualification and deployment hygiene

**First usable stage** · PoC provenance and diagnostic output. **Prerequisites** · Each target to be measured, with the integrated [Admin behavior](#task-grants) and [listing](#task-list) before D3. **Responsibility** · Each Worker owner and observability on-call, named owners open. **Sources** · [C-006](../CAPABILITIES.md#c-006) · [W-007](../docs/github-issues.md#w-007).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Record source, toolchain, schema, policy and fixture outcomes. | Correlate redacted evaluator and owner outcomes, verify deployed binding identities and document isolated synthetic cleanup. | Verify release-tagged telemetry, secret/PII redaction, Stage alert delivery and D3 on the exact qualifying candidate. Clean up only scoped synthetic resources after state is settled. | Enable Logs, Traces, Issues and Logpush to diagnostic R2 on all five Workers. Qualify each alert's owner, query, runbook and fault test, plus release rollback, stale writer rejection and resource retirement. |

**Exit evidence** · Record offered and achieved work, failure classes, p50/p95/p99, resource measurements and a cold-scope control for the required workload. Demonstrate Healthy separately from Ready during dependency loss and resumption. [Capacity target](../PLAN.md#candidate-capacity-gate)

<a id="task-contract-evolution"></a>
### 9. Wire contracts and mixed-version releases

**First usable stage** · PoC oracle. **Responsibility** · Ingress and each receiving Worker. **Sources** · [Product and decision contracts](../../../../docs/src/keto/service-contracts.md#product-adapter-and-decision-proof) · [Compatibility and conformance](../../../../docs/src/keto/service-contracts.md#contract-evolution-and-conformance).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Capture native request/response bytes and expected errors on synthetic scopes. Keep the raw tuple oracle separate from the product API. | Add versioned evaluator fixtures and canonical grant/receipt vectors. Force a substituted scope, policy or proof and verify rejection. | Pin the generated product codecs and test the real client and private adapter together, including 201 bodies, empty 202/204 and stale-page 409. Run candidate against the prior supported reader. | Deploy accepting readers before new producers. Qualify retained RPC, journal, Queue, DLQ and Workflow formats through rollback. Retire a decoder only when every retained reference has expired or migrated with evidence. |

This work can start alongside scope and evaluation. The stable wire contract is a prerequisite for independently releasing the evaluator, Control and Audit Delivery. Durable replay requires the exact old logical outcome and an available decoder for its schema.

<a id="task-accepted-history"></a>
### 10. Independent acknowledgment barrier

**First usable stage** · PoC external witness. **Responsibility** · Project Authority and Control with an independent recovery custodian. **Sources** · [ADR 0001 and its failure matrix](../adrs/0001-acknowledged-writes-and-primary-loss.md#dec-journal-barrier) · [Stateful recovery](../../../../docs/src/keto/stateful-release.md#maximum-restore-age-and-reopening).

| PoC | Prototype | MVP | Production |
| --- | --- | --- | --- |
| Capture an external success and immediately check its visible effect after revoke and same-store restart. Keep the original before/after fixture. | Model one pending local transition, append, immutable receipt and generation seal. Kill the synthetic owner between each pair of states. A separate reader reconstructs a checkpoint plus redo. | Keep the hosted product acknowledgment at its documented restart level. In a disposable shadow lane, compare ordinal, canonical payload, receipt, audit and outbox against the real owner. Measure lag and extra latency and test the shadow codec against the previous schema. | From a verified base, enable the synchronous barrier on isolated scopes. Prove complete replay, denied stale writers, first-check revoke freshness, independent key custody, maximum restore age and measured failover time. Then qualify the same barrier under D3 before promotion. |

Shadow mismatches block promotion. Use the witness to verify acknowledgments and the candidate's independently retained state for recovery. Run W-008 in an approved isolated fault domain with post-backup acknowledgments and loss before local fencing. Use the journal steps for the journal candidate and the verified synchronous durability and failover timeline for a replicated primary. [Loss-before-fencing drill](../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing) · [Candidate gates](../phase/03-production/spec.md#acceptance) · [W-008](https://github.com/aRustyDev/MaPi/issues/209)

## Dependency and qualification gates

<a id="gate-functional"></a>
### Functional Admin and capacity

**Depends on** · [Evaluation](#task-evaluation), [scope](#task-scope), [grants](#task-grants), [listing](#task-list) and [operations](#task-operations). **Status and decision owner** · The integrated matrix passed on `ae4ac16`. Sol owns the D3 hold-lift and capacity verdict for the final assembly. **Evidence** · Exact-candidate hosted two-tenant/product-client matrix and D3 workload with provenance. **Blocks** · MVP exit and production qualification. [W-005–W-007](../milestone/02-mvp.md#issue-sequence)

<a id="gate-recovery"></a>
### Independent recovery and custody

**Depends on** · [Grants](#task-grants), [recovery design](#task-recovery), independent control and hold custody, and the candidate durability mechanism. Qualify the [accepted-history track](#task-accepted-history) for the journal profile or whole-transaction synchronous failover for a replicated primary. **Status and decision owner** · ADR 0001 recommends a journal for the projected SQLite owner. Backend qualification, approval and evidence are open. Product authority approves objectives and retention. Security appoints key custodians. **Evidence** · Approved RPO/RTO, numeric retention and maximum restore age, contiguous replay or failover coverage, and primary loss before local fencing. **Blocks** · Production acknowledgment and authority reopening after the approved failure. [Recovery contract](../docs/recovery.md)

<a id="gate-cutover"></a>
### Authority transfer and rollback

**Depends on** · [Functional and capacity](#gate-functional), [candidate independent recovery](#gate-recovery), and the [control](#task-control) and [stateful release](#task-recovery) tracks. **Status and decision owner** · Open with the application release authority and scope owner. **Evidence** · Synthetic planned forward and reverse handoff with namespace readback, retired-writer rejection, reconciled pending operations and post-revoke sentinels. **Blocks** · Production switch and release handoff. [W-009 and W-010](../milestone/03-production.md#issue-sequence)

<a id="gate-audit"></a>
### Export delivery

**Depends on** · Owner-committed product audit, [export track](#task-audit) and [operational qualification](#task-operations). **Status and decision owner** · Proposed; Audit Delivery owner open. **Evidence** · Owner-to-Queue-to-R2 fault matrix and approved retention. **Blocks** · Production activation of the proposed export path. The private Admin MVP requires the owner audit independently of this gate.

<a id="gate-forward-dependencies"></a>
## What blocks the next feature

| Build order | Required input | What it unlocks and what can proceed alongside it |
| --- | --- | --- |
| First, freeze the oracle and name the data owner | Source, policy, toolchain and two synthetic scopes with overlapping IDs | Runtime parity and scope fixtures can proceed in parallel. Even a convincing evaluator result is unusable for product authorization until graph closure, current identity and the final owner fence are proven for the supported scope. |
| Before accepting protected writes | Current-view evaluation plus the owner transaction, native auth, revision coverage and rollback | Grant/revoke, product audit and eligible receipt must ship together. Scoped read/list can proceed in parallel after the current-view gate. Keyed response-loss and stale-cursor tests depend on a controlled mutation. |
| Before hosted MVP exit | Working real client and owner/evaluator pair, exact-candidate provenance and redacted telemetry | Run the two-tenant functional matrix, then the mixed-load D3 gate. Prepare production recovery and export in isolated trials. Journal shadow work applies to the proposed journal path. The private MVP success path uses its retained-store contract. |
| Before exposing a strong acknowledgment | Stable grant/audit/receipt/outbox formats, recoverable base, covered writers, independent exclusion and hold, approved custody and objectives, and the qualified candidate durability mechanism | For SQLite, verify independent append or lookup and owner settlement. For a synchronously replicated primary, verify the durable commit of the entire protected transaction and the independently attested failover position and timeline. Run the witnessed W-008 loss-before-fencing drill and repeat D3 with the same barrier enabled. [Production acceptance](../phase/03-production/spec.md#acceptance) · [R2–R6](implementation-roadmap.md#production-barrier) |
| Before independent rollout and rollback | Versioned readers for retained data, scoped manual lifecycle, rollback artifacts and status/readback of original operations | Automate Control workflows and Flagship cohorts after manual fence/reversal works. Qualify audit Queue → immutable sink → owner confirmation in parallel once source identity is stable. Export completion never gates a client revoke. |
| Before production cutover | Broader adoption decision from #149 and #150, functional and capacity qualification, loss/replay and reverse handoff, operational owners and cleanup readback | Promote only the approved scope/variant. A failed proof keeps its gate closed. Preserve independent evidence and rollback readers through their retention windows. |

## Sequencing and transitional work

The [cleanup and retention approval packets](cleanup-approval-packets.md) link the open stage decisions to their proposed windows, evidence requirements, and existing issues.

1. Gather the native oracle and artifact provenance in parallel. Use their outputs for the bounded evaluator and closed-graph scope fixture. Establish the current owner and transaction guard before protected writes.
2. Once evaluation, scope and revision coverage are stable, the grant and list tracks can proceed in parallel. Their shared qualification feeds the exact-candidate hosted Admin and D3 gate. Design independent recovery and versioned audit events in parallel with those tests.
3. Implement and rehearse owner audit export after the source outbox contract is stable. Prove the manual privileged lifecycle before automating the same steps. Deploy and probe compatible reader/consumer versions before enabling new event producers or Flagship selection.
4. Break the apparent Authority–Control startup cycle by reserving registry and candidate owner under a closed admission state through the authorized setup capability. Verify the registry generation and local owner fence, then permit serving. Missing routing, stale generation or uncertain history leaves protected traffic closed. [Authority routing](../../../../docs/src/keto/service-contracts.md#caller-routing-and-deadlines)
5. Retire synthetic fixture controls, manual bridges and predecessor scripts only after their callers move and pending intents, old schemas, Queue/DLQ entries, alarms, Workflow checkpoints, receipts and required evidence are accounted for. The [transition register](transitional-work.md) assigns each temporary capability an owner, replacement proof and retirement check. Clean Dev/Test and Stage resources by exact isolated scope, preserving required retention and rollback references.

The dependencies above form a directed order. Recovery design and audit contract design may run early, but production cutover waits for their verified results. There is no dependency from current serving readiness back to the bootstrap operation that establishes it.

## Coverage of target specifications

| Target role or contract | Tracks | Deferred or external decision |
| --- | --- | --- |
| [Ingress](../../../../docs/src/keto/workers/ingress.md) | [Scope](#task-scope), [operations](#task-operations), [control](#task-control) for Flagship composition | Existing identity owner and canonical domains stay with the MaPi application. |
| [Authority](../../../../docs/src/keto/workers/project-authority.md) | [Scope](#task-scope), [grants](#task-grants), [list](#task-list), [recovery](#task-recovery), [audit](#task-audit) | Prove complete revision coverage and graph closure. |
| [Evaluation](../../../../docs/src/keto/workers/evaluation.md) | [Evaluation](#task-evaluation), [control](#task-control), [operations](#task-operations) | Qualify indexed/colocated alternatives if the bounded snapshot misses the capacity envelope. |
| [Control](../../../../docs/src/keto/workers/control.md) | [Control](#task-control), [recovery](#task-recovery), [audit](#task-audit), [operations](#task-operations) | Separate policy and recovery deployments only if custody requires them. |
| [Audit Delivery](../../../../docs/src/keto/workers/audit-delivery.md) | [Audit](#task-audit), [operations](#task-operations), [recovery](#task-recovery) | Retention, custody and delivery thresholds need approval. |
| [Versioned service contracts](../../../../docs/src/keto/service-contracts.md) | All tracks, especially [evaluation](#task-evaluation), [grants](#task-grants), [audit](#task-audit) and [control](#task-control) | Concrete product codecs, contract fixtures and compatibility evidence are candidate-specific. |

Raw Keto Admin, Batch, Expand, migrations and broader wire parity remain a separately approved compatibility profile. Identity, session issuance, cross-project semantics and application-wide release are adjacent workstreams. Existing IDs and issue ownership remain with their canonical trackers.
