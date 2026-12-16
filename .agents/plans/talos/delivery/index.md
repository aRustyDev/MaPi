<a id="app-talos"></a>
# Talos delivery variants from PoC to Production

**Design assessment · December 8, 2026.** This plan derives four delivery stages from the [target Worker specifications](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#worker-services), [flow inventory](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#flows) and [Talos execution roadmap](../ROADMAP.md). The working checkout is based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. The seam analysis also examined the locally available `origin/main` revision `f382595459cedc4b289d1512dd964b4c812aaeb4`. Neither revision identifies the current hosted deployment. This assessment proposes future work and does not change W-series status.

[Feature variants and dependencies](feature-tracks.md) · [Implementation tasks and gates](implementation-tasks.md) · [Temporary work and retirement](transitional-work.md) · [Forward and backward reconciliation](reconciliation.md) · [SPEC and issue review](reconciliation.md#worker-task-and-roadmap-review) · [Target architecture](../../../../docs/diagrams/talos-cloudflare/flow-analysis/deployment.html)

[Authority tasks](authority-tasks.md) · [Admin tasks](admin-tasks.md) · [Recovery tasks](recovery-tasks.md) · [Jobs tasks](jobs-tasks.md) · [Phased implementation roadmap](../delivery-roadmap/index.md) · [ADR resolution plan](adr-resolution.md)

## Worker specifications by stage

Each page names the component that owns the behavior at that stage, its callers and state, and the evidence needed to advance. Counts refer to Talos Workers only. MaPi routing, resource ownership and Keto remain external collaborators. The stage pages are proposed qualification criteria. The [task register](implementation-tasks.md) tracks the program gates.

| Worker | PoC | Prototype | MVP | First independent deployment |
| --- | --- | --- | --- | --- |
| **Authority** | [Local Worker and project DO](../phase/00-poc/workers/authority.md) | [Lifecycle, replay and inventory](../phase/01-prototype/workers/authority.md) | [Private serving Authority](../phase/02-mvp/workers/authority.md) | Local Worker at PoC. Dedicated private service at MVP. [Production spec](../../../../docs/src/talos/workers/authority.md) |
| **Admin** | [Synthetic caller](../phase/00-poc/workers/admin.md) | [Owner and Authority contract](../phase/01-prototype/workers/admin.md) | [Private serving facade](../phase/02-mvp/workers/admin.md) | MVP, after Prototype proves scoped intent settlement. [Production spec](../../../../docs/src/talos/workers/admin.md) |
| **Recovery** | [Same-store restart witness](../phase/00-poc/workers/recovery.md) | [Journal and recovery fixtures](../phase/01-prototype/workers/recovery.md) | [Private staging control](../phase/02-mvp/workers/recovery.md) | MVP for isolated drills. Production for live admission and acknowledgments. [Production spec](../../../../docs/src/talos/workers/recovery.md) |
| **Jobs** | [Harness observations](../phase/00-poc/workers/jobs.md) | [Authority audit and event design](../phase/01-prototype/workers/jobs.md) | [Deferred consumer and optional fixture](../phase/02-mvp/workers/jobs.md) | Production for the redacted audit export. [Production spec](../../../../docs/src/talos/workers/jobs.md) |

## Forward build sequence

1. **PoC** pins the upstream runtime, demonstrates a project-owned SQLite transaction and proves issue, verify, rotate, revoke, isolation, fault rollback and same-store restart. The recorded local run covers those four operations. W-001 additionally asks for six SDK operations and negative transport behavior. Compare the later pinned Prototype evidence for a matching result and keep any uncovered W-001 cases open. [Local PoC](../../../../docs/reports/talos/local-poc.md) · [W-001](../phase/0001-provenance-and-wire-contract/SPEC.md) · [Evidence handoff](../refs/mvp-evidence.md)
2. **Prototype** adds requester-bound replay, trusted Admin grants and intent settlement, scoped inventory, synchronous expiry and durable lifecycle audit. Exercise transaction faults and stale maintenance on two projects. Match evidence to the actual candidate.
3. **MVP** integrates private Admin and Authority with MaPi and Keto, plus a private Recovery Worker for isolated staging drills. Current live admission uses Authority and MaPi Owner checks. Repeat affected qualification on the exact three-Worker composition and measure it. The incumbent private candidate remains a reference for comparison.
4. **Production** adds Jobs and enables the independent Recovery fence and seal on live decisions. Verify the complete four-Worker composition, recover acknowledged state after primary loss, and rehearse one-writer cutover and rollback.

The [forward feature matrix](feature-tracks.md) provides each track's four versions. The [transition register](transitional-work.md) specifies temporary fixtures, bridge deployments, handoff proofs and their retirement.

## Production target and priority

Work backward from the promise made to the caller. Once Production acknowledges a revoke, a fresh request must deny the key, and replacing the project primary must preserve that denial. MVP can prove denial under load on its current primary. Prototype can prove the local transaction and replay after a restart. PoC can establish that the pinned Talos handler and project SQLite object implement the selected behavior. Each stronger promise adds a different dependency or failure test. [Worker specifications](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#worker-services) · [Acknowledgment classes](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention)

| Delivery decision | Features | Why this can ship sooner or later |
| --- | --- | --- |
| **Start with the first slice** | Pinned runtime and wire oracle, trusted project selection, atomic issue/rotate/revoke, synchronous status and expiry checks, one-time secret handling. | Every other track consumes the resulting key identity, status, policy or version. Prove isolation and rollback with two synthetic projects. |
| **Finish before private hosted acceptance** | Scoped Admin grants and nonce settlement, inventory read grants and cursors, authoritative audit, MaPi/Keto permission intersection and final dispatch, privacy-safe telemetry. | A good credential alone cannot authorize the target resource. Operators need an unambiguous response to a lost mutation reply. Observability and cleanup apply from the first deployed Worker. |
| **Design during Prototype, qualify for Production** | Owner and writer epochs, stable receipts and tombstones, canonical redo, independent Control, snapshot/restore, retained key versions and single-writer reversal. | These are essential to the production promise. Retrofitting operation identity after an acknowledgment can leave no way to reconstruct what happened. A private MVP can run on the current primary while Recovery exercises these contracts on isolated staging projects. |
| **Late in the four-Worker rollout** | Jobs, source Queue, DLQ, audit R2, operator reconciliation after broker expiry. | Local audit commits with the mutation from Prototype. Export serves a separate consumer. Qualify Jobs for the four-Worker target and enable export by scope. A sink outage affects export lag while credential admission remains available. |
| **Lowest priority** | Direct-only last-used display and alarm tuning in compatibility fixtures, automatic checkpoint scheduling, additional Flagship cohorts, and DLQ operator tooling beyond a bounded reviewed redrive. | Expiry needs the synchronous check. A verified operator-started checkpoint can meet recovery requirements while its age and continuity stay within policy. One pinned compatible composition and a manual scoped redrive support initial operation. Add automation when restore coverage, rollout volume or the redrive workload justifies it. |

Imported keys, batch verification, self-revoke, derived tokens and JWKS belong to a separate product decision. K2, Basin, D1, MoQ and KV have no selected role in these variants. [Profile and binding inventory](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#evidence-and-scope)

<a id="release-cuts"></a>
## Release cuts

| Stage | Smallest useful claim at this stage | Evidence required to advance |
| --- | --- | --- |
| <a id="mil-production"></a>**Production** | Four private Workers. Recovery is on the live eligibility and acknowledgment path. One project primary can be replaced with every acknowledged access-affecting change intact. Jobs can deliver the optional redacted export. | W-007 verifies zero lost acknowledged changes and reopen within 60 minutes for the approved cohort and fault. W-008 rehearses rollback after a post-cutover revoke. Qualify the new live gate under load and exercise Jobs sink loss and reconciliation. |
| <a id="mil-mvp"></a>**MVP** | Three private Workers in the proposed composition. Admin and Authority serve the MaPi paths. Recovery drills holds and same-operation reconciliation on isolated staging fixtures. The live path relies on the current Authority and MaPi resource owner. | W-005 proves exact grants, route, permission and stale-request denial. W-006 measures that same composition, redaction, trace-independent audit, cleanup and capacity. Primary-loss survival is a later claim. |
| <a id="mil-prototype"></a>**Prototype** | Private synthetic operator and project services demonstrate scoped lifecycle and inventory. A lost reply or same-object restart preserves one terminal outcome. | W-002–W-004 cover scoped replay, cancellation and delayed work, signed filter-bound cursors and expiry. Repeat affected checks when a named binding or authority boundary changes. |
| <a id="mil-poc"></a>**PoC** | A disposable local Worker, project SQLite DOs and the pinned native Talos oracle demonstrate one synthetic issued-key lifecycle. | The local comparison covers four lifecycle operations, atomic rollback, immediate predecessor denial, project isolation and same-store restart. W-001 also requires six SDK operations and negative transport cases. [Existing local evidence](../../../../docs/reports/talos/local-poc.md) |

The [feature matrix](feature-tracks.md) gives each capability from PoC to its production requirement. The [dependency map](feature-tracks.md#dependency-map) separates technical prerequisites from milestone gates. Use the [task register](implementation-tasks.md) to find the accountable role and acceptance evidence.

## Evidence and open decisions

- The [local PoC](../../../../docs/reports/talos/local-poc.md) passed its stated synthetic lifecycle, rollback, isolation and restart checks. It does not establish production authentication, hosted capacity or replacement-primary recovery.
- The [reviewed handoff](../refs/mvp-evidence.md) records scoped prototype evidence and hosted functional results for specific candidate allocations. Its compact successor missed capacity and memory targets. The later prepared-Keto/timing candidate had a reported private functional and tracing-disabled audit pass but no reported full W-006 load at that review. GitHub subsequently recorded the timing candidate’s verified commitment. The split still needs its own matching evidence under open W-006. [Verified commitment](https://github.com/aRustyDev/MaPi/pull/552) · [Capacity issue](https://github.com/aRustyDev/MaPi/issues/199)
- A new split composition needs its own artifact, binding, namespace, privacy, redaction and observed-serving-version evidence. The canonical roadmap and linked issues own acceptance and live status. This bundle does not mark a milestone complete.
- The target specifies purpose-scoped key bindings, artifact codecs and lost-reply handling. Production acceptance still requires custody approval, interoperable readers and proof of uninterrupted evidence. The proposed 30-day restore age and 45-day minimum retention require owner approval. [Custody protocol](../../../../docs/src/talos/recovery-protocol.md) · [Release qualification](../../../../docs/src/talos/stateful-release.md#qualification-gates)

The analysis traced all 14 target flows and the four Worker specs to stage tracks and dependency gates. Validation of this documentation covers local links, anchors and bundle structure. No hosted test was run for this assessment.

<!-- OBS-v1 -->
## Worker observability acceptance

Each active role inherits the stage-specific signal contract and operation proof. Embedded work uses the serving host. Preserve explicitly disabled roles and document their activation gate. See [Talos OBS-v1](../observability.md#task-observe).
