# Hydra service and event contracts

Proposed v1 for the five-Worker target. Start with the [architecture chapter](README.md) or the [public profile](../../../.agents/plans/hydra/docs/source-spec.md). The Worker specs own their named method signatures. This chapter owns shared envelopes, delivery rules, compatibility and acceptance fixtures.

## Shared types

The TypeScript sketches specify wire contracts and proposed named Worker entrypoints. Use Wrangler-generated binding types when implementing them. Bind each caller to the narrow entrypoint in its environment and authorize scope again at the receiver. Generate correlation context inside the trusted service path. Rejection and conflict are typed results. RPC failure or timeout on a mutation is an unknown outcome until the owner resolves the original operation ID. Keep browser and OAuth responses on the typed request/response entrypoints.

```ts
type SigningKeyPurpose = "access" | "id"
type ClientCreate = {
  scope: Scope; clientId: string; name: string; redirectUris: string[]
  resourcePolicy?: "issuer-userinfo-v1"
}
type ClientResourceChange = {
  scope: Scope; clientId: string; expectedClientVersion: string
  resourcePolicy: "issuer-userinfo-v1" | null
}
type RouteTarget = Scope | { origin: string }
type WriterProof = { release: string; writerGeneration: number; keyId: string;
  operationId: string; expiresMs: number; signature: string }
type Call = { version: 1; requestId: string; deadlineMs: number; writerProof?: WriterProof }
type Scope = { projectId: string; issuer: string; generation: number }
type ScopedSession = Scope & { subjectId: string; sessionId: string }
type Failure = "invalid" | "unauthorized" | "conflict" | "held" | "unavailable"
type Reply<T> = { ok: true; value: T } | { ok: false; reason: Failure }
type Command<T> = {
  operationId: string
  expectedGeneration: number
  args: T
  authorizationRef: string
}
type DecisionProof = { decisionId: string; signedDecision: string }
type Probe = { healthy: boolean; ready: boolean; reason?: string }
type OwnerOperationQuery = {
  operationId: string
  target: Scope | { origin: string }
  authorizationRef: string
}
type OwnerOperationStatus = {
  state: "pending" | "applied" | "denied"
  evidenceRef?: string
}
```

`deadlineMs` is an absolute UTC Unix timestamp in milliseconds. `generation` is the project owner generation. Issuer and lifecycle commands also carry the relevant writer, signer or hold generation where indicated. `authorizationRef` resolves to verified, scoped evidence. The reference alone carries no authority. A receiver validates the named capability, operation, expected scope, and required decision proof. Privileged methods use a stable operation ID across recovery and retries.

B13/B14/B15 key operations bind issuer, purpose and expected per-purpose version in the authorized intent and argument commitment. A retry that substitutes another purpose conflicts.

For the signed MVP, Issuer owns the close acknowledgment. A known owned grant closes durably before empty 200, and mandatory lookup/close uncertainty yields 503. B18/B20/B21 specify the later independent recovery contract. Healthy refresh reuse settles once, with zero or one releases according to close order. [ADR 0004](../adrs/hydra/0004-refresh-rotation-and-revocation.md)

## Signed grant enrollment

| Boundary | Owner decision and observable result |
| --- | --- |
| Private provisioning → Issuer (target B13/B15) | At creation, explicit `issuer-userinfo-v1` opts the client in. Omission preserves legacy creation without signed eligibility. For an existing client, `setClientResourcePolicy(Command<ClientResourceChange>, Call)` takes an operation ID, exact expected client version and policy or null. On a matching new command, Issuer atomically clears or enrolls and records the resulting version. An authorized same-ID, same-argument retry returns its original result after reply loss. Conflicting arguments or a distinct stale-version write yield conflict without another transition. H16 uses the current private owner procedure. |
| Consent (B04) → Issuer SQLite (B07) | Session supplies approved scopes and verified identity. Issuer derives its canonical UserInfo URI and stores the singleton audience, scopes and active enrollment generation on the grant. A clear permanently retires that generation for the canonical issuer and client ID. Keep enough lineage to prevent reuse across restart and client deletion/recreation. Fresh consent in the existing browser session is required even when re-enrollment derives the same URI. |
| Code exchange or refresh (B03/B05/B07) | For canonical and alias token routes, check grant eligibility before mutation. After live Session verification, compare the grant generation to the **currently eligible enrollment** again in the final Issuer release decision with admission, receipt, active row and fences. A definitive enrollment mismatch or unprovable legacy generation returns 400 with only `{"error":"invalid_grant"}`. Required-read failure returns 503 with only `{"error":"temporarily_unavailable"}` and no challenge. Settle uncertain attempts under their original IDs. |
| GET UserInfo (B03/B05/B07) | B05 returns scoped Session status. After an active result, Issuer performs one final read of enrollment, receipt, row, key, expiry and fences. A retired, absent or unprovable grant generation yields empty 401 with `WWW-Authenticate: Bearer error="invalid_token"`. A required read that cannot decide yields empty 503 without a challenge. Only an otherwise current grant reaches the `openid` check and subject-only success. |

