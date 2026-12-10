# Keto ADR approval readiness

December 8, 2026. The project decision-maker approved the bounded graph (0002), browser admission (0007), keyed replay (0008) and roster continuation (0009) clauses for the private SQLite fixtures identified below. ADR 0001 also has approval for D1-first development and staging qualification. Six reviewed ADRs still await approval. Each extension has its own qualification task. The prior private storage decision covers the synthetic Prototype and private-staging MVP. Wider adoption belongs to #150. [Scoped project approvals](../../../.agents/plans/keto/adrs/README.md) · [Plan ADR register][register] · [Storage decision][storage]

## Evidence used

The review compared the eleven plan ADRs, Worker and phase contracts, prior gap review and K01–K38 dependencies in the working tree based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab` with the published reports at `f382595459cedc4b289d1512dd964b4c812aaeb4` and the linked issue evidence. These are findings from existing runs. No workload or recovery drill was run for this review. [Worker contracts][contract] · [Earlier gap register][gaps] · [Delivery tasks][roadmap]

- **Indexed per-project graph.** The private project decision pins upstream Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3`. The pinned indexed tests covered transaction rollback, retained-owner restart, first check after revoke and supported nested/cyclic OPL cases. #204 and #205 record the candidate provenance and limits. The local first-request ordering and wider graph questions have separate trackers. [Scoped storage decision][storage] · [Transaction evidence][204] · [Graph evidence][205]
- **Assembled private Admin.** The December 5 Woven run at `ae4ac16c20529141101d2f83daf95cf87d685dfe` passed 46 functional checkpoints through a loopback relay using native password sessions, private owner/evaluator bindings and two projects with overlapping IDs. The report pins all five Worker versions, the owner/evaluator artifacts, the separate mutation and listing policy digests, SQLite migrations v1/v2, applied schema 2 and owner generation 1. Six acknowledged restarts exercised the retained owner. Independent primary loss, public Ingress and the D3 qualifying soak are separate gates. [Manifest, matrix and restoration][admin]
- **Churn and operational limits.** The private hosted diagnostic stopped at revoke 99. A subsequent local projection at `f5e788c` passed 100 cycles, rejected 101 live rows and returned unavailable for an active expiring grant. The later assembled functional run satisfies the functional prerequisite on its pinned deployment. Only the matched qualifying load run can establish capacity. [Projection report][projection] · [Functional verdict][admin] · [Capacity tracker][208]
- **Machine route.** Closed #198 records the earlier private route. The December 8 Talos model covers 15 tests and subtests with a test-controlled writer establishing dispatch order. Neither record supplies a distributed Keto policy-revoke fence on the proposed deployment. [Hosted route evidence][talos] · [Local model and exact inputs][model]

## Decisions in dependency order

Graph coverage and session scope enable the two Admin operations, which can qualify in parallel. The diagnostic contract comes first because the capacity decision needs trustworthy measurements. Select a wider backend candidate before testing durability and load, then decide adoption using those results. Define Control custody before journal activation and test actual Control loss after K21 and K24. The archive and machine route each gate their own enrollment.

<a id="adr-0011"></a>
### 0011 · Diagnostic coverage

