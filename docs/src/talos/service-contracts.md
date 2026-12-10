# Talos service, event, and compatibility contracts

Proposed v1 for the four private Talos Workers. The Worker specs own their named methods. This chapter defines the values and failure semantics their callers share. The protected MaPi operator intake, public machine Edge, resource owner, policy evaluator and offline key custodian each have a distinct grant. Provision a binding per named entrypoint and environment. [Binding inventory](../../diagrams/talos-cloudflare/flow-analysis/index.md#binding-and-interaction-inventory)

## Common wire types

```ts
type Env = 'prod' | 'staging' | 'dev' | 'test'
type Call = { version: 1; env: Env; requestId: string; deadlineMs: number }
type Scope = { projectId: string; ownerId: string; ownerEpoch: string; sequence: number }
type Op = Scope & { operationId: string; argsDigest: string; previousHead: string }
type Failure = 'invalid' | 'denied' | 'absent' | 'conflict' | 'held' | 'unavailable'
type Reply<T> = { ok: true; value: T } | { ok: false; reason: Failure }
type Grant = { keyId: string; claims: string; signature: string }
type Command = 'issue' | 'rotate' | 'revoke' | 'rotationReceipt'
type InventoryAction = 'list' | 'detail'
type OperatorContext = { origin: string; method: string; path: string; session: string; csrf?: string }
type Intake = { context: OperatorContext; requestedProject: string; action: Command | InventoryAction; body: Uint8Array }
type Prepared = { nonce: string; grant: Grant }
type Receipt = { nonce: string; disposition: 'committed' | 'rejected' | 'cancelled'; status: number; resultDigest: string; proof: Grant }
type Outcome = { receipt: Receipt; body?: Uint8Array; location?: string }
type Target = { opId: string; projectId: string; candidateId: string; epoch: string; sequence: number; grant: Grant }
type Part = { index: number; digest: string; bytes: Uint8Array; last: boolean }
type EpochAction = 'bootstrap' | 'activateEpoch' | 'retireEpoch'
type EpochChange = { action: EpochAction; projectId: string; operationId: string; expectedEpoch: string; keyManifestRef: string; approval: Grant }
```

All times are UTC Unix milliseconds. Reject unsafe integer sequences, unknown versions and out-of-range lengths before effects. The deployment manifest pins a maximum deadline, request size, page size, snapshot chunk size and supported schema versions for each entrypoint. Both ends enforce the smaller limit. A reader fails closed on unknown required fields or enum values. Only explicitly optional additions with established defaults are compatible. Reject incompatible envelopes before side effects. A transport exception after dispatch gives the caller an unknown outcome. Resolve the original operation before retrying a mutation. A timeout on a read requires fresh authorization and scope checks.

A grant signs canonical, versioned claims using the issuing role's environment-specific signing key. Use UTF-8 RFC 8785 canonical JSON, SHA-256 digests and Ed25519 signatures over the canonical claims bytes. Encode claims bytes, signature and digest as unpadded base64url. Verify the signature on the decoded claims bytes and reject noncanonical encoding. Control/epoch receipts use the control operation ID as the nonce. The private MVP same-primary proof binds the project, originating nonce, argument and result digests, status, local writer generation and disposition under Authority’s pinned trust profile. For a Production Control-sealed terminal receipt, the proof also binds the sealed sequence under the Control issuer profile. The release record pins the accepted proof profile. Resolve key IDs only in the receiving role's pinned issuer trust set. Claims bind issuer, audience and method, environment, project, initiating principal or service, target, operation/nonce, normalized argument digest, route or writer generation and expiration. Compare each to the trusted request and current state. Scope comparison alone cannot authenticate the caller. Read grants also bind action, allowed projection and filters. Writer grants bind the release and owner instance. Reconciliation uses a fresh, restricted grant referencing the original nonce and digest after the initial execution grant expires. Retain old verification keys for historical receipts. A receipt permits disposition lookup only. Keep presented credentials, fresh secrets, session and CSRF in request memory only. A designated protected record may retain a scoped approval, commitment or receipt for its documented lifetime. Verify a historical receipt against the key and custody policy valid at commitment. Executing a new action always requires a currently valid grant. Telemetry gets an independent opaque correlation ID. [MVP settlement profile](../../../.agents/plans/talos/phase/02-mvp/workers/admin.md#callers-bindings-and-state) · [Production settlement](recovery-protocol.md#settlement-and-reply-loss) · [RFC 8785 canonical JSON](https://www.rfc-editor.org/rfc/rfc8785)

## Collaborator contracts

| Caller and receiver | Contract and uncertain outcome |
| --- | --- |
| Protected intake → Admin → MaPi Owner | Intake forwards the canonical method, path, observed origin, ephemeral session and CSRF in `Intake`. Owner resolves route, project, principal, session expiry and CSRF, evaluates its projection with Keto, then rechecks grant digest and route generation before persisting a prepared intent or returning a scoped read grant. Only the private owner channel receives session and CSRF. See the [Admin methods](workers/admin.md#service-binding-api-and-expected-callers). |
| Owner or Edge → Keto | Bind policy request and response to the same project, principal, action, resource, policy revision and projection digest. Denial starts no handler. Mismatch, timeout or unreadable revision returns unavailable. Owner revalidates its own projection after the await. |
| MaPi Edge → Authority → MaPi resource owner | Edge supplies trusted route and observed network signal and intersects returned Talos scopes with the scoped Keto result. The resource owner checks current route, generation and policy before dispatch. Its final remote call uses the Authority key gate. Only a current positive result before the effective deadline can admit work. See [Authority](workers/authority.md#eligibility-at-dispatch). |
| Authority ↔ Recovery | Both sides match owner, operation, argument digest, prior head and sequence. The per-operation result survives later operations. A held or indeterminate write produces unavailable at intake. [Recovery protocol](recovery-protocol.md) |
| Authority → Queue → Jobs | Authority owns the v1 envelope. Jobs validates and settles each delivery independently. A separate audit operator compares the activated outbox with sink objects and requests replay under a scoped grant. [Producer](workers/authority.md#audit-event-v1) · [Consumer and reconciliation](workers/jobs.md#service-binding-api-and-expected-callers) |

The issue request ID indexes one project-local record and binds its initiating principal and normalized issue arguments. The owner generates an independent nonce for each admitted Admin intent and persists it before dispatch. The scoped rotation receipt lookup uses the original principal and predecessor key ID. A caller can reauthorize a lookup after losing a response without learning the successor secret. An unrecognized or foreign receipt yields scoped absence. [Pinned wire requirements](../../../.agents/plans/talos/docs/source-spec.md)

## Contract acceptance by flow

| Flow | Producer → consumer | Fixture and required outcome |
| --- | --- | --- |
| F01 admission | Admin → MaPi Owner → Authority | Change the grant or route while Keto evaluates. Owner refuses the changed projection. Drop a committed reply and settle the same nonce once. |
| F02 issue | Admin → Authority → Recovery | One fresh 201 with Location and a one-time secret. Same requester and digest get the same ID and Location with metadata only. Changed requester or digest conflicts without disclosure. |
| F03 rotation and receipt | Admin → Authority | Race two rotations. Observe one successor, immediate predecessor denial and an initiating-principal-only receipt through the prepared branch. |
| F04 revoke | Admin → Authority → Recovery | Confirm 204 after activation. A fresh repeated revoke gets the pinned conflict. Same-nonce resolution returns its original disposition. |
| F05 inventory | Owner → Admin → Authority | Walk descending key IDs, including unused keys. Reject status without actor, changed cursor filters or project, and a stale fence before returning the page. |
| F06 verification | Edge → Authority | Malformed proof denies, dependency loss returns unavailable, and a restricted key needs a trusted network signal. Direct verification is a separate private compatibility fixture. |
| F07 admission | Edge → Keto → MaPi Owner → Authority | Hold before the final gate, revoke, then release. Zero handler starts. Let a separate already-admitted request finish. Expiry during the gate also prevents dispatch. |
| F08 usage and expiry | Compatibility direct verifier → project alarm | Only opt-in direct verification creates usage observations. Stale alarm work after a version change cannot modify eligibility. Production machine and final-gate probes leave usage unchanged. |
| F09 settlement | Authority ↔ Recovery | Drop each reserve, seal and activation reply in turn. Resolve the same operation and prove one outcome and ordered head. |
| F10 export | Authority → Jobs → audit R2 | Deliver a mixed batch, duplicate and reordered events, a mismatched digest and a lost sink reply. Reconcile a missing object after broker expiry. |
| F11 project and epochs | Protected MaPi operator and key custodian → Recovery → Authority | Bootstrap from a held genesis, activate a new key, verify retained credentials, reject premature retirement and restore with retained key versions. |
| F12 snapshot | Recovery → Authority → Recovery R2 | Interrupt a chunk, retry its index, verify manifest completeness and publish once at the pinned sequence. |
| F13 handoff | Recovery → isolated Authority → MaPi Owner | Restore after a later revoke and rotation. Prove single-writer activation and deny stale writers in both directions, including rollback after a new acknowledgment. |
| F14 controls | Protected operators or isolated test harness → named control | Expired, foreign or wrong-purpose approval cannot reconcile or reopen. Qualification-only evidence and grant entrypoints are absent in production. |

## Mixed-version deployment

| Surface | Reader must accept before switching writer | Retirement evidence |
| --- | --- | --- |
| Synchronous RPC and Admin wire | Exercise old caller/new receiver and new caller/old receiver using the applicable fixtures above. Select a common version explicitly per binding composition. | All live and fallback callers accept the replacement. Preserve the pinned CLI/SDK wire behavior. |
| Audit Queue, DLQ and sink | Pin producer codec, event identity and digest algorithm. Test the oldest retained event against both candidate and rollback consumers. | Drain or migrate every eligible retained message and preserve replay support for outbox and sink objects. |
| SQLite, snapshots and redo | Add readers first. Restore the oldest supported checkpoint and its mixed-version tail on the candidate. Reverse only if the predecessor can read every acknowledgment since cutover. | Verified inventory of schemas, epochs, checkpoint and rollback references permits retirement. |
| Workflows and receipts | Persist step keys, input schema, action and run ID. Replay a suspended instance and a lost response on its compatible version. | Every old instance has completed or has a tested, same-operation continuation. |

The release record pins reader/writer ranges and fixture results per binding. Unproven combinations stay out of Flagship selection. [Release gates](stateful-release.md#qualification-gates)
