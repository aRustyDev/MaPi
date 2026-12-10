# Keto ADR closure matrix

The project decision-maker approved the tested private SQLite clauses of ADRs 0007–0009 on December 8. Their broader contracts and ADRs 0006, 0010 and 0011 await approval. [Scoped decisions and evidence](../adrs/README.md) Start the backend comparison and instrument the first deployed Worker. Browser admission unlocks the receipt and roster tests, which can run in parallel once a controlled grant mutation is available. Their contracts feed release-pair testing. The verified list of serving and rollback scripts determines the final diagnostic coverage. [Roadmap gate order](index.md#gate-adr-dependencies)

**Evidence and issue snapshot · December 8, 2026.** Of the 23 GitHub issues reviewed, #202, #204 and #205 were closed for the indexed private SQLite candidate. The other 20 were open. Only #150 had a GitHub assignee, @aRustyDev. Sol is named in the D3 plan for hold-lift and capacity sign-off. Other owner entries below are planning roles. The listed roles own qualification of the proposed extensions. The K-numbers link to local roadmap tasks, including work tracked under a broader GitHub issue. [Issue mapping](issue-tasks.md#issue-mapping-and-native-blockers) · [Decision owners](../../../../docs/reports/keto/adr-decision-review.md) · [D3 hold record][d3]

The December 5 private Woven run on `ae4ac16c20529141101d2f83daf95cf87d685dfe` passed 46 Admin checkpoints through a password-session relay. It used the split owner and pinned evaluator, SQLite migrations v1/v2 and applied schema 2 on the scored Alpha and Empty owners. The run manifest records the actual Worker versions, bindings, Wasm and policy digests. Some issue comments describe an earlier candidate, `497b933`. Use the run manifest when carrying test results forward. [Scored configuration][manifest] · [Hosted results][matrix] · [Earlier #148 checkpoint](https://github.com/aRustyDev/MaPi/issues/148#issuecomment-7426410431)

<a id="closure-0006"></a>

## 0006 · Wider Admin delivery

**Proven.** The project selected one indexed SQLite Durable Object per synthetic project for Prototype and private-staging MVP. The indexed candidate has recorded provenance, denied the first check after an acknowledged revoke, and matched pinned policy fixtures including nested and adjacent-scope cases. A later Admin diagnostic reached a projection limit at revoke 99. The fix passed 100 local cycles. The qualifying D3 run is still held. [Storage decision](../../../../docs/src/adrs/keto/private-staging.md) · [Provenance #202][i202] · [Freshness #204][i204] · [Policy parity #205][i205] · [Capacity evidence](../../../../docs/reports/keto/phase-roadmap-review.md) · [ADR 0006 gate](../adrs/0006-wider-delivery-profile.md#gate-adr-0006)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Compare create, revoke and list with the native MaPi path. Record the closed graph and its revision writers, storage placement, limits, costs and maintainers. Supply hosted PostgreSQL restart results or the failing step and the disposition of the PostgreSQL port. | @aRustyDev leads with runtime and authorization reviewers. | [K38] · [Feasibility #149][i149] · [Port #140][i140] |
| Qualify the exact private Admin candidate under the four-project workload. Record both the hold-lift and the capacity verdict. Repeat with the production durability mechanism enabled. | Project Authority leads private K19. Sol owns its two decisions. Evaluation leads production K33. | [K19] · [K33] · [Product Admin #148][i148] · [Component capacity #208][i208] · [Assembled capacity #187][i187] |
| Lose the selected primary, exclude the old writer, restore from an older base, and verify the acknowledged revoke and grant. Record the approved fault scope, custodians and recovery objectives. | Control leads the staging drill with the recovery custodian. Product owns the promise, Security owns custody, and Storage and Release qualify the mechanism. | [K29] · [Primary loss #209][i209] · [Application recovery #188][i188] |
| Record go, narrower adoption or hold for the measured workload and backend. Carry that decision into the release handoff. | @aRustyDev decides #150. Control assembles K34. | [Adoption #150][i150] · [K34] · [Handoff #211][i211] |

<a id="closure-0007"></a>

## 0007 · Native browser Admin admission

**Proven.** On the private relay, missing and invalid CSRF each returned 403 on create and delete with owner counts unchanged. A held create resumed after an acknowledged revoke and returned 404 with zero target effects. The fixture distinguished concealed denial from dependency failure (503), with the neighboring project's control still healthy. [Hosted admission results][matrix] · [Commit authority #67][i67] · [Approved scope and remaining phase tasks](../../../../docs/src/adrs/keto/0007-native-admin-admission.md#remaining-qualification)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Pin the native methods, routes, generated schemas, credential modes, origins and binding targets. Exercise the real client across two tenants with overlapping IDs on the selected session composition. Check expired/revoked sessions, forged scope and invalid CSRF with zero disclosure or mutation. | MaPi API/Ingress owns routes and the client run. Identity owns session and CSRF semantics. Project Authority owns reauthentication and scope enforcement. | [K06] · [K13] · [Adapter #146][i146] · [Session authority #129][i129] · [Product Admin #148][i148] |
| Repeat the route and denial matrix on the intended public composition. Verify private entrypoints and fixtures are unreachable. Name the route and session approvers and record exactly which routes and credential modes passed. | API, Identity and Project Authority approve their parts. Ingress leads the public-route rehearsal. | [K31] · [Public ingress #61][i61] · [Product Admin #148][i148] |

<a id="closure-0008"></a>

## 0008 · Terminal grant receipts

**Proven.** The private fixture replayed the original 201 create and 204 delete with matching bodies and one audit per committed action. Empty 202 results, including privacy no-ops, replayed across an owner restart. Changed input under the create key returned 409. Injected receipt persistence failure returned 500 with assignment, receipt and audit counts unchanged. The restart retained the owner generation. [Hosted receipt results][matrix] · [Receipts #206][i206] · [Approved scope and remaining phase tasks](../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Qualify exact loss/replay on the selected build for 201, both 202 paths and 204. Verify isolation on key reuse, changed body, revoked caller, expiry and rollback. Reconcile a lost unkeyed reply before retry. Recount real effects and audits. | Project Authority leads receipt and transaction checks. MaPi Admin verifies caller-visible behavior. Audit Delivery verifies the source audit counts. | [K08] · [K14] · [K16] · [Receipts #206][i206] · [Owner guard #67][i67] · [Product audit #63][i63] |
| Replay through a same-epoch handoff to a new writer generation. For a primary-loss promise, prove the same outcomes after recovery using the selected durability barrier. | Project Authority owns handoff. Control and the recovery custodian own the loss drill. | [K30] · [Handoff #210][i210] · [K29] · [Primary loss #209][i209] |
| Approve canonical body matching, stable principal and scope, client retry behavior, authorized response access, receipt lifetime, tombstone window and behavior for a late key. | MaPi Admin owns the retry contract, Authority owns atomic settlement and replay, and the data custodian approves access and retention. | [Receipts #206][i206] · [Product Admin #148][i148] |

<a id="closure-0009"></a>

## 0009 · Live roster continuation

**Proven.** The private client read Alpha’s two ordered pages and Beta’s roster, including overlapping IDs. It distinguished an authorized empty roster from concealed denial. An Alpha cursor in Beta returned 400. A grant, a grant-and-revert, and a policy revision each produced the typed 409 restart with zero rows and no continuation. [Hosted roster results][matrix] · [Roster #207][i207] · [Approved scope and remaining phase tasks](../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Compare every page with the authorized ordered roster, including tied sort keys. Test foreign, tampered and expired tokens, revocation between pages, signing-key rotation and owner handoff. Verify obsolete continuations return the typed restart without releasing rows. | Project Authority owns ordering, cursor validation and handoff evidence. The Admin client owner verifies the wire response and actual restart. | [K09] · [K15] · [K30] · [Roster #207][i207] · [Handoff #210][i210] |
| Measure traversal completion and restart frequency under representative churn. Approve the ordering and tie-breaker, TTL, key overlap, token confidentiality and tolerable restart rate. If the measured rate exceeds the budget, qualify a narrower workload or the snapshot alternative. | The client owner owns the restart budget. MaPi Admin API and Project Authority agree on the contract with the client owner. | [K19] · [Roster #207][i207] · [Delegated Admin #72][i72] · [Capacity #208][i208] |

<a id="closure-0010"></a>

## 0010 · Mixed-version release and rollback

**Proven.** The private run captured Worker versions and migration identities and withdrew fixture control. The first ordinary smoke attempt stopped during bootstrap. The retry passed all 40 checks and verified the four ordinary Workers at their restored versions. The five-role release-pair drill with retained Queue and Workflow work remains outstanding. [Restoration evidence][restoration] · [ADR 0010 gate](../adrs/0010-mixed-version-release-and-rollback.md#gate-adr-0010)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Record the serving and fallback versions, effective bindings and routes, policy and storage identities, and proof of fixture removal. Rehearse cohort stability, Flagship failure and fallback on the approved environment. | MaPi Ingress release lead with build and private Worker owners. | [K35] · [K13] · [K31] · [Ingress #61][i61] · [Component integration #130][i130] · [Release matrix #185][i185] |
| Run old-to-new and new-to-old compatibility against one owner. Cover native codecs, RPC, receipt and cursor behavior, policy digests, queued/dead-lettered events, and sleeping Workflow steps. Reject a retired writer. Rehearse rollback after a write and forward reconciliation for an incompatible release. | Ingress leads K36. Authority owns receipts, cursors and fencing. Evaluation owns policies. Audit Delivery owns Queue/DLQ readers. Control owns Workflow resumption and coordinates recovery with Authority. | [K23] · [K36] · [K30] · [Stateful reversal #210][i210] · [Release matrix #185][i185] |
| Record eligible release pairs and when fallback or forward repair is required. Show readers and keys survive outstanding work. Give Observability the verified script list and capture retirement readback. | Ingress release lead and four private Worker owners qualify the pair. Application Release and the scope owner decide cutover. Control packages the evidence. | [K32] · [K34] · [Release handoff #211][i211] |

<a id="closure-0011"></a>

## 0011 · Diagnostic custody and delivery coverage

**Proven.** The earlier private configuration used a redacting diagnostic tail with selected markers. Three diagnostic SQL queries ran locally against synthetic release, time-window and empty-data cases. The release still needs end-to-end Issues, Logpush-to-R2 and paging evidence for the actual serving and rollback scripts. [Collection baseline](../../../../docs/src/keto/observability.md#collection-and-privacy) · [Local query checks](../../../../docs/reports/keto/worker-contract-review/index.md#local-verification) · [ADR 0011 gate](../adrs/0011-diagnostic-data-and-coverage.md#gate-adr-0011)

| Remaining test or approval | Owner | Task and existing issues |
| --- | --- | --- |
| Verify allowlisted Logs, Traces, sanitized Issues and diagnostic R2 readback from the first deployment. At K32 test every active and rollback script/version from ADR 0010 and inspect captured fields for sensitive data. | Each Worker owner verifies its scripts. Evaluation leads early measurement and Ingress coordinates the full K32 exercise. | [K13] · [K18] · [K32] · [Telemetry #208][i208] |
| Remove one script from isolated Logpush selection and observe a missing-delivery page. Separately miss two scheduled monitor runs and observe the independent heartbeat page. Record the responder, diagnostic query, staging test, runbook action and clearing for each alert. | Observability owns detection, the independent monitor and paging. Each alert owner exercises its response. | [K32] · [Independent monitor](../../../../docs/src/keto/observability.md#independent-archive-monitor) · [Operational handoff #211][i211] |
| Approve diagnostic fields, sampling, bucket access, legal holds, retention and backup paging contacts. The proposed retention is 30 days in production and seven days elsewhere. Record approval and tested coverage against the named release. | Security approves access and custody with Observability. Worker owners attest coverage, and Control supplies the K34 handoff. | [K32] · [K34] · [Evidence handoff #211][i211] |

[manifest]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md#candidate-and-scope
[matrix]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md#observed-matrix
[restoration]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md#restoration-and-disposition
[d3]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md
[i61]: https://github.com/aRustyDev/MaPi/issues/61
[i63]: https://github.com/aRustyDev/MaPi/issues/63
[i67]: https://github.com/aRustyDev/MaPi/issues/67
[i72]: https://github.com/aRustyDev/MaPi/issues/72
[i129]: https://github.com/aRustyDev/MaPi/issues/129
[i130]: https://github.com/aRustyDev/MaPi/issues/130
[i140]: https://github.com/aRustyDev/MaPi/issues/140
[i146]: https://github.com/aRustyDev/MaPi/issues/146
[i148]: https://github.com/aRustyDev/MaPi/issues/148
[i149]: https://github.com/aRustyDev/MaPi/issues/149
[i150]: https://github.com/aRustyDev/MaPi/issues/150
[i185]: https://github.com/aRustyDev/MaPi/issues/185
[i187]: https://github.com/aRustyDev/MaPi/issues/187
[i188]: https://github.com/aRustyDev/MaPi/issues/188
[i202]: https://github.com/aRustyDev/MaPi/issues/202
[i204]: https://github.com/aRustyDev/MaPi/issues/204
[i205]: https://github.com/aRustyDev/MaPi/issues/205
[i206]: https://github.com/aRustyDev/MaPi/issues/206
[i207]: https://github.com/aRustyDev/MaPi/issues/207
[i208]: https://github.com/aRustyDev/MaPi/issues/208
[i209]: https://github.com/aRustyDev/MaPi/issues/209
[i210]: https://github.com/aRustyDev/MaPi/issues/210
[i211]: https://github.com/aRustyDev/MaPi/issues/211
[K06]: issue-tasks.md#task-k06
[K08]: issue-tasks.md#task-k08
[K09]: issue-tasks.md#task-k09
[K13]: issue-tasks.md#task-k13
[K14]: issue-tasks.md#task-k14
[K15]: issue-tasks.md#task-k15
[K16]: issue-tasks.md#task-k16
[K18]: issue-tasks.md#task-k18
[K19]: issue-tasks.md#task-k19
[K23]: issue-tasks.md#task-k23
[K29]: issue-tasks.md#task-k29
[K30]: issue-tasks.md#task-k30
[K31]: issue-tasks.md#task-k31
[K32]: issue-tasks.md#task-k32
[K33]: issue-tasks.md#task-k33
[K34]: issue-tasks.md#task-k34
[K35]: issue-tasks.md#task-k35
[K36]: issue-tasks.md#task-k36
[K38]: issue-tasks.md#task-k38
