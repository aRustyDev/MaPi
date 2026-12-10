# Talos Authority Worker specification

**Visibility** · Private. **Status** · Proposed production design. **Production name** · `mapi-talos-private-authority-<full_commit_hash>`.

Authority owns one SQLite Durable Object per active project and serves private verification and management faces. Current candidate code combines machine methods. The separate named entrypoints and independent recovery seal are proposed. [Verification](../../../diagrams/talos-cloudflare/flow-analysis/flows/credential-verification.md) · [Lifecycle seal](../../../diagrams/talos-cloudflare/flow-analysis/flows/commit-and-reconcile.md)

[Seam inventory](../../../diagrams/talos-cloudflare/flow-analysis/index.md#svc-authority) · [Architecture](../../../diagrams/talos-cloudflare/flow-analysis/deployment.html) · [Data and security](../../../diagrams/talos-cloudflare/flow-analysis/data-and-security.md)

## Worker flow

```mermaid
flowchart TD
  A["Private named entrypoint"] --> B{"Authorized caller and action"}
  B -->|machine verify or final gate| C["Read live key, policy, expiry and owner"]
  C --> D["Recovery compares exact open owner, sequence and deadline"]
  D --> E["Recheck time and return bounded decision"]
  B -->|inventory| M["Read scoped projection and check current fence"]
  B -->|prepared command or epoch change| F["Validate grant and reserve closed writer"]
  F --> G["Commit effect or disposition, journal, audit and pending redo"]
  G --> H["Seal exact delta and activate sequence"]
  H -->|proved| I["Release one outcome and eligible audit outbox"]
  H -->|uncertain| J["Stay held and reconcile the same operation"]
  B -->|snapshot or fenced restore| K["Pin image, transfer bounded parts and attest candidate"]
  B -->|audit operator| O["Compare retained outbox and record scoped sink proof or requeue"]
  L["Project DO alarm"] --> N["Drain activated audit outbox"]
```

## Service binding API and expected callers

```ts
type Gate = Scope & { keyId: string; keyVersion: string; validUntilMs: number; requestId: string }
type Eligibility = { decision: 'allow'; gate: Gate; actorId: string; scopes: string[] } | { decision: 'deny' | 'unavailable' }
type GateResult = { decision: 'allow'; gate: Gate } | { decision: 'deny' | 'unavailable' }
type AuditExpectation = { projectRef: string; eventId: string; digest: string; sequence: number }
interface TalosVerify {
  verifyMachine(call: Call, projectId: string, credential: string, observedIp?: string): Promise<Eligibility>
}
interface TalosMachineGate {
  checkMachineGeneration(call: Call, gate: Gate): Promise<GateResult>
}
interface TalosManagement {
  execute(call: Call, intent: Prepared, request: Uint8Array): Promise<Reply<Outcome>>
  resolve(call: Call, intent: Prepared): Promise<Reply<Receipt>>
  cancel(call: Call, intent: Prepared): Promise<Reply<Receipt>>
  inventory(call: Call, readGrant: Grant, query: Uint8Array): Promise<Reply<Uint8Array>>
}
interface TalosRecoveryTarget {
  pinSnapshot(call: Call, source: Target): Promise<Reply<{ pin: Target; schema: number }>>
  releasePin(call: Call, pin: Target, disposition: Grant): Promise<Reply<'released'>>
  exportChunk(call: Call, pin: Target, index: number): Promise<Reply<Part>>
  restore(call: Call, target: Target, kind: 'snapshot' | 'redo', part: Part): Promise<Reply<{ nextIndex: number; appliedThrough: number }>>
  attest(call: Call, target: Target): Promise<Reply<Grant>>
  applyEpoch(call: Call, target: Target, change: EpochChange): Promise<Reply<Receipt>>
}
interface TalosAuditMaintenance {
  expected(call: Call, grant: Grant, cursor?: string): Promise<Reply<{ rows: AuditExpectation[]; next?: string }>>
  reconcile(call: Call, grant: Grant, row: AuditExpectation, result: 'missing' | 'matched', sinkProof?: Grant): Promise<Reply<'requeued' | 'confirmed'>>
}
```

Bind Edge only to `TalosVerify`, the MaPi resource owner only to `TalosMachineGate`, Admin to `TalosManagement`, and Recovery to `TalosRecoveryTarget`. Only the separately authorized audit operator can use `TalosAuditMaintenance`. Check grants per method and current environment/project/owner at the receiving DO. The management path verifies MaPi Owner’s prepared nonce or read grant against pinned public keys. It rechecks projection scope and the live fence for an inventory response. A lost mutation reply yields metadata-only resolution. `cancel` needs a fresh cancel-specific owner grant and a sealed nonce tombstone before confirming no late apply. [Shared types](../service-contracts.md#common-wire-types) · [Storage and reply-loss rules](../recovery-protocol.md#settlement-and-reply-loss)

### Eligibility at dispatch

Edge derives project and observed client IP from trusted ingress. Drop client-supplied forwarding claims. When a network restriction needs evidence and no trusted signal is available, return unavailable. Mismatch with a known restriction or terminal/expired key denies. The gate binds request ID, key ID/version and active owner instance/epoch/sequence. Set `validUntilMs` to the earliest of key expiry (if any), trusted request deadline and bounded decision lifetime. Each call reads live key status. Before returning a positive decision, Recovery atomically compares that exact scope to its open Control head and checks its own clock. Authority checks time again after the await. Delay, mismatch or unavailable Control cannot produce a positive result.

At the resource owner, the successful final Control comparison orders admission against a concurrent reserve/revoke. After the gate returns, synchronously recheck trusted time, request identity, local route/generation and fence immediately before handler start. If there is another await, repeat the final gate. Work already admitted may finish after a later revoke. The F07 staging probe exercises expiry during the remote call and distinguishes a request held before the gate from one already admitted. Production machine verification and the final gate perform zero durable usage writes. Direct verify and its opt-in last-used producer/flush remain private compatibility fixtures in an isolated deployment. [F06](../../../diagrams/talos-cloudflare/flow-analysis/flows/credential-verification.md) · [F07](../../../diagrams/talos-cloudflare/flow-analysis/flows/machine-admission.md)

### Recovery and epoch target

Only accept the source pin or designated isolated target named in a live, method-specific Recovery grant. A snapshot part is read from the pinned sealed sequence. A restore commits each verified part with its cursor. `attest` binds the candidate identity, grant, schema, highest restored sequence, state digest and receipt checks. For F11 only Recovery can present the separate epoch approval. Authority checks readable purpose-specific references, commits the change through F09 and returns a sealed receipt. Bootstrap begins closed. Retirement requires dependency clearance from Authority and Recovery. [F11 ownership](../recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership)

<a id="audit-event-v1"></a>
### AuditEventV1

```ts
type AuditEventV1 = { version: 1; eventId: string; projectRef: string; operation: 'issue' | 'rotate' | 'revoke'; sequence: number; occurredAt: string }
```

For an export-enabled scope, save the redacted payload and stable event ID with the local audit and pending redo. Use RFC 8785 canonical UTF-8 JSON without newline and SHA-256, unpadded base64url. IDs are opaque safe path segments of 1–128 ASCII letters, digits, hyphen or underscore. Sequence is a positive safe integer and time is UTC ISO 8601 with milliseconds and `Z`. Reject extra fields and noncanonical values. Reuse identical bytes and identity on every replay. F11 key changes have sealed local audit and recovery receipts. The optional v1 export covers the three declared operations.

A canonical v1 fixture in the test environment writes `v1/test/p1/e1.json`. Its exact UTF-8 content is the single line below without a trailing newline. Its SHA-256 digest in base64url is `9qmmxRKw5lPUA_nhh-7uZmboMXdq9TDB2ae6s_NwsFc`.

```json
{"eventId":"e1","occurredAt":"2026-12-08T12:00:00.000Z","operation":"revoke","projectRef":"p1","sequence":7,"version":1}
```

The alarm marks broker acceptance only after a confirmed send. `expected` uses project-scoped keyset pages in sequence/event-ID order up to the scan's captured high-water sequence. Start a new scan when that boundary is reached. It returns all activated, unconfirmed events in the scoped range, including records old enough to have expired from the broker. `reconcile` requeues original bytes or verifies an audit operator's signed observation bound to object key, environment, project, digest and event ID before persisting sink confirmation. Equal repeats are idempotent. Confirmation plus retention clearance permits pruning. Recovery can reconstruct the original payload from sealed data following primary loss. [Consumer and audit operator](jobs.md#service-binding-api-and-expected-callers)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | `RECOVERY_FENCE` to Recovery for reserve, seal and current-owner gate. |
| Workflows | None triggered. Recovery invokes the recovery-target entrypoint. |
| Queue | `AUDIT_EXPORT` producer for settled redacted events; no consumer. |
| Durable Objects | `TALOS_PROJECTS`, one SQLite project authority, with one alarm for bounded production outbox work. |
| Secrets Store | `KEY_EPOCHS` represents scoped project signing and cursor key access. Bind only approved project/purpose/version references for this cohort. `WRITER_SIGNER` identifies the admitted Authority release and signs the local application proof. Control signs the terminal receipt that MaPi Owner verifies. |
| K2 Streams | None. |
| Basin Pipelines, Streams or Sinks | None. Logpush delivers diagnostics separately. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Worker KV | None. |
| Log archive | Account Logpush to R2. No Worker binding to the archive. |

## Environments, configuration and Flagship

| Environment | Worker name and exposure |
| --- | --- |
| Production | `mapi-talos-private-authority-<full_commit_hash>`, private service or managed trigger, no HTTP domain or routes. |
| Preview Dev/Test | `mapi-talos-private-authority-dev-<slot>-<full_commit_hash>`, synthetic isolated bindings and state, no HTTP domain or routes. |
| Staging | `mapi-talos-private-authority-staging-<full_commit_hash>`, private bindings to approved synthetic resources, no HTTP domain or routes. |

Set `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV` and `RELEASE_ID` per environment. Pin Wasm digest, schema, owner and audit-operator trust roots, recovery verification keys, permitted signing/cursor epochs, limits and effective gate deadline. This Worker has no direct `FLAGS` binding. Follow the [environment and Flagship contract](../stateful-release.md#environments-and-release-record).

## Observability and operational qualification

Enable Workers Logs, Traces, Issues, version metadata and Logpush to private R2 on every deployment. Apply the [sampling, redaction, TEL-1 heartbeat and TEL-2 archive criteria](../stateful-release.md#telemetry-and-alert-evaluation), including their owners and staging tests.

Trace verifier, final gate, DO transaction, recovery seal and alarm. Log only bounded lifecycle phase and reason. Measure CPU, initialization, DO latency, verification outcomes, oldest unresolved write and alarm/outbox age. Healthy means schema and runtime respond. Ready requires current Control epoch, compatible schema, key material and an open project fence.

| Alert and paging role | Fire condition and diagnostic | Action, staging test and clear |
| --- | --- | --- |
| AUTH-1 · Authority and Security on-call | Fire on any `gate_violation` or accepted stale writer. A private two-key canary compares an independently observed revoke receipt to a **subsequent** same-key final check or resource dispatch. Correlate original protected request/epoch and sequence. Count an allow for a check ordered after the acknowledged revoke, including a request that began earlier and waited before its gate. Exclude completions admitted before the seal. | Close scoped admission and compare Control, key version and dispatch proof. In Stage, exercise a held check, a previously admitted completion and expiry during the remote check. Feed an inconsistent synthetic observation to fire. Clear only after reconciliation, three clean probe pairs and security disposition. |
| AUTH-2 · Authority on-call | `N(verify,all,5m) >= 100` and `N(verify,unavailable,5m) / N(verify,all,5m) > 0.01`, or `fail3` on verifier readiness. Break down dependency, Wasm startup, DO and fence latency. | Restore the unavailable dependency while failing closed. In Stage, interrupt key custody and Control separately and confirm zero handler starts. Restore both. Clear on `pass3` and two successive 5-minute windows below threshold or below volume. |

## Stateful release and rollback

Hold the affected project or every writer in the transferred namespace. Drain alarms, reconcile prepared and epoch operations, seal the tail and record highest acknowledged sequence. Require proof that predecessor code reads later sealed changes and rejects its former writer grant. [Shared cutover and rollback](../stateful-release.md#cutover-and-rollback)

## Stage, Test and Dev cleanup

Drain scoped alarms, reconcile any unconfirmed audit rows and issued-key dispositions. Retire fixture key references only after the custody inventory clears. Verify adjacent projects still admit their own writer. [Slot cleanup and evidence](../stateful-release.md#stage-test-and-dev-cleanup)

## Recovery, custody and data lifecycle

One project DO owns local lifecycle, audit and pending redo. Independent recovery artifacts, epoch changes, cancellation and export confirmation obey the [custody and retention matrix](../recovery-protocol.md#acknowledgment-custody-and-retention).
