# Hydra Issuer Worker specification

**Visibility** · Private Worker bindings. **Production name** · `mapi-hydra-private-issuer-<commit_hash>`.

Issuer owns the pinned Hydra/Wasm protocol implementation and one SQLite DO per canonical issuer. Preserve the local transaction that consumes or rotates credentials and records the committed attempt. Signed release requires a current Session result and a final Issuer check of the receipt, grant epoch and the client’s enrollment generation. [Authorization](../../../diagrams/hydra-cloudflare/flow-analysis/flows/authorization.md) · [Exchange and refresh](../../../diagrams/hydra-cloudflare/flow-analysis/flows/token-exchange.md) · [Local settlement](../../../reports/hydra/mvp-settlement.md)

[Target architecture](../README.md) · [Service and event contracts](../service-contracts.md) · [Stateful release and rollback](../stateful-release.md)

## Stage specifications

These stage contracts describe the role and its serving composition. Stage evidence is specific to the identified candidate and environment. All deployed Workers enable observability. [Stage dependencies](../../../../.agents/plans/hydra/phase/INDEX.md#stage-dependencies) · [Temporary work register](../../../../.agents/plans/hydra/delivery/transitional-work.md)

<a id="poc"></a>
### PoC

**Role and composition** · The local experiment runs pinned Hydra/Wasm with one disposable SQLite DO per issuer and synthetic session authority. It exercises S256, opaque access and refresh, ID-token signing and scoped revocation.

**Dependencies** · Pinned source and patches, workerd, local authority and test-only Admin fixture. The issuer DO owns grants and keys.

**Exit criteria** · H00 records the adoption decision and exact artifacts. Demonstrate atomic rollback, replay handling, independent grant and issuer isolation, and persisted restart.

**Temporary components and retirement** · The build owner excludes synthetic keys, Admin fixtures, seed state and fault controls from the retained pair. Keep the reproducible test harness.

<a id="prototype"></a>
### Prototype

**Role and composition** · The private Issuer uses real Nextgen authority and owns clients, grants, receipts, release fences and bounded alarm cleanup in its SQLite DO.

**Dependencies** · H01/H02 package, H03/H04 authority and browser integration, H05 transaction evidence, and current issuer generation. Close commits before session deletion.

**Exit criteria** · H05–H08 prove atomic receipt linkage, both refresh replay orderings, unknown-attempt settlement and restart-safe cleanup. Before H12, Issuer and release owners submit namespace history to the independent Stage reviewer. Show fresh creation or, for reuse, predecessor drain, migration, restart and stale-delivery denial. H14 joins the hosted evidence to the exact pair within the 55 MiB budget. [Namespace qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0007)

**Temporary components and retirement** · The issuer and release owners remove faulting bindings and barriers from the serving build. Retain migration evidence and a compatible predecessor for its approved rollback window.

<a id="mvp"></a>
### MVP

**Role and composition** · A separate signed candidate implements the approved H15 profile, including resource audience and live UserInfo. Issuer checks the released receipt, grant, Nextgen status and final local fence.

**Dependencies** · For local H16, match the eight H08 receipts and approved H15 RC1 inputs. Use the pinned JavaScript and Go RPs, two isolated issuer origins, four disposable registrations and independently provisioned trust per issuer. Signer and JWKS policy, scoped client configuration and B05-equivalent Session authority must agree. The MVP acknowledges a recognized owned revoke after its durable local close. Under uncertain close authority, return token-free 503. With healthy complete lookup, repeats and unknown/foreign credentials yield empty 200 and leave adjacent grants intact. [H16 dispatch decision](../../adrs/hydra/0017-local-only-h16-dispatch.md)

**Exit criteria** · On one new signed manifest, both RPs must accept native code exchange and refresh after real consent on both origins. Score the 17 frozen RC1 cases and the seven enrollment cases below separately. Verify cold metadata reads, read-only key lookup, signer overlap and expiry, affected regressions and full upload below 55 MiB. On raced refresh, prove one settled mutation, zero releases if closure wins, one release if the decision wins, and a lost reply after release. Verify issuer-local revoke and live denial after closure. H17 requires H14, accepted H16, verified signed Stage deployment and named enrollment. H18 scores the same hosted pair as H17. [Local qualification packet](../h16-local-qualification/index.md)

**Temporary components and retirement** · The issuer owner excludes experiment keys, audience overrides, fake clocks and receipt inspection surfaces from the retained signed build. Preserve evidence and key material needed for supported attempts and verification.

#### H16 re-enrollment checks

Use client A on issuer I, client B on I and client A on issuer J. Establish a healthy control first. Give each code, refresh attempt, route spelling and race its own otherwise eligible grant. Keep sessions active and credentials unexpired except when testing expiry. [Accepted ADR 0018](../../adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md#supplemental-conformance-cases)

| Case | Issuer acceptance criterion |
| --- | --- |
| ENROLL-01 · While cleared | After clearing A, deny its pre-clear code, refresh and live bearer on independent fixtures. Trusted authorization redirects with `access_denied` and creates no grant. |
| ENROLL-02 · Same URI | Leave old credentials unused during the gap. Re-enroll A at the identical URI. Deny old code and refresh on both token route spellings and deny old access at GET UserInfo. Show distinct generations, zero releases or rotations and no subject response. |
| ENROLL-03 · Fresh consent and isolation | A consents again in its existing browser session. Its new code exchange and refresh succeed, and UserInfo returns only `sub`. The original B/I and A/J grants still work. An independently revoked A grant stays denied. |
| ENROLL-04 · In-flight decision | Pause code and refresh before final release and UserInfo after successful B05. Commit clear and re-enroll before the final Issuer decision and deny all three. Reverse the order on fresh fixtures. An already-authorized response may arrive later, and subsequent old-generation checks deny. Record decision and delivery separately. |
| ENROLL-05 · Persistence | Restart between clear and re-enrollment and again afterward. Separately delete and recreate A under the same ID. Old code, refresh and bearer stay denied. A legacy grant with unprovable generation requires fresh consent. Verify fresh consent succeeds without rebinding old grants. |
| ENROLL-06 · Private command retries | Lose the clear and re-enrollment replies. Replay each original command ID with identical arguments and obtain its original result with no extra transition. A distinct write at a stale expected client version conflicts. Check durable revisions, mutation counts and continued use of a fresh grant. |
| ENROLL-07 · Unavailable authority and offline expiry | Fail the required final read on otherwise valid code, refresh and UserInfo requests. Return 503. After recovery, definitively deny retired credentials. The enrolled offline verifier can still accept an old JWT within its trust window and must reject it at expiry. |

**Wire evidence** · Definitive code and refresh denials return HTTP 400 with only `{"error":"invalid_grant"}`. A definitive UserInfo denial is empty HTTP 401 with `WWW-Authenticate: Bearer error="invalid_token"`. On mandatory read failure, return HTTP 503 without a challenge or credentials. The token body contains only `{"error":"temporarily_unavailable"}` and the UserInfo body is empty. Verify `Cache-Control: no-store` on protocol responses and `Pragma: no-cache` on token responses.

**Review evidence** · Product/Identity and Issuer own qualification. Issuer supplies grant/enrollment comparisons, mutation counts and ordered policy-commit and final-decision receipts. Session supplies the B05 witness and Edge supplies redacted wire results. Release and conformance reviewers record seven individual verdicts with candidate, configuration, harness and supplement digests alongside the original RC1 score sheet. Use fixture labels and keep actual credentials and subjects out of the packet. [H16 evidence matrix](../h16-local-qualification/evidence-matrix.md#gate-enroll-01) · [MVP phase SPEC](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/SPEC.md#h16-re-enrollment-supplement)

<a id="production"></a>
### Production

**Role and composition** · Private Issuer publishes committed cleanup through B09, serves B11, uses B18 where the approved acknowledgment requires it, and checks B20/B21 for admission and recovery.

**Dependencies** · Control and independent custody, Jobs and Queue, signer and verifier policy, DO namespace continuity, owner-local barriers and a qualified transfer procedure.

**Exit criteria** · For the Stage-only Edge rehearsal, attest the existing Issuer writer, namespace and alarm before and after reversal. Retain a scoped write, a closed grant’s denial and a healthy neighbor on the original writer. For an intermediate production cohort, attach H19 signer-cutoff and H20 recovery receipts for its actual authorities. Qualify REVOKE-1 when journaled acknowledgment applies. A writer or namespace change requires a held H21 drain, transfer and reversal with predecessor exclusion. [Edge release gates](edge.md#production) · [Recovery approval](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0008)

**Temporary components and retirement** · The issuer and recovery custodians revoke old writer capability at handoff. Retain verification and lookup keys, tombstones, compatible readers and the alarm for their required horizons.

## Worker flow

```mermaid
flowchart TD
  start(["Named binding call or issuer alarm"])
  valid{"Caller capability, scope and schema valid?"}
  route{"Operation"}
  validate["Validate client, grant and live Session as applicable"]
  mint["Bind enrollment generation at consent or commit the scoped token attempt and receipt"]
  check{"B05 active and final Issuer fences and grant enrollment current?"}
  release(["Release approved OAuth response"])
  bad["Deny or quarantine eligible attempt or exact grant"]
  close["Commit exact fence closure and cleanup job"]
  journal{"Stronger acknowledgment required?"}
  append["Obtain independent receipt from Control"]
  confirm(["Return committed close or revoke result"])
  outbox["Publish eligible job from committed outbox"]
  cleanup["Advance bounded cleanup or reconciliation in issuer DO"]
  metadata["Serve public metadata from issuer-authorized state"]
  ops["Apply approved local administrative transition"]
  fail(["Return scoped denial, unavailable or pending outcome"])
  start --> valid
  valid -->|"No"| fail
  valid -->|"Yes"| route
  route -->|"Authorize or token"| validate --> mint --> check
  validate -->|"Challenge or safe protocol response"| release
  validate -->|"Invalid or unauthenticated"| fail
  validate -->|"Authenticated replay"| bad
  check -->|"Yes"| release
  check -->|"No or uncertain"| bad --> fail
  route -->|"Managed close or authenticated revoke"| lookup{"Existing close, live credential or unknown?"}
  lookup -->|"New exact close"| close --> journal
  lookup -->|"Recovered original close"| journal
  lookup -->|"Eligible unknown token, healthy coverage"| unknown(["Empty revoke success"])
  lookup -->|"Coverage uncertain"| fail
  journal -->|"Yes"| append
  append -->|"Confirmed"| confirm
  append -->|"Unavailable"| fail
  journal -->|"Baseline contract"| confirm
  close -.->|"Committed work"| outbox
  route -->|"Alarm or cleanup command"| cleanup
  cleanup -.->|"Scan committed outbox"| outbox
  route -->|"GET userinfo"| bearer["Verify access-purpose signature, exact client resource audience, requester, row and released receipt"]
  bearer -->|"Valid and bound to current requester"| live["Verify current B05 Session authority"]
  bearer -->|"Denied or unavailable"| fail
  live -->|"Active"| readGate{"Admission, enrollment generation, expiry, key, receipt, row and fences current?"}
  live -->|"Inactive or unavailable"| fail
  readGate -->|"Current"| scopeCheck{"Recorded scope includes openid?"}
  scopeCheck -->|"Yes"| claims(["Return exactly sub, no-store"])
  scopeCheck -->|"No"| limited(["Return profiled 403, empty body"])
  readGate -->|"Denied or unavailable"| fail
  route -->|"Discovery or JWKS"| metadata
  route -->|"Scoped admin or recovery"| ops
```

## Service binding API and callers

Use the [shared typed contracts](../service-contracts.md#shared-types). Private recovery and key administration have distinct capabilities. Typed request/response operations accept an exact route contract. Reconcile ambiguous commits by original attempt or operation ID.

```ts
type MetadataKind = "discovery" | "jwks"
type ChallengeRef = Scope & { kind: "login" | "consent"; value: string }
type ChallengeDecision =
  | { kind: "login"; subjectId: string; remember: false }
  | { kind: "consent"; grantScope: readonly string[]; remember: false }
type CleanupJob = { version: 1; issuerHandle: string; jobId: string; generation: number }
type CleanupResult = { state: "more" } | { state: "done" } | { state: "stale" }
// ClientCreate and SigningKeyPurpose use the shared binding types.
type CredentialRetirement = { scope: Scope; clientId: string; expectedVersion: string }
type JobQuery = { scope: Scope; job: CleanupJob }
type ClientStatus = { state: "absent" }
  | { state: "present"; version: string; credential: "active" | "retired" }
type JobStatus = { state: "due" | "running" | "done" | "stale" }
type IssuerMutation =
  | { kind: "initialize"; scope: Scope; profile: string }
  | { kind: "prepareKey"; scope: Scope; purpose: SigningKeyPurpose; expectedSignerVersion: string | null }
  | { kind: "publishJwks" | "activateKey"; scope: Scope; purpose: SigningKeyPurpose;
      expectedSignerVersion: string | null; keyRef: string }
  | { kind: "retireKey"; scope: Scope; purpose: SigningKeyPurpose; expectedSignerVersion: string; keyRef: string }
  | { kind: "emergencyRetireKey"; scope: Scope; purpose: SigningKeyPurpose;
      expectedSignerVersion: string; keyRef: string; incidentRef: string }
  | { kind: "hold" | "applyOwnerGeneration"; scope: Scope; writerGeneration: number }
type IssuerRecoveryArgs =
  | { kind: "bookmark"; scope: Scope }
  | { kind: "restore"; scope: Scope; recoveryRef: string }
  | { kind: "reconcile" | "reopen"; scope: Scope; holdGeneration: number }

export interface Protocol {
  token(scope: Scope, request: Request, call: Call): Promise<Response>
  userinfo(scope: Scope, request: Request, call: Call): Promise<Response>
  revoke(scope: Scope, request: Request, call: Call): Promise<Response>
  metadata(scope: Scope, kind: MetadataKind, call: Call): Promise<Response>
}
export interface BrowserProtocol {
  authorize(scope: Scope, request: Request, session: ScopedSession | null,
            call: Call): Promise<Response>
  readChallenge(ref: ChallengeRef, call: Call):
    Promise<Reply<{ subjectId?: string; requestedScopes?: string[]; requestUrl: string }>>
  acceptChallenge(ref: ChallengeRef, decision: ChallengeDecision, call: Call):
    Promise<Reply<{ redirectTo: string }>>
  closeSession(session: ScopedSession, closeId: string, call: Call):
    Promise<Reply<{ closeId: string; epoch: number; acknowledgment: "local" | "journaled" }>>
}
export interface Cleanup {
  advance(job: CleanupJob, call: Call): Promise<Reply<CleanupResult>>
}
export interface IssuerOps {
  apply(command: Command<IssuerMutation>, call: Call):
    Promise<Reply<{ state: string; publicKeyRef?: string; evidenceRef?: string }>>
  setClientResourcePolicy(command: Command<ClientResourceChange>, call: Call): Promise<Reply<{ version: string }>>
  provisionClient(command: Command<ClientCreate>, call: Call):
    Promise<Reply<{ clientId: string; clientSecret: string }>>
  retireCredential(command: Command<CredentialRetirement>, call: Call): Promise<Reply<{ retiredVersion: string }>>
  reissueCredential(command: Command<CredentialRetirement>, call: Call):
    Promise<Reply<{ clientId: string; version: string; clientSecret: string }>>
  jobStatus(command: Command<JobQuery>, call: Call): Promise<Reply<JobStatus>>
  redriveJob(command: Command<JobQuery>, call: Call): Promise<Reply<JobStatus>>
  clientStatus(scope: Scope, clientId: string, call: Call):
    Promise<Reply<ClientStatus>>
  operationStatus(query: OwnerOperationQuery, call: Call): Promise<Reply<OwnerOperationStatus>>
  status(scope: Scope, call: Call): Promise<Reply<Probe>>
}
export interface IssuerRecovery {
  apply(command: Command<IssuerRecoveryArgs>, decision: DecisionProof,
        call: Call): Promise<Reply<{ evidenceRef: string }>>
}
```

| Caller | Entrypoint and authorization |
| --- | --- |
| Edge | **B03** `Protocol` for token, grant-specific revocation, GET userinfo and approved metadata. Edge supplies the admitted route scope. Issuer derives client context, token eligibility and resource policy from authenticated protocol data and current owner state. |
| Session | **B04** `BrowserProtocol` for authorize/resume, scoped challenge reads and acceptance, and managed session closure. Session constructs the identity tuple. Issuer verifies current scope and release conditions. |
| Jobs | **B11** `Cleanup.advance` for a committed job reference. An opaque DO handle can select an instance in the correct namespace. The instance checks exact job ID, expected generation, scope and close state before any write. |
| Control and its Workflows | **B15** `IssuerOps` for approved client, issuer profile, signer and generation operations. `IssuerRecovery` requires an independent decision. Provisioning delivers the plaintext secret only through a direct authorized response. Query client status on ambiguity. |
| Cloudflare runtime | The issuer DO alarm calls the local reconciliation or outbox path. No Queue batches, public HTTP routes or independent Workflow triggers enter the Worker. |

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | **B05** `SESSION_AUTHORITY` → Session `SessionAuthority.verify`. **B18** `CLOSURE_JOURNAL` → Control `ClosureJournal.appendClosure` when the stronger acknowledgment profile is approved. **B20** `CONTROL_ADMISSION` → Control `Admission.current`. **B21** `RECOVERY_REPLAY` → Control `RecoveryReplay.page` under hold. |
| Workflows | Triggers none. Control coordinates stateful changes through the scoped bindings above. |
| Enqueue / dequeue | **B09** `CLEANUP_QUEUE` producer. Emit `CleanupJob` after the fence/job transaction. DO alarm rediscovers unpublished or stalled work. Dequeues none. |
| Durable Objects | **B07** `ISSUER` → `Issuer` SQLite class keyed by canonical issuer. It owns clients, flow/consent, keys, token lineage, receipts, fences, cleanup jobs and schema. Qualify atomic commit, rollback and restart against the pinned Wasm path. |
| K2 Streams | None. The outbox and Queue carry bounded wakeups. |
| Secrets Store | `HYDRA_SYSTEM_SECRET`, `HYDRA_COOKIE_SECRET`. Bind only to Issuer in the expected environment. The journaled profile adds a versioned, issuer-only `ISSUER_CLOSE_LOOKUP_KEYS` binding for scoped keyed token lookups. Load validated key material before entering synchronous SQLite/Wasm writes. |
| Basin Pipelines, Streams, or Sinks | None. The archive is delivered by Logpush. |
| D1 SQLite | None. All issuer transaction data stays in its SQLite DO. |
| MoQ Relay | None. |
| Workers KV | None. Active signer, policy, generation and fences use authoritative SQLite reads. |
| Other | Logpush → R2 at account level. |

## Secrets, vars, config, domains and routes

| Environment | Domain / routes and Worker name |
| --- | --- |
| Production | Private, no HTTP domain or public routes. `mapi-hydra-private-issuer-<commit_hash>`. |
| Preview (Dev/Test) | Private isolated deployment. `mapi-hydra-private-issuer-dev-<slot>-<commit_hash>`. Synthetic issuer, clients, secrets and DO namespaces. |
| Staging | Private. `mapi-hydra-private-issuer-staging-<commit_hash>`. Link to the matching Stage Session and simulated recovery authority. |

- **Vars** · `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, pinned `HYDRA_PROFILE`, supported `ISSUER_SCHEMA_VERSION` and accepted Queue envelope versions. Pin the independent approval trust roots and audience, accepted B20 writer identity, and closure acknowledgment mode in each environment. Maintain strict writer-barrier readiness. Disable `workers_dev` and `preview_urls`. Exact existing input names and class history come from the [candidate config](../../../../src/workers/hydra-issuer/wrangler.jsonc).
- **Secrets** · `HYDRA_SYSTEM_SECRET` and `HYDRA_COOKIE_SECRET` use environment-specific scoped bindings. Reusing or transferring an existing namespace requires the matching key material and compatible derivation. Keep private signing keys encrypted in issuer SQLite. [Secrets Store](https://developers.cloudflare.com/secrets-store/integrations/workers/)
- **Flagship** · No direct binding. Edge may select a tested composition against the single current issuer authority. Keep auth, epoch, mint, signer and acknowledgment conditions in the owner. Transfer and drain issuer namespace authority as a coordinated release. [Shared release contract](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract)
- **Public contract** · Edge owns public issuer URLs. Prepare eligible JWKs before public admission and qualify cache overlap and retirement. Keep internal protocol methods, challenge operations, cleanup and key administration private. [Key rotation flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/key-rotation.md)

## Userinfo, close receipts and signer retirement

### Signed access issuance

Issuer derives `U = I + "/userinfo"` from the registered canonical issuer `I`. Store exactly one eligible default per `(I, client_id)` in issuer SQLite. Check authorization and token requests, including aliases, for the presence of `resource` or `audience` before grant mutation. Reject either with `invalid_request` even when empty, repeated or equal to U. Authorize uses a direct error until the callback is trusted. At consent, bind exactly `[U]`, the effective scopes and the private enrollment generation to the grant. A private, version-checked policy command atomically retires that generation on clear. Keep enough lineage in issuer SQLite to allocate a never-reused generation after restart or deletion and recreation under the same client ID. Re-enrollment at the same URI requires fresh consent. The generation stays private to Issuer. [Accepted enrollment amendment](../../adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md#amendment-to-adr-0002)

A missing or ineligible default yields `access_denied` at a trusted callback. At code exchange and refresh, require the stored singleton and grant generation to match the active client enrollment. A definitive mismatch or unprovable legacy generation returns `400 invalid_grant`. Refresh accepts omitted or equal scope sets. A differing explicit set yields `400 invalid_scope`. Sign the access JWT with the access key and `aud: [U]`, and the ID JWT with the ID key and `aud: [client_id]`. Require S256 and zero reuse grace. The opaque rotated refresh lifetime is at most 24 hours from mint and bounded by grant/session eligibility. Count settlement, release decision and HTTP delivery separately. [Accepted refresh and revoke semantics](../../adrs/hydra/0004-refresh-rotation-and-revocation.md) [Audience and grant flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/signed-grant.md) · [Wire profile](../../adrs/hydra/0001-signed-token-format-and-keys.md)

Persist the token mutation, attempt and access-signature digest linkage in the same issuer SQLite transaction. Buffer the response in the request. Release only after the current B05 Session result and the final issuer-local comparison of the active access row, exact digest/attempt, grant epoch, grant generation against the currently eligible enrollment, and writer admission permit it. A clear committed before this decision wins even if the same URI was re-enrolled in the meantime. Record the release decision before returning the response. Keep the raw access token out of durable receipts, telemetry and async payloads. An unavailable or uncertain required check yields a credential-free outcome and uses the original attempt for reconciliation. [Access receipt evidence](../../../reports/hydra/access-receipt-local.md) · [H16 implementation contract](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md)

### Live bearer checks and GET userinfo

1. Admit the profiled route and current project/issuer scope. Read the expected audience, token use, algorithm, key eligibility, TTL/clock policy and required scopes from the selected issuer/resource policy. The request and token claims carry inputs to validate.
2. Verify the complete signed access token. Resolve the key by (canonical issuer, access purpose, kid) using a read-only lookup. Verify signature, access-token use, canonical issuer, exact singleton audience [U] for this client, subject and time claims. Resolve the validated stored requester with the pinned Fosite access path and compare its client, subject, grant and scopes with the verified token and policy. A missing, ineligible or foreign key causes denial against healthy key storage. An unavailable key authority fails closed as unavailable.
3. Require the exact signature-linked **released** attempt, active access row and current open grant at the same epoch and project generation. Resolve the bound Session tuple from this record and obtain current B05 status. Missing links, including legacy access tokens without a release receipt, fail the live check. Inactive or mismatched Session denies use. Unavailable mandatory authority yields a bounded unavailable response.
4. Immediately before claims or an approved live protected response may leave the authority, check current admission, client eligibility and the grant’s enrollment generation against the active generation, then revalidate the access row, receipt, token/key eligibility and exact grant/session fences in a single issuer-local read turn. Return insufficient scope only for an otherwise valid, current bearer. A close that commits before this decision wins. A response admitted earlier can still be in transit. Check the authority anew for each request. Keep lookup, introspection, key reads and response authorization read-only. Provision signing material on the private key path.

`Protocol.userinfo` is the B03 entry point for the signed profile. Only after the final local read, require `openid`. A mismatch between token and recorded scopes already failed requester validation. In v1 only UserInfo uses this public live check. A success contains exactly the issuer-bound `sub`, which the RP compares with its verified ID token. Offline verifiers use the separately approved key-cache and expiry windows.

Use the [Edge response contract](edge.md#public-response-contract) for 400, 401, 403, 503 and no-store behavior. The release candidate must pass BEARER-1 plus missing key with unchanged key state, empty or foreign audience, expired/wrong-use token, missing or unreleased receipt, stale generation, closed grant and unavailable Session. Hold a request between B05 and the final local check, close its grant, and observe a claim-free denial while the neighboring grant remains usable. Verify discovery/JWKS and the live path against the claims, algorithms and timing frozen at H15. [Live-check implementation task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-live) · [Userinfo flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/userinfo.md) · [Shared fixtures](../service-contracts.md#compatibility-and-fixtures)

### Closure receipts and signer retirement

For a known token under the journaled profile, authenticate the client and look up both live credentials and retained close records. In the closure transaction write a restricted, keyed token lookup scoped to issuer and client, mapping the credential to the close ID, epoch and pending acknowledgment. Cover recognized credentials of the closed grant through the approved retry/restore horizon. Delete active rows and write the durable outbox row in that same transaction. Publish to the Queue after commit. Retry of a pending close resumes B18 with the original ID. On a durable independent receipt record confirmed status and allow profiled success. Truly unknown tokens follow the ordinary RFC 7009 success rule under healthy admission. If completeness of the lookup or required journal coverage is unknown, keep the affected scope unavailable. Never let a missing active row upgrade pending closure to confirmed. Retain lookup key versions through their data horizon. [Independent closure flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/independent-revocation-evidence.md) · [Recovery contract](../../../../.agents/plans/hydra/docs/recovery.md)

B20 and the local writer fence govern protected admission. During recovery, reconcile B21 records under hold before admitting the new writer. For the RC1 signed profile, initialize both signing purposes through guarded key operations. A null expected signer is valid only for initial provisioning of an empty purpose, through first activation. Retiring an old key requires an active replacement and the exact old key reference. Ordinary rotation prepublishes for at least 60 seconds and retains the old public key for at least 330 seconds after switching. Serialize publication of the union of eligible keys from both purposes in the DO so concurrent rotations preserve both lanes. Public JWKs expose only `kty,use,alg,kid,n,e`. The owner verifies purpose using private key inventory. JWT keys are independent of writer-proof and lookup keys. Emergency retirement disables the affected signing version and online use under a scoped Control decision and an expected-version comparison, checks the verifier/cache exposure, and records the remaining offline expiry horizon. Affected issuance stays held if replacement key or verifier evidence is missing. [Key rotation flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/key-rotation.md)

**Writer credential.** Bind a release-specific `WRITER_SIGNING_KEY` to this state-owning deployment. Register the public verification key and admitted writer generation under independent release custody. Sign the scoped operation at the Worker-to-DO write boundary. The DO rejects legacy unsigned commands and retired writer keys. Alarms and resumed steps verify their persisted generation before effect. [Writer admission](../stateful-release.md#writer-admission)

## Observability and detection

Use [shared Logs, Traces, Issues, and Logpush → R2](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline). Include issuer Worker, issuer DO and alarm evidence. Emit neither credential signatures/digests nor raw tokens, claims, keys, codes, sessions, or challenge values. The authorized receipt store carries recovery evidence.

| Signal | Required evidence |
| --- | --- |
| <a id="sig-issuer-trace"></a>Traces | Client/flow validation, initial and final Session verify, issuer DO/Wasm transaction and release result, recovery hold, revoke close, outbox publish, cleanup advance and optional independent append. Use safe timing stages. |
| <a id="sig-issuer-log"></a>Logs and Issues | Emit one bounded result per operation, including reserved/committed/released/denied or quarantined outcomes where applicable. Distinguish invalid OAuth, bearer validation stage/outcome, authority unavailable, unknown commit, epoch mismatch and storage fault. Group unexpected sanitized runtime errors in Issues. |
| <a id="sig-issuer-metrics"></a>Metrics | Operation and outcome counts, release/denial rates, live-authority timing, transaction/DO latency, Worker CPU, revocation close and journal failures, oldest due outbox age and reconciled attempts. Healthy means runtime and DO serve a bounded state probe. Ready for mint means current writer, compatible schema, current authority and usable signing state. |
| <a id="gate-issuer-alert"></a>Issue detection and release check | Page immediately on any release after fence closure, receipt mismatch on a released outcome, or unexpected signer material in telemetry. Compare authoritative commit and release order for the exact grant and epoch. Page on a sustained 1% unexpected issuer failure rate over 5 minutes with at least 100 calls, or 3 consecutive approved synthetic failures. Check serving version, receipt stages and owner readiness before closing or reconciling the scope. |
| <a id="gate-issuer-archive"></a>Archive verification | Run exchange, refresh, denied release and cleanup against synthetic data. Join the release/close result to the approved R2 records and verify redaction. Include a queue-send failure and writer-hold probe. |

### MVP final enrollment decision evidence

Keep separate run IDs for the I11 placement trial and the H18 release window. Issuer owns the mutation receipt and final enrollment verdict. The caller supplies an independent wire receipt under the same case or scheduled ID. Keep raw enrollment generations inside Issuer and use protected references for the join. [Telemetry contract](../../../../.agents/plans/hydra/docs/telemetry.md#issuer-and-caller-receipts)

- **I11 placement.** Retain both arm manifests and all 12 ENROLL-04 results. On native A and variant B, run code exchange, refresh and canonical GET UserInfo in both clear-first and decision-first order. Link the final active B05 Session check to the policy commits and final decision using acknowledged barriers and Issuer-local sequence numbers. For code and refresh record the original consumption or rotation, the T08 enrollment and fence verdict, and the release count (zero if clear wins, one if release wins). For GET record U05 deny or allow and zero authorization writes in either order. Adoption requires six witnessed passes per arm and the other I11 guardrails. An unproven order leaves parity inconclusive. A clear-first credential release or subject disclosure vetoes adoption. [I11 placement ledger](../h18-hosted-runtime/evidence-matrix.md#i11-placement-evidence)
- **H18 release.** Score 97 scheduled #135 observations on the selected signed pair. Exclude I11 fault traffic from release counts and latency. For each of the 12 healthy sequential refreshes link the original rotation receipt, final B05 and T08 enrollment and fence decision with its release count to the caller’s HTTP or transport outcome and full-body RC1 verdict. If the reply is lost, preserve Issuer’s settlement and the caller’s failed delivery, stop the chain and reconcile the original attempt. [H18 refresh acceptance](../h18-hosted-runtime/evidence-matrix.md#gate-h18-refresh)
