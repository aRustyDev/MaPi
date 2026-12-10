# Keto service and event contracts

Proposed v1 for the five roles in the [seam inventory](../../diagrams/keto-cloudflare/worker-seams/index.md#bindings-and-privileges). Each receiving Worker owns its method signatures. Both ends use the types below. The release manifest pins the generated product schema, codecs, accepted RPC, Queue and Workflow versions, target entrypoints and limits in each environment.

## Caller, routing and deadlines

~~~ts
type Project = { tenantId: string; projectId: string }
type Scope = Project & { graphId: string; datasetEpoch: string; generation: number }
type Frame = { version: 1; operationId: string; deadlineMs: number }
type RequestV1<T> = Frame & { body: T }
type OwnerCall<T> = RequestV1<T> & { scope: Scope }
type RouteKey = { project: Project } | { ownerRef: string }
type Route = { owner: string; scope: Scope; state: "open" | "closing" | "held" }
type NativeAuth =
  | { kind: "session"; session: string; origin: string; csrf?: string }
  | { kind: "machine"; credential: string }
type ProductCall<T> = RequestV1<T> & { project: Project; auth: NativeAuth }
type Failure = "invalid" | "unauthenticated" | "csrf" | "denied" | "concealed"
  | "conflict" | "restart_required" | "held" | "unavailable" | "storage_failure" | "unsupported_version"
type Result<T> = { ok: true; value: T } | { ok: false; reason: Failure }
type Actor = { kind: "user" | "machine"; id: string }
type Resource = { kind: string; id: string }
type AuditEventV1 = { version: 1; ownerRef: string; eventId: string }
type AuditObject = { format: 1; bytes: Uint8Array; sha256: string }
~~~

Ingress derives the tenant from the verified identity and approved origin. Match the route's project selector against that authority. For native Admin operations, forward only the required native session and method-specific origin/CSRF evidence over the named Product binding. The owner authenticates again and derives the actor. Restrict machine credentials to explicitly adopted actions and audiences. Strip client-supplied internal scope, generation, release, proof and tracing authority. Credentials, snapshots and opaque routing handles stay out of logs, queues and Workflow checkpoints.

Only Authority calls read-only Routing. A product lookup takes the verified project. An audit lookup takes a stable, environment-bound opaque handle provisioned for one logical graph and dataset epoch. Registry resolves the handle through a verified handoff, refuses a retired/replaced epoch and supplies the current physical owner and generation. Treat returned location as private. Readback of the local fence and scope is mandatory even after successful lookup. A closing or held scope rejects protected serving. Privileged settlement under hold requires its own approved path.

An adopted machine profile pins the issuer, audience, authorized client/app, operation and resource type before resolving the closed graph. The proposed Talos route uses the dedicated [PointCheck contract](#machine-pointcheck-and-dispatch-fence). Where project scope depends on an organization, team or shared catalog, qualify that dependency's revision and revocation semantics or keep the scope closed. Bound tenant, project and epoch identity separately even when two tenants reuse the same display IDs.

Deadlines are absolute Unix milliseconds. Preserve the enclosing deadline through synchronous hops, cap each call by the configured remaining budget, and reject an expired call before release or commit. A lost reply after dispatch is indeterminate. Retry reads within budget. For a keyed mutation use the original key, principal, logical epoch, operation and canonical body, with fresh authorization. For an unkeyed mutation return the transport/availability failure and use a separately authorized investigation before another attempt. Create a fresh deadline for a broker attempt or approved Workflow step while preserving the durable event/job identity. A transport failure, incompatible schema or closed authority cannot authorize a decision.

At the Worker-to-DO boundary, admit a writer only with environment-scoped, release-bound authority verified independently of request-supplied release labels. Bind the authenticated command to method, scope, operation, input commitment, current writer generation and deadline. The local transaction checks that generation against its active writer fence. Record the actual deployment identity, key owner/rotation, method of binding that identity to the command, and expiry/renewal mechanism in the release packet. Qualify rejection of a retired release that still has a namespace binding and knows the current route. If exclusive writer admission cannot be established after a loss, keep the scope held.

## Product adapter and decision proof

Map invalid input to native 400, missing credential to 401, invalid CSRF to 403 and concealed scope denial to 404. Preserve 409 conflict/restart and dependency/fence 503. A known native audit/receipt persistence rollback returns the native 500 with a bounded body. A transport timeout after dispatch remains indeterminate. [Pinned failure and receipt fixtures](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/scripts/admin-grant-receipts-test-worker.mjs)

Use the selected build's generated `CreateGrantRequest`, `Grant` and `ListProjectAdminsResponse` wire types. Pin these as contract fixtures and generate the language-specific codecs from the same OpenAPI revision. Preserve the selected variant, timestamps, user/team locator and the exact authorized response projection. Keep sensitive fields inside the product response path. Scope checks precede receipt lookups. Separate an authorized boolean denial from an unavailable decision. [Pinned owner codec](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/upstream/overlay/apps/api/internal/api/mapi_grant_receipts_wasip1.go) · [List client](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/list-client.mjs)

| Product operation | Caller-visible result and retry fixture |
| --- | --- |
| Create | ID-based success returns 201 and the generated Grant body. The identifier privacy path returns an empty 202 for both eligible effect and no-op. Replay an eligible keyed response exactly, including the body or its absence. Changed canonical payload under the same key yields 409. |
| Delete | Native success and eligible replay return empty 204. An absent/foreign target or revoked caller follows the native error mapping. Repeat against the original receipt while authorized and verify one revoke audit. |
| List | Return 200 with `admins` and native optional `next_page_token`. An authorized empty page has no continuation. Reauthorize every page. A malformed or foreign cursor follows native 400, denied access uses concealed 404, a valid obsolete continuation yields 409 with `code=mapi.admin_list_restart` and neither response field. The client discards the token. Dependency failure yields 503. |
| Check | Named private Product method for an adopted action/resource. Return `allowed: false` for an evaluated denial. Budget, dependency or unsupported-policy failures yield an error. The proposed Talos route has a dedicated [PointCheck request and response](#machine-pointcheck-and-dispatch-fence). |

~~~ts
type EvaluateV1 = Frame & {
  nonce: string
  scope: Scope
  actor: Actor
  action: string
  resource: Resource
  policyDigest: string
  revision: string
  validUntilMs: number
  projection: { format: 1; json: string }
}
~~~

Authority serializes this value once as UTF-8 JSON, retains its digest locally and transmits those exact bytes. The decimal revision string carries the monotonic SQLite revision without JavaScript precision loss. The inner projection is bounded JSON text using the manifest-pinned action-specific schema. Verify that its embedded principal, route, policy and revision wherever present agree with the outer fields. Reject missing inputs required by that action. Hash the received bytes with SHA-256 and return lowercase hex. Decode once with a strict schema, reject duplicate keys, unknown versions and out-of-budget input. Hashing the original bytes avoids cross-language JSON reserialization. Verify the response digest, active policy, nonce-bound operation and view validity against the retained request. Recheck current scope, fence, revision, dependencies and expiry at the protected transaction or read. Discard the proof on any mismatch. Pin exact request and response byte vectors for allow, deny, modified action/resource, expired view and dependency failure under negation. Authority exercises the same binding on synthetic allow/deny fixtures for policy readiness without changing the active pin.

## Machine PointCheck and dispatch fence

Proposed only for the first private Talos project-status route. The MaPi resource owner and Keto policy owner must jointly approve the caller, covered policy writers and ordering before either binding is enabled. Talos Authority reviews key gating, Security reviews caller trust, and MaPi Release confirms route scope. [Keto ADR 0003](../../../.agents/plans/keto/adrs/0003-machine-point-check-trust-boundary.md#recommendation-for-approval) · [Talos ADR 0010](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md#recommended-option) · [Machine flow](../../diagrams/keto-cloudflare/worker-seams/flows.md#op-machine-pointcheck)

~~~ts
type PointCheckInputV1 = {
  project: Project
  principalId: string
  routeId: string
  action: string
  resource: Resource
}
type PointCheckV1 = RequestV1<PointCheckInputV1>
type PointCheckDecisionV1 = {
  version: 1
  operationId: string
  scope: Scope
  principalId: string
  routeId: string
  action: string
  resource: Resource
  policyDigest: string
  revision: string
  validUntilMs: number
  allowed: boolean
}
type DispatchFenceOpV1 = OwnerCall<{ routeId: string; revision: string }>
type DispatchFenceReceiptV1 = {
  version: 1
  operationId: string
  scope: Scope
  routeId: string
  revision: string
}
interface ResourceDispatchFence {
  advanceV1(c: DispatchFenceOpV1): Promise<Result<DispatchFenceReceiptV1>>
  lookupV1(c: DispatchFenceOpV1): Promise<Result<DispatchFenceReceiptV1>>
}
~~~

Talos verifies the raw key against the same project. The MaPi resource owner intersects the verified key scope with the enrolled route and builds the strict PointCheck frame from trusted state. Its private `KETO_CHECK` binding carries only the verified project, stable machine principal, canonical route, action/resource and bounded invocation context. Use the effective environment and caller binding to verify enrollment and validate the exact request shape. Reject extra fields, including a raw key, bearer token, session, CSRF value or caller-supplied authentication proof. Principal and scoped identifiers are restricted request data. Keep the request and decision out of queues, logs, cursors and caches. Talos retains ownership of key validity.

Keto resolves trusted project scope through Routing and rechecks its current graph, policy and release fence before issuing the decision. Bind the result to the exact invocation, actor, route, resource, graph epoch, writer generation, policy digest and revision. Cap `validUntilMs` by the original deadline and the evaluated view's expiry. The resource owner compares the echoed context to its original request and current route. An evaluated denial prevents dispatch. Malformed, foreign, expired or unavailable evidence also prevents dispatch.

For every covered revoke, including one originating from browser Admin, Project Authority completes the applicable mutation durability barrier and then calls a separate proposed `MAPI_DISPATCH_FENCE` binding on the MaPi resource owner. Before acknowledging the revoke or releasing its keyed success replay, verify the matching durable fence receipt. The resource owner advances the minimum acceptable policy revision for the enrolled scope and route in its local authority store. Write the advance and receipt together. Bind the operation to the verified writer, environment, scope, route and revision. An exact retry or lookup returns the original receipt. Reused operation IDs with different inputs fail. A late operation cannot lower the fence or overwrite another epoch or generation. Scope and epoch/generation must match before comparing decimal revisions numerically. Missing or uncertain confirmation withholds success. Reconcile the original operation and revision through the same private capability. Keep the committed revoke and its original audit/receipt identity during reconciliation.

For dispatch, perform the final Talos key-generation and expiry check as the last remote call. In the same resource-owner turn, synchronously recheck the route, owner generation, effective deadline and durable policy fence. The Keto decision must match the current scope, epoch and policy context, and its revision must meet the fence. Start the handler in that turn without an intervening await. If the fence advance wins, a held older allow cannot start a handler. If dispatch wins, the already admitted work may finish. A stale, missing or unreadable fence yields zero new handler starts and effects. Keep the route disabled until every invalidating writer for the enrolled scope is covered or the route claim is explicitly narrowed. [Joint ordering and evidence](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md#evidence-and-decision-criteria)

## Jobs, approvals and outbox settlement

~~~ts
type JobIntent =
  | { kind: "policy"; fromDigest: string; toDigest: string; expectedRevision: string }
  | { kind: "checkpoint" | "pause" | "disable"; reasonRef: string }
  | { kind: "restore" | "handoff"; manifestRef: string; candidateRef: string }
  | { kind: "resume"; verifiedJobId: string; credentialFenceRef?: string }
  | { kind: "redrive"; event: AuditEventV1 }
type JobState = "accepted" | "running" | "blocked" | "applied" | "failed"
type JobStatus = { jobId: string; state: JobState; evidenceRef?: string }
type WorkflowInputV1 = { version: 1; jobId: string }
type LifecycleStep = "checkpoint" | "drain" | "fence" | "reconcile" | "restore"
  | "probePolicy" | "activatePolicy" | "verify" | "reopen" | "relayReconcile"
type Manifest = { format: 1; signedBytes: Uint8Array; sha256: string }
type ChunkRequest = { jobId: string; approvalRef: string; manifestRef: string; part: number }
type SealedChunk = { part: number; ciphertext: Uint8Array; sha256: string }
type JobStep = { jobId: string; step: LifecycleStep; approvalRef: string; intent: JobIntent }
~~~

Control persists one immutable scoped intent and an argument commitment before starting a Workflow. For a multi-project release, persist each approved project's expected scope/revision and a per-project completion receipt. Derive the instance ID from the stable job ID. Check for the original instance after an ambiguous start. Authorize steps by intent kind. A policy job may probe, activate and verify. A recovery job may fence, reconcile, transfer and verify. Only a separately approved resume may reopen. Reject unrecognized kind/step combinations. Serialize conflicting lifecycle jobs per graph. Authorize each step against the approved action, parameters, environment, audience, generation, expiry and recorded job. Authenticate the approval issuer against the environment trust root. A stale command cannot mutate the replacement owner. Persist results under (job, scope, step) with the argument commitment in the same owner transaction as the step effect. After timeout query the original step receipt and resolve matching duplicates. Restore and reopen require distinct decisions. Credential rotation uses the existing identity owner to rotate the credential while the affected scope is paused. Resume requires verified replacement credential-fence evidence for a rotation job. Keep credential values out of Control. A production approval identifies the human or automation principal and the independent approver where required.

For backup and restore, Control owns RECOVERY_ARTIFACTS access. Authority owns the consistent scoped checkpoint. A successful checkpoint step returns an evidence reference. Control reads the bounded signed manifest through Lifecycle.readManifest for that job and reference. The manifest lists the immutable snapshot, epoch, base ordinal, schema, approved envelope-key version, ordered part lengths and digests. Lifecycle.readChunk serves only bounded, authenticated ciphertext parts from that one checkpoint to its approved job. In the Recovery step, Control transfers parts to R2 and reads back digests before marking the manifest complete. For restore, Control verifies signature, custody and scope, calls Lifecycle.beginRestore with the approved signed manifest, reads each part from R2, and uses Lifecycle.stageChunk against the authorized isolated candidate. Stage idempotently by job/manifest/part/digest, reject different bytes for the same part, verify contents and whole-manifest completeness before replay or activation. Reconciliation uses owner receipts for late or duplicate steps. Set byte and part limits in the release manifest and prove the owner can supply a consistent multi-part snapshot under concurrent writes before enabling that profile. Workflow step results and retry metadata contain references or counters only. No plaintext or ciphertext part is serialized into a Workflow checkpoint.

For redrive, use Lifecycle.inspectRelay under the exact approved job and original event. Skip an already-confirmed event, hold a conflicted/quarantined one for investigation, and submit an unresolved event only after its blocking failure is repaired. A retry after an ambiguous send uses the original reference. Control's status access never grants business export read permission.

Audit format 1 is a restricted business record. Encode a versioned allowlist containing the logical event ID, scoped dataset reference, product operation, effect kind (grant or revoke), committed revision, product audit reference and commit time. Additional actor/target fields require an approved audit purpose and a new compatible schema. Authority derives all fields from the committed product audit. A privacy-safe no-op creates no export. Freeze the bytes at commit or retain enough immutable versioned input to reproduce exactly those bytes across replay and serializer upgrades. Record pinned positive and redaction fixtures and verify the stored digest after replay. The opaque locator in the Queue and the object key carry neither emails nor raw principal/target IDs.

The outbox's stable `(ownerRef,eventId)` identifies one immutable allowlisted export. Use the same reference on publication retry, Queue delivery, DLQ redrive, owner fetch and confirmation. Generate opaque path-safe identifiers at the owner. Derive the R2 key from the environment and both identifiers with unambiguous components. Hash the exact versioned export bytes with SHA-256. Create only if absent. For an existing object, verify the actual stored bytes against the owner's digest before confirming. On mismatch hold settlement and preserve both records for inspection. Confirmation accepts only the recorded event and digest and is idempotent. A consumer can confirm before the relay records send success. Relay updates must never move a confirmed record back to pending. Process batch members independently. Acknowledge only confirmed matches, explicitly retry each unsettled message, and retain unresolved source rows across broker expiry. Control authorizes redrive of the original reference after resolving the source record under current routing. [Queue settlement semantics](https://developers.cloudflare.com/queues/configuration/batching-retries/)

## Independent history for strong acknowledgments

The proposed SQLite production profile adds a private `KETO_ACCEPTED_HISTORY` binding from Project Authority to Control's AcceptedHistory entrypoint. Protected results and audit export must wait for the owner to verify the independent append receipt and clear its local pending flag. The receipt binds environment, graph, dataset epoch, ordinal, commitment and writer generation. Stable operation identity and expected-head compare-and-append make a dropped reply resolvable without a second effect. Recovery seals and reads the accepted prefix using a separate principal. Pin the record, commitment and encryption formats across the full supported restore age. [ADR 0001 protocol and interrupted-write outcomes](../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#dec-journal-barrier)

## Contract evolution and conformance

For each release, ship machine-readable schemas and known-answer fixtures alongside the candidate. Declare maximum request/projection bytes, row/depth/width limits, clock skew, deadline per hop, cursor TTL, permitted retry horizon, Queue max attempts, supported Workflow step versions, and checkpoint chunk/count limits. Measure defaults against both native behavior and the supported workload. Refuse the affected capability when its mandatory limit or decoder is missing. The release packet records the schema/codec digests, accepted ranges and compatibility results for both directions of rollout.

Publish named reader support before writing a new major schema. Probe both old producer/new reader and new producer/rollback reader pairs. Keep old decoders and immutable policy digests until the last retained receipt, Queue/DLQ event, outbox and running Workflow checkpoint requiring them has drained or been verifiably migrated. Reject unsupported synchronous versions. Bound retries for unsupported events and route exhausted deliveries to the DLQ. Keep the original record available for repair. Followers may add optional fields only when the pinned decoder accepts them and semantics are unchanged. Every change to proof bytes or receipt canonicalization requires its own format version. Deploying a new script cannot reset the epoch or the idempotency namespace.

Use a two-tenant synthetic suite with overlapping project, actor and event IDs. Run through the real ingress, named owner/evaluator bindings, consumer, DLQ and both Workflow classes for the candidate. Include missing CSRF, unapproved machine action, grant commit with lost reply, keyed changed payload, revoke raced against held allow, list restart, malformed proof, policy rollback under a fresh revision, mixed-version batch, early confirmation, lost acknowledgment, stale-generation command, and a failed Workflow start after intent commit. Record exact versions, response shapes, postconditions, and release identity. The existing [seam evidence](../../reports/keto/worker-seams.md) covers only the cited builds and operations.
