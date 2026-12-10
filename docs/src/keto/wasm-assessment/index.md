# Where Wasm belongs in the five Keto Workers

**Assessment · December 9, 2026.** Benchmark policy preparation and evaluation first. Keto already has a Go/Wasm implementation of the upstream authorization semantics and a split Admin path that constructs a reactor per evaluation. Project Authority's projection and Control's recovery decoder are the next places to measure. Neither has an attributed CPU cost that would justify moving more code into Wasm today. [Fresh versus prepared benchmark](split-admin-benchmark.md) · [Operation and stage inventory](../../../diagrams/keto-cloudflare/worker-seams/flows.md)

## What has already been demonstrated

The [K07 fixture SPEC](k07-fixture-spec.md) defines the local correctness cases that feed the private split Admin comparison.

The [K18 collector SPEC](k18-collector-spec.md) maps those cases to the measurements and queries needed for the K19 staging decision.

Use the [K19 staging runbook](k19-staging-runbook.md) to admit each arm, run the matched pairs and D3, and close the staging slot.

The [December 9 readiness audit](../../../reports/keto/k19-staging-readiness/index.md) reconciles the current harness with all fixture and collector requirements, including the ten-minute diagnostic on the #586 merge and the open list-contention fix.

The [fresh Admin list qualification plan for #588](fresh-list-contention-qualification.md) traces the 206 authorized-list failures to controlled cases and defines the hosted evidence needed to clear the fresh arm's blocker.

| Fixture and environment | Result | Limit on the conclusion |
| --- | --- | --- |
| Local workerd and native SQLite oracle, Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3` | The pinned Go engine evaluated a nested OPL graph. The fixture checked grants, revoke, restart, isolation and rollback. [SQLite DO PoC](../../../reports/keto/sqlite-do-poc.md) | The snapshot reader capped the graph at 100 tuples. The later indexed reader and split Admin projection have distinct data paths and limits. |
| Indexed reader, local diagnostic | In one 20-sample Node run, fresh reactor initialization took 242.42 ms median, versus 0.48 ms for SQLite preparation and row materialization summed across eight reads. The repeated run measured 162.45 ms and 0.51 ms. [Indexed profile][indexed] | The measurements motivate testing initialization. The split Admin evaluator reads a projection supplied by the Owner. Hosted latency also includes dispatch and queueing. |
| Fixed machine policy, local synthetic reader | Fresh versus prepared p95 was 55.68 versus 10.47 ms. Wasm linear memory grew from 36,175,872 to 44,564,480 bytes across 256 prepared calls. A local workerd fixture exercised recycling, stale callback rejection and post-revoke denial. [Machine warm-reactor report][warm] | One policy per machine graph differs from a shared split Worker handling multiple tenants and two Admin policies. Linear memory measures only part of the isolate. |
| Private indexed staging component | Four populated graphs sustained 8.15 background checks/s against 15 scheduled. Hot client p95 was 2,383.80 ms. The fixture recorded zero stale allows and skipped 12,337 scheduled checks. [Component soak](https://github.com/aRustyDev/MaPi/issues/208#issuecomment-7400820929) | A client latency distribution alone cannot attribute time to SQL, object queues, binding calls or the reactor. |
| Split Admin, private staging and pinned source | The recorded assembly at `ae4ac16` verified scoped create/delete/list behavior and refusal of a held create after revoke. At the reviewed source pin, the split handler calls the fresh reactor for a supported snapshot. The D3 closeout for `497b933` records an incomplete integrated gate. [Observed Admin matrix][admin] · [Split evaluator source][split] · [D3 closeout][d3] | Functional evidence supports the bounded private scope. A hosted fresh/prepared comparison and a same-candidate product capacity verdict remain open. |

The stage IDs below follow the December 9 working-tree flow map on baseline `d30e245`. Source and historical reports use pinned MaPi revision `f382595459cedc4b289d1512dd964b4c812aaeb4` unless the evidence link identifies a particular run. **Benchmark first** means a credible alternative and a decision rule exist. **Profile first** means measure the stage on its actual workload. **Conditional** names the evidence that would justify a port. **Keep in host** assigns the work to its existing service, storage API or runtime, including existing native Owner code. It proposes no language rewrite. [Worker split and source provenance](../../../reports/keto/worker-seams.md)

## Ingress

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| I01–I04 | Accept the product request, verify identity and CSRF, derive trusted scope, dispatch. The caller and identity service participate in this boundary. | **Keep in host.** Private Admin admission has wire and failure evidence. No measured parser bottleneck or reusable upstream parser has been identified. Profile parsing separately from identity lookup if admission latency becomes limiting. [Admission decision][admission] |
| I08 | Preserve route-specific errors before returning to the caller. | **Keep in host.** Native status and privacy outcomes have fixture coverage. Use those vectors if the adapter changes. [Product contract][contract] |

## Project Authority

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| I05–I07 | Resolve the current Owner through Control, verify scope and fence, dispatch the operation. | **Keep in host.** The split assembly exercised scoped routing. Attribute registry, binding and Owner wait separately if this path is slow. [Admin matrix][admin] |
| Q01–Q03, G01, R01, L01 | Bind actor and action, read the current graph, build the scoped input and enforce bounds. | **Profile first.** Indexed and split readers have different costs. Split caps queries at 100 rows and projection at 64 KiB. Count selected rows, serialization CPU, bytes and copies for list and mutation. Preserve expiry, revision and request-local scope. [Graph decision][graph] |
| Q04, G02, R02, L02 | Invoke the evaluator for a point check, create, delete or page. | **Profile first** for the binding and projection transfer. Attribute the callee's preparation and traversal to Evaluation. The older indexed point route can serve as a control when only Admin uses the split. [Split source][split] · [Private evaluation flow][eval-flow] |
| Q05–Q07, G03–G05, R03–R05, L03–L05 | Check the bound response, revalidate current graph, policy, time, scope and privileges, then release or reject. | **Keep in host.** The held-create and cursor-churn fixtures exercised revision changes. Wider writer/expiry coverage and final-commit checks still need qualification. A reactor result cannot authorize a later Owner commit by itself. [Graph decision][graph] |
| G06–G08, R06–R08 | Look up keyed receipts under current authorization, match commitments and resolve the target. | **Keep in host.** Private keyed replay is proven on the retained Owner. **Conditional** for canonical input encoding only if profiling shows material CPU and golden byte vectors match across old and new releases. [Receipt decision][receipts] |
| G09, R09 | Commit the effect or eligible no-op, revision, receipt, audit and eligible outbox. In the strong profile, co-commit pending redo. | **Keep in host** for the atomic transaction. **Conditional** for pure redo encoding if measured cost per byte warrants it. Compare old and new codecs on identical sealed bytes and retained versions. Strong durability is a separate qualification. [Receipt decision][receipts] · [Accepted history][history] |
| G10–G12, R10–R12 | Return the original success, rollback, dependency failure or key conflict. | **Keep in host.** Actual product replies distinguish a 201 body from empty 202 and 204 outcomes. Test status, bytes, audit count and concealment on each candidate. [Product contract][contract] |
| G13–G18, R13–R18 | Gate strong success on append or exact lookup through Control, independent journal acceptance and Owner readback. Hold uncertain results. | **Keep in host.** D1-first development and staging qualification are approved. Instrument journal wait, lookup and durable readback separately from encoding. Each authority retains its grants and transaction boundary. [ADR 0001][history] |
| R19–R21, M03 | Advance or verify a scoped machine dispatch fence, or serve credential-free PointCheck to an enrolled caller. | **Keep in host** for fence, enrollment and freshness. Reuse the evaluator for the decision. The warm machine fixture supplies local evidence. Joint dispatch ordering needs separate qualification. [Machine flow][machine] · [Machine profile][warm] |
| L06 | Read and deduplicate an authorized, ordered page. | **Profile first** for SQL and row materialization if lists regress. A previous projection failure involved retained-history rows. Measure query shape before considering a compute port. [Projection and churn evidence][projection] |
| L07 | Bind the continuation to viewer, epoch, generation, revision and expiry and sign it. | **Conditional** for cursor encoding only after measured byte-handling cost and cross-version compatibility. Signing and current authority checks stay with the Owner. [Roster decision][roster] |
| L08–L10 | Release permitted rows or authorized empty, restart a stale continuation, or return a scoped failure. | **Keep in host.** The native surface has distinct 400, 404, 409 and 503 outcomes. A changed codec must preserve those outcomes and zero rows on stale or denied requests. [Roster decision][roster] |
| O01–O08 | Lease released events, enqueue references, record outcome and retry, hold pending or fenced rows. | **Keep in host.** Owner state, the DO alarm and broker acceptance determine progress. Source audit evidence exists. End-to-end settlement, same-ID redelivery and DLQ recovery have their own gates. [Archive qualification][archive] |

## Evaluation

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| E01 | Validate caller, request envelope, action, digest, size and deadline. | **Keep in host.** The split handler bounds and validates its private input. Include its parsing and Web Crypto digest cost in the binding measurement. [Handler][handler] |
| E02 | Select the pinned policy and initialize or reuse its Wasm reactor. | **Benchmark first.** The fresh Admin implementation and the local warm machine result identify a testable difference. Two policy slots, request isolation, cold start and recycling need split Admin evidence. [Split source][split] · [Machine profile][warm] |
| E03 | Run pinned Go/OPL traversal over the bounded request-local facts. | **Benchmark first.** Preserve the upstream policy semantics. Measure traversal, host callback count and copy volume separately from preparation. Include failures within negation and stale invocation IDs. [PoC](../../../reports/keto/sqlite-do-poc.md) · [Benchmark protocol](split-admin-benchmark.md) |
| E04–E05 | Return a bound allow/deny or propagate unavailable for traps, caps or invalid inputs. | **Keep in host.** The current private and proposed production bindings have distinct wire contracts. Verify the response against the enrolled contract and discard a poisoned reactor. [Evaluation spec](../workers/evaluation.md) |

## Audit Delivery

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| D01–D02 | Receive a Queue reference and resolve the active Owner and entitled event. | **Keep in host.** The designed service depends on Queue and owner I/O. Measure those waits before attributing cost to record processing. [Delivery flow][delivery] |
| D03 | Encode the minimized audit record, compute its digest and conditionally persist it in R2. | **Conditional** for encoding only. Compare the host serializer and platform digest against a candidate with actual size distributions, exact-byte vectors and matching sink identities. Archive CPU attribution and sink rebuild evidence are open. [Archive qualification][archive] |
| D04–D06 | Confirm the same event at the Owner and settle, retry or quarantine. | **Keep in host.** Durable confirmation and idempotent delivery govern correctness. Exercise ambiguous replies and mismatched bytes on the real path. [Delivery flow][delivery] |
| D07 | Control authorizes and audits redrive of the original event. | **Keep in host.** Private operator authority and scoped re-offer are required. Qualify them on the enrolled archive. [Archive qualification][archive] |

## Control

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| P01 | Admit an approved policy job and pin its signed manifest. | **Keep in host.** Control owns authorization, job identity and release provenance. Actual activation and rollback require evidence for the enrolled versions. [Policy flow][policy] |
| P02 | Check syntax, compatibility and fixtures for a candidate policy. | **Conditional** reuse of the pinned OPL parser for semantic parity. Measure offline or release-time cost only if it delays activation. Check the exact parser version against the serving reactor. [PoC](../../../reports/keto/sqlite-do-poc.md) · [Policy flow][policy] |
| P03–P06 | Exercise live allow/deny sentinels through Authority and Evaluation, change the active digest, verify or roll back. | **Keep in host.** The serving evaluator supplies the Wasm execution. Control owns the release sequence and the Owner commits the policy revision. Test mixed releases and stale approvals. [Policy flow][policy] |
| B03, B05–B06 | Verify checkpoint parts, decode and apply ordered redo under hold, verify reconstructed state. | **Profile first.** The 30-day drill sets a zero-loss and 60-minute target. Time artifact fetch, decryption, decoding/validation, SQLite apply and reconciliation individually. A batch codec becomes **conditional** on a measured compute bottleneck and identical replay outcomes. [Staging drill](../primary-loss-drill/index.md) |
| B01–B02, B04, B07–B12 | Admit job, select base, drain for planned handoff or independently exclude a lost writer, attest head, switch, verify and record outcome. | **Keep in host.** These steps depend on independent custody, state and readback. Staging must prove loss before fencing and rejection of the returning writer. [ADR 0001][history] · [Recovery flow][recovery] |
| F01–F08 | Pause, drain, reconcile unsettled work and resume with verified scope, credentials and generation. | **Keep in host.** Workflow and durable authorities determine eligibility. Exercise interrupted jobs, unresolved receipts and separate reopen authority on the candidate. [Lifecycle flow][lifecycle] |

## External callers and comparison surfaces

| Stage IDs | Work and authority | Evidence, gap and priority |
| --- | --- | --- |
| M01–M02, M04–M08 | MaPi and Talos admit and reverify the machine key, bind the Keto result, check the dispatch fence and start or reject the handler. | **Keep in the owning hosts.** Machine-path correctness and capacity have separate fixtures. Reusing credentials, facts or machine decisions in a split Admin reactor would invalidate the comparison. [Machine flow][machine] |
| U01–U08 | Native or experimental initialization, wire handling, permission checks, list/expand, tuple writes/deletes, syntax, migrations and response. | **Use as oracle and fixture context.** Keep native vectors for semantic comparisons. A daemon surface becomes a port candidate only if a product scope requires it. [Feasibility review](../../../reports/keto/cloudflare-feasibility.md) |

## What each delivery stage can decide

| Stage | Decision supported |
| --- | --- |
| PoC | Establish pinned native parity on bounded graphs. Record reactor, policy, compiler and host versions. |
| Prototype | Exercise fresh and prepared split Admin locally, including overlapping identifiers, failing reads, policy replacement and recycling. Retain the fresh path as the comparison. |
| Private MVP | Run the paired experiment on the enrolled private binding and qualify its exact assembly against D3. Select a lifetime policy for the tested scope only when its gates pass. |
| Production | Requalify the release pair and repeat capacity with the selected durability barrier active. Measure recovery codecs during the primary-loss drill and archive encoding during real settlement. [Qualification roadmap](../../../../.agents/plans/keto/delivery-roadmap/issue-tasks.md#task-k33) |

[admission]: ../../adrs/keto/0007-native-admin-admission.md
[graph]: ../../adrs/keto/0002-closed-graph-and-revision-coverage.md
[receipts]: ../../adrs/keto/0008-scoped-terminal-mutation-receipts.md
[roster]: ../../adrs/keto/0009-live-roster-continuation.md
[history]: ../../adrs/keto/0001-acknowledged-writes-and-primary-loss.md
[contract]: ../service-contracts.md
[archive]: ../../../../.agents/plans/keto/delivery-roadmap/issue-tasks.md#task-k25
[eval-flow]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-evaluate
[machine]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-machine-pointcheck
[delivery]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-delivery
[policy]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-policy
[recovery]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-recovery
[lifecycle]: ../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-lifecycle
[indexed]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-indexed-local-profile.md
[warm]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-machine-warm-local.md
[admin]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md
[d3]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-d3-497b933.md
[handler]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs
[split]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/keto-profile.mjs
[projection]: https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-snapshot-projection-f5e788c.md
