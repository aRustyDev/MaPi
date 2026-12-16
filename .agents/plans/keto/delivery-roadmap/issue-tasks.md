# Keto issue-ready tasks

Use the numbered GitHub issues for their recorded scope. **K01–K38 are local task IDs.** Cards appear in phase order and retain their IDs across reviews. **Use** assigns a checklist item to existing work. **Reuse** identifies evidence for its recorded profile. **Draft** identifies work awaiting a new issue or an agreed extension. Match each role and stage to its SPEC, then use the phased roadmap to see which cards must pass together. [Worker SPEC matrix](../delivery/worker-specs.md) · [Phase-to-task map](../delivery/implementation-roadmap.md#phase-to-task-map)

## Find a task by Worker and stage

| Lead role | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| MaPi Ingress | [SPEC](../phase/00-poc/workers/ingress-poc.md) · [K02] | [SPEC](../phase/01-prototype/workers/ingress-prototype.md) · [K06], [K35] | [SPEC](../phase/02-mvp/workers/ingress-mvp.md) · [K13] | [SPEC](../../../../docs/src/keto/workers/ingress.md) · [K31], [K32], [K36] |
| Project Authority | [SPEC](../phase/00-poc/workers/project-authority-poc.md) · [K04] | [SPEC](../phase/01-prototype/workers/project-authority-prototype.md) · [K08], [K09] | [SPEC](../phase/02-mvp/workers/project-authority-mvp.md) · [K14], [K15], [K19] | [SPEC](../../../../docs/src/keto/workers/project-authority.md) · [K22], [K30] |
| Evaluation | [SPEC](../phase/00-poc/workers/evaluation-poc.md) · [K03] | [SPEC](../phase/01-prototype/workers/evaluation-prototype.md) · [K07] | [SPEC](../phase/02-mvp/workers/evaluation-mvp.md) · [K18] | [SPEC](../../../../docs/src/keto/workers/evaluation.md) · [K23], [K33] |
| Control | [SPEC](../phase/00-poc/workers/control-poc.md) · [K01] | [SPEC](../phase/01-prototype/workers/control-prototype.md) · [K11], [K12] | [SPEC](../phase/02-mvp/workers/control-mvp.md) · [K17], [K20] | [SPEC](../../../../docs/src/keto/workers/control.md) · [K21], [K24], [K27], [K28], [K29], [K34], [K37] |
| Audit Delivery | [SPEC](../phase/00-poc/workers/audit-delivery-poc.md) · [K05] | [SPEC](../phase/01-prototype/workers/audit-delivery-prototype.md) · [K10] | [SPEC](../phase/02-mvp/workers/audit-delivery-mvp.md) · [K16] | [SPEC](../../../../docs/src/keto/workers/audit-delivery.md) · [K25], [K26] |

Control and Audit Delivery own fixture or acceptance work in early stages. The hosted MVP uses existing MaPi admission and the project owner plus a private evaluator. Standalone lifecycle and delivery deployments belong to the production profile. Named assignees and dates remain with the issue owners.

[K38] belongs to the component adoption decision owner. Its feasibility timebox can start independently of the five Worker leads.

## Issue mapping and native blockers

GitHub issue states and all 16 native blocker links among W-001–W-010 were checked on December 8, 2026. The stage cards below add implementation dependencies. The original issue graph and its milestone ownership stay with the [component ledger](../docs/github-issues.md) and [integration tracker register](../docs/existing-work.md).

| Existing issue | State | Blocked by on GitHub | How to use the issue |
| --- | --- | --- | --- |
| W-001 [#202] · candidate provenance | Closed | — | Reuse the recorded SQLite candidate identity in [K01]. Attach a manifest for each later candidate. |
| W-002 [#203] · native REST oracle | Open | — | [K02] uses the published SQLite oracle. The alternate PostgreSQL Check corpus exists. Remaining route, mutation and pagination goldens stay on the issue. |
| W-003 [#204] · transaction/freshness | Closed | [#202], [#203] | Closure records the selected private SQLite evidence. Reuse it for [K04] and [K08]. |
| W-004 [#205] · scoped OPL parity | Closed | [#202], [#203] | Reuse its scoped policy evidence in [K03], [K07] and [K23]. |
| W-005 [#206] · mutation receipts | Open | [#204], [#205] | [K14] owns the hosted receipt matrix. [K16] supplies audit readback. |
| W-006 [#207] · administrator roster | Open | [#204], [#205] | [K09] supplies first-page fixtures and [K15] the hosted continuation and restart matrix. |
| W-007 [#208] · isolation, contention and telemetry | Open | [#206], [#207] | [K18] is preflight. [K19] is the exact-candidate D3 verdict. |
| W-008 [#209] · scoped primary loss | Open | [#204], [#208] | [K29] is the rehearsal. The issue title names PostgreSQL and its scope allows an independent redo mechanism. Record approval for the selected production profile and failure domain. |
| W-009 [#210] · authority switch and rollback | Open | [#208], [#209] | [K30] supplies the fenced forward and reverse handoff. |
| W-010 [#211] · component evidence and handoff | Open | [#209], [#210] | [K34] packages the result for the assembled release. |

The broader integration also has native blockers. [#149] feeds [#150], whose explicit go unlocks [#140]. GitHub lists [#140], [#146], [#129] and [#67] as blocking [#148]. [#146] can proceed independently using the comparison semantics in [#66] and [#72]. Test its portable fixtures against the double first, then the selected hosted composition. The private SQLite decision covers synthetic staging while these wider issues remain open. [Implementation review](../../../../docs/reports/keto/phase-roadmap-review.md)

**Scope decisions that affect scheduling.** SQLite DOs were selected for the Prototype and private-staging MVP. Broader adoption and operational ownership remain on [#150]. An open PostgreSQL oracle item can coexist with completed SQLite qualifications. The production journal requires its own approval and proof. For audit work, [#102] owns generic outbox and Queue controls, while closed [#101] deferred customer-facing bulk export. The proposed private business archive needs its own scope and custody decision. [#100] covers tenant-visible audit retention. Recovery evidence, the private archive and diagnostic R2 each have a separate lifecycle. [Private storage decision](../../../../docs/src/adrs/keto/private-staging.md) · [Acknowledgment ADR](../adrs/0001-acknowledged-writes-and-primary-loss.md)

## ADR and gap links

Use the [approval review](../../../../docs/reports/keto/adr-approval-readiness.md) to find the decision each qualification unlocks. The task cards below retain their IDs and dependency graph. Qualification owners, exit criteria and issue links appear with the work in [PoC](../phase/00-poc/tasks.md#adr-qualification-tasks), [Prototype](../phase/01-prototype/tasks.md#adr-qualification-tasks), [MVP](../phase/02-mvp/tasks.md#adr-qualification-tasks) and [Production](../phase/03-production/tasks.md#adr-qualification-tasks).

See the [prioritized Keto gap register](../../../../docs/reports/keto/adr-review.md#prioritized-gaps) for evidence, impact and the decision or test required. These links trace open decisions to the existing cards.

| Question or correction | Affected tasks and capability |
| --- | --- |
| [G01 · Wider backend adoption](../../../../docs/reports/keto/adr-review.md#gap-01) | [K38] chooses the wider profile. The [approved private profile](../../../../docs/src/adrs/keto/private-staging.md) governs [K07] and [K13]. |
| [ADR 0001 · Acknowledged writes and primary loss](../adrs/0001-acknowledged-writes-and-primary-loss.md) | [K21] and [K22] qualify the journal path. A replicated primary uses [R2 provider qualification](../delivery/implementation-roadmap.md#production-barrier). [K28], [K29] and [K33] use the candidate profile. [K30] consumes its fence and verified accepted point. |
| [ADR 0002 · Closed graph and revision coverage](../adrs/0002-closed-graph-and-revision-coverage.md) | [K07], [K08], [K18] and [K23] constrain or qualify the supported graph inputs; [K33] measures the selected wider profile. |
| [ADR 0003 · Machine point-check trust boundary](../adrs/0003-machine-point-check-trust-boundary.md) | [K23], [K31] and [K36] qualify an explicitly adopted machine call with the MaPi resource owner and Talos. The password-session Admin path keeps its own acceptance. |
| [ADR 0004 · Control evidence and custody](../adrs/0004-control-evidence-and-custody.md) | [K24], [K36] and [K37] establish custody, rotation evidence and independent control history before reliance in [K29] and [K30]. [K21] supplies the separate project journal evidence for that profile. |
| [ADR 0005 · Private business audit archive coverage](../adrs/0005-private-audit-archive-coverage.md) | [K16] supplies the existing audit evidence. [K25] records approved scope and retention before activating export. [K26] and [K27] qualify settlement and replay. |
| [G08 · D3 and telemetry](../../../../docs/reports/keto/adr-review.md#gap-08) · [G09 · Settlement diagram](../../../../docs/reports/keto/adr-review.md#gap-09) · [G10 · PoC timing](../../../../docs/reports/keto/adr-review.md#gap-10) | [K13], [K19], [K32] and [K33] supply candidate-specific telemetry and capacity evidence. [K26] tests confirmed redelivery against stored bytes. [K04] owns the immediate after-revoke witness. |

## Parallel work and stage gates

| When | Work that can overlap once its prerequisites pass | Join or restriction |
| --- | --- | --- |
| PoC | [K01] candidate identity and [K02] oracle can start together. | Their outputs meet in [K03], followed by the witnessed revoke [K04] and its fixture evidence [K05]. |
| Prototype | [K06] admission and [K07] evaluator fixtures can progress independently. With the scoped pair available, [K08] mutations, [K09] first-page reads and [K11] manual controls can proceed together. | Source audit [K10] needs a real mutation. [K35] verifies removal of fixture access before [K13] uses the package. Journal interruption [K12] can proceed separately with durable effects and a usable hold. |
| MVP | On independently seeded fixtures, [K14] receipts, [K15] roster, [K16] audit, [K17] hold/cleanup and [K18] runtime preflight can proceed together. Optional [K20] shadow work has its own slot. | [K19] joins the real-client functional matrix and measurements on one identified deployment. Serialize incompatible faults, restarts or binding changes in any shared slot. Recheck all running versions under the final slot lock before D3. [D3 hold-lift procedure](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md) |
| Production preparation | [R2 durability qualification](../delivery/implementation-roadmap.md#production-barrier) and [K23] evaluator compatibility can proceed alongside [K24] policy/control work under the manual hold. Use [K21] and [K22] for the journal branch. Verify synchronous whole-transaction durability and failover evidence for the replicated branch. | [K38] decides wider delivery. Both profiles require independent custody, a verified recovery base and scoped writer exclusion before strong serving. |
| Production qualification | Archive [K25]–[K27], project recovery [K28]–[K30], Control loss [K37], Stage cohort rehearsal [K31] and barrier-enabled capacity [K33] can use isolated candidates/slots after their listed prerequisites. | [K29] needs the independent Control proof. The working [K31] Stage pair feeds mixed-version conformance [K36], then operations and cleanup [K32] precede handoff [K34]. |

**Evidence required on every card.** Attach a redacted report naming commit, fixture, environment, expected/observed results, remaining gap and cleanup disposition. For hosted checks include script/version, actual binding targets, migration, policy/codec digests and fault window. Enable observability on every deployed Worker from its first deployment. Keep synthetic identities, credentials and business payloads out of diagnostic evidence. A closed issue can satisfy an unchanged fixture on the recorded build. A new candidate needs the affected checks repeated against its own manifest. [Release procedure](../../../../docs/src/keto/stateful-release.md#promotion-rollback-and-cleanup) · [Worker telemetry](../../../../docs/src/keto/observability.md#gate-observability)

## PoC tasks

The five roles share a local fixture. The native oracle and candidate are separate evidence sources. [PoC roadmap](index.md#mil-poc)

<a id="task-k01"></a>
### K01 · Pin the reproducible fixture and policy

**Lead** · Control. **Requires** · No preceding card. **Tracking** · Reuse [#202] and the private-profile decision on [#150].

**Deliverable** · A fixture manifest with source, native oracle and Wasm digests, policy, toolchain, SQLite schema and scope. The harness supplies setup at this stage.

- [ ] Rebuild from the declared inputs and compare the policy and reactor digests with the published baseline.
- [ ] Record any candidate drift and keep setup credentials and arbitrary mutation controls confined to the local fixture.
- [ ] Reset the selected synthetic graph and verify the other graph's state and decision are unchanged. Compare both scopes again after an injected read failure. [Control PoC SPEC](../phase/00-poc/workers/control-poc.md#exit-criteria)

<a id="task-k02"></a>
### K02 · Capture the synthetic client’s wire oracle

**Lead** · MaPi Ingress. **Requires** · No preceding card. **Tracking** · Use [#203] W-002 for the oracle and [#146] for permission adapter fixtures.

**Deliverable** · A replayable native client corpus for the declared SQLite comparison profile.

- [ ] Capture method, path, redirect behavior, status and response shape for allow, deny, grant, revoke, empty list and malformed input.
- [ ] Label raw Keto routes as oracle inputs. Preserve the separate PostgreSQL-goldens disposition on [#203].
- [ ] Replay all four Check routes with raw HTTP and the generated Go client. With redirects disabled, capture path/method variants, the scoped PUT/Location → PATCH → filtered DELETE round trip, paginated matches and the no-child empty list plus point denial. Credit candidate parity only for routes exercised by the two-route Worker. Attach any outstanding PostgreSQL vectors to [#203].

<a id="task-k03"></a>
### K03 · Replay the pinned policy against native and local graphs

**Lead** · Evaluation. **Requires** · [K01], [K02]. **Tracking** · Reuse [#205] W-004 and [#273] CI evidence for their recorded profiles.

**Deliverable** · A direct and nested comparison on one bounded graph, with corresponding denied and foreign-scope inputs.

- [ ] Native and local results agree for every declared allow/deny vector. Record runtime, depth, width and graph-size limits.
- [ ] A foreign scope cannot reuse an allow. Attach the reproducible comparison and declare unsupported policy cases.

<a id="task-k04"></a>
### K04 · Witness the first fresh decision after revoke

**Lead** · Project Authority. **Requires** · [K03]. **Tracking** · Use [#252] for the timing check. Reuse the scoped SQLite evidence on [#204] W-003.

**Deliverable** · A synthetic SQLite graph mutation, rollback and same-store restart fixture.

- [ ] After an acknowledged revoke, send the first candidate check immediately, before any intervening oracle call or retry. It denies while the neighboring graph retains its original decision.
- [ ] A malformed mixed write leaves the graph unchanged. Restart with the same store and verify both decisions again.
- [ ] Attach the local harness interruption evidence to K04 and K05. Verify bounded parent-only signal handling, independent process, listener and run-state readback, and preservation of the neighboring fixture. Use [#277] as the shutdown reference and keep the local evidence scoped to the PoC. [Interruption closeout](../delivery/implementation-roadmap.md#cleanup-poc-interruption)

<a id="task-k05"></a>
### K05 · Record synthetic mutation evidence at the fixture

**Lead** · Audit Delivery. **Requires** · [K04]. **Tracking** · Reuse [#25] for the earlier transactional-audit comparison. [#63] owns product-audit integration.

**Deliverable** · A fixture witness distinguishing the committed mutation, a known rollback and what audit data the fixture actually exposes. Delivery is deferred.

- [ ] Compare before/after state and witness outcomes for one change and one rollback.
- [ ] Record the scope of the evidence and retain a redacted fixture transcript. The PoC makes no broker, archive or delivery guarantee.

## Prototype tasks

The owner protects the final read or transaction. Control and delivery work use isolated fixtures. [Prototype roadmap](index.md#mil-prototype)

<a id="task-k06"></a>
### K06 · Bind a private product request to its authenticated project

**Lead** · MaPi Ingress. **Requires** · [K01], [K02]. **Tracking** · Use [#146] for the adapter and [#67] for final owner authority. [#129] supplies the session boundary.

**Deliverable** · Private admission fixtures for one bounded Admin action with native session, project selector, origin and write CSRF evidence.

- [ ] A valid request reaches the expected logical owner. Cross-tenant selectors, forged routing context and missing required CSRF produce bounded failure and zero protected effects.
- [ ] Inspect the candidate entrypoint and bindings for fixture-only controls. Preserve the response fixtures for the hosted client.
- [ ] Run [#146]'s portable allow, deny, unavailable, unsupported action, tenant isolation and first-check-after-revoke cases on the test double. Retain request, expected outcome and protected-effect counts for [K13]. Source the operation and credential matrix from [#66] and [#72].

<a id="task-k07"></a>
### K07 · Prove the exact owner/evaluator request under failure

**Lead** · Evaluation. **Requires** · [K03]. **Tracking** · Reuse the closed [#205] profile. Use [#358] for expiry/catalog expansion and [#263] for bounded indexed reads where applicable.

**Deliverable** · A versioned bounded projection and proof corpus for the selected owner/evaluator pair.

- [ ] Substituting actor, action, scope, policy, nonce or projection invalidates the proof. Exceeding a cap, deadline or failing under negation yields unavailable and zero protected results.
- [ ] Demonstrate fixed-time expiry or catalog-change handling for any newly supported graph. Keep unsupported inputs fail-closed and report transfer cost and bounds.
- [ ] Record which reader ran. For the indexed reader, exercise an oversized legacy row before materialization and a healthy adjacent graph under [#263]. For the split owner, verify its 100-row-per-query and 64 KiB projection limits, active expiring grants and failure inside negation against the pinned native resolver. Qualify expiry at the final owner commit and catalog/tuple-to-userset semantics under [#358] before widening the supported profile.
- [ ] Exercise fresh and prepared modes locally on the same module/policy corpus. Record mode, reader and scope for stale-callback, recycle and failed-read cases. Complete the protected outcome evidence with K08–K10 before the hosted comparison. [Prototype handoff](../delivery/implementation-roadmap.md#wasm-prototype) · [Fixture tasks and handoff](../delivery/split-admin-evidence-plan.md#task-k07-fixtures) [K07 case SPEC](../../../../docs/src/keto/wasm-assessment/k07-fixture-spec.md)

<a id="task-k08"></a>
### K08 · Make authorization and grant settlement atomic at the owner

**Lead** · Project Authority. **Requires** · [K04], [K06], [K07]. **Tracking** · Use [#67] and the local portion of [#206]. Reuse [#204] as the selected SQLite baseline.

**Deliverable** · A final native authorization check, monotonic revision guard and scoped receipt at the write transaction.

- [ ] Hold an allowed create, revoke or change-and-revert its authority, then release it. It commits zero effects. Fresh reads deny the revoked subject.
- [ ] Lose a reply, restart the same owner, and retry as the authorized original principal. The original outcome replays once in effect. A changed payload conflicts and a foreign actor learns nothing.

<a id="task-k09"></a>
### K09 · Return an authorized first roster page

**Lead** · Project Authority. **Requires** · [K06], [K07]. **Tracking** · Use the local fixture portion of [#207] W-006 and the product contract on [#72].

**Deliverable** · An ordered first-page fixture read through the current owner and private evaluator.

- [ ] For a known authorized project, verify exact visible IDs and a successful empty result when appropriate. A foreign viewer receives the concealed error with zero rows.
- [ ] Invalidate the owner view or lose Evaluation before release. The page cannot leak its captured rows. Retain the vector for the hosted pagination suite.

<a id="task-k10"></a>
### K10 · Bind the source audit and proposed export identity to the effect

**Lead** · Audit Delivery. **Requires** · [K05], [K08]. **Tracking** · Use [#63] for atomic product audit. Draft the Keto-specific immutable export fixture alongside [#102].

**Deliverable** · Owner-side source audit, eligible receipt and immutable event identity fixtures for a committed effect and privacy no-op.

- [ ] Inject an audit or receipt failure. The mutation, audit and eligible receipt roll back together. A keyed no-op preserves the eligible empty response and emits no success event.
- [ ] Replay an effective identifier create and a no-op that both returned empty 202. Only the effective create has one success audit. Freeze an allowlisted export encoding for later tests.

<a id="task-k11"></a>
### K11 · Exercise scoped lifecycle steps and fencing manually

**Lead** · Control. **Requires** · [K04], [K06]. **Tracking** · Draft a local lifecycle harness. [#210] is the later handoff gate and [#75] covers delegated authority across restore.

**Deliverable** · A restricted fixture for pause, fence, status, verify and separately approved reopen under stable operation IDs.

- [ ] Duplicate matching intent has one effect. Stale generation, wrong scope and stale approval cannot advance the owner.
- [ ] A timed-out step is reconciled by its original receipt. Remove the fault hooks from the product artifact and retain the regression.

<a id="task-k12"></a>
### K12 · Model journal interruption independently of the owner

**Lead** · Control. **Requires** · [K08], [K10], [K11]. **Tracking** · Draft an ADR 0001 test task. It supplies evidence to [#209] and the adoption decision on [#150].

**Deliverable** · An independent synthetic journal/reader that models the local pending ordinal, append receipt, seal and release.

- [ ] Interrupt before append and after append but before reply. Pending work releases no success, protected result or export. A matching accepted record replays without a second effect.
- [ ] Reject conflicting bytes, a missing ordinal and an append after the old generation is sealed. Record the witness and journal results separately.

<a id="task-k35"></a>
### K35 · Verify the promoted private package after removing fixture access

**Lead** · MaPi Ingress with build and role owners. **Requires** · [K05], [K06], [K07], [K08], [K09], [K10], [K11]. **Tracking** · Draft package qualification for the private assembly on [#148]. [Prototype handoff](../delivery/implementation-roadmap.md#prototype-clean)

**Deliverable** · The fixture-free package digest, selected private configuration and negative probe results for the entrypoints that will serve the MVP.

- [ ] Inventory modules, routes, bindings, namespace/migration identity and secret references. On the candidate, try each local selector, fault header, seed/reset and inspection interface. Verify the known ordinary allow and deny still work and the probes cannot inspect or alter either test graph.
- [ ] Remove bootstrap credentials, fake approvers and arbitrary append access from the serving build. Keep reproducible local fixtures. If [K12] uses a separate simulator, record its isolation. Repeat package readback when the promoted build changes.

## MVP tasks

Use normal product paths, one fixed private composition and the declared restart-level acknowledgment. [MVP roadmap](index.md#mil-mvp) · [D3 workload and proposed targets](../PLAN.md#candidate-capacity-gate)

<a id="task-k13"></a>
### K13 · Pin and exercise the private hosted product composition

**Lead** · MaPi Ingress. **Requires** · [K35]. **Tracking** · Rehearse the three [#148] operations with [#146]'s fixtures and the [#67] owner guard on the selected private profile. Full [#148] acceptance requires its recorded [#129] session authority and [#140] hosted port. [#61] governs assembled public route aliases. [#244] covers smoke-fixture cleanup.

**Deliverable** · One synthetic hosted assembly manifest and the real client path through native authentication, owner and evaluator.

- [ ] Compare each effective telemetry config with the shared baseline. The integrated owner explicitly disabled observability and attached a redacting tail. Qualify safe logs, traces, issue detection and the diagnostic R2 receipt on each new deployment. [Telemetry gap and evidence](../../../../docs/reports/keto/phase-roadmap-review.md)
- [ ] Record accepted credential modes per route. Identify the relay, native password session and private `ADMIN` binding in the existing assembly. Public ingress and alternate credentials require their own composition evidence. Verify actual deployed versions, release, routes, binding target, policies, schema and migrations. Valid callers reach their project, missing write CSRF fails, and cross-scope requests cannot reveal rows.
- [ ] Run the portable double's fixtures through the private caller and pin the generated product codecs. Compare the candidate with the prior supported reader for the admitted profile. Record native 201 Grant, empty identifier 202 and empty delete 204 on seeded cases. Revoke temporary bootstrap access and prove an ordinary smoke still works.

<a id="task-k14"></a>
### K14 · Qualify create and revoke receipts across hosted restart

**Lead** · Project Authority. **Requires** · [K10], [K13]. **Tracking** · Use [#206] W-005 within [#148], with commit-authority coverage from [#67].

**Deliverable** · Same-candidate two-tenant receipt, held-write and native response evidence.

- [ ] Verify equal-key replay, changed-body 409, isolation across principal/action/epoch, empty 202 privacy, lost reply after commit and authorized replay after verified restart.
- [ ] For both create and delete, prove native failure rollback, exact terminal receipt counts and one audit for each real effect. Fresh post-revoke check denies and a held stale allow cannot commit.
- [ ] Hold an authorized create, change and revert a different grant while the actor stays authorized, then resume. Require zero target grants, success audits and receipts for that request. A new key from the same actor succeeds once. Distinguish native rollback 500 from unavailable 503 and a lost post-dispatch reply. Reconcile an unkeyed unknown through authorized inspection before attempting another mutation.

<a id="task-k15"></a>
### K15 · Qualify protected roster ordering and cursor restart

**Lead** · Project Authority. **Requires** · [K08], [K09], [K13]. **Tracking** · Use [#207] W-006 within [#148]. [#72] owns the wider delegated Admin behavior.

**Deliverable** · A normal-client pagination matrix on the same hosted owner/evaluator build.

- [ ] Prove exact ordered membership over multiple pages, authorized empty without continuation, per-page reauthorization and concealed foreign or unprivileged access.
- [ ] Change graph, change and revert it, and vary policy/generation. A valid obsolete token yields typed 409 with no rows/cursor. Verify malformed-token and unavailable cases separately.
- [ ] With duplicate sort keys, compare the entire traversal to the fixture membership exactly once. Replay a token with a changed filter or foreign scope and verify zero rows. For an authorized empty project, separately point-check a known ungranted principal and observe deny. Drive the normal client's discard-and-restart path after `mapi.admin_list_restart`. [Product contract](../../../../docs/src/keto/service-contracts.md#product-adapter-and-decision-proof)

<a id="task-k16"></a>
### K16 · Reconcile native product audits against hosted outcomes

**Lead** · Audit Delivery. **Requires** · [K10], [K13]. **Tracking** · Use [#63] for owner audit and [#206] for mutation evidence. [#100] governs tenant-visible retention.

**Deliverable** · A protected source-audit comparison for real grant/revoke, eligible no-op, rollback and duplicate requests in the hosted fixture.

- [ ] Join synthetic operation, receipt and source audit under authorized inspection. Each real effect has exactly one audit, and no-op, duplicate and rollback add none.
- [ ] Verify that the public response cannot disclose which identifier-202 branch ran. Retain only redacted evidence. Queue deployment is deferred.
- [ ] Compare native event kind, actor, correlation, ordering, redaction and counts from [#63]. Carry tenant-visible reads to [#100] with the 90-day boundary measured from commit, including delayed cleanup. Record separate retention decisions for recovery evidence and the private archive.

<a id="task-k17"></a>
### K17 · Rehearse a scoped hold and remove temporary staging controls

**Lead** · Control. **Requires** · [K11], [K13]. **Tracking** · Use [#274] for the indexed private runbook and [#244]/[#290] for scoped fixture cleanup. Draft the Keto hold/readback checklist for [#210].

**Deliverable** · A restricted operator procedure with durable intent, owner generation, recovery of unknown outcomes and cleanup inventory.

- [ ] Pause/drain one synthetic scope, reconcile a pending keyed write, verify a neighboring scope remains usable and separately authorize resume.
- [ ] Read back resource IDs, restoration bindings, removed bootstrap credentials and a normal smoke. Preserve resources referenced by a hold, evidence or pending operation.
- [ ] Exercise completed and interrupted run cleanup separately for the fixed smoke graph and the four run-scoped indexed soak objects. Verify an unrelated run survives and reconcile an ambiguous acknowledgment before deletion. [Cleanup fixtures and readback](../delivery/transitional-work.md#indexed-fixture-cleanup)
- [ ] Rehearse independent access and data readback for the original and retry Admin fixtures. K17 verifies the procedure before K19. Each occupied hosted window records actual disposition alongside ordinary restoration and smoke, including failure and deferral. [Staging disposition and trackers](../delivery/implementation-roadmap.md#cleanup-staging-disposition)

<a id="task-k18"></a>
### K18 · Verify bounded failure and attribute runtime costs

**Lead** · Evaluation. **Requires** · [K07], [K13]. **Tracking** · Use [#208] W-007 for preflight. [#291] tracks hot-project latency, [#277] runner shutdown. [#346]/[#490] are narrower diagnostics.

**Deliverable** · Bounded failure, hot/cold controls and CPU, memory and SQL measurement preflight on the identified assembly.

- [ ] Reproduce the churn boundary, then verify the current active projection, grant-and-revert freshness and the separate hosted over-cap case. A failed view releases zero protected effects and an independent cold check succeeds before, during and after the fault.
- [ ] Validate version attribution and connect failures to the owner, evaluator or harness. Retain the final-slot configuration through K19. If preflight uses an earlier slot, restore and smoke at slot exit. Recreating the integrated control requires new hosted functional and bounded results. Run a cancellation or reactor-sizing investigation only for its declared profile.
- [ ] Prepare comparable instrumentation for both private split Admin arms. Confirm binding-call counts, scheduled client timing and actual isolate headroom. Record the exact integrated and bounded evidence required for each assembly before entering K19. [Benchmark protocol](../../../../docs/src/keto/wasm-assessment/split-admin-benchmark.md) · [Collector tasks and handoff](../delivery/split-admin-evidence-plan.md#task-k18-collectors) · [K18 collector SPEC](../../../../docs/src/keto/wasm-assessment/k18-collector-spec.md)

<a id="task-k19"></a>
### K19 · Run the integrated functional gate and D3 soak

**Lead** · Project Authority. **Requires** · [K14], [K15], [K16], [K17], [K18]. **Tracking** · Use [#148] for the integrated functional matrix and [#208] W-007 for the qualifying soak. K17 supplies the hold procedure and a verified cleanup plan before launch. Execute final restoration after the run or on abort. [#187] consumes the result.

**Deliverable** · An exact-candidate manifest, functional report and separate D3 verdict with complete workload and resource data.

- [ ] Under the exclusive lock, prove revoke 99 and a later revoke on the targeted fixture and again during the separate continuous 10-minute four-project diagnostic. Verify exact grant/revoke audits, first fresh denial, hot roster statuses and actual collector samples. On the final assembly repeat the integrated grant/list/race and hosted bounded checks. Compare every running version and binding with the passing manifest. Sol then records the hold-lift decision before D3. A mismatch, missing collector or failed prerequisite keeps D3 held. [Fresh list evidence for #588](../../../../docs/src/keto/wasm-assessment/fresh-list-contention-qualification.md#gate-588-exit)
- [ ] Seed two tenants with two projects each and 25,000 active tuples per indexed graph. Keep each split Admin owner projection within its own row/byte budgets. Drive the hot project at 15 checks/s, two lists/s and one mutation/s for 30 minutes with one cold check/s, up to 16 outstanding requests and serialized mutations. Report offered, achieved, skipped, failed and retried work by lane, latency percentiles, CPU by version, isolate usage and limit, and graph/Admin SQL. Sol records any throughput or budget miss. Restore ordinary bindings, withdraw the temporary control, detach the tail and pass all 40 smoke checks before releasing the lock. Give a separate D3 verdict against the approved thresholds, or label the comparison provisional against the proposed same-region p95 limits of 125 ms per check and 400 ms per acknowledged write, with at least 25% isolate memory headroom.
- [ ] After the hold lift for each arm, complete the three matched fresh/prepared pairs, then D3 separately for each eligible assembly. Apply the per-pair benefit, per-class regression and exact-candidate capacity rules. Record mode disposition and missing or invalid evidence. [MVP decision rules](../delivery/implementation-roadmap.md#wasm-mvp) · [Run record](../../../../docs/src/keto/wasm-assessment/run-record.md) · [#208] · [#291] · [Staging tasks and issue evidence](../delivery/split-admin-evidence-plan.md#gate-k19-launch) · [K19 staging runbook](../../../../docs/src/keto/wasm-assessment/k19-staging-runbook.md) · [Readiness audit](../../../../docs/reports/keto/k19-staging-readiness/index.md) · [Ordered closure tasks](../delivery/split-admin-evidence-plan.md#gate-k19-readiness-work)

<a id="task-k20"></a>
### K20 · Compare an isolated shadow journal with populated owner state

**Lead** · Control. **Requires** · [K12], [K13]. **Tracking** · Optional draft under [#130], related to [#209]. A missing shadow comparison does not block the restart-level MVP.

**Deliverable** · A shadow codec and comparison report scoped to a disposable owner.

- [ ] Compare ordinal order, canonical commitments, exact response, audit and outbox identity under restart and with a legacy receipt. Measure lag and proposed synchronous cost.
- [ ] Show that shadow failure changes no hosted acknowledgment. Inventory and revoke shadow access at retirement. Record the final ordinal and retention disposition.

## Production tasks

These cards qualify the projected five-role release. Production activation requires approval of the selected storage profile and the release evidence packet. [Production roadmap](index.md#mil-production) · [Release and recovery runbook](../../../../docs/src/keto/stateful-release.md) · [Source contract catalog](../../../../docs/src/keto/service-contracts.md)

<a id="task-k21"></a>
### K21 · Qualify journal custody, genesis and the append capability

**Lead** · Control. **Requires** · [K12], [K17]. **Tracking** · Draft the Keto journal implementation under [#130]. [#150] owns adoption and [#209] owns independent-loss qualification.

**Deliverable** · A selected independently administered backend, scoped append/lookup, separate seal/replay identities and a verified genesis for a populated owner.

- [ ] Under a hold, reconcile existing state, sign the checkpoint/head and read back the writer generation. Identical append returns its receipt. A different digest, gap or retired writer is rejected.
- [ ] Demonstrate the journal and keys survive the declared owner loss. Obtain documented custody, retention, maximum restore age and objective approvals before production activation.

<a id="task-k22"></a>
### K22 · Gate strong success and outbox release on journal acceptance

**Lead** · Project Authority. **Requires** · [K19], [K21] for integrated qualification. The local barrier fixture can start with [K14] and [K16]. **Tracking** · Draft a Keto owner-barrier task. It feeds [#209] and reuses the transactional boundaries on [#63] and [#206].

**Deliverable** · One owner transaction for effect, audit, receipt, outbox, pending redo and serving fence, followed by exact append/readback.

- [ ] Interrupt after local commit and before append. Checks, lists, successful replies, receipt replay and relay remain held. Drop the independent append reply and reconcile only the original ordinal/commitment.
- [ ] Advance the release watermark only after matching readback. Restore accepted work with the original response, IDs and audit. A conflicting digest or unverifiable watermark keeps the graph held.

<a id="task-k23"></a>
### K23 · Qualify compatible evaluator versions for policy activation

**Lead** · Evaluation. **Requires** · [K07], [K18]. **Tracking** · Draft the two-release rollout under [#130]. Reuse [#205] for semantic conformance and [#358] for qualified graph coverage.

**Deliverable** · Reader-compatible old and candidate policy/ABI releases and a measured rollback envelope.

- [ ] Through Authority run synthetic allow/deny for both digests, fixed-byte vectors, trap, cap and expiry cases. An active policy stays evaluable on the rollback target.
- [ ] Record release identities and readiness per digest. An unsupported policy or mismatched proof cannot release an allow.
- [ ] Before switching protocols, test the staged HTTP `POST /check` client against a compatible reader, then the v1 caller through the actual RPC binding. Test deny, outage, expired deadline and mismatched proof on both paths. Verify the rollback owner/evaluator pair, and retire HTTP only after the last caller and rollback reference are gone. [Evaluation release procedure](../../../../docs/src/keto/workers/evaluation.md#stateful-release-rollback-and-cleanup)

<a id="task-k24"></a>
### K24 · Bootstrap held routing and automate scoped policy jobs

**Lead** · Control. **Requires** · [K11], [K17], [K23]. **Tracking** · Draft Keto-specific registry, durable jobs and PolicyRelease acceptance under [#130]. [#210] consumes the fence evidence.

**Deliverable** · Private Routing and administrative capabilities, closed bootstrap and resumable per-scope activation.

- [ ] Bootstrap the owner and registry under hold without requiring serving readiness. Duplicate launch converges on the original job and step receipts.
- [ ] Verify old and new digests through Authority before activation. A stale approval rejects the change, partial activation stays scoped and reversal advances to a new revision.
- [ ] Lose the Workflow start reply after intent commit, resume by the original job ID and reconcile each completed scope by its step receipt. Reject a changed argument commitment, wrong job kind, unauthorized status read or conflicting concurrent job for that graph. Rehearse scoped disable and credential rotation through the identity owner under hold. Verify the credential fence before separately approved resume. [Job contract](../../../../docs/src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement)

<a id="task-k25"></a>
### K25 · Define archive coverage and enable the accepted outbox

**Lead** · Audit Delivery. **Requires** · [K10], [K16] and [R2](../delivery/implementation-roadmap.md#production-barrier) for the candidate durability path. **Tracking** · Use [#102] for the generic outbox and [#63] for source audit. Draft the Keto cutover watermark and business archive scope.

**Deliverable** · A scoped outbox/relay, stable logical event reference, exact owner export read/confirm methods and a coverage decision for pre-outbox MVP audits. Project Authority owns the source transaction and export API.

- [ ] On a populated fixture, verify the first covered event and reconcile counts/digests across the interval. Obtain approval and test deterministic bounded backfill only when historical export is required.
- [ ] Verify the relay publishes only from an eligible outbox row after journal acceptance and owner settlement, or after verified synchronous commit of the protected transaction in the replicated profile. A lost send preserves the reference. Confirm only the exact scoped event and matching digest. Late send success never regresses a terminal confirmation.
- [ ] Drop the send or let its broker copy expire. Trigger the owner alarm and observe bounded retry of the original unresolved reference until confirmed. Verify the alarm can rediscover pending rows after restart, including on the replacement owner. [Delivery controls](https://github.com/aRustyDev/MaPi/issues/102)

<a id="task-k26"></a>
### K26 · Verify immutable archive bytes and settle each Queue item

**Lead** · Audit Delivery. **Requires** · [K25]. **Tracking** · Use [#102] for Queue/DLQ settlement. Draft Keto-specific archive/owner confirmation. [#101] is a boundary on customer-facing export.

**Deliverable** · A private consumer using the exact owner export, immutable R2 object, confirmation and per-message acknowledgment.

- [ ] Process a mixed batch with duplicate, reordered and unsupported entries. Verify stored bytes and scoped digest before confirmation. Ack only confirmed matches and retry each unresolved item.
- [ ] Lose confirmation or ack, then replace the physical owner. Replay the original logical ID to one matching object. Quarantine mismatches and preserve unresolved source after broker expiry.
- [ ] Remove a synthetic archive object inside the approved rebuild horizon and recreate it from the retained exact export. Measure recovery against the approved sink-loss objectives. A missing source or divergent object stays unresolved. [Archive acknowledgment](../../../../docs/src/keto/stateful-release.md#acknowledgment-barriers)

<a id="task-k27"></a>
### K27 · Authorize and reconcile DLQ redrive

**Lead** · Control. **Requires** · [K24], [K26]. **Tracking** · Use [#102] for replay and outage recovery. Draft the Control authorization/settlement procedure.

**Deliverable** · A scoped approved operator job that looks up the original unresolved event before re-enqueue.

- [ ] Reject foreign, expired or unapproved jobs, skip proven terminal duplicates and hold divergent evidence for investigation.
- [ ] After repairing the sink, redrive twice with the original reference. Verify one immutable object, a terminal owner receipt and reconciliation of the DLQ item.

<a id="task-k28"></a>
### K28 · Transfer a consistent checkpoint and restore it under hold

**Lead** · Control. **Requires** · [K24] and [R2](../delivery/implementation-roadmap.md#production-barrier) for the candidate durability path. **Tracking** · Draft the Keto checkpoint/restore implementation for [#209]. [#75] supplies scoped relocation acceptance and [#188] consumes recovery evidence.

**Deliverable** · A bounded signed manifest, protected checkpoint transfer or verified provider-native restore, stable Recovery job and restricted candidate owner restore.

- [ ] While source writes are active, verify the selected checkpoint and manifest against its accepted base ordinal for journal recovery or its recorded commit position and timeline for replicated recovery. Where the restore transfers encrypted parts, verify ordered digests, retry an identical part idempotently and reject conflicting bytes or a cross-scope manifest.
- [ ] Inspect the staged dataset and manifest on an overlapping-ID fixture. Verify exact ownership and physical exclusion of foreign rows and payloads. Send broader cross-owner and invitation/search recovery cases to [#75].
- [ ] Stage a partial restore, lose the Workflow reply and resume the original job. Verify no protected serving until the complete manifest, replay watermark and separate reopen approval all match. Keep chunk contents out of Workflow checkpoints.

<a id="task-k29"></a>
### K29 · Prove an acknowledged revoke survives primary loss

**Lead** · Control. **Requires** · [K19], [K24], [K28], [K37] and the candidate durability barrier. Use [K22] for the journal candidate and provider qualification of the entire protected transaction for a replicated primary. **Tracking** · Use [#209] W-008 for scoped primary-loss recovery. [#75] and [#188] are downstream or adjacent recovery evidence.

**Deliverable** · Timed isolated restore with a Recovery Workflow, independently sealed head or verified failover commit position, evidence of writer exclusion and externally witnessed acknowledgments.

- [ ] Make the primary unreachable before detection or any old-owner drain or local fence. Close the scope through the surviving authority. Attest the independent head or commit position and race a delayed append or commit against exclusion. Probe a returning old owner with its stale handle or binding before and after replacement. Verify zero stale protected effects, reads, receipt results or publication and keep an adjacent graph available. [Loss-before-fencing drill](../adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing)
- [ ] Restore a base taken before an acknowledged revoke and an unrelated grant through the independently verified terminal point. Fresh probes deny the revoked subject and allow the other. Replay original keyed responses without extra effects. Record coverage for effective and no-op 202s, unkeyed acknowledged effects and supported dependency writers.
- [ ] Test a missing intermediate record, missing terminal evidence, unavailable historical key, over-age base and uncertain writer exclusion. Verify the affected scope stays held and the assigned alert fires. Record lost acknowledgments and elapsed time from detection to separately approved, verified reopening, or the held outcome and objective miss.

**W-008 operator materials.** Use the [staging drill runbook](../../../../docs/src/keto/primary-loss-drill/index.md) and record the measured candidate verdict in the [#209 evidence template](../../../../docs/src/keto/primary-loss-drill/evidence-template.md).

<a id="task-k30"></a>
### K30 · Rehearse stateful transfer and reconciled reversal

**Lead** · Project Authority. **Requires** · [K19], [K29]. **Tracking** · Use [#210] W-009 and [#67]. Feed complete evidence to [#188].

**Deliverable** · A scoped forward and reverse handoff with old/new namespace, epoch, generation, policy and migration readback.

- [ ] Drain or reconcile admitted operations and preserve the logical epoch. Verify old writer rejection, stale cursor restart and fresh denial after revoke on the replacement.
- [ ] After new writes, reconcile through the sealed journal head or the verified commit position and timeline before reversing. An incompatible predecessor or missing evidence keeps the scope held for forward recovery.
- [ ] Capture both `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY` namespace IDs, classes and migration lineage before and after each direction. Exercise a retired release retaining its namespace binding and knowledge of the current route. Verify the local writer fence rejects it. A queued-but-unadmitted request gets a retryable response and every previously admitted request has one terminal disposition. [Authority release procedure](../../../../docs/src/keto/workers/project-authority.md#stateful-release-rollback-and-cleanup) · [Control release procedure](../../../../docs/src/keto/workers/control.md#stateful-release-rollback-and-cleanup)

<a id="task-k31"></a>
### K31 · Qualify public routes, cohort selection and fallback

**Lead** · MaPi Ingress. **Requires** · [K13], [K23], [K24]. **Tracking** · Use [#61] for public route composition. Draft the Keto Flagship qualification under [#130]. [#185] consumes wire evidence.

**Deliverable** · An approved routing manifest and two compatible same-environment bindings on a protected Stage composition.

- [ ] Exercise eligible/ineligible callers, flag outage and rollback. Record actual served release. Unexpected bindings fail closed and private services expose no public route.
- [ ] Verify normal route aliases, native CSRF and response privacy across switches. Reconcile unknown writes with original keys before retiring a slot. Production promotion waits for the release gate.
- [ ] Run the authorized, unauthorized and foreign-principal matrix for create, delete and list through the actual ingress and selected session authority. Verify bare/prefixed paths, wrong method, untrusted internal headers, bounded body and native response mapping. Credit [#148] only on its accepted backend/session composition. Record any narrower private qualification separately. [Ingress contract](../../../../docs/src/keto/workers/ingress.md#service-binding-api-and-callers)

<a id="task-k32"></a>
### K32 · Qualify observability and retention-aware cleanup across all five roles

**Lead** · MaPi Ingress. **Requires** · [K26], [K27], [K29], [K30], [K31], [K33], [K36]. **Tracking** · Draft a shared operational task under [#211]. [#208], [#244] and [#290] supply telemetry and fixture-cleanup inputs.

**Deliverable** · The release inventory, alarm ownership and cross-role evidence packet for actual serving and rollback scripts.

- [ ] Verify Logs, Traces, Issues and Logpush to diagnostic R2 for every role. Trip each specified alert in Stage, run its diagnostic query, perform the owned action and observe clearing. Prove missing export can page independently.
- [ ] Detach temporary faults and credentials. Drain or account for jobs, outbox and DLQ. Read back slot removals and preserve rollback readers, held data and decryptable evidence through approved horizons.
- [ ] For every serving and rollback script, simulate dependency loss and recovery. Record local Healthy and dependency-aware Ready separately. Omit an expected diagnostic R2 marker, then stop the monitor itself for two scheduled runs. Verify both independent pages and clearing, including two matched markers after selection is repaired. [Monitor and Stage tests](../../../../docs/src/keto/observability.md#sig-archive)

<a id="task-k33"></a>
### K33 · Repeat the capacity gate with strong acknowledgments enabled

**Lead** · Evaluation. **Requires** · [K19], [K23], [K24] and the candidate durability barrier. Use [K22] for the journal profile. **Tracking** · Draft the production-path repeat of [#208]. [#187] consumes the integrated capacity evidence.

**Deliverable** · A benchmark report for the exact release with the candidate durability path enabled and isolated dependency-fault controls for separate runs.

- [ ] Repeat the approved hot/cold workload with synchronous journal settlement or qualified synchronous whole-transaction replication, as applicable. Compare achieved throughput, check/write latency, CPU, memory and waiting time on the durability barrier to the MVP baseline. Record the actual durability settings and evidence of release behavior.
- [ ] Separately interrupt the journal or required replica and the evaluator. Verify affected scopes stop releasing work as specified, an unaffected scope stays usable within the declared fault domain, and recovery verifies durability before serving resumes. Keep degraded results separate from the healthy acceptance run.
- [ ] Record the private reactor-lifetime verdict and validate the selected mode on the exact production binding and durability configuration. Attribute projection, evaluator and barrier costs separately. [Production handoff](../delivery/implementation-roadmap.md#wasm-production) · [#208] · [#291]

<a id="task-k34"></a>
### K34 · Package release evidence and record the promotion decision

**Lead** · Control. **Requires** · [K27], [K29], [K30], [K31], [K32], [K33], [K38] for the adopted release. **Tracking** · Use [#211] W-010. Handoff to [#185], [#187], [#188] and [#189]. [#150] retains adoption ownership.

**Deliverable** · A signed-off profile, rollback disposition, named operational and key custodians, and the exact release manifest with links to each gate.

- [ ] Reproduce the selected source, edition and artifact. Name the upgrade/security-patch owner and reviewers. Reconcile the compatibility matrix, supported graph scope, archive coverage, measured loss and capacity, forward/reverse handoff, alert drills and cleanup. Document all missing evidence and its affected scopes.
- [ ] Record explicit go, hold or narrower profile from the accountable owners. A private SQLite profile choice or closed prototype issue does not authorize production cutover.

<a id="task-k36"></a>
### K36 · Qualify mixed versions and binding privileges on the release pair

**Lead** · MaPi Ingress release owner with the four private Worker owners. **Requires** · [K23], [K24], [K26], [K28], [K31]. **Tracking** · Draft component conformance for [#211], supplying the release matrix on [#185]. [Contract evolution](../../../../docs/src/keto/service-contracts.md#contract-evolution-and-conformance) · [Binding inventory](../../../../docs/diagrams/keto-cloudflare/worker-seams/index.md#bindings-and-privileges)

**Deliverable** · A caller/reader matrix for the previous and candidate releases in the same environment, including actual named entrypoints, version/size/time limits and rollback eligibility.

- [ ] Exercise old producer → new reader and enabled new producer → rollback reader for product/decision RPC, receipts, cursors, outbox/Queue/DLQ, both Workflow classes and retained journal/checkpoint formats. Run an in-flight old job and redeliver an old event after the switch. Record exact bytes or digests, compatible outcomes and owner readback. Unknown synchronous versions fail closed. Unsupported events exhaust bounded retries into the DLQ with recoverable source.
- [ ] Compare effective Dev/Test, Stage and production manifests against each Worker SPEC, including commit-named scripts, repository, branch, release, domains/routes and secret references. Probe the real Stage bindings. Only Ingress accepts public HTTPS. Verify a product caller lacks lifecycle/export/append authority, Evaluation lacks mutable stores, and redrive authority cannot read export bytes. Keep a required old decoder or credential reference until the final rollback, replay and retention obligations clear.

<a id="task-k37"></a>
### K37 · Recover accepted Control jobs and completed lifecycle steps

**Lead** · Control with the independent recovery custodian. **Requires** · [K24] and the [R1 custody design](../delivery/implementation-roadmap.md#production-approval) for Control and the candidate project durability path. **Tracking** · Draft the Control-loss drill alongside [#209] for [#188]. [Acknowledgment classes](../../../../docs/src/keto/stateful-release.md#acknowledgment-barriers) · [Control custody](../../../../docs/src/keto/workers/control.md#recovery-custody-and-data-lifecycle)

**Deliverable** · A protected custody record for each acknowledgment class listing surviving record, writer, reader, numeric retention, historical key custodian, replay, covered loss, approved RPO/RTO and maximum supported restore age.

- [ ] Capture an accepted job and an applied owner step independently, lose the disposable Control store, then recover original intent, approvals, hold and step receipt. Resume the original Workflow ID and verify one effect. Query status as the authorized operator and as a foreign caller. Verify that a missing job witness, hold or key leaves the affected graph closed and the neighboring graph usable.
- [ ] At decision time compute the shortest verified evidence window less recovery, late-retry and clock reserve. Exercise a base at the approved boundary and one beyond it. Require contiguous evidence through the sealed journal head or the verified failover commit position on the correct timeline. Verify independent writer exclusion before separately approved reopen. Retain keys, receipts and tombstones until the supported window closes. If custody or objectives remain unapproved, withhold the corresponding durable acknowledgment. [Restore-age rule](../../../../docs/src/keto/stateful-release.md#maximum-restore-age-and-reopening)
- [ ] Obtain Product, Security and Operations sign-off for their parts of the custody record. Supply K32/K34 with readback that the remaining records, readers and historical keys still support the approved horizon after eligible retirement. [Production retention and trackers](../delivery/implementation-roadmap.md#cleanup-production-retention)

<a id="task-k38"></a>
### K38 · Decide the supported backend for wider Admin delivery

**Lead** · @aRustyDev with runtime and authorization reviewers. **Requires** · The pinned Admin comparison profile for [#149]. **Tracking** · Use the existing five-engineer-day feasibility comparison [#149] and decision [#150]. [Component adoption](https://github.com/aRustyDev/MaPi/issues/130)

**Deliverable** · The feasibility report and adoption ADR linked to the port and Admin trackers, with the selected profile, evidence gaps and delivery disposition.

- [ ] Compare the same three Admin operations against the current MaPi path. Attach reproducible hosted PostgreSQL persistence/restart and scoped decision results for a positive finding, or the failing step and remaining gaps for a negative or inconclusive finding. Record edition, licensing, upkeep, candidate measurements and proposed budgets.
- [ ] Record go/no-go and reviewers in [#150]. A go specifies backend, maintainers, workload and latency/CPU/memory/bundle targets. For the [#140] PostgreSQL scope, require private deployment, separate migration/runtime privileges, failed-upgrade recovery and post-restart allow/deny before scoring the wider [#148] integration. A different profile needs an explicit tracker disposition. A no-go retains the native path and the reusable [#146] fixtures. The selected private SQLite lane can continue under its recorded scope.

[K35]: #task-k35
[K36]: #task-k36
[K37]: #task-k37
[K38]: #task-k38
[K01]: #task-k01
[K02]: #task-k02
[K03]: #task-k03
[K04]: #task-k04
[K05]: #task-k05
[K06]: #task-k06
[K07]: #task-k07
[K08]: #task-k08
[K09]: #task-k09
[K10]: #task-k10
[K11]: #task-k11
[K12]: #task-k12
[K13]: #task-k13
[K14]: #task-k14
[K15]: #task-k15
[K16]: #task-k16
[K17]: #task-k17
[K18]: #task-k18
[K19]: #task-k19
[K20]: #task-k20
[K21]: #task-k21
[K22]: #task-k22
[K23]: #task-k23
[K24]: #task-k24
[K25]: #task-k25
[K26]: #task-k26
[K27]: #task-k27
[K28]: #task-k28
[K29]: #task-k29
[K30]: #task-k30
[K31]: #task-k31
[K32]: #task-k32
[K33]: #task-k33
[K34]: #task-k34
[#25]: https://github.com/aRustyDev/MaPi/issues/25
[#61]: https://github.com/aRustyDev/MaPi/issues/61
[#63]: https://github.com/aRustyDev/MaPi/issues/63
[#66]: https://github.com/aRustyDev/MaPi/issues/66
[#67]: https://github.com/aRustyDev/MaPi/issues/67
[#72]: https://github.com/aRustyDev/MaPi/issues/72
[#75]: https://github.com/aRustyDev/MaPi/issues/75
[#100]: https://github.com/aRustyDev/MaPi/issues/100
[#101]: https://github.com/aRustyDev/MaPi/issues/101
[#102]: https://github.com/aRustyDev/MaPi/issues/102
[#129]: https://github.com/aRustyDev/MaPi/issues/129
[#130]: https://github.com/aRustyDev/MaPi/issues/130
[#140]: https://github.com/aRustyDev/MaPi/issues/140
[#146]: https://github.com/aRustyDev/MaPi/issues/146
[#148]: https://github.com/aRustyDev/MaPi/issues/148
[#149]: https://github.com/aRustyDev/MaPi/issues/149
[#150]: https://github.com/aRustyDev/MaPi/issues/150
[#185]: https://github.com/aRustyDev/MaPi/issues/185
[#187]: https://github.com/aRustyDev/MaPi/issues/187
[#188]: https://github.com/aRustyDev/MaPi/issues/188
[#189]: https://github.com/aRustyDev/MaPi/issues/189
[#202]: https://github.com/aRustyDev/MaPi/issues/202
[#203]: https://github.com/aRustyDev/MaPi/issues/203
[#204]: https://github.com/aRustyDev/MaPi/issues/204
[#205]: https://github.com/aRustyDev/MaPi/issues/205
[#206]: https://github.com/aRustyDev/MaPi/issues/206
[#207]: https://github.com/aRustyDev/MaPi/issues/207
[#208]: https://github.com/aRustyDev/MaPi/issues/208
[#209]: https://github.com/aRustyDev/MaPi/issues/209
[#210]: https://github.com/aRustyDev/MaPi/issues/210
[#211]: https://github.com/aRustyDev/MaPi/issues/211
[#244]: https://github.com/aRustyDev/MaPi/issues/244
[#252]: https://github.com/aRustyDev/MaPi/issues/252
[#263]: https://github.com/aRustyDev/MaPi/issues/263
[#273]: https://github.com/aRustyDev/MaPi/issues/273
[#274]: https://github.com/aRustyDev/MaPi/issues/274
[#277]: https://github.com/aRustyDev/MaPi/issues/277
[#290]: https://github.com/aRustyDev/MaPi/issues/290
[#291]: https://github.com/aRustyDev/MaPi/issues/291
[#346]: https://github.com/aRustyDev/MaPi/issues/346
[#358]: https://github.com/aRustyDev/MaPi/issues/358
[#490]: https://github.com/aRustyDev/MaPi/issues/490

<!-- OBS-v1 -->
## Worker observability acceptance

Inventory the deployer, scoped observer, independent reviewer and sink custodian. Test intended query access and foreign denial, record sampling and retention, then restore grants and verify disposal. See [Keto OBS-v1](../observability.md#task-observe).
