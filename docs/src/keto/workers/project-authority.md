# Keto Project Authority Worker specification

[Phase specifications and implementation roadmap](../../../../.agents/plans/keto/delivery/worker-specs.md)

**Status** · Proposed production design. **Visibility** · Private service binding or event trigger. **Name** · `mapi-keto-private-authority-<commit_hash>`.

[Service inventory](../../../diagrams/keto-cloudflare/worker-seams/index.md#svc-authority) · [Per-operation flows](../../../diagrams/keto-cloudflare/worker-seams/flows.md) · [Evidence](../../../reports/keto/worker-seams.md)

[Service and event contracts](../service-contracts.md) · [Release and custody](../stateful-release.md) · [Observability](../observability.md)

## Worker flow

~~~mermaid
stateDiagram-v2
 [*] --> Ready: verify route and fence
 Ready --> Evaluating: capture current bounded view
 Evaluating --> Ready: deny or unavailable
 Evaluating --> CommitCheck: bound allow
 CommitCheck --> Ready: stale or denied
 CommitCheck --> Ready: release current read or replay outside the covered revoke path
 CommitCheck --> DispatchFence: authorized covered revoke replay with verified durability
 CommitCheck --> PendingRedo: journal profile co-commits result outbox pending redo and fence
 CommitCheck --> Committed: other profile commits result and any outbox
 Committed --> DurableResult: other profile durability verified and scope open
 PendingRedo --> JournalAccepted: exact append or lookup returns matching independent receipt
 JournalAccepted --> DurableResult: owner settles ordinal and verifies open scope
 DurableResult --> Ready: release result outside the covered revoke path
 DurableResult --> DispatchFence: covered revoke advances MaPi owner fence
 DispatchFence --> Ready: exact durable fence receipt verified before success
 DispatchFence --> FencePending: confirmation missing or uncertain
 FencePending --> DispatchFence: reconcile original operation and revision
 Committed --> Held: profile durability uncertain
 PendingRedo --> Held: acceptance or reply uncertain
 JournalAccepted --> Held: owner settlement uncertain or scope closed
 Ready --> Held: close and fence
 Held --> PendingRedo: authorized exact journal reconciliation
 Held --> Recovering: approved restore
 Recovering --> Held: replay and verify
 Held --> Ready: verified generation and reopen
~~~

The journal profile gates new success, authorized receipt replay, dependent reads and relay eligibility on the owner-verified released ordinal. Reconcile ambiguous append replies using the original scope, operation and commitment. [Create flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-create) · [Revoke flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-delete)

## Service binding API and callers

~~~ts
interface Product {
  check(c: ProductCall<{ action: string; resource: Resource }>): Promise<Result<{ allowed: boolean }>>
  createGrant(c: ProductCall<{ input: CreateGrantRequest; key?: string }>):
    Promise<Result<{ status: 201; body: Grant } | { status: 202 }>>
  deleteGrant(c: ProductCall<{ grantId: string; key?: string }>): Promise<Result<{ status: 204 }>>
  listProjectAdmins(c: ProductCall<{ limit?: number; pageToken?: string }>):
    Promise<Result<ListProjectAdminsResponse>>
}
interface PointCheck {
  check(c: PointCheckV1): Promise<Result<PointCheckDecisionV1>>
}
interface Lifecycle {
  readManifest(c: OwnerCall<{ jobId: string; evidenceRef: string; approvalRef: string }>):
    Promise<Result<Manifest>>
  beginRestore(c: OwnerCall<{ jobId: string; manifest: Manifest; approvalRef: string }>):
    Promise<Result<{ staged: true }>>
  readChunk(c: OwnerCall<ChunkRequest>): Promise<Result<SealedChunk>>
  stageChunk(c: OwnerCall<ChunkRequest & { chunk: SealedChunk }>): Promise<Result<{ staged: true }>>
  inspectRelay(c: OwnerCall<{ jobId: string; approvalRef: string; event: AuditEventV1 }>):
    Promise<Result<{ state: "unresolved" | "confirmed" | "quarantined" }>>
  apply(c: OwnerCall<JobStep>): Promise<Result<{ state: "applied"; evidenceRef: string }>>
  status(c: OwnerCall<{ jobId: string; step: LifecycleStep; approvalRef: string }>):
    Promise<Result<{ state: "unseen" | "pending" | "applied"; evidenceRef?: string }>>
}
interface AuditExport {
  read(c: RequestV1<AuditEventV1>): Promise<Result<AuditObject>>
  confirm(c: RequestV1<{ event: AuditEventV1; sha256: string }>): Promise<Result<{ confirmed: true }>>
}
~~~

Ingress calls Product, Control and its Workflows call Lifecycle, and Audit Delivery calls AuditExport through separately bound named entrypoints. Resolve verified project or opaque export locator through Control. The receiving DO checks the resolved graph, epoch, current generation and local fence. For product requests, repeat the native credential and action checks, bind the evaluator decision to the exact protected read or write, and recheck expiry and all covered revision writers. Reject an open or incompletely covered graph. Use the generated types from the [product contract](../service-contracts.md#product-adapter-and-decision-proof).

For the proposed private project-status route, only the enrolled MaPi resource owner can call `KETO_CHECK`. It sends verified scope, principal, route, action/resource and the invocation deadline without passing the Talos key or any authentication credential. Authority returns the scoped and revision-bound PointCheck decision. Talos owns the final key check. MaPi owns the durable dispatch fence and the same-turn check and handler start. Hold both bindings disabled pending joint approval. For a covered revoke, verify the MaPi fence receipt after the mutation durability barrier and before success or eligible keyed success replay. If receipt readback is ambiguous, reconcile the original operation without repeating the revoke effect. [PointCheck and fence contracts](../service-contracts.md#machine-pointcheck-and-dispatch-fence) · [Dispatch flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-machine-pointcheck)

Commit a real effect, revision, product audit, eligible receipt and outbox in one owner transaction. A keyed privacy-safe no-op stores its terminal receipt alone. Both an effective identifier create and a no-op may produce an empty 202. Reauthorize replay and compare the canonical input. Sign list cursors with scope, viewer, page parameters, generation, revision and policy. Exclude native credentials from receipts. After a lifecycle timeout Control may inspect only the approved original step. Verify its stored argument commitment before recognizing a duplicate. Export fetch and confirmation resolve the same scoped event after handoff and cannot enumerate grants or other events.

For the proposed strong profile, co-commit pending redo and a serving fence with each locally written transition. Suppress success, dependent reads and publication until the independent receipt matches and the local fence clears. An append timeout reconciles the original ordinal and commitment. [ADR 0001](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#dec-journal-barrier)

## Wasm qualification

Profile Q01–Q04, G01–G02, R01–R02 and L01–L02 on the actual release. Record SQL rows and time, projection bytes and copies, and binding round trips by reader. Recheck scope, revision, expiry and fences at the protected read or commit. Keep grant settlement, receipt lookup, cursor signing and outbox eligibility under the Owner's authority. Consider a Wasm codec for receipt, cursor or redo bytes only if a measured CPU cost and exact-byte compatibility with serving, recovery and rollback readers justify it. At K33, report journal or replica wait separately. Require first fresh denial after revoke, exact authorized retries, zero duplicate effects and a passing release-pair capacity verdict.

[Stage assessment](../wasm-assessment/index.md#project-authority) · [Production roadmap](../../../../.agents/plans/keto/delivery/implementation-roadmap.md#wasm-production)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | KETO_ROUTING to Control and MAPI_KETO_EVALUATOR to Evaluation. The proposed journal profile calls Control through KETO_ACCEPTED_HISTORY for an exact append or lookup. The separately approved machine route would call the MaPi resource owner through MAPI_DISPATCH_FENCE only for covered revokes and exact reconciliation. |
| Workflows | None. |
| Enqueue / dequeue | Produce AUDIT_EVENTS from committed outbox via DO alarm. |
| Durable Objects | NEXTGEN_APPLICATION SQLite DO per closed graph, with local fence, revision, receipts, audit and outbox. Preserve existing namespace and migrations. |
| K2 Streams | None. |
| Secrets Store | Scoped cursor and existing application keys where applicable. For protected checkpoints, bind authorized envelope encryption, signing and restore decryption under the recovery custody policy. Qualify key migration and custody. |
| Basin Pipelines, Streams or Sinks | None. |
| D1 SQLite | None. DO SQLite is separate from D1. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | Account-level Logpush to diagnostic R2. |

## Secrets, vars, config, domains and routes

Each environment records REPO=github.com/aRustyDev/mapi, COMMIT as the full source SHA, BRANCH, MAPI_ENV and RELEASE_ID. CI verifies artifact digest and actual bindings. The full SHA is used in the Worker name. Add `-staging` or `-dev-<slot>` within the function field for isolated targets in a shared account. Set workers_dev and preview_urls false.

No public domain or routes in any environment. Bind the existing owner namespace and the read-only Routing service. Only Control binds the registry namespace. Record MAPI_SCHEMA_TARGET, supported policy digests, graph limits, timeout and receipt version. No direct Flagship binding. Ingress selection cannot bypass scope or fencing.

## Stateful release, rollback and cleanup

For the first admitted graph profile, enumerate eligible grant kinds and enforce the qualified projection limits. To widen it, prove native parity for catalog-derived and tuple-to-userset permissions and time-based expiry at the final owner transaction. Include a change-and-revert while a permitted write is held. [Profile expansion #358](https://github.com/aRustyDev/MaPi/issues/358) · [Local churn and revision regression](https://github.com/aRustyDev/MaPi/pull/586)

Record the existing NEXTGEN_APPLICATION namespace, SQLite class and migration history. Fence before transfer, reconcile receipts and the outbox, verify writer exclusion, and compare epoch, revision and key versions at readback. Rollback after a write requires reconciliation under hold. Preserve cursor verification keys through their supported lifetime or explicitly restart affected listings. Remove slot alarms and namespaces only after the final outbox and hold check. [Shared release, rollback and slot cleanup procedure](../stateful-release.md#promotion-rollback-and-cleanup)

## Observability and operational qualification

Trace route lookup, projection, evaluation, final transaction, receipt replay and relay. Healthy requires owner and relay progress. Ready requires an open local fence, compatible policy and complete current graph. Use the [signal schema and diagnostic queries](../observability.md#sig-diagnostics). The [archive and missing-data alerts](../observability.md#sig-archive) also apply to this script.

| Owner | Alert and proposed threshold | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| Authority on-call | Any stale decision released or effect committed after closure | Q1 `authority_violation` from commit/read and independent race/fence checks | Hold graph, inspect restricted audit and reconcile the original operation | Race create against revoke, verify zero effects, then replay a sanitized violation fixture. |
| Authority on-call | Any divergent receipt, product audit or independent watermark | Q1 `receipt_mismatch` from protected reconciliation | Hold scope, compare source receipt, journal ordinal and audit, verify original response | Drop a reply and verify matching replay, then inject a divergent synthetic record into the staging reconciler. |
| Authority on-call | Oldest pending independent append exceeds the approved write deadline for two consecutive one-minute readings | Q3 `oldest_history_pending_seconds` from protected owner reconciliation, grouped by environment and release | Keep the scoped fence closed. Look up the original ordinal and commitment, retry matching redo, and verify the accepted head before resuming | Suppress an append reply after acceptance and separately interrupt the backend before acceptance. Verify alert, safe reconciliation and one effect. |

## Recovery, custody and data lifecycle

Authority owns the mutation barrier, keyed privacy receipts, ordered graph revision, product audit, outbox and terminal export confirmation. Check independent coverage before strong success and before releasing a protected result that depends on an unverified transition. After primary loss, replay the original epoch and reconcile committed effects against the independent watermark under hold. [Acknowledgment barriers, custodians and retention](../stateful-release.md#acknowledgment-barriers) · [Restore age and held scopes](../stateful-release.md#maximum-restore-age-and-reopening)