If clear commits before a final decision, the old grant is ineligible even if re-enrollment has already committed. Record decision and HTTP delivery separately. The grant’s enrollment generation stays in private Issuer state, distinct from the project generation, grant epoch and expected client version. Public claims and B05 carry no enrollment counter. All protocol responses use `Cache-Control: no-store`, with `Pragma: no-cache` on token responses. Offline verifiers retain their existing trust and expiry bounds. [Issuer’s seven H16 cases](workers/issuer.md#h16-re-enrollment-checks) · [Grant decision chart](../../diagrams/hydra-cloudflare/flow-analysis/flows/signed-grant.md#final-enrollment-check) · [UserInfo decision chart](../../diagrams/hydra-cloudflare/flow-analysis/flows/userinfo.md#post-b05-enrollment-decision)

## Edge composition and release authority

| Gate | Who acts and what the decision covers |
| --- | --- |
| Stage-only Edge rehearsal | Edge, Session and Issuer owners attest baseline and candidate bindings, existing writers, namespaces and SDK digests. Route only an isolated synthetic Stage cohort. Keep issuer alarm cleanup and scoped operator procedures. Run SDK-1 and RC1 on both paths. Reverse after a scoped write and verify its survival, an open login’s asset, a closed grant’s denial and a live neighbor. Record both writer identities and fallback/hold behavior. |
| Intermediate production cohort, before qualification | The Hydra release reviewer and application owner jointly approve the exact cohort and its gate. Record permitted routes/features, binding sets, writers, operators for deferred roles, operating bounds, stop conditions, fallback and rollback. |
| Intermediate production cohort, before exposure | Match evidence to the exact candidate and fallback. Attach actual H19 signer and H20 recovery receipts, state continuity, bounded alarm/backlog and same-ID retries, rollback readers, per-role redacted R2 delivery and ongoing on-call acknowledgment. Before any writer or namespace change, prove held H21 drain, transfer and reversal. The reviewer records pass or hold. The application owner separately authorizes live movement and any later reopening. |
| Full five-Worker H21/W-004 | Require H19/H20, RELEASE-1 in both directions, JOB-1 settlement/redrive, ADMIN-1 resumable Workflows and operational evidence for all five roles. |

Within an admitted cohort, Edge evaluates Flagship once per routed request. Reject an unlisted or ineligible selection. On evaluation failure use only the named, qualified same-environment baseline with admitted writers. Hold affected traffic when no such baseline exists. B08 serves a supported page’s immutable SDK digest across a switch and reversal without another flag lookup. Approval records are release controls. No public request or flag can authorize a writer or reopen traffic. [ADR 0006](../adrs/hydra/0006-worker-split-and-release-selection.md#intermediate-production-cohort-gate) · [Release decision chart](../../diagrams/hydra-cloudflare/flow-analysis/flows/public-edge.md#stage-rehearsal-and-production-approval)

## Calls, versions and authority

Receivers validate exact field types, supported version, sizes, canonical HTTPS origin, environment, action, and target generation before effects. Bindings choose a named capability. Obtain the serving release from the approved deployment identity and verify scope at the data owner. Browser-supplied request IDs, proof, generation and release headers never authorize an operation. Require writerProof on authority-originated mutations such as B04 close/challenge acceptance, B15 owner mutations and B18 append, and on the subsequent Worker-to-DO write. Verify against canonical signed fields including target, method and argument commitment. Browser/RP protocol calls enter as untrusted input and undergo the full current owner authorization. Jobs only supplies a candidate ledger reference. Neither can present a writer grant. State owners use release-scoped signed Worker-to-DO commands and a durable generation barrier as specified in the [release runbook](stateful-release.md#writer-admission). Derive the mutation key from environment, scope, command kind and stable operation ID. Atomically store the canonical argument commitment and result with the effect. Same key and different arguments yields conflict. Exclude plaintext secrets from receipts. For secret-bearing arguments use a keyed commitment retained only within the approved retry window.

Use a single absolute deadline across synchronous hops. The caller caps it at the operation budget and the receiver enforces the remaining time before starting work. Initial Stage budgets are 2 seconds for authority and status reads, 10 seconds for the whole online protocol request, and 30 seconds per administrative or cleanup step. Measure before adopting production values. A timeout after dispatch leaves settlement unknown. The owner can finish a dispatched write. Only repeat an explicitly replay-safe command with the original key. A public token request never retries a mint or reconstructs a lost credential response.

## Binding catalog

The identifiers also appear in the [architecture diagram](../../diagrams/hydra-cloudflare/flow-analysis/architecture.html) and [data inventory](../../diagrams/hydra-cloudflare/flow-analysis/data-and-security.md#recommended-bindings). Budgets below use the enclosing deadline. Owner operations that authorize a result compare current generation and local fences again at commit or release.

| ID and path | Payload and scope | Result, retry and settlement owner |
| --- | --- | --- |
| B01 browser/RP → Edge | Canonical host, exact method/path, bounded public input per profile | HTTP protocol result. RP may repeat an authenticated revoke. Browser logout uses the original session proof. Edge never blindly repeats a credential exchange. |
| B02 Edge → Session Browser | Origin lookup, then route scope and allowlisted request | RouteView or bounded HTTP response. Edge may repeat a lookup within deadline. Session owns browser mutation recovery. |
| B03 Edge → Issuer Protocol | Scoped token/revoke request, metadata kind, or GET userinfo bearer header | Issuer returns protocol HTTP. Metadata and userinfo are read-only in the target. Only an authenticated scoped revoke can resume a pending close. |
| B04 Session → Issuer BrowserProtocol | Exact challenge and decision, authorize context or persisted logout close ID and tuple | Issuer owns challenge and grant outcomes. Lost challenge acceptance reconciles at the original flow or requires fresh authorization. Close replay returns the original epoch and required acknowledgment class. |
| [B05 Issuer → SessionAuthority](#b05-session-verification-evidence) | Issuer-derived scoped subject, session and project generation | Session returns active, inactive or unavailable. Inactive and unavailable have distinct protocol outcomes. On the signed path, an active final check hands control back to Issuer for its enrollment and grant decision. |
| B06 Session → Registry / NextgenApplication | Canonical origin, project, owner generation and authorized operation | Registry owns routing. Current project owner owns user/session changes and logout receipt. Conditional transition and receipt commit together per DO. |
| B07 Issuer → Issuer DO | Canonical issuer, scoped command and writer generation | DO owns enrollment lineage, final code/refresh release and post-B05 UserInfo checks, grant/receipt settlement, closure tombstones and cleanup cursor. Reconcile ambiguous writes here. |
| B08 Edge → Assets | Approved immutable SDK digest in path and local release manifest | Return exact public bytes or 404. Active Edge deployments retain all SDK digests for supported in-flight pages. |
| B09 Issuer → Cleanup Queue | v1 CleanupJob from committed issuer outbox | Alarm scans due jobs. Unknown publication keeps work eligible and can produce duplicate deliveries. |
| B10 Queue → Jobs | Broker batch of v1 envelopes, per-message attempt and handle | Jobs settles each delivery individually. Invalid/unknown version uses bounded retry and configured DLQ. |
| B11 Jobs → Issuer Cleanup | Exact issuer handle, job ID, generation | Issuer advances from its durable cursor under a transaction. Only more-work, done or verified-stale results authorize settlement. |
| B12 Jobs → Cleanup Queue | Same envelope after durable progress | Jobs acknowledges the prior delivery after a successful send. Retry after unknown send. Duplicate continuations use the current cursor. |
| B13 private management caller → Control | Authenticated operator, verified authorization ref, exact environment, scope, action, operation ID | Durable intent/status or synchronous sensitive result. Lost one-time secret requires scoped retirement/reissue. |
| B14 Control → lifecycle Workflows | Versioned kind, scoped intent ref and stable instance ID derived from operation | Control writes intent first, finds/creates the same run, and compares owner receipts before replaying each effect. Workflow state carries references. |
| B15 Control / Workflow → SessionOps, IssuerOps or owner recovery | Scoped command, operation ID, expected owner/writer/signer generation as applicable, independent decision for protected actions | Read original operation status after timeout. Recovery uses a separate named binding per owner. Cleanup inspection and redrive use scoped IssuerOps. |
| B16 Control → ControlState | Environment and scope, prior generation, intent/hold/decision/closure key | DO conditionally records accepted, applied and acknowledged states. Duplicate matching evidence returns the original receipt. |
| B17 independent approver → Control | Signed decision for exact action, target, actor, operation, hold generation, checkpoint and expiry | Trust root and audience pinned by environment. Same signed decision can finish its original operation. Reuse for another purpose is denied. |
| B18 Issuer → Control ClosureJournal | Close ID, scope, epoch and replay material in independently durable custody | Append idempotently. Receipt means replayable evidence has committed. A conflict holds the scope. On ambiguity retry original append before strong success. |
| B19 Cleanup Queue → DLQ | Original exhausted message | Broker moves delivery. Operations inspects under scoped broker access, reconciles with Issuer before redrive, then records its disposition. |
| B20 Session / Issuer → Control Admission | Environment-bound target, current hold and admitted writer identity | Read-only, strongly current, returning the admitted writer for the authenticated owner role. Missing/unavailable leaves protected operations held. Receiver also enforces its local barrier. |
| B21 Session / Issuer recovery → Control RecoveryReplay | Exact scope, recovery operation, hold generation, owner audience, restore decision, ordered cursor | Under hold only. Read minimized typed closure records to the owner over a private call. Control decrypts journal records at read time. Each page uses the recipient-specific sequence. Check continuity and terminal high-water mark. Owner persists an applied cursor with its effects and can resume after interruption. |

### B05 Session verification evidence

On the signed MVP pair, Nextgen in the MaPi app supplies the Session witness. Join the following observations by protected run, case and phase references. Only bounded Session status crosses back over B05. The grant-bound enrollment generation stays in Issuer. [Live Session flow](../../diagrams/hydra-cloudflare/flow-analysis/flows/live-session-verification.md#signed-mvp-handoff) · [Session Worker evidence](workers/session.md#mvp-session-verification-evidence)

| Witness | What to record for one request |
| --- | --- |
| Session check | For eligible code exchange and refresh, T04 precedes consumption or rotation and T07 follows the original mutation and receipt commit. Canonical GET UserInfo has one U04 after token and released-receipt verification. Record the verifier result, bounded answer Issuer used and elapsed wait per phase. Mark skips, timeouts and late replies explicitly. |
| Final Issuer decision | After active T07, T08 compares the grant-bound generation with the currently eligible enrollment and checks admission, the exact attempt and receipt, active row and fences. Record the verdict and release count for the original mutation. After active U04, U05 rechecks enrollment and bearer validity before the scope check. Record the read verdict and zero authorization writes. A failed required read preserves the active B05 witness and yields a separate Issuer unavailable verdict. |
| Caller delivery | Under the same case reference, the independent caller records HTTP status or transport outcome, elapsed time, and the header and full-body RC1 verdicts for a received response. A lost reply after T08 release records both the confirmed release and failed delivery. |

**I11 placement** requires 12 ENROLL-04 results in its fault window. Native A and variant B each run code exchange, refresh and canonical GET UserInfo in both clear-first and decision-first order, with active final B05 and intact transport. Witness the order from the policy commits and Issuer decision. Each result needs a Session witness, Issuer readback and caller observation. An unproven order leaves placement inconclusive. [I11 case oracles](wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

**H18 release** scores 97 scheduled caller observations on the selected signed pair in the separate #135 window. Only the 12 healthy sequential refreshes exercise B05. Attach both T04 and T07, the original rotation, T08 verdict and release count, and caller delivery to **one** scheduled ID per refresh. On reply loss, stop the chain and reconcile that attempt. I11 results contribute to neither H18 counts nor caller latency. [H18 workload and score sheet](h18-hosted-runtime/evidence-matrix.md#scored-workload)

## Compatibility and fixtures

A producer declares its emitted schema and a receiver its accepted versions. For a new version, first deploy and prove a reader for v1 and v2, then enable the v2 producer. Drain or reconcile v1 broker messages, DLQ entries, outbox rows and Workflow checkpoints before removing its reader. For incompatible RPCs, add a versioned capability, bind verified pairs, migrate callers and retire the old capability after drain. Preserve immutable SDK URLs and OAuth aliases for admitted flows. Rehearse old producer/new reader, new producer/old reader with the new version disabled, and rollback with a pending receipt. Unsupported data stays pending or goes to the bounded DLQ path. No default coercion of versions or generations.

Synthetic acceptance fixtures below are implementation inputs. Use opaque fixture references and run against adjacent grants/projects. Capture artifact digests, serving version IDs, state transitions, and redacted outcomes.

| Case | Input or interruption | Expected observation |
| --- | --- | --- |
| SDK-1 | Login page pins digest A. Flip Flagship to B before SDK fetch. | Same URL still returns digest A on either admitted Edge. Unknown digest yields 404. |
| ENROLL-01 through ENROLL-07 | Cleared client, untouched grants through same-URI re-enrollment, fresh consent and neighbors, both decision orders, restart/recreation and legacy rows, private command retry/conflict, authority outage and offline expiry. | On the same H16 candidate, release and conformance reviewers score seven supplemental verdicts alongside the 17 frozen RC1 cases. Join redacted Edge wire results with Issuer generation comparisons, mutation and decision receipts, and Session’s B05 ordering. [Case-by-case oracles](workers/issuer.md#h16-re-enrollment-checks) |
| BEARER-1 | Signed access token, granted userinfo audience, openid scope, released matching receipt, live owner | 200 with exactly the matching sub. With a controlled missing-openid grant, closure yields 401, unavailable required live state yields 503, and an otherwise current grant yields 403 after the final local read. All denials are empty and no-store. [Exact challenges](../adrs/hydra/0003-public-routes-and-error-responses.md) · [Executable design checks and H16 cases](../adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases) |
| CLOSE-1 | Session commits logout intent, Issuer closes, reply lost. Repeat with same proof and close ID, then lose deletion response. | One epoch, one job per intended work item, original session deleted once, retry can finish cookie clearing. Neighbor remains usable. |
| REVOKE-1 | Known scoped token closes locally, journal result is lost, token rows removed. Retry with original client and token. | Match durable tombstone, resume same close, return 200 only after required receipt. A truly unknown credential returns profiled 200 under healthy admission. Foreign client cannot reopen, mutate or learn another closure. |
| JOB-1 | Deliver twice `{"version":1,"issuerHandle":"test-i","jobId":"test-j","generation":7}`, interrupt continuation acknowledgment | Cursor advances transactionally. Only done/stale or accepted continuation can acknowledge. A v99 or malformed envelope hits DLQ. Redrive after alarm completion produces a terminal disposition. |
| ADMIN-1 | Lose provisionClient response, then retry operation ID with altered redirect URI | Conflict with original intent. Status discloses presence/version only. Retire original credential before issuing a replacement under separate authorization. |
| RESTORE-1 | Restore snapshot taken before acknowledged revoke, separately restart an owner during replay | Both owners remain held. With contiguous independent evidence, replay reinstates exact closure and preserves neighbor. Remove evidence or reuse restore approval for reopen and admission stays closed. |
| RELEASE-1 | After class transfer call through an old binding and deliver an old alarm, Queue delivery and Workflow step | Stale writers cannot change protected state. Authorized new reader can reconcile a version-compatible pending job. Verify in both transition directions. |

[Worker specifications](README.md) · [Stateful release and rollback](stateful-release.md) · [Cloudflare Queue delivery](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) · [Workflow step retries](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)