**Hold operational approval.** The redacting tail and local diagnostic query fixtures establish a starting schema. They do not witness platform Issue detection, a delivered alert, or independent detection of lost Logpush or monitor heartbeats. Observability and Security sign coverage on the deployed and rollback versions. [Contract review][contract] · [#208][208]

**First gate and dependents.** First Worker deployment. Set the allowed fields before collecting private traffic. MVP cost and isolation measurements and the Production release depend on trustworthy signals.

**Qualification tasks.** [PoC · Define the safe diagnostic event](../../../.agents/plans/keto/phase/00-poc/tasks.md#qualify-telemetry-fields) · [MVP · Read back hosted diagnostic coverage](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-observability) · [MVP · Produce an exact-candidate capacity verdict](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3) · [Production · Qualify alert delivery, privacy and retirement](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-monitor). [Decision and options](../../../.agents/plans/keto/adrs/0011-diagnostic-data-and-coverage.md)

<a id="adr-0002"></a>
### 0002 · Graph and revision coverage

**Approved for the bounded project-local profile.** The decision covers owner-scoped reads with the pinned policy, monotonic revisions and fail-closed limits for the enumerated indexed cases. The hosted split-owner run separately proves rejection of a held stale allow. Keep the two readers’ limits distinct. Expiring grants, shared inputs, additional writers, pre-materialization byte caps and cross-binding cancellation each need their own evidence before expanding the profile. [#204][204] · [#205][205] · [Admin matrix][admin] · [Projection run][projection]

**First gate and dependents.** Prototype. A supported graph is a prerequisite for mutation, listing and dispatch. Its writer inventory also defines which transitions recovery must replay.

**Qualification tasks.** [PoC · Witness the first candidate check](../../../.agents/plans/keto/phase/00-poc/tasks.md#qualify-immediate-check) · [Prototype · Qualify expanded graph inputs one reader at a time](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-graph-readers) · [MVP · Produce an exact-candidate capacity verdict](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3) · [Production · Witness abrupt project loss and fenced reversal](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore) · [Production · Qualify mixed-version policies, readers and state moves](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-release-pair). [Production · Wider graph adoption](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-adoption). [Approved decision and evidence](../../src/adrs/keto/0002-closed-graph-and-revision-coverage.md#approved-decision)

<a id="adr-0007"></a>
### 0007 · Browser Admin admission

**Approved for owner-side session, scope and CSRF checks on the recorded private password-session path.** Two projects reused identifiers. Missing or invalid CSRF returned 403 without changing assignments, audits or receipts. The held delegated write returned 404 after revoke. Additional credential modes, route aliases, relay removal and public exposure remain gated. [Admin matrix][admin]

**First gate and dependents.** Prototype. The native session and project authority precede grant and roster operations. Public Ingress adds its own Production route and caller matrix.

**Qualification tasks.** [Prototype · Pin and qualify the private caller contract](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-admin-contract) · [MVP · Qualify the enrolled private Admin composition](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-private-auth) · [Production · Qualify native Admin on public Ingress](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-public-route). [Approved decision and evidence](../../src/adrs/keto/0007-native-admin-admission.md#approved-decision)

<a id="adr-0008"></a>
### 0008 · Terminal mutation receipts

**Approved for keyed exact-outcome replay on the retained project store.** The recorded 201 and 204 replays matched their original responses. Effective and privacy-preserving no-op 202 replays had the expected receipt and audit counts. Changed input returned 409 and an injected receipt-write failure rolled back. Expiry, disclosure, unkeyed ambiguity, generation handoff and total loss require further qualification. [Admin matrix][admin] · [#206][206]

**First gate and dependents.** Prototype. Depends on scoped admission and a covered graph. Product audit counts, retry handling and the later primary-loss contract use the original outcome.

**Qualification tasks.** [Prototype · Freeze receipt identity and late-key semantics](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-receipt-format) · [MVP · Qualify retry and authorization boundaries on the selected owner](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-hosted-receipts) · [Production · Witness abrupt project loss and fenced reversal](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore). [Production · Durable acknowledgment](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-journal). [Approved decision and evidence](../../src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#approved-decision)

<a id="adr-0009"></a>
### 0009 · Live roster continuation

**Approved for ordered signed continuation and typed restart on the recorded private roster.** Alpha returned A/B then C. A foreign cursor returned 400. A valid stale cursor after a reverted grant or policy change returned 409 with zero rows and no next token. Authorized empty and concealed denial were distinct. Cursor lifetime, key rotation, equal sort keys and traversal completion under load need qualification. [Admin matrix][admin] · [#207][207]

**First gate and dependents.** MVP multi-page roster. Uses 0002 revision coverage and 0007 admission. The client, capacity test and cross-generation handoff consume the restart contract.

**Qualification tasks.** [Prototype · Pin the roster and client restart contract](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-roster-client) · [MVP · Measure roster completion and cursor safety](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-hosted-roster) · [Production · Witness abrupt project loss and fenced reversal](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore). [MVP · D3 traversal under load](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3). [Approved decision and evidence](../../src/adrs/keto/0009-live-roster-continuation.md#approved-decision)

<a id="adr-0010"></a>
### 0010 · Release and rollback

**Hold the release rule.** Four ordinary Workers were restored and 40 smoke assertions passed on retry after an initial bootstrap 404. That establishes recovery for that assembly. Release still needs the previous/candidate binding and reader matrix, negative privilege probes, retained jobs, rollback after new writes and disposition of incompatible state. [Admin restoration][admin] · [Cleanup review][cleanup]

**First gate and dependents.** MVP entry. A fixture-free private package pins the contracts selected above. Production policy activation, cohort fallback and reversal need both release versions and the state they may read.

**Qualification tasks.** [Prototype · Verify the fixture-free private release package](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-package) · [Production · Qualify native Admin on public Ingress](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-public-route) · [Production · Qualify mixed-version policies, readers and state moves](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-release-pair). [Decision and options](../../../.agents/plans/keto/adrs/0010-mixed-version-release-and-rollback.md)

<a id="adr-0006"></a>
### 0006 · Wider backend and adoption

**Hold wider adoption.** Continue with per-project SQLite Durable Objects in the approved synthetic private scope. Compare the bounded wider Admin profile against the native alternative under #149. The later private functional pass supplies the D3 prerequisite for its assembly. The earlier hosted churn failure and local fix warrant a hosted repeat. @aRustyDev owns the #150 disposition after D3, primary loss, ownership and cost are settled. [Scoped project decision][storage] · [Owner’s confirmation][privateapproval] · [Projection run][projection] · [#149][149]

**First gate and dependents.** Production, with comparison possible during private MVP. Select a candidate for durability and load qualification first. Decide wider adoption after those results. The private SQLite choice already has project authority.

**Qualification tasks.** [MVP · Produce an exact-candidate capacity verdict](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-d3) · [Production · Choose the candidate for wider qualification](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-profile) · [Production · Qualify the independent journal or whole-transaction primary](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-journal) · [Production · Decide wider adoption and release scope](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-adoption). [Decision and options](../../../.agents/plans/keto/adrs/0006-wider-delivery-profile.md)

<a id="adr-0004"></a>
### 0004 · Control custody

**Hold the proposed single Control coordinator.** Prefer independent custody with separately enforced principals. Split deployment if the serving identity or its deployer can also erase evidence or reopen. The permissions map identifies the grants to test. Security, Control, Product and the recovery custodian still need actual grant readbacks and loss drills on both sides of an applied lifecycle or rotation step. K29 recovery, K30 handoff and archive redrive consume the result. [Permissions map][permissions] · [#210][210]

**First gate and dependents.** Production durable lifecycle acceptance and reopen. Prototype and private MVP can model and rehearse manual holds. Specify independent custody before journal activation. Qualify loss of Control after journal bootstrap and scoped routing exist.

**Qualification tasks.** [Prototype · Model control intent and scoped holds](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-model-hold) · [MVP · Rehearse the manual hold on private staging](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-rehearse-hold) · [Production · Recover Control acceptance and prove independent custody](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-custody) · [Production · Witness abrupt project loss and fenced reversal](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore). [Decision and options](../../../.agents/plans/keto/adrs/0004-control-evidence-and-custody.md)

<a id="adr-0001"></a>
### 0001 · Acknowledged writes after primary loss

**D1-first development and staging qualification approved December 8, 2026.** The project decision-maker approved the single-project loss boundary, custody roles, retention, 30-day maximum restore age and zero-loss/60-minute recovery targets. Keep production strong acknowledgments disabled pending the exact-candidate staging drill and separate release decision. [Project ADR 0001](../../src/adrs/keto/0001-acknowledged-writes-and-primary-loss.md) · [Backend comparison][history] · [Qualification protocol][protocol] · [#209][209]

**First gate and dependents.** Production strong acknowledgment. Uses the candidate from 0006, the writers and receipts from 0002/0008, and independent custody. K22 settlement gates outbox release, restore and the strong-write soak.

**Qualification tasks.** [Prototype · Prove the pending-write protocol in the simulator](../../../.agents/plans/keto/phase/01-prototype/tasks.md#qualify-model-history) · [MVP · Bound an optional shadow-journal trial](../../../.agents/plans/keto/phase/02-mvp/tasks.md#qualify-shadow-history) · [Production · Qualify the independent journal or whole-transaction primary](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-journal) · [Production · Witness abrupt project loss and fenced reversal](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-restore) · [Production · Decide wider adoption and release scope](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-adoption). [Decision and options](../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md)

<a id="adr-0005"></a>
### 0005 · Private business archive

**Hold activation.** Start each scope at a signed cut-in. An earlier interval requires separate approval and a proven backfill. The source audits in the Admin matrix establish effect counts. Product Audit and Security still need a retention and access decision plus an actual Queue-to-R2 reconciliation across duplicate delivery, handoff and sink loss. Tenant-visible audit and diagnostic Logpush have separate retention contracts. [Admin matrix][admin] · [#100][100] · [#102][102]

**First gate and dependents.** Production archive activation, only for a scope that enables it. Its producer requires settled source events from 0001 and its redrive requires scoped authority from 0004. Settlement, DLQ replay and sink retirement depend on the signed coverage start.

**Qualification tasks.** [Production · Prove archive cut-in, redelivery and sink rebuild](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-archive). [Decision and options](../../../.agents/plans/keto/adrs/0005-private-audit-archive-coverage.md)

<a id="adr-0003"></a>
### 0003 · Machine PointCheck and dispatch

**Hold the new distributed ordering guarantee.** Preserve Talos key verification and the dedicated resource-owner call. Closed #198 covers private hosted admission. The 15 local model checks inject the writer acknowledgment order. MaPi and Keto must jointly witness both policy-revoke/handler-dispatch orderings on deployed versions, separate Talos key invalidation, and measure the cost before enrolling the route. [Private route evidence][talos] · [Local fence model][model] · [#199][199]

**First gate and dependents.** Conditional branch after 0002. Blocks enrollment of the machine route at its first integrating phase. The five-Worker plan places enrollment at Production K31/K36. Talos can request the same proof earlier on its private route. Browser Admin can proceed independently.

**Qualification tasks.** [Production · Order the machine dispatch and both revocations](../../../.agents/plans/keto/phase/03-production/tasks.md#qualify-machine). [Decision and options](../../../.agents/plans/keto/adrs/0003-machine-point-check-trust-boundary.md)

## Approval and handoff

For each scoped approval, the Keto plan custodian records the named decision authority, date, exact approved clause, candidate or covered profile, evidence link and outstanding scopes. The task owners in the phase plans are accountable roles until a person accepts the assignment. The broader ADR stays open for the remaining gates. Record project-wide approvals through the project register. [Prior ownership finding][decisionreview] · [Project register][projectregister]

For the SQLite journal candidate, K21/K22 qualify the accepted write. A synchronous-primary candidate supplies the corresponding whole-transaction proof. K24/K37 qualify lifecycle recovery. K19, K24, K28, K37 and the candidate durability proof feed the loss-first K29 drill, then K30 proves reversal. K33 can measure strong-write capacity once its own prerequisites clear. @aRustyDev decides #150 using the loss and capacity results, and K34 assembles the release disposition for the approved scope. A missing key, a gap in independent history or a checkpoint outside the supported age keeps the affected project held. Zero acknowledged writes lost and at most 60 minutes from detection to authorized reopen are proposed recovery targets requiring owner approval. [Issue task graph][roadmap] · [Recovery and restore horizon][horizon] · [Adoption issue][150]

[register]: ../../../.agents/plans/keto/adrs/README.md
[roadmap]: ../../../.agents/plans/keto/delivery-roadmap/issue-tasks.md
[storage]: ../../src/adrs/keto/private-staging.md
[privateapproval]: https://github.com/aRustyDev/MaPi/issues/150#issuecomment-7401790842
[contract]: worker-contract-review/index.md
[permissions]: cloudflare-permissions-map.md
[gaps]: adr-review.md
[decisionreview]: adr-decision-review.md#finding-plan-register
[projectregister]: ../../../.agents/plans/keto/adrs/README.md
[cleanup]: cleanup-awareness-review.md
[history]: ../../src/keto/accepted-history.md
[protocol]: ../../../.agents/plans/keto/delivery/accepted-history-qualification.md
[horizon]: ../../src/keto/stateful-release.md#maximum-restore-age-and-reopening
[talos]: https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7418291814
[model]: https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/docs/reports/talos/tadr-04-local-qualification/index.md
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
[projection]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-snapshot-projection-f5e788c.md
[204]: https://github.com/aRustyDev/MaPi/issues/204#issuecomment-7402202198
[205]: https://github.com/aRustyDev/MaPi/issues/205#issuecomment-7402384959
[100]: https://github.com/aRustyDev/MaPi/issues/100
[102]: https://github.com/aRustyDev/MaPi/issues/102
[149]: https://github.com/aRustyDev/MaPi/issues/149
[150]: https://github.com/aRustyDev/MaPi/issues/150
[199]: https://github.com/aRustyDev/MaPi/issues/199
[206]: https://github.com/aRustyDev/MaPi/issues/206
[207]: https://github.com/aRustyDev/MaPi/issues/207
[208]: https://github.com/aRustyDev/MaPi/issues/208
[209]: https://github.com/aRustyDev/MaPi/issues/209
[210]: https://github.com/aRustyDev/MaPi/issues/210
