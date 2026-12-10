# Keto Control Worker specification

[Phase specifications and implementation roadmap](../../../../.agents/plans/keto/delivery/worker-specs.md)

**Status** · Proposed production design. **Visibility** · Private service binding or event trigger. **Name** · `mapi-keto-private-control-<commit_hash>`.

[Service inventory](../../../diagrams/keto-cloudflare/worker-seams/index.md#svc-control) · [Per-operation flows](../../../diagrams/keto-cloudflare/worker-seams/flows.md) · [Evidence](../../../reports/keto/worker-seams.md)

[Service and event contracts](../service-contracts.md) · [Release and custody](../stateful-release.md) · [Observability](../observability.md)

## Worker flow

~~~mermaid
stateDiagram-v2
 [*] --> Ready: verify independent registry
 Ready --> Intent: accept approved scoped job
 Intent --> Policy: validate candidate policy
 Policy --> Ready: verify per-scope activation
 Policy --> Held: uncertain activation
 Intent --> Ready: checkpoint or approved redrive complete
 Intent --> Held: close and fence
 Held --> Running: resume workflow
 Running --> Held: uncertainty or failed validation
 Running --> Verified: replay or policy verification complete
 Verified --> Ready: separate authorized reopen
 Held --> Held: missing independent evidence
~~~

## Service binding API and callers

~~~ts
interface Routing { resolve(c: RequestV1<RouteKey>): Promise<Result<Route>> }
type HistoryHead = { ordinal: string; digest: string }
type AppendReceipt = HistoryHead & { scope: Scope; operationId: string; commitment: string }
interface AcceptedHistory {
  appendV1(c: OwnerCall<{ previous: HistoryHead; ordinal: string; commitment: string;
    writerProof: string; codecVersion: number; keyVersion: string; ciphertext: Uint8Array }>):
    Promise<Result<AppendReceipt>>
  lookupV1(c: OwnerCall<{ ordinal: string; commitment: string; writerProof: string }>):
    Promise<Result<{ state: "absent" } | { state: "accepted"; receipt: AppendReceipt }>>
}
interface Control {
  submit(c: OwnerCall<{ intent: JobIntent; approvalRef: string }>): Promise<Result<JobStatus>>
  status(c: RequestV1<{ project: Project; jobId: string; authorizationRef: string }>): Promise<Result<JobStatus>>
}
~~~

Authority alone calls Routing with a verified project or stable logical export handle. Control returns the trusted epoch, generation and owner. Private release automation or operators call the distinct administrative entrypoint with expected scope and scoped approval. Resolve a status read against the caller's current privilege and original job scope, including after a generation change. Keep a protected per-scope intent and approval, serialize conflicting jobs and find/create the same Workflow instance after an ambiguous start. PolicyRelease handles policy jobs. Recovery owns checkpoint/restore/handoff/pause/disable/resume. An approved redrive reconciles the source event before resubmission. Each Workflow receives `WorkflowInputV1` and re-reads the durable intent. Read the owner step receipt after timeout. A separate decision authorizes reopen.

Use the private Lifecycle chunk methods to transfer verified checkpoint parts between the owner and RECOVERY_ARTIFACTS. Persist only manifest or progress references in Workflow step results. For a restore, the manifest identifies the verified checkpoint and covered history. For handoff it also binds old and candidate writer identities. Stage policy sentinels through Authority, activate each approved scope using expected generation, revision and prior digest, and record per-scope outcomes. Normal policy activation need not close unrelated graphs. Keep uncertain or partially recovered scopes held. Use distinct principals for staging artifacts, policy activation, recovery and redrive. Named entrypoints share deployment bindings. Split deployment if required by the approved custodian separation. [Lifecycle contracts](../service-contracts.md#jobs-approvals-and-outbox-settlement)

The strong profile binds AcceptedHistory only to Project Authority. Both methods bind the stable operation ID from the frame, the verified environment and the logical scope. The independent backend atomically compares writer generation and head, inserts redo and advances the head. Give operator seal and replay reads their own principal. [ADR 0001](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#recovery-material-and-privileges)

## Wasm qualification

Keep policy approvals, Workflow progress, generation fencing, journal custody and reopen decisions in their existing authorities. Reuse the pinned parser at P02 when semantic parity requires it. Verify readiness through the serving evaluator at P03 before switching policy. During the 30-day K29 staging drill, time checkpoint fetch, decryption, decode/validation, ordered SQLite apply and reconciliation for B03/B05/B06. Consider a bounded Wasm decoder only if decoding materially limits the recovery budget and both readers reproduce the same ordinal, effects, receipts and audit identities. Require the approved zero-loss and 60-minute recovery objectives for the in-scope positive run. [Primary-loss drill](../primary-loss-drill/index.md)

[Stage assessment](../wasm-assessment/index.md#control) · [Production roadmap](../../../../.agents/plans/keto/delivery/implementation-roadmap.md#wasm-production)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | KETO_LIFECYCLE to Authority. Routing and the proposed KETO_ACCEPTED_HISTORY entrypoint serve Authority. |
| Workflows | Trigger POLICY_RELEASE and RECOVERY using stable IDs and idempotent steps. |
| Enqueue / dequeue | Approved AUDIT_EVENTS redrive producer. The privileged DLQ reader uses a separately scoped consumer or API identity. |
| Durable Objects | AUTHORITY_REGISTRY and CONTROL_JOBS SQLite DOs outside restored project database. |
| K2 Streams | None. |
| Secrets Store | For the strong profile, scope the independent journal backend credential to append/lookup. Keep the seal, range-read and historical decryption credentials under approved independent recovery custody. Approval verification keys and audience are non-secret configuration. Custody requires approval. |
| Basin Pipelines, Streams or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | Independent transactional journal endpoint for the strong profile, with separate append, seal and recovery credentials. Separate POLICY_ARTIFACTS and RECOVERY_ARTIFACTS private R2. Account-level Logpush to diagnostic R2. |

## Secrets, vars, config, domains and routes

Each environment records REPO=github.com/aRustyDev/mapi, COMMIT as the full source SHA, BRANCH, MAPI_ENV and RELEASE_ID. CI verifies artifact digest and actual bindings. The full SHA is used in the Worker name. Add `-staging` or `-dev-<slot>` within the function field for isolated targets in a shared account. Set workers_dev and preview_urls false.

Private in every environment with zero domains and routes. Set operator audience, approval trust-root references, Workflow contract version, supported policy digests and scope bounds. No direct Flagship binding. Promotion and operator approvals use separate identities.

## Stateful release, rollback and cleanup

The private Admin assembly already stores the project registry in `PROJECT_REGISTRY` alongside `NEXTGEN_APPLICATION`. During the scoped #210 rehearsal, record both namespace IDs and existing class/migration tags, transfer or bind routing under hold, compare route and generation on both sides, and prove the prior writer is fenced before reopen. Verify the same invariants on reversal. [Current owner config](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/wrangler.split-staging.jsonc) · [Reversal #210](https://github.com/aRustyDev/MaPi/issues/210)

Preserve AUTHORITY_REGISTRY and CONTROL_JOBS identity, current holds, running Workflow IDs, step readers, trust roots and independently retained evidence. Reconcile ambiguous launches and per-scope effects before transferring or rolling back. A stopped instance can still have an applied owner step. Retire an old slot only after all instances have a terminal disposition, transfer is verified and no hold depends on its resources. [Shared release, rollback and slot cleanup procedure](../stateful-release.md#promotion-rollback-and-cleanup)

## Observability and operational qualification

Trace intent acceptance, Workflow launch, owner step receipt, independent fence, replay watermark and reopen. Healthy means reconciliation runs even with scopes held. Ready requires verified approvals, artifacts and fencing for that job. Use the [signal schema and diagnostic queries](../observability.md#sig-diagnostics). The [archive and missing-data alerts](../observability.md#sig-archive) also apply to this script.

| Owner | Alert and proposed threshold | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| Control on-call | Any missing required hold, stale writer accepted or contradictory evidence | Q1 `fence_violation` from independent registry/owner comparison | Keep scope held, reconcile control evidence and owner receipt, verify old-writer rejection | Attempt old writer, verify rejection, remove a synthetic segment and check the independent page. |
| Control on-call | Eligible step has no progress for >900 s outside scheduled sleep | Q3 `oldest_eligible_step_seconds` | Inspect last persisted step and instance, reconcile and resume original job | Pause a dependency past threshold, then recover and verify the same job ID advances. |

## Recovery, custody and data lifecycle

Control owns accepted job, lifecycle completion and independent hold evidence. Reconstruct the original intent, scope, approvals, step receipts and workflow identity after loss before resuming. Loss of the independent registry or accepted history keeps protected scopes closed even if a project backup is readable. [Acknowledgment barriers, custodians and retention](../stateful-release.md#acknowledgment-barriers) · [Restore age and held scopes](../stateful-release.md#maximum-restore-age-and-reopening)
