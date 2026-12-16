<a id="app-hydra"></a>
# Hydra delivery variants from PoC to Production

**Assessment dated December 8, 2026** · MaPi working tree based on `d30e245`. Input is the five-Worker target [specification set](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#worker-specifications), traced against the [canonical Hydra roadmap](../component/ROADMAP.md), [source contract](../docs/source-spec.md), and [execution stages](../phase/INDEX.md). The variants below are recommended implementation packages. The canonical plans own accepted evidence and milestone status.

[Implementation tasks and phase exits](implementation-tasks.md) sequence the work below.

## Using the revised plan

- [Contract readiness by stage](contract-readiness.md) maps B01–B21 and the recovery behaviors to the earliest promise, prerequisites, owners and test verdicts.
- [Worker implementation tasks](worker-tasks.md) map every Worker-stage SPEC to delivery and retirement tasks. The [implementation roadmap](../delivery-roadmap/index.md) joins those tasks to stage gates and existing issues.
- [Temporary work and retirement](transitional-work.md) covers fixtures, closed bootstrap, cutover compatibility and the evidence required to withdraw each temporary capability. The [transition tasks](implementation-tasks.md#temporary-work-between-stages) assign prerequisites and observable outcomes.
- [Worker specs against the five ADRs](spec-adr-review.md) records the reconciled contracts, outstanding approvals and candidate evidence. The [H16 entry checklist](../adrs/README.md#h16-entry-checklist) identifies the four accepted policies and remaining handoff evidence.
- [Worker stage specifications](../../../../docs/src/hydra/README.md) identify the serving composition, dependencies, exit criteria and retirement work for each role from PoC through Production.

## Scope and priority

**Qualify the existing two-Worker shape for MVP.** Use the public MaPi/Nextgen app for ingress and session authority, plus a private Issuer Worker with one SQLite DO per canonical issuer. Keep the production boundaries explicit in those two deployables. Real browser login/consent, confidential S256 clients, strict rotation, live bearer checks and scoped revocation need qualification on the same signed candidate. Separate Edge, Session, Jobs and Control as their individual deployment gates are met. [Selected SQLite implementation](../phase/02-mvp/sqlite-issuer.md) · [Target architecture](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/architecture.html)

| Priority | Implement in this order |
| --- | --- |
| **Foundation before feature breadth** | Pin and fit the Wasm build. Establish issuer/project identity, the private live Session contract, and owner-local transactions, receipts and fences. Add redacted outcome evidence as soon as the workload runs. |
| **Prototype and MVP product behavior** | Exercise real login, consent, code exchange, strict refresh, closed-fence logout and scoped revocation. Use simple authorized provisioning and DO alarms. Freeze and qualify signed access tokens, live resource access, GET userinfo, ordinary key overlap and the supported conformance surface. |
| **Production safety evidence, prepared early** | Design independent recovery and custody, approve the verifier/key exposure window, and rehearse writer transfer and rollback on synthetic state. Close those gates before promotion. Stable authorities and auditable runbooks come before automation. |
| **Later deployment and automation** | Queue plus Jobs and DLQ operations, standalone Edge, Flagship cohort routing, a dedicated Control deployable, and lifecycle Workflows. Ordinary key overlap, scoped admin and bounded cleanup already have earlier variants. Automate owner relocation after proven hold/drain/reopen. |
| **Conditional production conveniences** | A separate cache or materialized public JWKS view, broad client self-service, and expanded RP logout behavior each require their own approved scope. The five-Worker specs require SQLite DOs for authority and a Queue/Workflows for the selected target, with no binding requirements for K2, Basin, D1, MoQ or KV. |

<a id="mvp-contract-gap-in-the-target-specs"></a>
### MVP bearer contract and remaining qualification

The [Edge](../../../../docs/src/hydra/workers/edge.md#public-response-contract) and [Issuer](../../../../docs/src/hydra/workers/issuer.md#signed-access-issuance) target specs define GET userinfo, signed access tokens with granted resource audiences, and live authorization. The [service contracts](../../../../docs/src/hydra/service-contracts.md#compatibility-and-fixtures) define the proposed success and failure cases. H15/W-002 owns the profile freeze and the exact-candidate evidence. The isolated JWT experiment emitted an empty audience. [MVP implementation tasks](implementation-tasks.md#mvp) · [MVP profile gates](../phase/0600-bearer-mvp/SPEC.md) · [JWT experiment](../../../../docs/reports/hydra/jwt-experiment.md) · [Local access receipt](../../../../docs/reports/hydra/access-receipt-local.md)

<a id="work-backward-from-the-release"></a>
## Work forward from PoC

| Variant | Smallest coherent deployable and proof | Features left for a later variant |
| --- | --- | --- |
| <a id="mil-poc"></a>**PoC** | Disposable workerd Worker and issuer SQLite namespace, pinned real OAuth code/refresh and revocation, synthetic authority/client fixtures, rollback and restart, second issuer as a scope control. Retain the exact build/test receipts. | Deployable size, real Nextgen, hosted ownership/provenance, approved profile and operator release behavior are downstream. [PoC report](../../../../docs/reports/hydra/sqlite-do-poc.md) · [Canonical adoption milestone](../milestone/00-poc.md) |
| <a id="mil-prototype"></a>**Prototype** | Retained, fixture-free pair with real Nextgen browser/login/consent, S256, opaque grant regression, local fences and alarms. Verify actual staging identity, exercise host-level failure behavior, and resolve the prior-release or first-release disposition. | Signed access-token and live bearer profile, full RP matrix and production recovery remain their own gates. [Hydra Prototype exit](../milestone/01-prototype.md) |
| <a id="mil-mvp"></a>**MVP** | Two named Workers with the private Issuer and real Nextgen authority plus owner-local cleanup. Complete the versioned signed profile on two isolated hosted origins with independent JS and Go RPs. Match exact modules, assets, bindings, namespace and test receipts. Measure hosted load and fault behavior. | Distinct Edge/Session deployments, automated lifecycle Workflows, and independent restoration proof are separate from this product qualification. [Hydra MVP exit](../milestone/02-mvp.md) |
| <a id="mil-production"></a>**Production** | Public Edge plus private Session, Issuer, Jobs and Control in the full target. Qualify the exact activated composition, independent authority and recovery, emergency key retirement, cutover/reversal, on-call delivery, and measured operating envelope. Scope rollout to the approved cohort. | Broader protocol profiles and public key projections depend on explicit product/cache decisions. [Hydra production exit](../milestone/03-production.md) |

**Intermediate exits.** Before H08, prove the release build excludes seeded identity and fault controls. For H16, verify the archived RC1 inputs against their approval and apply the [enrollment dispatch rule](../adrs/README.md#gate-h16-enrollment). Eight opaque H08 receipts already match. Rehearse [RP trust provisioning](transitional-work.md#rp-inventory) before signed issuance, [client enrollment](transitional-work.md#client-enrollment) during H16 and [RP crash recovery](transitional-work.md#rp-crash-recovery) before hosted scoring. Qualify the separate signed build during H16. Before H17, verify both hosted issuers and both RP fixtures on that candidate. Before activating each new Worker, prove its owner contract with the predecessor still present. Before retiring the predecessor, reconcile pending work, supported readers, SDK digests, replay/lookup keys and archive receipts. The [retirement register](transitional-work.md) assigns each exit to its owner.

**Evidence at December 8.** The SQLite PoC and eight retained opaque H08 receipts cover local behavior, including two-project isolation. H10 granted first-release treatment for this candidate. H11 accepted residual staging risk and H12 accepted the already-enabled pair. Both state owners reconciled the original stranded journey. H13 remains held after the hosted refresh race. The independently verified healthy control and remaining hosted cases feed H14. RC1 and its corrected suite image are approved. The purpose-aware RPs are pinned. RC1 requires new signed H16 receipts. [Local evidence crosswalk](../../../../docs/reports/hydra/h16-entry.md#h08-receipt-crosswalk) · [Dated staging decisions and issue receipts](../delivery-roadmap/index.md#stage-dispositions)

## Feature variants by implementation track

Each track earns a separate evidence record because it has its own change surface, entry criteria and failure modes. Start new tracks in parallel where their prerequisites allow. Read each row from PoC to Production, with the earlier columns defining the smallest testable versions.

<a id="task-build-release"></a>
### 1. Runtime, schema and release identity

**First gate** · PoC build and storage, then Prototype deployable. **Owner** · Issuer builds the Wasm/SQLite reactor. Each deployment owner proves its bindings. **Source** · [C-001](../CAPABILITIES.md#c-001) and [W-001](../docs/github-issues.md#w-001).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Build, packaging and provenance | Pin upstream/patches and record local reactor, schema and harness fingerprints. Establish real workerd execution and quantify size. | Repeatable sub-budget app and issuer package on approved inputs. Match staging modules, asset, routes, bindings and namespace to the retained package. | Same fixture-free signed candidate for all acceptance and load. Keep the MaPi **55 MiB** full uncompressed upload budget and prove a mismatched artifact fails review. | Exact approved composition, release manifest and CI promotion guard. Check serving versions, assets, namespace and configuration on every transition. |
| SQLite lifecycle and writer generations | Disposable schema, transaction rollback and restart against persisted data. | Prove same-store restart, migration interruption and retry, future-schema rejection and real candidate replacement locally. Reconcile provider history separately. | Prove supported startup-only migrations, restart, no prior writer release, and a genuine prior-release case or approved first-release disposition. | Rehearse actual state-preserving class transfer and compatible rollback. Coordinate old events, scope holds, Queue consumers and Workflow runs for the selected release. |
| Commit-named deployments and environment isolation | Local identities and synthetic bindings. If hosted, apply the naming, telemetry and environment rules to the new Worker. | Named Dev/Test and Stage targets with synthetic state and reviewed reachability. Reuse legacy names only for their exact retained evidence. | Full SHA and provenance vars on new deployables. Isolated Stage resources and credentials. Explicit current writer and route generation. | Per-commit role identities plus stable issuer origin and one writer. Move a live namespace only with a scoped cutover decision. |

**Acceptance path** · Compare the workerd and provider artifact identities, reproduce the recorded build, and exercise guarded startup after an interrupted migration. Preserve prior class, stable object identity and generation evidence when a name changes. [Release naming and transfer](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract) · [Retained lifecycle evidence](../../../../docs/reports/hydra/retained-lifecycle-local.md)

<a id="task-session-browser"></a>
### 2. Ingress, live Session authority and browser protocol

**First gate** · Contracts and negative cases before the first hosted issuance. **Owners** · Public ingress and the Nextgen owner initially share the app deployable. Issuer owns challenges and authorization artifacts. **Sources** · [F-001](../FEATURES.md#f-001) · [C-002](../CAPABILITIES.md#c-002).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Exact routes and public/private separation | One local ingress and test-only Admin fixture. Reject wrong issuer or redirect inputs. | Two named Workers with one allowlisted ingress, private challenge routes and controlled synthetic staging. | Public app and private Issuer. Enforce exact host/project/method/profile, scopes and required routes on two domains. | Public Edge routes to typed Session and Issuer capabilities. Preserve canonical issuer URL, asset compatibility, cookies, no-store and negotiated aliases. |
| Live identity and route generation | Synthetic Session result and one owner scope. Prove inactive and unavailable decisions cannot release a credential. | Real Nextgen behind a bounded private callback, with active/inactive/unavailable and stale-generation negative cases. | Real Nextgen authoritative checks at the correct admission and release points. Current owner, issuer/project, subject/session and generation. | Dedicated Session Worker owns registry and Nextgen. Verify exact scope under move, hold, outage and recovery. |
| Browser login, consent and logout surfaces | Synthetic login/consent through pinned Hydra paths and fixture credentials. | Real pinned browser component and Nextgen for login and consent. Verify current scoped logout behavior, including the SDK route. | Hosted pinned login, private consent bridge, S256, form and SDK logout, and invalid CSRF/challenge/redirect cases. | Stable paths, cookies, challenge state and pinned assets across compatible releases. Exact form and SDK behavior. |

**Acceptance path** · Preserve project and CSRF/redirect boundaries before releasing the code. Induce stale and unavailable authority, confirm denial, then recover using a fresh authorized scope. [Browser flow](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/browser-challenges.md) · [Authority flow](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/live-session-verification.md)

<a id="task-issuer-transaction"></a>
### 3. Code, refresh and credential release

**First gate** · PoC transaction invariant, then Prototype real authority and races. **Owner** · Issuer DO. **Sources** · [F-002](../FEATURES.md#f-002) · [C-003](../CAPABILITIES.md#c-003).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Authorization code and exchange | Pinned Hydra exchanges one synthetic S256 code and rejects replay and wrong verifier. | Retained candidate commits binding and receipt before code redirect. Exercise real login, S256 and at least one verified RP. | Qualify confidential `client_secret_basic`, mandatory S256 and single-use code across both origins and both RPs. Wrong verifier, client, issuer, replay and uncertainty return credential-free outcomes. | Preserve exact scope, receipt and verifier behavior during writer changes. Keep code, PKCE and grant binding in one transaction. |
| Strict refresh and replay | One atomic rotation with concurrent reuse checks and independent control grant. | Observe settled attempts and release receipts under concurrent refresh and loss of authority. Candidate can withhold every response when replay closes the fence before release. | Qualify zero grace and the approved winning-rotation contract for both race orderings, with replay behavior and an unaffected neighbor. | Preserve strict profile and original lineage across rollback, keys and generations. |
| Atomic settlement and release fence | Induce write interruption, prove roll back or single commit, and record an exact attempt and terminal result. | Transaction co-commits credential change and receipt. Bounded startup reconciliation handles unknown attempts. Prove post-commit faults and confirmed closure locally, then hosted. | Match attempt, grant, epoch and buffered access-signature receipt with the active authoritative row. Recheck live authority and local fence before release. Prove outage, ambiguous response and recovery. | Validate stale-writer drain, acknowledged and ambiguous outcomes, local transaction state and retained release evidence. |

**Acceptance path** · Compare wire output with durable receipts and active rows. Run both close-before-release and release-before-close schedules and preserve the neighboring grant. H15 selected one settled rotation with zero or one released replies. A second release fails every variant. [Settlement report](../../../../docs/reports/hydra/mvp-settlement.md) · [Confirmed close response](../../../../docs/reports/hydra/fence-fix-local.md) · [Profile decision H15](../phase/0600-bearer-mvp/SPEC.md)

<a id="task-revoke-cleanup"></a>
### 4. Logout, exact revocation and background execution

**First gate** · Close and bounded cleanup by Prototype. Queue delivery can be built later. **Owners** · Session coordinates managed logout. Issuer owns close and SQL progress. Jobs owns delivery settlement. **Source** · [F-004](../FEATURES.md#f-004).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Managed logout and authenticated token revoke | Fixture revocation and SQL rollback of scoped rows. Verify unaffected client/subject/issuer controls. | Real Nextgen form and SDK-style routes. Exercise authenticated opaque-token revoke, confirmed closure and residual cleanup, including restart. | Form and SDK logout plus approved RFC 7009 profile. Close exact fence synchronously, invalidate the managed session afterward, prove bad CSRF, neighbor survival and live bearer denial. | Preserve close, exact scope and approved acknowledgment across writer moves, restore and online checks. |
| Bounded cleanup and reconciliation | Explicit fixture cleanup, bounded SQL statements and simulated retry. | Local alarm and startup recover committed work and reconcile uncertain attempts. | DO alarm drains committed jobs in bounded, repeat-safe batches. Measure cleanup age, stuck attempts and restart recovery. | Issuer-owned cursor and job rows remain authoritative. Use Jobs/Queue for wakeups and backlog processing with DO rediscovery. |
| Jobs Worker, Queue and DLQ | Direct bounded handler or test harness. | Optional synthetic delivery experiment with opaque references. | Keep the MVP cleanup implementation in owner-local alarms. The synchronous close governs acknowledgment. Exercise a Queue spike off-path if lag or external delivery creates a case for it. | Commit fence and outbox before enqueue. Jobs calls exact issuer command, schedules continuation before ack if needed, and reconciles duplicates, stale jobs and DLQ. Verify consumer handoff. |

**Acceptance path** · Verify credential denial and confirmed close before publishing asynchronous work. Inject lost publication, duplicate delivery, continuation failure and DLQ replay. Prove each delivery advances the original issuer job or is recognized as settled. [Current logout race evidence](../../../../docs/reports/hydra/logout-release-local.md) · [Target job contract](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/post-commit-jobs.md)

<a id="task-bearer-signers"></a>
### 5. Bearer profile, relying parties and signing keys

**First gate** · H15 policy work now. Signed, verified access is MVP. **Owners** · Issuer owns signer and live grant checks. Approved RPs own complete token verification in their modes. **Sources** · [F-003](../FEATURES.md#f-003) · [C-004](../CAPABILITIES.md#c-004).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Signed access and live enforcement | Verify signed ID token and exercise opaque access/refresh fixtures. | Signed ID-token verification plus opaque-access regression. Use isolated experiments to validate JWT audience and verification assumptions. | Pinned signed access strategy, real nonempty resource audience, signature and claims validation, live receipt/grant/session check, expired/wrong-scope and foreign-project negatives. | Audit the enrolled online/offline verifier cohort, revocation window and selected profile. Recheck current grant/session on approved online use. |
| Discovery, JWKS and GET userinfo | Serve fixture metadata/public keys for one pinned RP journey. | Pin discovery and public JWKS for the qualified Prototype surface. Exercise ID-token verification and route checks. | Discovery matches reachable routes. Qualified GET userinfo with current bearer and allowed claims. Validate public-only, issuer-scoped JWKS. | Stable canonical metadata. Publish only the versioned policy and qualified claims. Enable an independent JWKS projection only after scoped freshness, integrity and retirement proof. |
| Signer management | Fixture signing keys, verified ID token, restart and second-issuer control. | Verify key persistence through restart and isolation between issuers. Build offline fixtures for overlap. | Demonstrate ordinary key overlap and retirement with old/new tokens, known verifier cache behavior and issuer-owned private keys. | W-003 emergency retirement with measured online cutoff and documented offline residual exposure. Automate routine rotation through Control only after scoped command and cache proof. |
| RP interoperability and conformance | One pinned synthetic RP and recorded supported surface. | Hosted candidate RP journey and redacted failure stages, with independent harnesses prepared offline. | Independent pinned JS and Go RPs each on both origins, on the same signed artifact. Agreed OIDF variants and Basic OP disposition preserve mandatory S256. | Tie release and key/incident evidence to the eligible RP cohort and profile drift gates. |

**Acceptance path** · Require the H15 profile and W-002 drift checks. Test valid, wrong audience/key/scope, genuinely expired, closed and unavailable authority. Key public visibility precedes signer activation. Keep emergency verification and durability at the Production gate. [Bearer qualification](../phase/0600-bearer-mvp/SPEC.md) · [Production key plan](../phase/03-production/f-003-issuer-keys-and-discovery.md)

<a id="task-project-control"></a>
### 6. Project isolation, scoped administration and Workflows

**First gate** · Project/client scope before real hosted credentials. Operator automation later. **Owners** · Session owns registry and identity. Issuer owns client and key state. Control owns intent and approved orchestration. **Source** · [F-005](../FEATURES.md#f-005).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Project and client isolation | One issuer and client fixture with a second issuer and neighbor grants as controls. | Registry with active owner generation and private client provisioning. Seed synthetic projects and verify foreign route rejection. | Two isolated projects, distinct clients and keys, cross-origin negative controls. Apply exact scoping at both private owners. | Scope custody, reissue and policy/version changes by issuer/project. Prove repeated tenant IDs cannot cross authorities. |
| Authorized operator and one-time secrets | Use bounded, local-only Admin fixtures and synthetic secrets. | Scoped synthetic operator runbook over the supported gated path. Verify duplicate ID and one-time secret delivery. Keep provisioning isolated from owner movement. | A narrow authorized path for the required provisioning and status. Manually enroll clients and reconcile lost responses by the original ID. Never put plaintext credentials into durable jobs. | Separate Control caller capabilities for project/user/client, recovery and signer operations. Use independent custody for highly privileged decisions. |
| Onboarding and owner relocation | Fixture project and canonical origin. | Repeatable synthetic init, registry reserve/activate and conflict checks. | Manually enroll two distinct project/issuer scopes, pin owner mapping, and reject stale generation. | Workflow orchestrates approved intent, reservation, owner generation, issuer activation and verified reopen. Relocate only after both owners hold and all relevant writes drain. |
| Lifecycle Workflows and direct command receipts | Repeatable script or fixture. | Scoped operator commands and fixture rehearsal of missing/duplicate outcomes. | Manual runbooks and exact operation IDs where retries or ambiguous writes are possible. Initial states and dispositions are observable. | Start stable workflow IDs. Orchestrate onboarding, key rotation, owner move and recovery with owner-side idempotency, independent decisions and redacted progress. |

**Acceptance path** · Prove authorized exact-scope apply and read-only status after an ambiguous command. Prove a stale owner generation cannot authorize activation. Use managed secrets at hosted qualification. Adoption of a Secrets Store binding changes delivery and needs a same-key compatibility check before replacing existing runtime secrets. [Client provisioning evidence](../../../../docs/reports/hydra/client-provisioning-local.md) · [Private Control flow](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/private-control.md) · [Move flow](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/project-owner-move.md)

<a id="task-independent-recovery"></a>
### 7. Recovery, independent acknowledgment and cutover

**First gate** · Local recovery invariants in Prototype. Independent proof before Production. **Owners** · State owners act on their own data. Independent approval and evidence custody are production dependencies. **Source** · [C-005](../CAPABILITIES.md#c-005).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Restore and reopen | Restart on intact SQLite files and verify earlier revocation stayed effective. | Local persisted restart, interrupted migration and bounded uncertainty settlement. Verify prepared Stage scope separately. | Qualify restart, outage and current-generation recovery of the hosted candidate. Prepare an isolated restore drill and explicit supported fault model. | Restore an older snapshot under independent hold, reconcile a newer acknowledged revocation, prove current writer and independent reopen approval. Validate missing-evidence and neighbor-isolation controls and record RPO/RTO. |
| Acknowledgment class and closure evidence | Observe the exact commit before returning the fixture result. | Retain local closure, attempt and cleanup receipts. | ADR 0004 selects durable issuer-local closure for MVP. Managed logout also confirms affected closure before deleting the session. H20 remains the formal production loss-domain gate. | If the adopted contract promises zero resurrection of acknowledged revocations after primary loss, require recoverable independent evidence before stronger success. Qualify the B18 append or another approved evidence mechanism. |
| Cutover and rollback | Reboot or rebuild the disposable fixture. | Closed-bootstrap rehearsal and schema/restart/namespace verification. | Verify staging identity and applicable exact-candidate replacement. Route reversals only to compatible candidates with the correct current state. | Hold, drain, reconcile leases/receipts, transfer writer authority once, prove credential behavior, and confirm the current rollback target can read or safely invalidate present state. Separate operator decisions for transfer and reopen. |

**Acceptance path** · Keep an unresolved scope closed while a neighboring project remains usable. Rehearse ordinary version reversal separately from primary-loss recovery. Test the branch where an external receipt or approval is missing. [Recovery and acknowledgment contract](../docs/recovery.md) · [Spec for independent closure evidence](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/independent-revocation-evidence.md)

<a id="task-topology-observability"></a>
### 8. Topology, release selection and operations

**First gate** · Enable baseline observability at first hosted deployment. Introduce operational scalability after a measured baseline. **Owners** · Each Worker owner emits its signals. Assign the operator for alert receipt and escalation. **Sources** · [Worker release and observability contract](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract) · [Operational evidence](../docs/telemetry.md).

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Standalone Edge and Flagship | One known local target. | Fixed app-to-Issuer bindings with explicit synthetic origin and gate. | A fixed approved composition suffices. Pin serving versions and qualify exact route and asset behavior. | Extract Edge and keep Session private. Flagship selects an already verified compatible same-environment binding set and stable cohort assignment. Hold canonical URL, assets and browser semantics. |
| Logs, Traces, Issues and Logpush → R2 | Local structured test diagnostics and artifact-specific failure receipts. Apply the shared settings if a PoC is deployed. | Enable every hosted Worker from its first invocation. Prove redacted operation/version traces, Issues and archive delivery using synthetic markers before scoring RP behavior. | Verify redacted end-to-end hosted traces and archive records. Score cold/warm latency, CPU/memory, hot and multiple issuer loads, cleanup age and availability under the approved profile. | Every deployed role retains the shared observability baseline. Qualify on-call delivery, redaction, archive isolation/access/retention, propagation and release-aware dashboards. |
| Alerts and issue detection | Log safe outcomes and preserve fault receipts in the harness. | Capture a classified binding, verification or owner failure without recording credential material. | Establish actionable availability and cleanup signals and prove their delivery for the approved candidate. Record unresolved reliability disposition. | Approve operator destination, owner and incident path. Trigger a representative caller-side failure and observe monitor evaluation, dispatch, receipt and acknowledgment. |

**Acceptance path** · Prove service versus authority failure can be distinguished, and deployment versions correlate across request, DO and callback. Rehearse logout between mint commit and release and trace the denied result safely. Keep commit-naming and telemetry requirements on all deployed versions while staging the sophistication of alerts and rollouts. [Observability baseline](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline) · [Operator alert dependency](../../mapi/docs/workstream-dependencies.md#hydra-operator-alert-delivery)

## Feature dependencies

Arrows represent prerequisites for accepting the downstream feature. Contract work, synthetic experiments and test harness preparation can start earlier.

```mermaid
flowchart LR
  build["Pinned Wasm and local SQLite"]
  scope["Issuer, project and client scope"]
  session["Live Session authority and browser bridge"]
  settlement["Atomic code and mint receipts and release fence"]
  revoke["Synchronous close and bounded owner cleanup"]
  signedProfile["Approved signed bearer and conformance profile"]
  liveBearer["Signed access, JWKS, userinfo and live authorization"]
  telemetry["Redacted hosted telemetry"]
  hosted["Exact hosted Prototype evidence"]
  mvp["Two-origin, two-RP hosted MVP qualification"]
  custody["Independent restore and emergency signer proof"]
  alertDelivery["Operator alert delivery"]
  writerGuard["Scoped writer proof and held owners"]
  writer["H21 single-writer transfer and reversal proof"]
  queueJobs["Committed outbox and Jobs delivery"]
  ownerCommands["Scoped owner commands and receipts"]
  routineOps["Onboarding and ordinary rotation Workflows"]
  recoveryOps["Move and recovery Workflows"]
  edge["Stable Edge route and compatible binding sets"]
  flagship["Flagship cohort selection"]
  production["Approved five-Worker production rollout"]
  build --> scope
  build --> settlement
  scope --> session
  scope --> settlement
  session --> settlement
  settlement --> revoke
  session --> hosted
  revoke --> hosted
  telemetry --> hosted
  telemetry --> alertDelivery
  settlement --> liveBearer
  revoke --> liveBearer
  signedProfile --> liveBearer
  hosted --> mvp
  liveBearer --> mvp
  mvp --> custody
  custody --> writer
  revoke --> queueJobs
  scope --> ownerCommands
  ownerCommands --> routineOps
  liveBearer --> routineOps
  ownerCommands --> recoveryOps
  custody --> recoveryOps
  ownerCommands --> writerGuard
  writerGuard --> recoveryOps
  recoveryOps --> writer
  routineOps --> writer
  queueJobs --> writer
  edge --> writer
  alertDelivery --> writer
  mvp --> edge
  ownerCommands --> queueJobs
  edge --> flagship
  writer -.->|"When a state writer changes"| flagship
  mvp --> production
  custody --> production
  writer --> production
  queueJobs --> production
  routineOps --> production
  recoveryOps --> production
  alertDelivery --> production
  edge --> production
  flagship -.->|"When cohort rollout is selected"| production
```

| Downstream feature | Required predecessor and boundary |
| --- | --- |
| **Authorization code and mint release** | Scope selects the issuer and live Session authority. Issuer proves local transaction and same-epoch release. Scope and session checks constrain both the code and subsequent token paths. |
| **Revocation and managed logout** | Grant/session binding and fences must exist. Issuer closure commits before Session deletes its session. Credential denial follows the close. Cleanup can progress afterward. |
| **Signed access, GET userinfo and live checks** | Needs approved H15 claims/route/version policy, usable signer metadata, complete cryptographic verification, and the active receipt/grant/session decision. A closed fence must also deny the live protected path. |
| **Queue and Jobs** | Depends on durable scoped jobs, exact issuer cleanup command, and restart-safe rediscovery. Issuer owns writes. Queue and Jobs manage wakeups, retry and ack after durable progress. MVP can use the alarm for this contract. |
| **Control commands and Workflows** | Owner commands need scope, operation ID, expected generation and reliable status reconciliation before any retried orchestration. Routine onboarding can follow that proof. Key automation also needs key visibility/overlap. Move and recovery need proven holds, writer drain and protected decisions. |
| **Independent closure acknowledgment** | Requires recoverable closure evidence outside both affected restore domains, exact state-owner commits and the agreed acknowledgment contract. If the B18 profile applies, require its receipt before the stronger success. Archive logs support diagnosis. Recovery uses authoritative evidence. |
| **Edge extraction and Flagship** | Depends on compatible private Session/Issuer entrypoints, stable browser contracts, and a verified same-environment binding set. Flagship selects the eligible composition after readiness. Owner admission and writer proof govern the state. |
| **Production cutover** | Requires signed MVP evidence, emergency retirement, independent restore, alert delivery and scoped approval. New commit-named state owners also need namespace, generation and old-event proof. A transferred or previously writable SQLite namespace needs a tested drain and authorized barrier clearance under [#589](https://github.com/aRustyDev/MaPi/issues/589). Compatible traffic rollback and state reversal have separate tests. |

The Session ↔ Issuer calls form a **runtime dependency in both directions**. Session requests scoped challenge and closure operations, while Issuer requests live status. Agree both interfaces and test them independently with fixtures before joining the pair. Bootstrap the selected private bindings with admission closed and verify the bound composition before enabling. The feature dependency graph sequences proofs, so the reciprocal runtime calls create no circular implementation gate. [Service-pair configuration and bootstrap](../../../../docs/reports/hydra/service-pair-local.md) · [Binding inventory B02–B07](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/data-and-security.md#recommended-bindings)

## Execution order from the existing evidence

| Sequence | Evidence and check |
| --- | --- |
| **Now, in parallel** | Prepare the authorized H13 control and its protected request-to-receipt capture. Review W-001 CI, complete the approved RC1 issuer, callback and trust enrollment, and prepare H18 instrumentation. The retained H08 receipts already match. [H13 control](implementation-tasks.md#task-h13-control) · [RC1 entry decisions](../../../../docs/reports/hydra/h16-entry.md#release-decision) |
| **Then close Prototype** | Carry the scoped H10, H11, H12 and two-owner cleanup receipts forward. On the bracketed pair, obtain the joined healthy control, independent race disposition and remaining H13 matrix. H14 also consumes H10 and the W-001 matching and negative controls. A changed pair reopens the affected evidence. [Hosted tasks](implementation-tasks.md#task-prototype-hosted) |
| **In parallel with Prototype, prepare MVP implementation** | Release and RP owners verify the isolated inputs for [approved local-only dispatch](../adrs/README.md#gate-h16-enrollment). At H16, the local H16 rerun needs a corrected signed pair. Implement approved signed access and userinfo/live checks, re-measure the complete bundle and run affected lifecycle/race cases. Keep a separate signed candidate and provenance record. |
| **Then accept MVP** | After H14 and H16, qualify the signed pair as deployed. Verify [Stage enrollment](implementation-tasks.md#task-h17-enrollment) before scoring both independent S256 RPs and full Config OP on both issuers. Record the missing/plain/bad-verifier product denials under the [accepted S256 allocation](../adrs/README.md#gate-h17-pkce). Take H18 scored runtime evidence on the same candidate in separate windows. Review H18 only with H17 results, reliability dispositions and matched artifact identity. |
| **Then qualify Production** | After H18, qualify H19 emergency retirement and H20 independent recovery in parallel on disjoint fixtures and restore domains. H21 needs both and a scoped transition rehearsal. Qualify each optional seam change on its eventual exact composition and re-run affected cases. Keep approval for exposing the production cohort distinct from the rehearsal. |

[Canonical H-stage predecessors and dispatch](../phase/INDEX.md) · [Exact stage evidence order](../PLAN.md)

### Release and decision gates

| Gate | Evidence to proceed | Blocks while open |
| --- | --- | --- |
| <a id="gate-prototype"></a>**Prototype acceptance** | Retained package and staged pair match. Hosted login/consent and issuer failure cases pass. The earlier synthetic grant and prior-release disposition are accounted for under their applicable reviews. W-001 ties reports to the exact candidate. | H14 acceptance, hosted signed profile scoring. |
| <a id="gate-bearer-profile"></a>**Bearer scope and availability** | RC1 and the corrected suite image are approved. Release and RP owners apply the [H16 dispatch rule](../adrs/README.md#gate-h16-enrollment). Product/identity and Issuer verify permanent invalidation of the prior enrollment generation through [ENROLL-01–07](../adrs/README.md#gate-client-reenrollment). | H16 final profile implementation and advertised capability claims. |
| <a id="gate-mvp"></a>**Hosted signed MVP** | H17 and H18 pass on the same versioned candidate with two isolated origins, independent JS/Go RPs, load and failure evidence, matched receipts, key overlap and scoped revocation. Record disposition for #161/#162. | Acceptance of the bearer pilot and H19/H20 production scoring. |
| <a id="gate-production"></a>**Recovery, operations and single writer** | H19/H20 evidence, H21 writer/rollback rehearsal, #164 operational and security qualification including operator alert delivery, authenticated independent decisions and a reviewed issuer handoff. Record the verifier horizon and approved RPO/RTO. | Live issuer move, production promotion and reopening. |
| <a id="gate-split-rollout"></a>**Each new deployment seam** | Compare old/new route and binding identities, verify compatible payloads at their boundaries, confirm stage privacy and telemetry, and exercise known-good fallback. State moves require safe holds and drain. Queue/Workflow replacements require handling in-flight work. | Exposure of any changed Edge cohort, Jobs consumer, Control binding or new state owner. |
| <a id="gate-intermediate-production"></a>**Intermediate production cohort** | The first standalone Edge split is Stage-only on the current Session and Issuer writers. For a proposed production cohort, the release reviewer and application owner approve its exact scope and [qualification criteria](../../../../docs/src/adrs/hydra/0006-worker-split-and-release-selection.md#intermediate-production-cohort-gate). Require same-writer reversal after a write, public compatibility, working substitutes for deferred roles, applicable H19/H20 receipts and per-Worker operational proof. | Any intermediate production traffic. Live movement and reopening require separate application-owner decisions. Full five-role H21/W-004 retains its existing exit. |

**Stop and recovery.** Stop scoped issuance on writer/generation mismatch, ambiguous mutation with unknown authority, an unconfirmed required recovery receipt, or failed required verification. Reconcile original IDs, preserve closed fences and verify unaffected peers. Select a known-good compatible cohort only after the current authority and credential behavior are proven. Retire earlier targets after isolation, in-flight work and remaining references are accounted for. [Issuer recovery plan](../docs/recovery.md) · [Commit-named release contract](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract)

**Component versus application dependencies.** Hydra's issuer MVP uses Nextgen. MaPi's combined Kratos-backed browser journey consumes the approved Hydra issuer profile and separate Kratos/ZITADEL evidence. The application-level release also consumes each component's handoff. The repository records operator alert delivery #236 as a dependency of Hydra operational qualification #164. Treat those as separate from the issuer implementation tracks. [MaPi dependency register](../../mapi/docs/workstream-dependencies.md)

<!-- OBS-v1 -->
## Worker observability acceptance

Inventory the deployer, scoped observer, independent reviewer and sink custodian. Test intended query access and foreign denial, record sampling and retention, then restore grants and verify disposal. See [Hydra OBS-v1](../observability.md#task-observe).
