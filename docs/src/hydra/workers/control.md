# Hydra Control Worker specification

**Visibility** · Private administrative Worker bindings. **Production name** · `mapi-hydra-private-control-<commit_hash>`.

Control authenticates operators, starts lifecycle Workflows, and maintains independently retained intents, holds and recovery evidence. Session and Issuer apply scoped mutations in their own SQLite DOs. Restore and reopen have distinct independent approvals. [Private operations flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/private-control.md) · [Fenced recovery](../../../diagrams/hydra-cloudflare/flow-analysis/flows/recovery-workflow.md) · [Architecture](../../../diagrams/hydra-cloudflare/flow-analysis/architecture.html#operator-control)

[Target architecture](../README.md) · [Service and event contracts](../service-contracts.md) · [Stateful release and rollback](../stateful-release.md)

## Stage specifications

These stage contracts describe the role and its serving composition. Stage evidence is specific to the identified candidate and environment. All deployed Workers enable observability. [Stage dependencies](../../../../.agents/plans/hydra/phase/INDEX.md#stage-dependencies) · [Temporary work register](../../../../.agents/plans/hydra/delivery/transitional-work.md)

<a id="poc"></a>
### PoC

**Role and composition** · Disposable local scripts seed projects and clients through the fixture path. No standalone Control Worker is required.

**Dependencies** · Synthetic issuer and client fixtures and local Admin access.

**Exit criteria** · Setup can be reproduced and distinct issuer and client scopes remain isolated. Preserve nonsecret evidence.

**Temporary components and retirement** · The fixture owner removes test credentials, seed state and fixture privileges from the retained pair.

<a id="prototype"></a>
### Prototype

**Role and composition** · Scoped operator procedures provision synthetic projects and clients through the current state owners.

**Dependencies** · Private issuer and Nextgen entrypoints, stable operation identity, current owner generation and protected credential delivery.

**Exit criteria** · H08 verifies scoped provisioning and reconciliation of the original intent after a lost response. H12–H14 account for Stage access and interrupted synthetic journeys.

**Temporary components and retirement** · The Stage custodian expires one-off operator privileges when operations are reconciled and records residual state and custody.

<a id="mvp"></a>
### MVP

**Role and composition** · Manual private owner procedures enroll the two origins, manage ordinary signer overlap and document the approved acknowledgment and recovery boundary.

**Dependencies** · H15 decision, scoped provisioning, exact issuer/session authority and matching signed pair. The private issuer publishes both signing purposes. The two RP owners receive a separately authenticated issuer inventory with revision, validity, kid, thumbprint and purpose from their trusted provisioning path. Control prepares the later independent journal and replay design at H20.

**Exit criteria** · For local H16, record two isolated issuer origins, four disposable RP registrations and per-issuer inventory trust. Use the current private provisioning path for ENROLL-06. After lost replies, retry the original version-checked clear and re-enroll commands. Obtain the original results, verify a stale-version conflict and confirm a fresh grant still works. Before H17, Stage and RP owners match the two named issuers, four registrations and inventory trust to the verified signed deployment. Demonstrate controlled retirement and reissue or quarantine after loss of a one-time secret. Record trust-root custody and removal of temporary publisher access. Both RPs must reject the retired fixture root. [Issuer case oracles](issuer.md#h16-re-enrollment-checks) · [Local and hosted enrollment](../../adrs/hydra/0017-local-only-h16-dispatch.md#confirmation)

**Temporary components and retirement** · The conformance and recovery owners retire suite clients, test approvers and disposable restore state after evidence capture and required follow-up.

<a id="production"></a>
### Production

**Role and composition** · Private Control owns scoped intent and ControlState, invokes owner operations and Workflows through B13–B17, and provides B18, B20 and B21 where applicable.

**Dependencies** · Independent approver and custody, scoped Session and Issuer operations, compatible Workflow checkpoints, separate restore domain and retained evidence keys.

**Exit criteria** · Keep the scoped operator procedures for the Stage-only Edge rehearsal. If an intermediate production cohort defers Control automation, name the operators and prove bounded manual retry and redrive using the original operation IDs. Match signer and recovery evidence to the authorities actually serving the cohort. [Edge cohort approvals](edge.md#production)

Qualify each Workflow family with ADMIN-1 before enabling it. Begin with onboarding. Rehearse lost replies, duplicate IDs with conflicting arguments, partial activation and rollback with a sleeping checkpoint and compatible reader. Automating recovery or relocation requires a separate decision for each after its manual owner actions and independent recovery or reversal qualify. Control, Session and Issuer owners attest commands and checkpoint compatibility. The release operator approves automation per family. At H20 exercise RESTORE-1, hold on missing evidence and record distinct restore and reopen approvals. Carry these receipts into full H21/W-004. [Workflow qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0011) · [Recovery gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0008)

**Temporary components and retirement** · The Control and release owners drain or qualify sleeping Workflow runs and revoke retired mutation authority. Retire substitute custody and old readers after replay and rollback windows.

## Worker flow

```mermaid
flowchart TD
  input(["Scoped operator call, independent decision or issuer append"])
  allow{"Caller capability and exact scope valid?"}
  kind{"Operation"}
  read["Read authorized operation status"]
  record["Commit operation intent or independent evidence in Control DO"]
  direct["Call exact SessionOps or IssuerOps command"]
  start["Find or create stable Workflow instance"]
  step["Run retryable owner command with required generation or hold"]
  ready{"Receipts and required approvals complete?"}
  uncertain["Keep hold or reconcile original operation"]
  finish(["Record redacted outcome and return bounded result"])
  refuse(["Return scoped rejection"])
  input --> allow
  allow -->|"No"| refuse
  allow -->|"Yes"| kind
  kind -->|"B20 current writer or B21 scoped checkpoint"| read
  kind -->|"Status"| read --> finish
  kind -->|"Write or start"| record
  record -->|"Direct command"| direct --> ready
  record -->|"Lifecycle operation"| start --> step --> ready
  record -->|"Approval or closure evidence"| finish
  ready -->|"Yes"| finish
  ready -->|"Unknown or incomplete"| uncertain
  uncertain -->|"Verified resume"| step
  uncertain -->|"Pending result"| finish
```

## Service binding API and callers

Use the [shared typed contracts](../service-contracts.md#shared-types). Command admission validates operator identity, action, exact environment and project/issuer scope. Resolve operation references to prior authorized intents. Keep operation ID, expected generation and independent decision evidence bound together. Treat a committed intent, an applied owner command, and requester acknowledgment as separate states.

```ts
type LifecycleIntent =
  | { kind: "onboard"; origin: string; projectName: string; profile: string }
  | { kind: "rotateKey"; scope: Scope; purpose: SigningKeyPurpose; expectedSignerVersion: string }
  | { kind: "emergencyRetireKey"; scope: Scope; purpose: SigningKeyPurpose;
      expectedSignerVersion: string; keyRef: string; incidentRef: string }
  | { kind: "moveOwner"; scope: Scope; destinationRef: string }
  | { kind: "recover"; scope: Scope; recoveryRef: string }
type OperationStatus = {
  operationId: string
  state: "accepted" | "running" | "held" | "completed" | "failed"
  evidenceRef?: string
}
type Decision = {
  scope: Scope
  operationId: string
  holdGeneration: number
  action: "restore" | "reopen"
  proof: DecisionProof
}
type ClosedTarget =
  | { kind: "grant"; grantRef: string; clientId: string }
  | { kind: "session"; sessionRef: string; subjectRef: string }
type ClosureEvidence = {
  scope: Scope
  closeId: string
  epoch: number
  target: ClosedTarget
  lookupRefs: readonly { keyVersion: string; scopedDigest: string }[]
}

type AdmissionView = { state: "active" | "held"; ownerGeneration: number;
  writerGeneration: number; writerRelease: string; holdGeneration: number }
type ReplayQuery = { scope: Scope; owner: "session" | "issuer"; operationId: string;
  holdGeneration: number; checkpoint: string; cursor?: string }
type ReplayPage = { records: readonly { sequence: string; closure: ClosureEvidence }[];
  highWater: string; nextCursor: string | null }
export interface Admission {
  current(target: RouteTarget, call: Call): Promise<Reply<AdmissionView>>
}
export interface RecoveryReplay {
  page(query: ReplayQuery, proof: DecisionProof, call: Call): Promise<Reply<ReplayPage>>
}
export interface OperatorAdmin {
  clientStatus(command: Command<{ scope: Scope; clientId: string }>, call: Call): Promise<Reply<ClientStatus>>
  retireCredential(command: Command<CredentialRetirement>, call: Call): Promise<Reply<{ retiredVersion: string }>>
  reissueCredential(command: Command<CredentialRetirement>, call: Call):
    Promise<Reply<{ clientId: string; version: string; clientSecret: string }>>
  jobStatus(command: Command<JobQuery>, call: Call): Promise<Reply<JobStatus>>
  redriveJob(command: Command<JobQuery>, call: Call): Promise<Reply<JobStatus>>
  start(command: Command<LifecycleIntent>, call: Call):
    Promise<Reply<OperationStatus>>
  status(operationId: string, authorizationRef: string, call: Call):
    Promise<Reply<OperationStatus>>
  setClientResourcePolicy(command: Command<ClientResourceChange>, call: Call): Promise<Reply<{ version: string }>>
  provisionClient(command: Command<ClientCreate>, call: Call):
    Promise<Reply<{ clientId: string; clientSecret: string }>>
  createUser(command: Command<{ scope: Scope; email: string; password: string }>,
             call: Call): Promise<Reply<{ userId: string }>>
}
export interface RecoveryApprovals {
  record(decision: Decision, call: Call): Promise<Reply<{ decisionId: string }>>
}
export interface ClosureJournal {
  appendClosure(evidence: ClosureEvidence, call: Call):
    Promise<Reply<{ receiptId: string }>>
}
```

The `ClientCreate` shape is shared with [IssuerOps](issuer.md#service-binding-api-and-callers). The status and credential-version types come from IssuerOps as well. Direct user and client calls use the appropriate owner binding and bounded request. Deliver a one-time secret once over the authorized private path. Workflow parameters, journal, and status retain only a reference or outcome. Check original client ID and scope after an ambiguous create.

| Caller | Entrypoint and authorization |
| --- | --- |
| Authorized operator caller | **B13** `OperatorAdmin` via an allowlisted, independently authenticated administrative caller in the same account. The caller passes scoped authorization. Edge has zero binding to Control. |
| Session and Issuer | **B20** dedicated read-only Admission binding to check current scope and writer authority. **B21** separate recovery-only Replay binding for the approved owner and checkpoint. |
| Independent recovery approver | **B17** `RecoveryApprovals.record` validates the scoped signed decision and expected hold generation using an independent trust root. Separate approvals gate restore and reopen. |
| Issuer | **B18** `ClosureJournal.appendClosure` when the stronger recovery acknowledgment profile applies. Authorize only append for the exact closure scope and ID. Identical replay returns the same receipt. Conflicting replay holds the scope for reconciliation. |
| Cloudflare Workflows | Invokes the four lifecycle classes exported by Control. Each step validates the persistent intent, current authority and required approvals before writing. |
| Queues and public clients | Zero expected Queue deliveries or public HTTP callers. |

An accepted closure record must survive a restore of Nextgen or Issuer. For the journaled profile, B18 carries the minimal typed closure record over the private synchronous path. Control authenticates its writer, encrypts that record under a custody-managed key and commits it with the scoped receipt and sequence in ControlState. B21 decrypts and returns only records for the authorized owner. Session receives session closures only, with credential lookup references omitted. Check continuity within the owner-specific stream. Release the stronger acknowledgment after the append receipt and the applicable owner mutations. [Independent revocation evidence](../../../diagrams/hydra-cloudflare/flow-analysis/flows/independent-revocation-evidence.md)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | **B15** `SESSION_OPS` → Session `SessionOps.applyProject`, `createUser`, `operationStatus`, `status`. `SESSION_RECOVERY` → Session `SessionRecovery.apply`. `ISSUER_OPS` → Issuer `IssuerOps.apply`, `provisionClient`, `setClientResourcePolicy`, `clientStatus`, `retireCredential`, `reissueCredential`, `jobStatus`, `redriveJob`, `operationStatus`, `status`. `ISSUER_RECOVERY` → Issuer `IssuerRecovery.apply`. The state owners verify scope and any independent decision again. |
| Workflows | **B14** `ISSUER_ONBOARDING` → `IssuerOnboarding`, `ISSUER_KEY_ROTATION` → `IssuerKeyRotation`, `PROJECT_OWNER_MOVE` → `ProjectOwnerMove`, `ISSUER_RECOVERY_WORKFLOW` → `IssuerRecoveryWorkflow`. Each trigger uses a stable instance ID derived from the scoped operation. Journal the intent before creation. On a lost start result or an authorized retry, resolve the same instance instead of creating a second run. |
| Enqueue / dequeue | None. The issuer and Jobs own the cleanup Queue. |
| Durable Objects | **B16** `CONTROL_STATE` → `ControlState` SQLite class keyed by issued canonical project/issuer scope, with a separate pending origin scope during onboarding. Own operation ledger, closure receipts, holds, approval pointers and reopen generation. Separate the restore domain from the issuer and Nextgen snapshots. |
| K2 Streams | None. The initial control record stays in the independent SQLite authority. |
| Secrets Store | No mandatory symmetric credential under the signed operator/approval design. Store public verification keys and audiences in non-secret config. For journaled closure evidence, bind `RECOVERY_EVIDENCE_KEY` from the environment's scoped Secrets Store only to Control. Independent approver signing keys stay with their custodian. |
| Basin Pipelines, Streams, or Sinks | None. Redacted diagnostic archive uses Logpush. Authoritative evidence stays in the Control journal. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. Holds, approvals and per-operation decisions use the Control SQLite DO. |
| Other | Logpush → R2 at account level. |

Workflow step inputs and outputs carry an operation ID, versioned action, expected generation, opaque recovery or key reference and bounded outcome. Use stable owner idempotency keys for each mutation. Pending or ambiguous outcomes reconcile through the original owner's status. Browser credentials, signing keys and recovery snapshots stay within their designated synchronous path or custody. [Workflow retry rules](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)

## Secrets, vars, config, domains and routes

| Environment | Domain / routes and Worker name |
| --- | --- |
| Production | No public HTTP domain, routes, or workers.dev endpoint. `mapi-hydra-private-control-<commit_hash>`. Operators reach an approved private caller. |
| Preview (Dev/Test) | Private synthetic deployment. `mapi-hydra-private-control-dev-<slot>-<commit_hash>`. Synthetic control namespace, approval trust roots, Workflow resources and owners. |
| Staging | Private. `mapi-hydra-private-control-staging-<commit_hash>`. Isolated rehearsal restore/approval authorities and Workflow names. |

- **Vars** · `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, `WORKFLOW_CONTRACT_VERSION`, `OPERATOR_AUDIENCE`, and the active approval verification key set/reference. Bind stable environment workflow resource names and explicit owner targets. Set `workers_dev: false`, `preview_urls: false`, and zero routes.
- **Secrets** · Bind the environment-specific evidence envelope key for the journaled production profile. Keep private signing keys for operator approval outside Control. The trusted caller and an independently verified decision prove actor and scope.
- **Flagship** · No direct binding. Edge may expose a previously activated compatible composition after Control and both owners have recorded readiness. Start, approve, restore, reopen, and in-flight Workflow state follow durable authorization and explicit operational gates. Separate promotion identity from the operator runtime.
- **Release and recovery** · Close new run admission and drain or reconcile active Workflow instances before updating the owning script and transferring the Control SQLite class. Record old/new resource and generation identity. Validate Workflow ownership and checkpoint resolution before resuming queued operations. A held issuer stays held across owner restore. [Shared release contract](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract)

## Principals, evidence and operator settlement

B13 is bound only by the environment’s private management service. It authenticates the human operator and supplies signed, audience-limited authorization for environment, action, scope, operation, expiry and expected version. Resolve public verification keys from the environment’s pinned management issuer. B17 belongs to the independently administered recovery approver, whose signing key stays outside the Hydra deployments. Control verifies signature, issuer, audience, time and payload, records the decision once, and retains its verification key version. Both owners independently verify restore/reopen proofs against pinned public roots and the current B20 hold. Restore and reopen have different signed actions and decision IDs. Bind the concrete management service identity and approver key set in the release inventory before enabling administration.

Commit an independent hold before draining. For restore, retain the snapshot identity, owner receipts, writer releases, generations and signed decision. Under that hold B21 serves ordered, owner-scoped replay pages from a fixed checkpoint through a sealed high-water mark. Control commits the recoverable record when appending B18 and retains sufficient exact replay information for the supported restore age. Each owner reports its applied high-water mark and post-replay verification. Prepare both local fences while admission remains held, then publish the new active generation in Control only after both receipts and a separate reopen decision. Loss of the independent Control history requires its separately governed custody/checkpoint recovery or continued closure. [Release barriers](../stateful-release.md#writer-admission) · [Recovery and retention](../../../../.agents/plans/hydra/docs/recovery.md)

On a lost provisioning reply, query the original intent and use authorized OperatorAdmin.clientStatus to read the exact client/version. Duplicate provision/reissue requests after commit return a typed conflict directing the caller to scoped status. Plaintext delivery is never replayed. Create a separate authorized command to retire the undelivered credential, compare the expected version at Issuer, then reissue against the retired version under a fresh operation ID. Recheck owner generation before delivering the replacement once. If delivery is lost again, repeat the retirement procedure for that version. Never include a secret in status, replay, logs or Workflow checkpoints. Client authentication and in-flight writes recheck the applicable credential version.

For signed onboarding, initialize both access and ID signing purposes before opening admission. On rotation, carry the exact issuer, purpose, per-purpose signer version and operation through authorization, Workflow checkpoints, B15 and audit. Resolve each prepared public key reference from the original operation. Verify both purposes in the published JWKS and the sibling signer’s continuity. For signed client creation, send the explicit v1 eligibility policy in the shared `ClientCreate`. Issuer derives the resource from the trusted issuer registry. For an existing client, authorize B13/B15 `setClientResourcePolicy` with the exact client version. Record the original operation and resulting policy version. A retry with the same ID and arguments returns its original result. A stale expected version on a new command conflicts. Clearing permanently retires the issuer/client enrollment generation. Re-enrollment requires fresh consent even at the same URI. Issuer owns this lineage and its final release and UserInfo checks. [Enrollment amendment](../../adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md#amendment-to-adr-0002)

For queued cleanup, `jobStatus` reads the issuer’s ledger through B15. `redriveJob` may only wake the same committed and eligible job. Record the operator, scope, original job generation and disposition. For emergency key retirement the key Workflow checks a separately authorized emergency action, disables the compromised signer/online acceptance and requires measured verifier evidence before resuming affected issuance.

**Writer credential.** Bind a release-specific `WRITER_SIGNING_KEY` to this state-owning deployment. Register the public verification key and admitted writer generation under independent release custody. Sign the scoped operation at the Worker-to-DO write boundary. The DO rejects legacy unsigned commands and retired writer keys. Alarms and resumed steps verify their persisted generation before effect. [Writer admission](../stateful-release.md#writer-admission)

## Observability and detection

Enable [shared Logs, Traces, Issues, and Logpush → R2](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline) for Control and its Workflow invocations. Privileged evidence has access, retention, and integrity controls in the independent authority. Structured telemetry uses opaque correlation and redacted outcome codes.

| Signal | Required evidence |
| --- | --- |
| <a id="sig-control-trace"></a>Traces | Trace operator command admission, hold/approval validation, DO commit, Workflow creation, retry step, owner apply, closure append and confirmed reopen. Link later attempts and workflow steps to the original operation. |
| <a id="sig-control-log"></a>Logs and Issues | Record action kind, release, phase, outcome, bounded reason and opaque request/operation reference. Group sanitized unexpected failures in Issues. Keep approval proofs, raw recovery bookmarks, one-time credentials and snapshots out of logs. |
| <a id="sig-control-metrics"></a>Metrics | Command results, denied approval attempts, hold age, Workflow starts/completions/retries and oldest stalled step, issuer append latency/unavailable rate, and acknowledged-revocation reconciliation outcomes. Healthy is Control DO and Workflow runtime status observable. Ready for each command requires a valid current authority, required owner capability and independent decision where applicable. |
| <a id="gate-control-alert"></a>Issue detection and release check | Page immediately on a missing required hold or conflicting closure receipt. Propose alert after 15 minutes without progress on an eligible Workflow when it is outside an approved sleep or manual approval wait. Compare current hold, last owner receipt and Workflow instance version. Reconcile original intent before any restart or reopen. |
| <a id="gate-control-archive"></a>Archive verification | Rehearse held restore, separate reopen approval, denied unauthorized action and duplicate append. Find redacted Control script/version and Workflow outcome in observability and R2. Validate independent evidence survives the selected owner restore. |
