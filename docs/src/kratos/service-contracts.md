# Kratos service and event contracts

Proposed v1 contracts for the Worker specifications and binding IDs B01–B29. The MaPi private candidate and stock Kratos remain the behavior oracle for the admitted browser profile. Signatures are design sketches. Verify RPC serialization and binding availability against the deployed compatibility date before implementing them. [Seam inventory](../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Pinned browser behavior](../../diagrams/kratos-cloudflare/flow-analysis/step-data.md#f03)

## Shared envelope and results

~~~ts
type ScopeV1 = {
  environment: string; orgId: string; projectId: string; origin: string
  networkId: string; databaseId: string; schemaId: string
  schemaVersion: number; generation: number
}
type CallV1 = { version: 1; requestId: string; deadlineMs: number }
type CommandV1<T> = CallV1 & {
  scope: ScopeV1; operationId: string; expectedGeneration: number
  authorizationRef: string; args: T
}
type FailureV1 = "invalid" | "unauthorized" | "not_found" | "conflict"
  | "held" | "unavailable" | "unsupported"
type ReplyV1<T> = { ok: true; value: T } | { ok: false; reason: FailureV1 }
type ReceiptV1 = {
  version: 1
  operationId: string; generation: number
  state: "pending" | "applied" | "rejected" | "held"
  receiptRef?: string
}
type SessionRefV1 = { sessionId: string; identityId: string; handleRef: string }
type LiveStatusV1 = { status: "active" | "inactive" | "unavailable" }
type JobRefV1 = { version: 1; jobId: string }
type LeaseV1 = { scope: ScopeV1; job: JobRefV1; generation: number; leaseId: string; expiresAtMs: number }
~~~

These fields are minimum contract requirements, rather than a claim about the current exported types. Bind exact purpose-specific entrypoints and verify the caller, operation and scope at the receiver. Scope derives from a verified original host, registry and active database binding. Compare a browser-supplied project identifier with the resolved project. The internal deadline is absolute Unix milliseconds and covers the complete operation. Reject an already-expired deadline before dispatch. A remote timeout after dispatch yields an unknown outcome, even if the caller is cancelled. Resolve it by the original scoped operation ID and committed receipt. Never retry with modified arguments.

Admission validates environment, org, project, network/database, schema version and authority generation. Browser routes also verify origin and browser proof. The receiving owner derives the permitted identifier and checks identity ownership. Operator authorization resolves an authenticated actor and approved action for the exact scope. An authorization reference alone grants no authority. Issuer and grant identifiers are required only for the Hydra interaction.

Receipt identifiers and request IDs are opaque and access-controlled. Do not put password, CSRF proof, recovery codes, session cookies, email content or raw identities in correlation IDs, Queue or Workflow payloads. All callers and receivers retain the prior version until in-flight requests, browser flows, retry, Queue, Workflow and rollback windows have ended.

## Binding and caller contracts

Architecture decisions · [Public ingress](../../../.agents/plans/kratos/adrs/0001-public-edge-and-private-bindings.md) · [Browser and session state](../../../.agents/plans/kratos/adrs/0004-browser-handoff-and-session-state.md) · [Revocation and reconciliation](../../../.agents/plans/kratos/adrs/0005-session-revocation-and-control-workflows.md) · [Independent journal](../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md) · [Versioned contracts and state continuity](../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md)

| Binding | Caller → owner | Input, result and failure |
| --- | --- | --- |
| B01–B03 | Browser → Edge (B01), Edge and Browser & Session → Control Resolve (B02), Edge → Browser & Session (B03) | Edge accepts only the reviewed method/path profile. Control returns a current scoped route or unavailable. Browser receives the original verified request and route scope. Revalidate origin and scope before dispatch and release. |
| B04–B05 | Browser & Session → Browser / Session DO | Project-keyed flow alias, nonce, expiry, phase and protected jar in Browser DO. Session DO owns continuation and handle digests, identity epoch, closure and cleanup intent. Transactions are local to one object. A partial two-object exchange never releases an unverified handle. |
| B06–B08 | Hydra / Control / Browser & Session → Session and Engine | B06 carries trusted scope and exact session, identity and opaque handle reference. Return active, inactive or unavailable. B07 exposes separately scoped close, status, rotate, identity inventory, pending cleanup scan, exact intent read and receipt settlement. B08 exposes browser execution and owner lookup. Identity lookup returns a scoped ID or null and receives no password. Validate current authority and local release fence immediately before release. |
| B09–B10 | Engine → Verifier → Container DO | Compare takes bounded password and encoded hash in memory and returns match, mismatch or unavailable. Generate returns an encoded hash to Engine. Preserve encoded hash parameters. No password or hash enters Queue, Workflow, logs or metrics. |
| B11–B12 | Engine → PostgreSQL; Control / recovery → Engine | Use cache-disabled Hyperdrive, verified TLS and role-specific credentials. Operator provides a scoped actor, request key and operation digest. On B12 the recovery Workflow sends Engine a `ReplayCommandV1` for a held operation. Engine returns a `ReceiptV1` or typed failure. Readback resolves ambiguous commit. |
| B13–B17 | Courier → Engine, Sweep DO, Queue, DLQ and provider | Queue carries only JobRefV1. Lane comes from trusted consumer configuration. Scan reads eligible IDs within a trusted scope. Claim distinguishes a live lease, a busy job and a confirmed durable disposition. Only a lease holder may begin a dispatch or reconcile an existing dispatch. ReadPayload and settle validate that lease, scope, generation and expiry. A stale lease cannot settle. Broker ack follows a durable terminal, parked or verified no-op disposition. Private MVP consumers query the original dispatch reference or park the job. An uncertain outcome never authorizes a second provider submission. |
| B18–B22 | Operator and Control → owner, Workflow, Hydra and recovery provider | Verify actor, action, scope, generation and independent decision where required. Persist an operation before starting the Workflow. Stable Workflow instance IDs identify the same operation. Hydra cleanup uses exact issuer/client/grant and operation ID. Confirm owner readback. |
| B23–B24 | Browser & Session → optional Reader → PostgreSQL | Reader accepts the pinned profile and a tuple containing session ID, identity ID and verified cookie digest. Return active with expiry, unauthenticated, explicitly unsupported fallback, or unavailable. Fallback applies only to explicitly unsupported proofs. A denied or unavailable proof never authorizes. Cookie verification uses the separately scoped capability in the current prototype. |
| B29 | Browser & Session → cookie digest verifier | Verify the stock cookie under an explicitly scoped capability and return a verified digest or typed denial. Browser & Session supplies the digest to Reader over B23. The B29 input stays in request memory. Bind the expected key ring and cookie profile for that lane. Deny an invalid cookie and fail closed on verifier unavailability. |
| B25–B28 | Engine → Journal append/admission/replay; Control → Journal DO | Append carries lane, expected generation, contiguous sequence, operation ID, ciphertext, key version and authenticated digest. Same ID and digest returns the same receipt. A conflicting digest or unverified authority holds the lane. A later sequence waits for the earlier durable outbox record, and an unresolvable gap holds the lane. The recovery Workflow invokes Engine maintenance through B12. Only the authorized restoring Engine reads B27 replay, scoped to an approved checkpoint and sealed high-water mark. Journal storage is in an independently recoverable namespace. |

The interfaces in each Worker spec describe method names. This table owns shared scope, authority and failure behavior. Add any method referenced by a caller to the owning Worker spec and its compatibility fixtures before implementation.

## Browser and session wire behavior

The first candidate is password browser login. Preserve the reviewed flow alias, browser nonce, CSRF, upstream cookie jar and fixed completion path. Start and resume require an active scope and an exact permitted origin. A foreign flow, missing CSRF, unsafe return target or unapproved native/admin route must not issue a session. Unknown route or slash variant returns 404. Wrong method on an allowlisted route returns 405 when reachable. Unsafe or foreign scope is denied. Use the pinned adapter for the precise status, response and cookie semantics.

Owner lookup and identity-epoch admission precede the credential submit. Ordinary wrong-password rejection can return a flow to ready. An uncertain submission remains closed and needs current-state reconciliation or a new flow. A confirmed stock session is not yet an application handle. Read live WhoAmI, compare scoped identity and admission epoch, then create a one-use continuation. Exchange requires the correct browser nonce and current project. Recheck session and fence before releasing a protected result. Missing or expired state denies. An unavailable authority returns a closed, retryable failure. Self-session inventory excludes the current session before pagination and rechecks each returned candidate.

### Logout and revocation receipts

| Entry point | Required success evidence | Pending or unavailable outcome |
| --- | --- | --- |
| MaPi application logout | The Session DO commits the local close fence and exact cleanup intent, with the upstream result or explicit pending state recorded. | Local access stays denied. The route reports only its documented local result and retains the close ID for reconciliation. Upstream revocation requires its own receipt. |
| Direct Kratos revoke | The current primary commits the scoped revoke. The journaled profile also requires its independent append receipt. | An uncertain commit or append is reconciled by the original operation ID. Local fence and linked grant cleanup have separate settlement evidence. |
| Hydra managed logout | The issuer confirms durable close of the applicable exact grants before credential-dependent session deletion and acknowledgment. | Unknown grant mapping, missing mandatory close receipt or unavailable required authority prevents confirmed managed logout. Preserve applicable local denial and reconcile the original operation. |

The composed Stage candidate must record which route and response maps to each row. Hydra retains token custody and its final issuer-local release fence. An active B06 response only establishes the observation reached by that call. Stage 0009 must qualify the proposed order across a later out-of-band revoke and the issuer's final decision. [Kratos session decisions](../../../.agents/plans/kratos/adrs/0005-session-revocation-and-control-workflows.md) · [Cross-owner release ordering](../../../.agents/plans/kratos/adrs/0015-cross-owner-token-release-order.md) · [Hydra managed logout](https://github.com/aRustyDev/MaPi/blob/codex/hydra-microservice-design/docs/src/adrs/hydra/0004-refresh-rotation-and-revocation.md#decision-outcome)

## Async and compatibility fixtures

For each enabled interface, exercise a prior caller with the candidate receiver and a candidate caller with the rollback receiver using the shared wire format. An unknown RPC version returns unavailable before dispatch. Only an explicit unsupported-proof result on a recognized B23 version permits per-call stock fallback. For an undecodable B15 event, retain it in restricted quarantine or retry/DLQ handling before broker disposal. Engine’s canonical job still needs its own disposition. [Rollout and rollback protocol](../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#rollout-and-rollback-protocol)

For B07 cleanup, Control’s scheduled sweep enumerates registered project lanes through B19, including draining lanes with unresolved intents. It pages the project Session DO through Browser & Session. Before advancing its durable scan cursor, Control records an idempotent intent for each returned close ID and starts or resumes B20 by the same scoped operation. Restart and wrapping pagination revisit pending rows. A Workflow step uses B07 to read the exact intent and reconcile B12 canonical revoke and B21 verified grant cleanup as needed. Persist only an opaque progress or receipt reference in step history. Read linked targets in bounded pages at one mapping revision. Use a stable settlement operation ID for each close/target pair. Session DO verifies the primary receipt and each exact grant receipt against the current mapping revision. It settles only after all verified targets are accounted for, including a verified empty set. An unknown or changed mapping remains pending. The local denial survives settlement, repeated starts and lost replies.

For Queue delivery, preserve canonical job eligibility and lease as the source of truth. Publication is retried after a lost cursor update. Before provider egress, Engine commits a scoped dispatch marker with the immutable job, provider key and generation through B13 `beginDispatch`. Only the invocation receiving fresh send authority may start the send. A duplicate call, lost result or replacement lease with an open marker gets reconciliation authority. For the private MVP, query the original dispatch reference and park uncertainty, including when the same provider key could be reused. Automatic idempotent resubmission would require separate approval. For dispatched work, Engine verifies the dispatch reference on settlement. An expired lease or a momentarily absent provider receipt cannot establish that an earlier in-flight request will never arrive. A replacement attempt without a proven safe provider outcome stays parked. Persist the terminal disposition before acknowledgment. The production journaled profile also requires its independent receipt; the private pilot uses its approved settlement contract. Reject stale generation and expired lease at both send and settle. For DLQ redrive, Control sends an authorized scoped B12 request to Engine to make the original eligible job visible to the next sweep. Courier remains the Queue producer. A parked job with uncertain provider outcome stays parked until reconciled.

At the provider submission boundary, reject known expired, suspended, held or stale authority before sending. A paused invocation with uncertain authority or submission state retains the dispatch marker and enters reconciliation or parking. A request already submitted can still settle at the provider after the hold. Before replacing the sender, stop old admissions and independently account for both unsubmitted and potentially submitted attempts. A separate eligibility check and HTTP submission require exact evidence about their ordering. Stage 0013 qualifies the chosen enforcement boundary before making a no-send claim. [Courier dispatch decision](../../../.agents/plans/kratos/adrs/0007-courier-leases-and-queue-settlement.md)

For Workflow operations, carry an opaque operation ID and expected generation, store no secrets in payloads or step results, and re-read authority before each mutating step. Durable intent survives failed Workflow start and is swept. Keep a separate protected operation ledger beyond platform Workflow retention. Contract fixtures cover wrong scope and caller, stale generation, malformed/unsupported versions, duplicate and conflicting command keys, deadline expiry, uncertain commit, duplicate Queue delivery, lost Workflow start and mixed-version rollout. Recovery fixture details are in the [release and recovery runbook](stateful-release.md).

## Minimum payload schemas

The following sketches close the common data and capability gaps for the named methods. Exact byte limits, transport encoding and a concrete source schema are release gates. A production implementation must publish generated bindings and reject excess or malformed fields.

~~~ts
type PageV1 = { limit: number; cursor?: string }
type OwnerV1 = { identityId: string }
type IdentityQueryV1 = CallV1 & {
  scope: ScopeV1; action: "list" | "detail"; identityId?: string
  page?: PageV1; authorizationRef: string
}
type IdentityPageV1 = {
  identities: Array<{ id: string; state: string; schemaId: string; createdAt: string; updatedAt: string }>
  nextCursor?: string
}
type IdentityCommandV1 = CommandV1<{
  action: "create" | "import" | "update" | "disable" | "enable" | "delete"
  identityId?: string; externalId?: string; schemaId: string
  traits?: unknown; credentialRef?: string
}>
type RevokeV1 = CommandV1<{ identityId: string; sessionId: string }>
type RedriveV1 = CommandV1<{ jobId: string }>
type CloseV1 = CommandV1<{ session: SessionRefV1; closeId: string }>
type CleanupPageV1 = { closeIds: string[]; nextCursor?: string }
type CleanupIntentV1 = {
  closeId: string; sessionId: string; identityId: string
  mappingState: "unknown" | "verified"; mappingRevision: string
  targets: Array<{ targetRef: string; issuerId: string; clientId: string; grantId: string }>
  nextCursor?: string
}
type CleanupSettlementV1 = CommandV1<{
  closeId: string; mappingRevision: string; revokeReceiptRef: string
  grant?: { targetRef: string; receiptRef: string }
}>
type SessionPageV1 = {
  sessions: Array<{ sessionId: string; identityId: string; expiresAtMs: number }>
  nextCursor?: string
}
interface CookieDigestV1 {
  verify(call: CallV1, scope: ScopeV1, stockCookie: string): Promise<ReplyV1<{ digest: string }>>
}
type SessionTupleV1 = { sessionId: string; identityId: string; digest: string }
type LiveProofV1 =
  | { status: "active"; expiresAtMs: number }
  | { status: "unauthenticated" | "fallback" | "unavailable" }
type CompareV1 = { version: 1; password: string; encodedHash: string; deadlineMs: number }
type GenerateV1 = { version: 1; password: string; policyVersion: string; deadlineMs: number }
type MatchV1 = { status: "match" | "mismatch" | "unavailable" }
type EncodedHashV1 = { encodedHash: string; policyVersion: string }
type ClaimV1 = { state: "leased"; lease: LeaseV1 } | { state: "busy" }
  | { state: "settled"; receipt: ReceiptV1 }
type DispatchV1 = { action: "send" | "reconcile"; dispatchRef: string; providerKey: string }
type JobPageV1 = { jobs: JobRefV1[]; nextCursor?: string }
type DeliveryPayloadV1 = { recipient: string; renderedMessage: string; providerKey: string }
type DeliveryResultV1 = {
  lease: LeaseV1; class: "accepted" | "terminal" | "parked"
  providerReceiptRef?: string; dispatchRef?: string; operationId: string
}
type OperatorCommandV1 = CommandV1<{
  action: string; resourceId: string; decisionRef?: string
}>
type JournalRecordV1 = {
  version: 1; laneId: string; generation: number; sequence: string
  operationId: string; ciphertext: Uint8Array; payloadDigest: string; keyVersion: string; signingKeyId: string; signature: string
}
type JournalReceiptV1 = {
  laneId: string; sequence: string; operationId: string; payloadDigest: string
}
type AdmissionV1 = { state: "open" | "held"; generation: number }
type ReplayCommandV1 = CommandV1<{ checkpointId: string; sealId: string }>
type ReplayReadV1 = CommandV1<{ checkpointId: string; sealId: string; cursor?: string }>
type ReplayRecordV1 = JournalRecordV1 & { checkpointId: string; sealId: string }
type ReplayPageV1 = { records: ReplayRecordV1[]; nextCursor?: string; highWater: string }
~~~

On B27 the restoring Engine authenticates with its own replay grant. Control checks the held operation ID, target generation, exact lane, approved checkpoint and seal before every page. The seal fixes the inclusive high-water mark and each cursor is valid only for that range. An idle writer or a Workflow presenting the operation ID has no replay grant. Only the restoring Engine receives the page from Control, verifies the source sequence and applies it with a durable receipt in the restored primary. B12 can report pending between bounded steps and applied only after the seal is reached. Reopen requires a separate decision.

Credential references are scoped handles resolved by the owner only within the authorized synchronous mutation path. Password compare/generate inputs never enter receipts. DeliveryPayloadV1 is accessible only under the live lease and remains in Courier memory. It contains PII and potentially an active code. It is excluded from Queue, Workflow, audit and diagnostic payloads. Identifiers and provider references in journals are access controlled. Journal replay envelopes are encrypted under an Engine-controlled key. Engine signs a canonical envelope containing lane, generation, sequence, operation ID, key version and ciphertext digest. Control verifies the signature with the pinned owner public key without decrypting the payload. Sequence numbers are decimal strings to avoid loss of SQL integer precision.

Use the authenticated service binding and capability grant together with the envelope. Apply allowed actions and field lists for each caller. An unsupported identity action or schema is denied and cannot silently broaden the public profile. Authoritative pagination includes all owned identities, including those without sessions, using the approved scoped cursor. Validate the boundary before and after the read and return only the safe fields above. Each stateful method needs a stable operation ID, exact input commitment and status lookup. The production type package, size limits, error mapping and fixtures remain implementation deliverables.
