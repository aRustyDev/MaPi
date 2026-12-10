<a id="app-kratos"></a>
# Kratos feature plan from PoC to production

**Design assessment · December 8, 2026.** This report traces the initial PoC contracts forward through four release cuts, then checks the seven proposed Worker specs and 16 flows against that sequence. The current checkout is based on commit d30e245df8808ab5fa4b42cc21c4bd267ed46fab and the inspected local origin/main is f382595459cedc4b289d1512dd964b4c812aaeb4. These pins do not establish current hosted state. This analysis proposes future work and changes no issue or milestone status. [Target specs](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/index.md#worker-specifications) · [Program roadmap](../ROADMAP.md)

[Feature roadmap](roadmap/index.md) · [PoC-to-Production matrix](feature-tracks.md) · [Tasks and gates](implementation-tasks.md) · [Temporary work](transitional-work.md) · [Architecture and journal](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/deployment.html#journal-recovery)

[Data flow map and qualification experiments](../../../../docs/reports/kratos/data-flow-map.md) · [Per-function Wasm qualification](wasm-qualification.md)

## Implementation priorities

| Priority | Features and rationale |
| --- | --- |
| First | Pin stock browser and native control cases. Prove transactional rollback on both bounded backends and preserve the encoded password cost. Add trusted owner and schema, browser handoff, fresh session read and revocation. Every later account or issuer flow consumes this path. |
| Before the private pilot | Exact hosted browser and operator contract, real Hydra release race, observability, staged alert checks, capacity and isolated outage. Evidence follows the deployed candidate and enabled binding graph. |
| Design early and enforce for Production | Versioned receipts and encrypted replay material, independent journal admission and checkpoint custody. Prove restore before one-writer migration and handoff. |
| Before invitation activation | The adopted pilot invites an existing admin-provisioned identity. Qualify Courier, provider ambiguity and one-use activation before handoff. Reset and address verification follow the project’s approved journey matrix. |
| Before public rollout | Qualify the public Edge, compatible Flagship selection, independent stateful rollback and active binding inventory. Private pilot routing remains fixed and attributable. |
| Lowest priority | Wider settings and public self-registration need separate product adoption. Keep stock WhoAmI unless a measured capacity need justifies the optional Reader and its policy-equivalence tests. |

<a id="release-cuts"></a>
## Release cuts

| Stage | Candidate and boundary | Exit evidence |
| --- | --- | --- |
| <a id="mil-poc"></a>PoC | Local disposable Worker, pinned stock Kratos v1.3.1/v26.2.0 differential, synthetic users and matched PostgreSQL/SQLite DO transaction/password cases. | [PoC gate](implementation-tasks.md#gate-poc). Existing 0001 is carry-forward at its pin, and 0002 retains open probes. |
| <a id="mil-prototype"></a>Prototype | Scoped owner, retained browser component, live session and private DO fences in local fixtures. | [Prototype gate](implementation-tasks.md#gate-prototype). Carry forward 0003–0005 only with matching provenance. |
| <a id="mil-mvp"></a>MVP | Exact private hosted composition with browser, operator and Hydra lifecycle. The adopted one-time invitation requires Courier. Verification and reset follow project eligibility. Journal experiments stay isolated until the stronger profile is qualified. | [MVP gate](implementation-tasks.md#gate-mvp). Complete 0007/0009 browser and grant races, 0010 preflight, 0011 full capacity, 0012 outage and hosted evidence for activation and other adopted email journeys. |
| <a id="mil-production"></a>Production | Target six-Worker composition with optional qualified reader, independent journal and approved public routing. | [Production gate](implementation-tasks.md#gate-production). Prove journaled acknowledgment, stale-backup replay, one-writer move/reversal, stateful release and operational handoff. |

## Dependency graph

The [delivery roadmap](roadmap/index.md#dependencies) orders the tracks and identifies conditional work, parallel rehearsals and the release gates that join them.

## Evidence and open gates

- The stage index records local stock, scoped owner and browser/session results plus narrow private hosted baselines. Both 0010 hosted preflights failed, and 0011 remains blocked until a candidate passes the complete preflight. [Stage index](../phase/INDEX.md) · [0010 specification](../phase/0010-capacity-readiness/spec.md)
- Hosted Hydra release race, full capacity, outage and selected account journeys remain distinct acceptance gates. Courier scan and lease evidence does not establish real provider settlement. [MVP review](../refs/mvp-review.md)
- Independent journal ordering, outage behavior, replay coverage, key custody and recovery age need proof on the production candidate. Production RPO/RTO are proposed targets until the supported loss model and rehearsal pass. The current pilot contract must not claim the later stronger profile without that evidence. [Recovery contract](../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix)
- Local documentation and link checks do not establish hosted behavior. Revalidate candidate artifacts, identities and approvals before using historical evidence.

## Forward review findings

| Gap | Resolution and acceptance evidence |
| --- | --- |
| Hosted journey dependency | 0014 local fixtures can start after 0005. Hosted activation/reset needs the representative 0007 binding and 0013 sender before final frontend acceptance. Bind 0012 fault evidence to the passing 0010 artifact when accepting W-009. [Delivery graph](roadmap/index.md#dependencies) |
| Logout could survive in the Session DO without reaching a Workflow | Control now has a scheduled, bounded B07 discovery path. Its ledger survives a failed B20 start. The reconciler settles each verified grant against the original close. Stage kills the sweep before start and loses a settlement reply. [Control](../../../../docs/src/kratos/workers/control.md#telemetry-and-observability) |
| Courier could lose knowledge of a possible send on lease turnover | Engine records B13 dispatch intent before B17 egress. A replacement consumer must reconcile or park. Exercise both crash windows and verify one recorded outcome before Queue acknowledgment. [Courier](../../../../docs/src/kratos/workers/courier.md#delivery-settlement-and-dead-letter-handling) |
| A staging capability could survive its trial | Record retirement evidence for the Reader SQL role/routine and digest binding, reconciliation fault controls, experimental sender and private-to-public routing rehearsal. Preserve dependencies still serving a release or rollback. [Retirement ledger](transitional-work.md) |

## Review checks

The forward review compared stage specifications 0001–0018, the seven Worker specs, the binding catalog and the 16 flow inventory. Local checks validated both bundle manifests, relative links across 20 documents, all 29 binding IDs, four stage entries for each of 30 feature rows and an acyclic delivery graph. All seven Worker Mermaid diagrams and the delivery graph rendered. The HTML architecture passed its self-check and desktop label-fit and mobile viewport checks. These checks establish document consistency at the cited repository pins. Hosted evidence and any future implementation require their own qualified candidate and environment. [Temporary work](transitional-work.md)

## Worker-stage and issue reconciliation · December 8, 2026

Reviewed the seven Worker stage specifications, task sheets, release gates and phase roadmap against the [recorded issue bodies and blocker inventory](../docs/github-issues.json), [issue index](../docs/github-issues.md), [existing work](../docs/existing-work.md) and relevant 0001–0018 stage acceptance. The checkout remains at `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`; planning files are local working-tree inputs. A GitHub issue-list read returned #212, #214, #216, #219, #223 and #138 closed, and #213, #221, #225, #227, #229, #231, #232, #133, #142, #143, #144 and #147 open. Subsequent individual issue-body reads could not connect to GitHub; therefore issue bodies and native blocker edges here are the checked-in snapshot, not a fresh verification. No issue status or dependency was changed.

| Finding | Planning correction |
| --- | --- |
| Production Courier waited for a fully qualified journal whose acceptance also needs Courier dispositions. | Add an isolated [protocol foundation](implementation-tasks.md#task-journal-foundation), then [Courier integration](tasks/production.md#task-production-courier), then [full journal qualification](implementation-tasks.md#task-journal), followed by the #229 restore. Local protocol work can start on prototype fixtures without waiting for W-009 or the hosted loss drill. |
| Several Worker tasks did not carry their stage SPEC failure or parity checks into observable acceptance. | Add no-session abort and generated-hash checks, atomic session/device and partial exchange checks, explicit verifier failure, scheduled grant reconciliation, actual provider evidence, Reader fallback and public timeout reconciliation to the [stage tasks](implementation-tasks.md#worker-stage-tasks). |
| Release-level joins did not explicitly carry operating controls and selected-profile qualifications; recovery omitted provider capability and independently observed transition evidence. | Tighten [PoC](implementation-tasks.md#gate-poc), [prototype](implementation-tasks.md#gate-prototype), [MVP](implementation-tasks.md#gate-mvp) and [production](implementation-tasks.md#gate-production) joins, and specify provider/WAL, clock, one-writer, independent reviewer and component-versus-application evidence in [recovery](implementation-tasks.md#task-recovery) and [cutover](implementation-tasks.md#task-cutover). |
| The temporary-work inventory named resources but did not map each cleanup window to stage task acceptance. | Add a [cleanup task and evidence mapping](transitional-work.md#cleanup-task-dependencies-and-evidence), including Reader trial bindings and grants, journal fixtures, uncertain sends and Workflow instances. Retention dependencies and unresolved effects remain visible at handoff. |

The linked issues remain the tracking owners; these additions are planning detail, not evidence that any Worker, hosted test or release gate has passed. Review issue bodies and native blockers again before execution, and open or update tracking separately if the owner decides the new work needs issue-level representation.

The reconciliation checks validated both bundle manifests and 496 local links across 11 planning Markdown files. The roadmap graph has 27 nodes and 48 edges and the linked task/gate graph has 56 records and 117 dependency edges; both were checked for cycles. These are document checks, not execution evidence. Individual issue-body read failures remain the external verification gap described above.
