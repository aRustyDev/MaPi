# Hydra Session Worker specification

**Visibility** · Private Worker bindings. **Production name** · `mapi-hydra-private-session-<commit_hash>`.

Session owns project routing, Nextgen login and session writes, cookie and CSRF verification, and the Hydra browser bridge. Pass only owner-derived session identity to Issuer. Complete managed logout after the Issuer returns a committed close. [Login and session flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/nextgen-session.md) · [Live verification flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/live-session-verification.md) · [Managed logout](../../../diagrams/hydra-cloudflare/flow-analysis/flows/managed-logout.md)

[Target architecture](../README.md) · [Service and event contracts](../service-contracts.md) · [Stateful release and rollback](../stateful-release.md)

## Stage specifications

These stage contracts describe the role and its serving composition. Stage evidence is specific to the identified candidate and environment. All deployed Workers enable observability. [Stage dependencies](../../../../.agents/plans/hydra/phase/INDEX.md#stage-dependencies) · [Temporary work register](../../../../.agents/plans/hydra/delivery/transitional-work.md)

<a id="poc"></a>
### PoC

**Role and composition** · A local authority fixture supplies synthetic identity and session results to the issuer experiment.

**Dependencies** · Disposable issuer and SQLite state with active, inactive, unavailable and wrong-project fixture tuples.

**Exit criteria** · The fixture distinguishes all four outcomes and does not release a credential for an ineligible tuple. Preserve candidate-specific evidence.

**Temporary components and retirement** · Build and test owners exclude fake bindings, seeded identities and fault controls from the retained release while keeping the local harness.

<a id="prototype"></a>
### Prototype

**Role and composition** · Nextgen in the public MaPi app owns project registry, browser and session state. Private calls provide the B04 and B05 equivalents, with B06-equivalent owner access.

**Dependencies** · Real Nextgen, project registry, issuer challenge and close operations, and current owner generation. Issuer closes its fence before session deletion.

**Exit criteria** · H03/H04/H08 prove real login and consent, correct scope, stale generation and unavailable authority. Exercise lost close and deletion replies, CSRF denial and a neighboring session.

**Temporary components and retirement** · The test and Stage owners retire fault proxies, barriers and bootstrap access after reconciliation. Dispose of synthetic sessions through the reviewed scoped procedure.

<a id="mvp"></a>
### MVP

**Role and composition** · The MaPi app supplies current Nextgen status for signed token release and live UserInfo. Nextgen remains the owner of browser mutations and sessions.

**Dependencies** · H15 profile and matching H08 precede H16. The signed Issuer must use the current scoped session tuple and a final local fence for token release and UserInfo. A Nextgen live-read outage leaves authenticated issuer-local revocation available when route resolution and Issuer storage remain healthy. Managed logout still confirms the applicable grant closures before deleting its session.

**Exit criteria** · At H16, supply scoped B05 receipts on the two local issuers. For ENROLL-03, show A can consent again in its original login session and the neighboring grants remain live. For ENROLL-04, record successful B05 before the paused UserInfo request and the final Issuer decision on either side of clear and re-enrollment. Session reports the bound session’s status. Issuer compares the private client enrollment generation. Exercise inactive, stale and unavailable authority, close-before-release and managed logout. Repeat the hosted journeys at H17 on the named Stage registrations. [Issuer’s seven case oracles](issuer.md#h16-re-enrollment-checks)

Claim repeatable cookie clearing only after CLOSE-1 on that composition. Session and Issuer supply one close epoch and one deletion across lost close, deletion and HTTP replies, restart and key rotation. Verify a delayed clear after a replacement login preserves the new session and its neighbor. Identity/Security sets the cookie, proof and key lifetimes, with retry bounded by the original cookie’s validity. [Logout completion qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0012)

**Temporary components and retirement** · The Stage owner retires test sessions and diagnostics after scoring and follow-up. Keep authenticated completion proof and lookup keys for their supported retry horizon.

<a id="production"></a>
### Production

**Role and composition** · Private Session exposes Browser, SessionAuthority, SessionOps and SessionRecovery. It owns Registry and NextgenApplication state and checks B20 admission and B21 replay.

**Dependencies** · Edge and Issuer bindings, scoped Control commands, independently approved recovery, owner-local barriers and compatible DO namespace and key material.

**Exit criteria** · In the Stage-only Edge rehearsal, attest the existing Session writer and Registry/Nextgen namespaces on both paths. Preserve login, cookie and redirect continuity across routing switch and reversal. For a separately approved intermediate production cohort, supply its actual bindings and owner receipts. A Session writer or namespace change requires held H21 drain, transfer and reversal. Pass CLOSE-1, RESTORE-1 and RELEASE-1 as applicable, including stale-writer denial, restore under hold and an unaffected neighbor. [Edge cohort approvals](edge.md#production) · [Writer transfer gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0009)

**Temporary components and retirement** · The state owner revokes retired writer access at handoff. Remove old bindings, readers and lookup-key versions after supported retry, restore and rollback windows close.

## Worker flow

```mermaid
flowchart TD
  start(["Named binding call"])
  check{"Caller, origin and scope allowed?"}
  op{"Operation"}
  registry["Read active Registry generation"]
  owner{"Owner still current and ready?"}
  nextgen["Run approved login, session or browser operation"]
  auth["Derive trusted session context and call Issuer"]
  live["Check current Nextgen session"]
  close["Ask Issuer to close exact session fence"]
  confirmed{"Committed closure confirmed?"}
  delete["Delete or invalidate Nextgen session"]
  admin["Apply authorized command in owner DO"]
  out(["Return bounded result"])
  denied(["Fail closed or report pending"])
  start --> check
  check -->|"No"| denied
  check -->|"Yes"| op
  op -->|"Resolve route"| registry --> out
  op -->|"Control command"| admin --> out
  op -->|"Session or browser"| owner
  owner -->|"No"| denied
  owner -->|"Live verifier"| live --> out
  owner -->|"Login or session read"| nextgen --> out
  owner -->|"Authorize or challenge"| auth --> out
  owner -->|"Managed logout"| receipt{"Exact retry proof and owner generation?"}
  receipt -->|"New or pending intent"| intent["Persist or reuse close ID"] --> close --> confirmed
  receipt -->|"Deletion already committed"| out
  receipt -->|"Invalid or moved"| denied
  confirmed -->|"Yes"| delete -->|"Deletion committed"| out
  confirmed -->|"No"| denied
  delete -->|"Deletion uncertain"| denied
```

## Service binding API and callers

Use the [shared typed contracts](../service-contracts.md#shared-types). Keep route details, owner names and storage handles inside Session. Bound all Browser operations to routed origin, allowed method/path and current owner. Authenticated browser state is derived from Nextgen, including subject linkage and CSRF.

```ts
type RouteView = Scope & { origin: string }
type SessionState = "active" | "inactive" | "unavailable"
type ProjectMutation =
  | { kind: "reserve"; origin: string; projectName: string }
  | { kind: "provision"; reservationRef: string }
  | { kind: "hold" | "activate"; scope: Scope }
  | { kind: "applyOwnerMove"; scope: Scope; destinationRef: string }
type OwnerStatus =
  | { state: "reserved"; origin: string; reservationRef: string; generation: number }
  | { state: "provisioned" | "active" | "held"; scope: Scope }
type SessionRecoveryArgs =
  | { kind: "bookmark"; scope: Scope }
  | { kind: "restore"; scope: Scope; recoveryRef: string }
  | { kind: "reconcile" | "reopen"; scope: Scope; holdGeneration: number }

export interface Browser {
  resolveRoute(origin: string, call: Call): Promise<Reply<RouteView>>
  handle(scope: Scope, request: Request, call: Call): Promise<Response>
}
export interface SessionAuthority {
  verify(session: ScopedSession, call: Call): Promise<SessionState>
}
export interface SessionOps {
  applyProject(command: Command<ProjectMutation>, call: Call): Promise<Reply<OwnerStatus>>
  createUser(command: Command<{ scope: Scope; email: string; password: string }>,
             call: Call): Promise<Reply<{ userId: string }>>
  operationStatus(query: OwnerOperationQuery, call: Call): Promise<Reply<OwnerOperationStatus>>
  status(scope: Scope, call: Call): Promise<Reply<Probe>>
}
export interface SessionRecovery {
  apply(command: Command<SessionRecoveryArgs>, decision: DecisionProof,
        call: Call): Promise<Reply<{ evidenceRef: string }>>
}
```

| Caller | Entrypoint and authorization |
| --- | --- |
| Edge | **B02** `Browser` for route lookup and browser-facing operations only. Use the actual routed request. |
| Issuer | **B05** `SessionAuthority` for issuer-verified subject/session tuples. Return bounded active/inactive/unavailable status for the bound subject/session and generation. On UserInfo, Issuer evaluates openid after B05 and its own final local read. A moving, held, or unknown owner must prevent a live active decision. |
| Control and its Workflows | **B15** `SessionOps` for approved project and direct user mutations. Separate `SessionRecovery` binding checks operation and independently authorized decision. Workflow state uses references. Plaintext password input uses a direct scoped command only. |
| Queues, browsers and RPs | Calls arrive through Edge or an allowed private binding. Session has zero public route exposure and zero Queue consumer attachments. |

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | **B04** `ISSUER_BROWSER_PROTOCOL` → Issuer `BrowserProtocol.authorize`, `readChallenge`, `acceptChallenge`, `closeSession`. Pass scoped identity or a purpose-bound challenge reference. Preserve the authorize parameters for owner validation, including duplicate or empty selectors. Consent passes approved scopes. Issuer resolves the client default audience. **B20** `CONTROL_ADMISSION` → Control `Admission.current` for active authority, **B21** `RECOVERY_REPLAY` → Control `RecoveryReplay.page` for independently held recovery records. Keep raw session cookie and password inside the approved browser/Nextgen path. |
| Workflows | Triggers none. Control Workflow steps call scoped operator methods. |
| Enqueue / dequeue | None. Issuer schedules residual grant cleanup after committing close. |
| Durable Objects | **B06** `PROJECT_REGISTRY` → `ProjectRegistry` SQLite DO keyed by environment registry. `NEXTGEN_APPLICATION` → `NextgenApplication` SQLite DO for the current project owner. Keep stable owner names and generation checks. Serialize session exchange and audit in the owning project. |
| K2 Streams | None. |
| Secrets Store | `MAPI_MASTER_KEY` for Nextgen, delivered by a scoped environment binding in the target. Bind a separate versioned `SESSION_RETRY_LOOKUP_KEYS` key set to Session for expiry-bounded proof lookups. Resolve the expected key before the protected operation. The existing candidate uses a Worker secret. Qualify reuse of the same key material and migration before changing delivery. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. Use the owning SQLite DOs. |
| MoQ Relay | None. |
| Workers KV | None. Resolve current project and session authority through the DOs. |
| Other | Logpush → R2 at account level. |

## Secrets, vars, config, domains and routes

| Environment | Domain / routes and Worker name |
| --- | --- |
| Production | Private, no HTTP domain or public routes. `mapi-hydra-private-session-<commit_hash>`. |
| Preview (Dev/Test) | Private isolated deployment. `mapi-hydra-private-session-dev-<slot>-<commit_hash>`. Access browser surfaces through the matching Edge test domain. |
| Staging | Private. `mapi-hydra-private-session-staging-<commit_hash>`. Bind the approved synthetic project namespaces and test keys. |

- **Vars** · `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, `MAPI_SCHEMA_TARGET`, approved Nextgen session TTL policy, the independent approval trust roots and audience, and explicit maintenance/recovery settings. Treat exact readiness and generation as owner state. Set `workers_dev: false`, `preview_urls: false`, and no routes. [Shared release contract](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract)
- **Secrets** · `MAPI_MASTER_KEY` is limited to Session and its stateful runtime. Replace the current broad app operator credential with scoped private Control authorization. Bind the approved key version by environment. Regulate key rotation with Nextgen compatibility and restore evidence. [Secrets Store binding](https://developers.cloudflare.com/secrets-store/integrations/workers/)
- **Flagship** · No direct binding. Edge selects a compatible deployed composition. Session independently checks exact route, owner generation and runtime profile. Close and transfer Registry and Nextgen DO ownership during a commit-named stateful cutover. Verify both namespaces and fence all older writers before admission reopens.

## Logout settlement and current admission

After same-origin, cookie and CSRF checks, the current project DO persists one opaque close ID for the exact session incarnation and generation. Store a restricted, keyed proof lookup for the original cookie/CSRF pair through the approved retry horizon. Call B04 with that ID. On timeout retain the intent, return an incomplete, no-store 503, and retry the same close. Issuer returns its original epoch once the applicable acknowledgment profile is satisfied. Recheck the current owner before deleting. Commit exact session deletion and a short-lived completion receipt atomically. Clear the cookie only when the submitted proof still names that completed session. Return the original form redirect or SDK success on an authenticated duplicate within the window. An unrecognized/expired proof gets the ordinary denial. A new login or adjacent session survives.

If the generation changes, hold the intent. Control reconciles or transfers the original scoped receipt while both writers are fenced. Recovery reads B20 before serving authority after startup/restore and on protected admission. A moving or held project cannot report active. A missing authority returns unavailable. Page B21 only under an authorized restore and commit each applied replay cursor with the effects. The signed management and recovery approval issuers are distinct from the session authority. [Logout and retry flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/target-logout.md) · [Admission protocol](../stateful-release.md#writer-admission)

**Writer credential.** Bind a release-specific `WRITER_SIGNING_KEY` to this state-owning deployment. Register the public verification key and admitted writer generation under independent release custody. Sign the scoped operation at the Worker-to-DO write boundary. The DO rejects legacy unsigned commands and retired writer keys. Alarms and resumed steps verify their persisted generation before effect. [Writer admission](../stateful-release.md#writer-admission)

## Observability and detection

Enable [shared Logs, Traces, Issues, and Logpush → R2](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline) for each Session script and its invocations. Keep email, IP keys, subject/session IDs, cookies, CSRF and login proof out of telemetry.

| Signal | Required evidence |
| --- | --- |
| <a id="sig-session-trace"></a>Traces | Trace Registry resolve, owner DO check, bounded Nextgen Wasm operation, handoff/session commit, live verification, issuer close RPC, and confirmed logout deletion. |
| <a id="sig-session-log"></a>Logs and Issues | Emit route state, owner generation class, outcome category and opaque request ID. Record distinct timeout, unavailable authority, closed fence and confirmed deletion stages. Send sanitized runtime failures to Issues. Keep Nextgen session and user audit in the owning DO. |
| <a id="sig-session-metrics"></a>Metrics | Login/session success and rejection, rate-limit outcomes, owner lookup/DO duration and timeouts, live verify latency and unavailable share, logout-close and delete outcomes. Healthy is a responsive runtime and bounded owner-store probe. Ready requires current route generation, supported schema and recovery state, and the required issuer capability for the operation. |
| <a id="gate-session-alert"></a>Issue detection and release check | Proposed alert on live-authority unavailable above 1% for 5 minutes across at least 100 eligible verifies, or 3 consecutive synthetic failures. Inspect route state and Nextgen/issuer span timing. Page immediately for session deletion without confirmed issuer close. Verify safe rejection during moves and successful scoped operation after reopening. |
| <a id="gate-session-archive"></a>Archive verification | Trace synthetic login, live verify, bad CSRF and successful logout. Verify the Session script in R2 and search all telemetry surfaces for test password, cookie, CSRF and PII sentinels. |

### MVP Session verification evidence

On the signed MVP pair, Nextgen in the MaPi app supplies the B05 witness. For code exchange and refresh, record the initial check (T04) before the mutation and the final check (T07) after the consumption or rotation commits. Canonical GET UserInfo uses one check (U04). For each phase, record the bounded Session status (`active`, `inactive` or `unavailable`), timing and the answer Issuer actually used. Record a witnessed skip, timeout or late reply separately. Join by a protected case and phase reference. Keep identifiers out of metric labels and raw enrollment generations inside Issuer. [I05 Session handoff](../wasm-experiments/i05-session-checks.md#signed-h16-handoff-from-session-to-issuer)

- **I11 placement.** Collect 12 ENROLL-04 results in the separate fault window. Native A and variant B each exercise code exchange, refresh and canonical GET UserInfo in both clear-first and decision-first order. In both orders the final B05 is active. When clear and same-URI re-enrollment commit first, Issuer records zero T08 releases or a U05 denial. The caller independently verifies token 400 `invalid_grant` or an empty UserInfo 401 with the Bearer `invalid_token` challenge. When Issuer decides first, its ordered receipt records release or allow, and the caller verifies the authorized 200 delivered after re-enrollment. A missing witness leaves that case incomplete. [Paired cases and wire expectations](../wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)
- **H18 release.** The separate #135 window contains 97 scheduled observations, including 12 healthy sequential refreshes. For each refresh, attach T04 and T07 to its one scheduled ID. Issuer supplies the original rotation, final T08 enrollment and fence decision, and release count. The caller records HTTP or transport outcome, elapsed time and the full-body RC1 verdict. If the reply is lost after release, retain the active B05 witnesses, confirmed release and failed delivery. Stop the chain and reconcile the original attempt. Count only scheduled H18 requests in the release totals and latency. [H18 release score sheet](../h18-hosted-runtime/evidence-matrix.md#scored-workload)
