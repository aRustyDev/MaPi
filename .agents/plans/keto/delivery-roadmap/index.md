<a id="app-keto"></a>
# Keto Worker delivery roadmap

**Build the authorization transaction first.** A pinned policy evaluates a bounded graph. The project owner checks that the caller, graph revision, policy, expiry and writer fence still permit the operation at the final read or commit. That boundary supports both the first fresh denial after a revoke and an administrator list that never releases stale rows. The smallest hosted Admin MVP uses existing MaPi admission, the project owner and a private evaluator. The five independently operated Worker roles are the production target. [Forward plan](../delivery/index.md) · [Backward plan](../delivery/production-backwards.md) · [Seam inventory](../../../../docs/diagrams/keto-cloudflare/worker-seams/index.md#worker-services)

Each phase has a SPEC for each of the five roles. The phase-to-task map links the acceptance cards, their direct prerequisites and the existing issue that owns each result. The implementation review records which candidate and scope supplied the evidence. [Worker SPECs](../delivery/worker-specs.md) · [Phase-to-task map](../delivery/implementation-roadmap.md#phase-to-task-map) · [Issue-ready tasks](issue-tasks.md) · [Implementation review](../../../../docs/reports/keto/phase-roadmap-review.md)

The directional plans supply the feature and deferral rationale. The canonical Keto workstream owns issue status and formal milestone sign-off. SQLite Durable Objects were selected for the Prototype and private-staging MVP. Production storage adoption and operational qualification remain open. [Private storage decision](../../../../docs/src/adrs/keto/private-staging.md) · [Canonical roadmap at reviewed main](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/mapi/keto/ROADMAP.md) · [Evidence baseline](../delivery/index.md#evidence-baseline)

The Production Worker rows describe the proposed SQLite and journal composition. A synchronously replicated candidate must qualify the entire protected transaction and its independently verified failover boundary. [Profile-specific acceptance](../phase/03-production/spec.md#acceptance) · [Wider delivery decision](../adrs/0006-wider-delivery-profile.md)

## Stage gates

| Stage | What ships together | Condition for advancing |
| --- | --- | --- |
| <a id="mil-poc"></a>**PoC** | A disposable local Worker/SQLite graph, pinned evaluator, native oracle and synthetic client. | Replay the same direct/nested allow and deny, invalid mixed write, fresh check immediately after revoke, and same-store restart. Capture source, artifact and policy digests, fixture bounds and raw-list oracle cases. The existing local report establishes its recorded fixture. [PoC evidence](../../../../docs/reports/keto/sqlite-do-poc.md) · [Canonical PoC gate](../milestone/00-poc.md#exit-gate) |
| <a id="mil-prototype"></a>**Prototype** | A private scoped admission path, owner transaction and bounded evaluator. Use fixtures for operator faults and recovery. | Revoke a grant while an earlier allow is waiting to commit. The waiting operation creates no effect. Cross-scope access, stale proofs and unavailable dependencies release no protected data. A known audit/receipt failure rolls back the mutation. Verify the promoted package has no reachable fixture access before hosted assembly. [Prototype gate](../milestone/01-prototype.md#exit-gate) |
| <a id="mil-mvp"></a>**MVP** | One pinned private hosted Admin composition. Create, revoke and listing use the real client, owner-side product audit, eligible receipts and fixed service bindings. | On the same candidate pass the two-tenant functional matrix, restart/replay, cursor invalidation, hot/cold isolation and D3 mixed-load gate. The December 5 Admin result covers `ae4ac16`. The churn fix merged as `ceb5241` after local qualification. Sol's D3 hold requires a new hosted diagnostic, functional and bounded pass, and matching deployed versions before launch. [Functional gate](../delivery/index.md#gate-functional) · [Capacity workload and targets](../PLAN.md#candidate-capacity-gate) |
| <a id="mil-production"></a>**Production** | Proposed public MaPi Ingress and private Project Authority, Evaluation, Control and Audit Delivery. Activate the qualified strong-write, recovery, archive and release contracts for approved scopes. | Pass W-008 with an older backup and loss before local fencing. Repeat D3 with the candidate durability mechanism enabled. Pass separate Control loss, W-009 planned forward/reverse handoff, Queue settlement and Stage mixed-version, alert, rollback and cleanup checks. Record the actual configuration, named custodians, restore age and approved objectives. [Profile-specific acceptance](../phase/03-production/spec.md#acceptance) · [Loss-before-fencing drill](../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing) |

Stage closeout includes the local [PoC interruption check](../delivery/implementation-roadmap.md#cleanup-poc-interruption), the [private-staging fixture disposition rehearsal and readback](../delivery/implementation-roadmap.md#cleanup-staging-disposition), and the [production retention decision and restore-boundary drill](../delivery/implementation-roadmap.md#cleanup-production-retention). The linked criteria define scope, owners and evidence still needed for each gate.

## Worker deliverables and acceptance

Each row identifies where the role lives at that stage. For a deferred Worker, its exit evidence concerns the earlier component that owns the responsibility. Apply observability to every deployed script from its first deployment, including Logs, Traces, Issues and Logpush to private diagnostic R2. Use separate credentials and destinations for diagnostic logs, business audit and recovery evidence. Record the actual commit, script/version, bindings, policy/schema and fixture scope with every hosted result. [Telemetry baseline](../../../../docs/src/keto/observability.md#collection-and-privacy) · [Release procedure](../../../../docs/src/keto/stateful-release.md#promotion-rollback-and-cleanup)

<a id="svc-ingress"></a>
### MaPi Ingress

| Stage | What ships | Depends on | Done when |
| --- | --- | --- | --- |
| PoC | Local test client and fixture dispatch into the graph Worker. | Pinned oracle requests and named synthetic scopes. | Replaying the corpus identifies the right fixture and captures response status/body for comparison. |
| Prototype | Private admission adapter for a bounded product action. | Native identity evidence, project selector and an owner fixture. | A valid scoped request reaches its owner. A foreign selector, forged routing hint or missing required credential cannot select another graph. |
| MVP | Existing MaPi Admin admission in the protected hosted assembly, bound to one owner/evaluator composition. | Native session and write CSRF checks, generated product codecs and a ready owner. | The real client sees 201 with a Grant, the privacy-safe empty create 202, empty revoke 204 and typed list restart. An unavailable dependency preserves the route's error contract. |
| Production | Public product routes and eligible Flagship cohorts on approved same-environment bindings. | Qualified candidate and rollback compositions, manifest, routing readback and alerting. | An ineligible user stays on the approved baseline. A broken candidate falls back only to a compatible release or returns unavailable. Verify the actual serving version, private-route isolation and slot removal. |

[Ingress specification](../../../../docs/src/keto/workers/ingress.md) · [Product wire contract](../../../../docs/src/keto/service-contracts.md#product-adapter-and-decision-proof)

<a id="svc-authority"></a>
### Project Authority

| Stage | What ships | Depends on | Done when |
| --- | --- | --- | --- |
| PoC | SQLite-backed DO owns one bounded synthetic graph and its writes. | Scoped fixture and pinned evaluator. | The first check after revoke denies, a neighboring fixture is unchanged, and same-store restart preserves the result. |
| Prototype | Private owner transaction revalidates the evaluated view. Add atomic product audit, eligible receipt and an authorized first roster page. | Verified native caller, closed graph, revision/expiry coverage for the supported inputs and bound evaluator proof. | The held-write race produces zero stale effects. Audit failure rolls back, an authorized identical retry returns one outcome, and a changed body under the same key conflicts. |
| MVP | Existing project owner serves scoped check, create, revoke and paginated listing, with exact product audit and receipt readback. | Real admission and private evaluator, compatible owner schema, signed cursor and stable logical dataset epoch. | Two tenants with overlapping IDs stay isolated. Revoked callers cannot retrieve receipts. An authorized empty page succeeds, grant-and-revert invalidates the cursor, and a lost reply or restart creates no extra effect. Pass D3 with the evaluator. |
| Production | Private Authority owns the protected transaction, pending redo and accepted outbox. It consults Control routing and the independent history capability. | Locally enforced writer fence, compatible Evaluation, independent journal, recovery keys and retained receipts/tombstones. | An unknown append holds the scope and suppresses success and export. After restoring a pre-revoke base, the revoked subject still denies, the unrelated grant allows and authorized replays return their original responses without another mutation or audit. The old writer remains fenced. |

[Authority specification](../../../../docs/src/keto/workers/project-authority.md) · [Strong acknowledgment protocol](../adrs/0001-acknowledged-writes-and-primary-loss.md#dec-journal-barrier)

<a id="svc-evaluation"></a>
### Evaluation

| Stage | What ships | Depends on | Done when |
| --- | --- | --- | --- |
| PoC | Pinned Go/Wasm evaluator runs in the local fixture Worker against one policy. | Native Keto oracle, synthetic graph and declared depth/width bounds. | Direct and nested results match the oracle, including the first fresh post-revoke decision. |
| Prototype | Bounded private evaluator exercised against the owner, with a versioned projection, proof and deadline. | Owner-supplied view, policy digest and action-specific test vectors. | Changed scope or action invalidates the proof. Caps, expiry and errors inside negation cannot yield an allow. Record projection cost. |
| MVP | Private evaluator Worker reached from the hosted owner on the actual binding. | Pinned reactor/policy, real projections, functional and load fixtures. | Known deny and dependency unavailable remain distinguishable. Owner rejects a stale result. Cold and hot graph measurements meet the approved D3 envelope. |
| Production | Independently releasable private evaluator supporting active and candidate policy digests. | Compatible readers, Authority-driven allow/deny sentinels and qualified bounds. | Validate both digests before activation. Rebinding or rollback preserves every active policy. Reactor failure removes readiness and releases no protected result. |

[Evaluation specification](../../../../docs/src/keto/workers/evaluation.md) · [Policy activation flow](../../../../docs/diagrams/keto-cloudflare/worker-seams/flows.md#op-policy)

<a id="svc-control"></a>
### Control

| Stage | What ships | Depends on | Done when |
| --- | --- | --- | --- |
| PoC | The fixture pins policy, scope and setup. Standalone Control is deferred. | Reproducible bootstrap inputs. | Rebuilding the fixture produces the same policy digest and decisions. |
| Prototype | Scoped manual operator/fault harness. An optional synthetic journal model prepares the production history track. | Owner generation, operation IDs, stable receipt/redo formats and a disposable target. | Stale writer/approval is rejected and repeated intent has one effect. On the journal track, recovery must distinguish local pending from independently accepted work. |
| MVP | Private operator procedure with fixed policy, recorded intent and step readback. A shadow journal may qualify alongside it. | Hosted owner and serving fence, a protected operator identity and an isolated comparison reader. | Pause, drain and resume the synthetic scope. Reconcile an ambiguous step using its original ID. Shadow evidence leaves the hosted restart guarantee unchanged. |
| Production | Private Control owns registry and jobs, PolicyRelease and Recovery Workflows, privileged redrive and the named history capability backed by independent storage. | Held bootstrap, scoped Authority lifecycle methods, policy sentinels, transactional journal, separate approval and recovery custody. | Duplicate Workflow starts converge on one job. Partial activation is reconciled per scope. An old-generation append fails after sealing. Incomplete history keeps the scope held, and only a separately approved, verified reopen restores service. |

[Control specification](../../../../docs/src/keto/workers/control.md) · [Job and approval contracts](../../../../docs/src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement)

<a id="svc-delivery"></a>
### Audit Delivery

| Stage | What ships | Depends on | Done when |
| --- | --- | --- | --- |
| PoC | Fixture evidence of the mutation outcome. Standalone delivery is deferred. | Synthetic mutation and observable state or fixture audit. | Record the effect and rollback outcome from the fixture, with the scope of its evidence. |
| Prototype | Owner-side audit in the mutation transaction and a proposed immutable export identity. | Grant/revoke transaction and canonical event fields. | One real effect has one audit, a rollback has none, and a privacy no-op produces no success audit or export. |
| MVP | Durable product audit lives at the hosted owner. Isolated export rehearsals can proceed after the source format stabilizes. | Owner receipt/audit model, representative 201/202/204 cases and restart readback. | A real identifier grant and a privacy no-op can both return empty 202 while their private audit outcomes differ correctly. A successful replay creates no extra audit. |
| Production | Private Queue consumer, environment DLQ, immutable business R2 archive and owner confirmation. | Accepted owner outbox, stable logical event reference, export lookup/confirm and approved Control redrive. | Lost send, duplicate delivery, owner handoff and lost acknowledgment converge on one verified object and confirmation. A digest mismatch or unknown version keeps the item unsettled. Repair and redrive the same ID. |

[Audit Delivery specification](../../../../docs/src/keto/workers/audit-delivery.md) · [Outbox and settlement contract](../../../../docs/src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement)

## Progressive feature tracks

The forward plan groups the work into ten tracks. The backward plan gives cohort rollout and capacity qualification their own release decisions. All twelve are shown here in build order within each row.

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| [Scope and ownership](../delivery/index.md#task-scope) | Two synthetic scopes | Verified caller and owner fence | Native auth, CSRF and isolation | Private capabilities and registry/local fence agreement |
| [Wasm placement and evaluator lifetime](../../../../docs/src/keto/wasm-assessment/index.md) | [Pin the fresh oracle baseline](../delivery/implementation-roadmap.md#wasm-poc) | [Run both modes locally](../delivery/implementation-roadmap.md#wasm-prototype) | [K18/K19 staging pairs and D3 verdict](../delivery/implementation-roadmap.md#wasm-mvp) | [K33 repeat with the chosen barrier and K36 compatibility](../delivery/implementation-roadmap.md#wasm-production). [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Latency #291](https://github.com/aRustyDev/MaPi/issues/291) |
| [Evaluation and freshness](../delivery/index.md#task-evaluation) | Native oracle parity | Bound proof and stale-view rejection | Hosted held-write race | Compatible policy rollout and expiry coverage |
| [Wire and version compatibility](../delivery/index.md#task-contract-evolution) | Capture wire fixtures | Freeze receipt and decision vectors | Pin generated product codecs | Old/new readers survive retained jobs, events and rollback |
| [Mutations and receipts](../delivery/index.md#task-grants) | Synthetic grant/revoke | Atomic effect, audit and eligible receipt | Authorized exact-result replay | Recover accepted effects under a new writer generation |
| [Administrator list](../delivery/index.md#task-list) | Raw-list/empty oracle | Scoped first page | Secure continuation, empty and typed restart | Preserve compatible pages and invalidate stale generations |
| [Control](../delivery/index.md#task-control) | Fixed policy | Scoped manual steps | Recorded and reconciled intents | Approved, resumable lifecycle Workflows |
| [Accepted history](../delivery/index.md#task-accepted-history) | External result witness | Journal interruption model | Optional isolated shadow comparison | Synchronous append and exact receipt before release |
| [Recovery and custody](../delivery/index.md#task-recovery) | Same-store restart | Held synthetic replay | Hosted restart and drain | Primary-loss restore, approved age, fenced reversal |
| [Audit export](../delivery/index.md#task-audit) | Fixture evidence | Source audit and event identity | Hosted product audit | Outbox, Queue, verified archive, confirmation and redrive |
| [Observability and hygiene](../delivery/index.md#task-operations) | Provenance and baseline on deployed scripts | Redacted cross-hop traces | Staging paging and slot cleanup | Owned alert drills and independent archive verification |
| [Capacity](../PLAN.md#candidate-capacity-gate) | Bound fixture size | Measure projection costs | Exact-candidate D3 soak | Repeat with candidate synchronous durability enabled. Measure degraded dependencies in separate runs. |
| [Release selection](../delivery/production-backwards.md#what-can-move-later) | One artifact | Reproducible pair | One verified same-environment composition | Eligible Flagship cohorts, compatible fallback and rollback |

<a id="gate-adr-dependencies"></a>

## Proposed ADR gates in dependency order

All six decisions await approval. The [ADR closure matrix](adr-closure-matrix.md) records the proven scope, remaining tests, owners and existing issues for each decision. The sequence starts with a candidate choice. Wider adoption uses the results collected on that candidate.

| When | Decision gate | Required handoff |
| --- | --- | --- |
| Start the wider comparison | [0006 · Wider Admin delivery](../adrs/0006-wider-delivery-profile.md#gate-adr-0006) | Use [K38](issue-tasks.md#task-k38) to select the closed-graph candidate for testing. The existing private-staging approval permits the browser, receipt and roster fixtures to proceed while #150 is open. |
| Establish trusted admission | [0007 · Native Admin admission](../adrs/0007-native-admin-admission.md#gate-adr-0007) | [K06](issue-tasks.md#task-k06) supplies verified project and session context. With the owner’s current-authorization check, this unlocks grant and roster fixtures. Start ADR 0011 collection on the first deployed Worker. |
| Qualify writes and reads in parallel | [0008 · Grant receipts](../adrs/0008-scoped-terminal-mutation-receipts.md#gate-adr-0008) and [0009 · Roster continuation](../adrs/0009-live-roster-continuation.md#gate-adr-0009) | On the [K13](issue-tasks.md#task-k13) private assembly, [K14](issue-tasks.md#task-k14) verifies replay and [K15](issue-tasks.md#task-k15) verifies paging. The roster test also needs a controlled [K08](issue-tasks.md#task-k08) mutation to invalidate a cursor. Both contracts and the telemetry preflight feed the [K19](issue-tasks.md#task-k19) capacity run. |
| Qualify releases that share an owner | [0010 · Mixed-version release and rollback](../adrs/0010-mixed-version-release-and-rollback.md#gate-adr-0010) | Start the private manifest at [K35](issue-tasks.md#task-k35). Use the admission, receipt and cursor contracts for the public cohort and release-pair drills at [K31](issue-tasks.md#task-k31) and [K36](issue-tasks.md#task-k36). Provide the scripts eligible to serve or take traffic back to Observability. |
| Close operational coverage | [0011 · Diagnostic custody and delivery](../adrs/0011-diagnostic-data-and-coverage.md#gate-adr-0011) | Early measurements support [K18](issue-tasks.md#task-k18) and the capacity trials. At [K32](issue-tasks.md#task-k32) verify redaction, delivery and independent alerts for the full ADR 0010 release pair. |

For wider adoption, give @aRustyDev the chosen profile’s recovery drill and capacity evidence with its durability mechanism enabled. Record the scoped disposition in #150. The production handoff also consumes the verified reversal, release compatibility and diagnostic coverage. [Recovery K29](issue-tasks.md#task-k29) · [Reversal K30](issue-tasks.md#task-k30) · [Capacity K33](issue-tasks.md#task-k33) · [Adoption #150](https://github.com/aRustyDev/MaPi/issues/150) · [Handoff K34](issue-tasks.md#task-k34)

## Dependencies and stage boundaries

1. **Establish trusted inputs.** Oracle capture, artifact provenance and two-scope fixtures can start together. Stable projection and authenticated scope meet at the owner. Check, grant and list all depend on that same current-view guard. Grant and list can then develop in parallel. A controlled mutation is needed for cursor-invalidation and held-write tests. [Forward dependency order](../delivery/index.md#gate-forward-dependencies)
2. **Qualify the private MVP.** The #146 portable fixture set, native session/CSRF, #67 owner guard, compatible evaluator, create/revoke/list and redacted measurements converge before D3. The private relay exercises the native product routes. Qualify public routing and any additional credential mode in their actual application composition. [Admin dependencies](https://github.com/aRustyDev/MaPi/issues/148) Product audit commits with each real effect from the first protected write. External delivery, journal shadow comparisons and manual recovery drills can progress alongside hosted qualification. [MVP gate](../delivery/index.md#gate-functional)
3. **Bootstrap the production authority under hold.** Control reserves routing while protected traffic is closed. Verify the registry generation, owner fence, evaluator and recoverable base. Verify journal genesis for the SQLite journal profile or the synchronous configuration and verified failover position and timeline for the replicated profile. This establishes routing before Authority and Control depend on each other for serving and lifecycle operations. [Candidate gate](../delivery/implementation-roadmap.md#production-barrier) · [Control contract](../../../../docs/src/keto/service-contracts.md#caller-routing-and-deadlines)
4. **Verify mutation release and export settlement.** Strong success requires journal acceptance and owner settlement or verified synchronous commit of the whole protected transaction. The client revoke completes at that owner boundary. The relay reads the durably eligible outbox. Audit Delivery settles asynchronously after immutable sink verification and owner confirmation. Redrive requires Control approval and the original unresolved event. [History contract](../../../../docs/src/keto/service-contracts.md#independent-history-for-strong-acknowledgments) · [Export gate](../delivery/index.md#gate-audit)
5. **Resolve adoption and promote.** The #149 comparison feeds #150’s explicit decision for broader delivery. Record the supported backend, operational ownership and budgets there. A production cutover requires its own approval. [Feasibility comparison](https://github.com/aRustyDev/MaPi/issues/149) · [Adoption criteria](https://github.com/aRustyDev/MaPi/issues/150) Manual scope fencing, operation receipts and a separate reopen approval precede Recovery automation. PolicyRelease depends on both policy digests passing Authority-driven evaluator probes. Cohorts depend on compatible serving and rollback releases, actual binding identities and alert readback. Repeat D3 with the barrier enabled and rehearse reversal before production cutover. [Recovery gate](../delivery/index.md#gate-recovery) · [Cutover gate](../delivery/index.md#gate-cutover)

## Temporary work and retirement

| Transition | Needed during development | Removal condition and retained evidence |
| --- | --- | --- |
| PoC → Prototype | Fixed graph selectors, full-snapshot fixture adapter, arbitrary test mutations and rollback hooks | Retain the oracle corpus and regression results. Inspect the protected package and bindings to confirm fixture-only access is absent. |
| Prototype → MVP | Synthetic tenant bootstrap, loopback relay, held-write switches, controllable expiry data and restricted state inspection | Rehearse a team-membership change or expiry against an outstanding allow without issuing a grant/revoke. The owner must reject the stale result or refuse that graph profile. Disarm controls, revoke slot credentials and rerun the ordinary client smoke against the same candidate. Keep the case and redacted result. |
| Hosted functional → D3 | Churn diagnostic, load runner, hot/cold synthetic data and temporary sampling | Resolve outstanding mutations before teardown. Revert sampling, verify normal bindings and retain offered/achieved work, resource readings and the separate soak verdict. |
| MVP → Production | Independent acknowledgment witness, predecessor reader, restore fixtures and Queue/DLQ canaries. A journal candidate may also use a shadow journal and writer. | Verify the candidate's production barrier under hold. Reconcile every canary and outbox event, revoke test access and retain the applicable recovery history, keys, receipts, readers and evidence through their approved windows. |
| First archive activation | A populated MVP-owner fixture containing historical product audits without outbox references, plus new events at cutover | Record the first covered event/watermark. Verify no gap or duplicate for the promised interval. If historical export is required, approve its bounded backfill and reconcile counts/digests before retiring the bridge. Keep the coverage decision and comparison result. |

[Transition register and proposed owners](../delivery/transitional-work.md) · [Slot cleanup and retention](../../../../docs/src/keto/stateful-release.md#promotion-rollback-and-cleanup)

**Open production decisions.** The retention sign-off table records the published tenant-visible audit window and the pending recovery, archive, diagnostic and release approvals. ADR 0001 proposes zero lost acknowledged scoped mutations and reopening within 60 minutes of detection for the declared loss. Storage and release owners must qualify the candidate journal or replicated-primary provider, graph closure, fenced transfer and production-path capacity. Missing history, a lost key or an uncertain old writer keeps the graph held. Broader raw Keto APIs, product machine permissions and cross-project graphs require a separate adoption decision. [Retention requirements and sign-offs](../delivery/implementation-roadmap.md#cleanup-retention-signoffs) · [ADR 0001](../adrs/0001-acknowledged-writes-and-primary-loss.md) · [Backward scope decisions](../delivery/production-backwards.md#what-can-move-later)
