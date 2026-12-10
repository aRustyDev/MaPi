# Talos Recovery Worker specification

**Visibility** · Private. **Status** · Proposed production design. **Production name** · `mapi-talos-private-recovery-<full_commit_hash>`.

Recovery owns an independent per-project Control DO, encrypted authenticated R2 recovery chain, and snapshot and replacement Workflows. The protocol is a proposed implementation for W-007 and W-008. [Seal](../../../diagrams/talos-cloudflare/flow-analysis/flows/commit-and-reconcile.md) · [Recovery flow](../../../diagrams/talos-cloudflare/flow-analysis/flows/recovery-handoff.md)

[Seam inventory](../../../diagrams/talos-cloudflare/flow-analysis/index.md#svc-recovery) · [Architecture](../../../diagrams/talos-cloudflare/flow-analysis/deployment.html) · [Data and security](../../../diagrams/talos-cloudflare/flow-analysis/data-and-security.md)

## Worker flow

```mermaid
stateDiagram-v2
  [*] --> Held: new project or replacement
  Open --> Held: authorized operator hold
  Held --> Reserved: authorized bootstrap or same-operation resume
  Open --> Reserved: reserve next sequence and close admission
  Reserved --> Applied: local effect or cancellation tombstone
  Applied --> Sealed: matching redo and ordered head
  Sealed --> Open: activate current writer and release disposition
  Reserved --> Held: uncertain local outcome
  Applied --> Held: uncertain seal
  Sealed --> Held: uncertain activation
  Held --> Sealed: match operation and protected head
  Held --> Recovering: approved target and pinned checkpoint
  Recovering --> Held: missing continuity or target proof
  Recovering --> Verified: target attestation and mapping agree
  Verified --> Open: separately authorized reopen
```

## Service binding API and expected callers

```ts
type Progress = { op: Op; gate: 'held' | 'open'; head: string } & (
  | { phase: 'reserved' }
  | { phase: 'applied'; localProofDigest: string }
  | { phase: 'sealed'; deltaDigest: string }
  | { phase: 'activated' | 'cancelled' | 'rejected'; deltaDigest: string; receipt: Receipt }
)
type RecoveryAction = 'snapshot' | 'replace' | 'cutover' | 'rollback' | EpochAction
type Run = { operationId: string; projectId: string; action: RecoveryAction | 'hold'; workflowId?: string; holdGeneration?: number; phase: 'held' | 'running' | 'verified' | 'complete'; coveredSequence: number; proof?: Grant; receipt?: Receipt }
type Start = { projectId: string; operationId: string; targetId: string; approval: Grant; assignment: Grant } & (
  | { action: 'snapshot' | 'replace' | 'cutover' | 'rollback' }
  | { action: EpochAction; epoch: EpochChange; keyManifest: Grant }
)
interface RecoveryFence {
  check(call: Call, scope: Scope, validUntilMs: number): Promise<Reply<Scope>>
  reserve(call: Call, op: Op, writer: Grant): Promise<Reply<Progress>>
  seal(call: Call, op: Op, writer: Grant, localProof: Grant, delta: Uint8Array, digest: string): Promise<Reply<Progress>>
  activate(call: Call, op: Op, writer: Grant, localProof: Grant, sealedHead: string): Promise<Reply<Progress>>
  resolve(call: Call, op: Op, grant: Grant): Promise<Reply<Progress>>
}
interface TalosRecoveryOps {
  hold(call: Call, scope: Scope, operationId: string, approval: Grant): Promise<Reply<Run>>
  start(call: Call, input: Start): Promise<Reply<Run>>
  inspect(call: Call, projectId: string, operationId: string, grant: Grant): Promise<Reply<Run>>
  resume(call: Call, projectId: string, operationId: string, grant: Grant): Promise<Reply<Run>>
  reopen(call: Call, projectId: string, operationId: string, verifiedTarget: Grant, approval: Grant): Promise<Reply<Run>>
}
type RecoveryWorkflowV1 = { version: 1; env: Env; projectId: string; operationId: string; action: RecoveryAction }
interface MapiProjectHandoff {
  inspect(call: Call, projectId: string, grant: Grant): Promise<Reply<{ routeGeneration: number; ownerId: string; held: boolean }>>
  compareAndSet(call: Call, projectId: string, expectedRouteGeneration: number, target: Target, approval: Grant): Promise<Reply<{ routeGeneration: number; ownerId: string }>>
}
```

Authority alone binds `RecoveryFence`. `check` atomically compares owner ID, epoch, active sequence, admission state and trusted time with the supplied effective deadline. Return a positive result only for an exact, open match. A lifecycle seal records stable operation identity, applied digest, previous head and terminal outcome. `resolve` reads that exact operation even after later changes. Activated, rejected and cancelled require a signed receipt and delta digest. Sealed requires its digest and verified head. Applied carries the local proof digest. An epoch run cannot report complete until its receipt is stored. `gate` reports current admission independently. A missing record, held reservation or a larger sequence alone cannot prove a safe cancellation. See [reply-loss transitions](../recovery-protocol.md#settlement-and-reply-loss).

The protected operator binds `TalosRecoveryOps` under distinct action/target grants. `hold` atomically closes a current scope and records its operator operation ID and hold generation. A hold can close admission while an earlier reservation is being reconciled. Repeating it with the same arguments is idempotent. Reopening requires an approval bound to that exact hold generation and verified current or replacement target. Derive run identity from environment, project, action and operation ID. Same ID and same request returns the existing run, differing arguments conflict. `inspect` is read-only. `resume` re-enters a proven step with the same intent. `reopen` requires a fresh, separate release approval after target verification and a matching MaPi route generation. A scheduled snapshot has a dedicated snapshot-only grant. Its trigger can never authorize replacement or reopening. Store only the run identity, action, cursor and step disposition in Workflow state.

For F11 the protected MaPi project operator submits signed Registry assignment plus Security's signed manifest of purpose-specific key references. Verify both issuers against independent trust sets and store the approved references in Control. Recovery coordinates bootstrap/activate/retire on `PROJECT_RECOVERY`, calls Authority's `applyEpoch` with a method-bound grant, and records the exact sealed receipt. Existing project changes preserve the active owner. Bootstrap begins held and verifies mapping and genesis before initial admission. `PROJECT_SNAPSHOT` pins a source at a sealed head. During replacement `PROJECT_RECOVERY` sends verified bytes directly to the fenced candidate and checks its attestation before guarded routing and separate reopen. [Epoch ownership and custody](../recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) · [Common wire types](../service-contracts.md#common-wire-types)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | `TALOS_RECOVERY` to Authority `TalosRecoveryTarget` for bounded snapshot, fenced restore/attestation and approved epoch changes. `MAPI_PROJECT_HANDOFF` for private route-generation CAS and matching replay/readback. |
| Workflows | `PROJECT_SNAPSHOT` and `PROJECT_RECOVERY`, deterministic operation IDs and idempotent steps. |
| Queue | None. |
| Durable Objects | `RECOVERY_PROJECTS`, independent Control SQLite DO per project for owner, sequence, reservations, holds and checkpoint pointers. |
| Secrets Store | `RECOVERY_KEYS` for artifact encryption/authentication. Security retains needed versions. `CONTROL_SIGNER` signs method-scoped target grants and Control proofs. |
| R2 | `RECOVERY_R2`, private authenticated encrypted checkpoints, immutable redo and conditional ordered heads. |
| K2 Streams | None. |
| Basin Pipelines, Streams or Sinks | None. Logpush delivers diagnostics separately. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Worker KV | None. |
| Log archive | Account Logpush to R2. No Worker binding to the archive. |

## Environments, configuration and Flagship

| Environment | Worker name and exposure |
| --- | --- |
| Production | `mapi-talos-private-recovery-<full_commit_hash>`, private service or managed trigger, no HTTP domain or routes. |
| Preview Dev/Test | `mapi-talos-private-recovery-dev-<slot>-<full_commit_hash>`, synthetic isolated bindings and state, no HTTP domain or routes. |
| Staging | `mapi-talos-private-recovery-staging-<full_commit_hash>`, private bindings to approved synthetic resources, no HTTP domain or routes. |

Set `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV` and `RELEASE_ID` per environment. Pin approved Registry, operator, writer and key-custodian verification keys, permitted target identities, artifact codecs, part limits and Workflow versions. This Worker has no direct `FLAGS` binding. Follow the [environment and Flagship contract](../stateful-release.md#environments-and-release-record).

## Observability and operational qualification

Enable Workers Logs, Traces, Issues, version metadata and Logpush to private R2 on every deployment. Apply the [sampling, redaction, TEL-1 heartbeat and TEL-2 archive criteria](../stateful-release.md#telemetry-and-alert-evaluation), including their owners and staging tests.

Trace reserve, local proof, seal, activation and each Workflow step using opaque operation correlation. Log bounded state and reason, never artifacts or secret material. Measure reservation and seal latency, oldest held project, Workflow progress, checkpoint age and restore verification. Healthy means the control probe and workflow heartbeat advance. Ready requires independent control, verified head and required key custody; held projects can remain healthy while rejecting access.

| Alert and paging role | Fire condition and diagnostic | Action, staging test and clear |
| --- | --- | --- |
| REC-1 · Recovery and Security on-call | Any positive `integrity_violation` count from comparing authenticated Control and R2 heads, independent acknowledgment evidence or admitted writer proofs. Compare named operation/epoch, predecessor and digest in protected storage. A correctly refused stale writer is a rejection outcome. | Fence the project and preserve records. In Stage, present a conflicting synthetic head or evidence of two admitted writers and verify no reopen. Clear after exact continuity and one writer are independently proved, three clean checks and a recorded security disposition. |
| REC-2 · Recovery on-call | `gauge(max_overdue_progress_s) > 900`. Compute once/minute from actionable held reservations or Workflow steps past their recorded next eligible wake, using time since last proved progress or scheduled wake, whichever is later. Zero when none eligible. Group by phase and release. | Resume the original operation or restore its dependency. In Stage, drop a seal reply across the threshold, plus a sleeping healthy run as a control. Clear after the exact operation advances and three fresh samples meet the bound. |

## Stateful release and rollback

Before moving Control, the release owner establishes and verifies the independent MaPi hold across every writer and autonomous trigger in the movement unit. Pin Control and head digests externally, drain or continue runs under exact step IDs, then verify old-grant refusal and mapping before authorizing reopening. [Shared cutover and rollback](../stateful-release.md#cutover-and-rollback)

## Stage, Test and Dev cleanup

Stop slot-specific scheduled starts. Account for every reservation, sleeping run and snapshot pin. Retain required base, redo, key versions and drill receipts until all references clear. [Slot cleanup and evidence](../stateful-release.md#stage-test-and-dev-cleanup)

## Recovery, custody and data lifecycle

Control operation history, the independent R2 head, immutable redo, verified manifests and custody keys protect against loss of one project primary.

<a id="acknowledgment-custody-and-retention"></a>
## Acknowledgment, custody and retention matrix

The [shared matrix](../recovery-protocol.md#acknowledgment-custody-and-retention) defines writers, readers, custodians, replay, retention and recovery objectives by acknowledgment. Its proposed 30-day restore window and 45-day minimum require policy approval and W-007 evidence. Missing continuous evidence keeps the affected scope held.
