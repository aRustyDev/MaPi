# Kratos flow data and mutation ledger

[Flow index](index.md) · [Merged Mermaid](full-flowchart.mmd) · [Data and security model](data-and-security.md)

Each row maps to the same node ID in both Mermaid views. The operation column identifies the source, destination and mutation. Treat every storage change described as a target contract when the flow’s evidence label says proposed.

<a id="f01"></a>
## F01 · Request admission and project routing

Edge → Control → Browser & Session. Observed in private Stage A; public routing and the separate Control binding are proposed. [S1](#source-s1)

[Mermaid flow](flows/f01-admission.mmd)

| Step | Operation and data movement |
| --- | --- |
| F01.A · Admit host, route, method and origin | HTTPS request → Edge memory. Read verified URL, method, Origin when required, browser profile and bounded body metadata. Reject unadvertised native/admin routes and wrong methods before forwarding. |
| F01.B · Resolve active project and generation | Verified host → Control registry and scope DOs (read). Resolve org, project, origin, object, database, Kratos network and schema version. Scope comes from verified routing, and any client project field can only agree with it. |
| F01.C · Scope current and journey enabled? | Edge checks a fixed binding set and audience. Browser & Session repeats exact-scope checks before use and release. No identity data is read by Edge here. |
| F01.D · Reject or return unavailable | Use contract-specific deny or 503. No worker selection from caller headers and no fallback to another lane. |
| F01.E · Dispatch permitted journey | Forward original verified request and minimal scope on the private service binding. Authenticated operator and Hydra calls use their own private entrypoints. |

<a id="f02"></a>
## F02 · Initialize and resume password login

Browser & Session → Engine. Observed retained browser path; hosted privately. Browser and stock flow IDs differ. [S1](#source-s1) · [S2](#source-s2)

[Mermaid flow](flows/f02-login-flow.mmd)

| Step | Operation and data movement |
| --- | --- |
| F02.A · Start login or read a flow | Browser supplies purpose or alias and flow cookie. Validate origin, project and bounded input in memory. |
| F02.B · Start or resume? | Check requested route. An existing alias needs matching scoped nonce, ready state and a live deadline. |
| F02.C · Start stock browser flow | Engine writes login flow in PostgreSQL. Browser & Session reads the stock 303 flow ID and current UI nodes and CSRF with the upstream jar. Retain a fixed allowed return path. |
| F02.D · Bind an opaque flow alias | Write alias, expiry, scope, nonce, stock flow ID, CSRF and upstream cookie jar to browser DO. Return host-only flow cookie and projected UI with no-store. |
| F02.E · Read bound flow | Read alias from browser DO and verify phase, scope, nonce and expiry. Return projected UI on success. On missing or expired state deny and allow a fresh init. |
| F02.X · Reject invalid or unavailable flow | Release no handoff. An engine failure and an invalid flow follow the adapter contract. |

<a id="f03"></a>
## F03 · Submit password and exchange handoff

Browser & Session → Engine → Verifier. Observed across pinned local/hosted slices. Cleanup of a committed but unbound session is a proposed reconciliation path. [S1](#source-s1) · [S2](#source-s2) · [S3](#source-s3)

[Mermaid flow](flows/f03-password-login.mmd)

| Step | Operation and data movement |
| --- | --- |
| F03.A · Validate flow, browser proof and input | Read browser DO flow and validate live scope, nonce, phase and expiry. Hold identifier and password only in private call memory. |
| F03.B · Resolve owner and capture identity epoch | Engine projected owner lookup reads scoped SQL owner and credential identifiers. Session DO reads identity enable/epoch. A denied account produces the generic login failure. Mark flow submitting only after admission. |
| F03.C · Check CSRF and verify password | Send exact upstream flow, jar, CSRF and credentials to Engine. Read current flow, identity and selected hash in PostgreSQL. Verifier passes bounded password plus hash to its native Container and returns match or unavailable. |
| F03.D · Ordinary rejection or uncertain outcome? | Ordinary invalid password can return flow to ready and update its jar. Uncertain timeout or response fails closed, blocks reuse of the submitting flow and calls for a fresh observation or flow. |
| F03.E · Confirm session and stock cookie | Engine persists session with its dependent device rows and runs pinned hooks. Only release stock cookie after confirmed session write. Treat an unknown commit as uncertain. |
| F03.F · Issue one-time continuation | Read fresh WhoAmI and compare owned identity and captured epoch. In Session DO create continuation digest, scoped session and identity IDs, encrypted upstream jar and expiry. In Browser DO bind handoff digest to nonce and retire flow. A partial write leaves an unusable continuation for bounded cleanup. |
| F03.G · Exchange and release browser handle | Validate one-time handoff, project and browser proof. Consume browser handoff; atomically consume session continuation and store handle digest. After current-scope check return host-only session cookie. A lost exchange response requires re-observation or fresh login under the wire contract. |
| F03.X · Return generic failure or closed outcome | Keep credential details out of responses and metrics. No usable handle on rejection or ambiguous commit. |

<a id="f04"></a>
## F04 · Live authorization and session inventory

Browser & Session → Engine; opt-in Live Session Reader. WhoAmI and scoped lists have evidence. The SQL reader is profile-specific and opt-in; hosted browser configs in the pinned source default to stock WhoAmI. [S1](#source-s1) · [S2](#source-s2) · [S4](#source-s4)

[Mermaid flow](flows/f04-session-reads.mmd)

| Step | Operation and data movement |
| --- | --- |
| F04.A · Authenticate or list sessions | App gets safe status from current handle; operator uses a separately authorized identity-list entrypoint. Validate scope and bounded cursor inputs. |
| F04.B · Resolve managed handle or scoped candidates | Session DO reads handle digest, upstream cookie reference, IDs, expiry and epoch. Self-list excludes current session before pagination. Operator must prove identity even for an empty list. Inventory contains managed sessions. |
| F04.C · Check each relevant session live | Engine WhoAmI reads current primary state and scoped identity/AAL/expiry. An optional separately scoped cookie verifier checks the stock cookie. Reader receives its digest and queries the matching execute-only SQL routine with scope and IDs. Fall back to WhoAmI only for explicit unsupported-proof fallback. |
| F04.D · Recheck release fence and scope | Session DO checks that binding and epoch remain valid. Browser & Session rechecks routing. For lists, recheck caller and remove candidates that lost the fence during scan. |
| F04.E · Release status or safe page | Return only required profile/status, expiry and page cursor. Denied or expired never authorizes, and authority outage fails closed. No positive cache. |
| F04.X · Deny or return unavailable | Report inactive/missing separately from unavailable internally. A definitive invalid candidate may be omitted from a list; unavailable aborts the read. |

<a id="f05"></a>
## F05 · Browser logout, private revoke and linked cleanup

Edge or Control → Browser & Session → Engine; Workflow → Hydra. Local logout and private direct revoke evidence. The joined Hydra reconciliation and production release fence are proposed integration. [S2](#source-s2) · [S5](#source-s5) · [S8](#source-s8)

[Mermaid flow](flows/f05-logout-revocation.mmd)

| Step | Operation and data movement |
| --- | --- |
| F05.A · Choose revoke entrypoint | Browser submits scoped logout with handle and browser proof. Control submits actor, scope and exact session ID only after operator authorization. |
| F05.B · Close MaPi release and record intent | In Session DO transaction remove/revoke handle and save cleanup ID and exact subject, epoch and references. Allow only required encrypted short-lived upstream credential; clear it on settlement. Replays read the existing receipt. |
| F05.C · Commit or confirm browser logout | Call fixed stock logout flow or use narrow scoped revoke as approved, then confirm the same session. If this is the operator continuation, use the already observed exact committed revocation. |
| F05.G · Commit direct operator revoke | Engine commits exact session revocation in the current primary. Fresh authority observation then closes MaPi release and journals targeted cleanup; unavailable store never produces a success receipt. Reconcile the independent scoped revocation journal before releasing success or reopening. |
| F05.D · Recover lost response or pending cleanup | Keep MaPi closed. Persist pending, rejected or confirmed Kratos outcome. A private reconciler checks exact live session and repeats idempotently; do not claim remote revocation from a lost reply. |
| F05.E · Record durable outcome and linked intent | Record exact Kratos outcome. Persist linked issuer/client/grant references and generation in the Session DO only for a verified mapping. An ambiguous direct revoke remains pending without claiming local or remote completion. |
| F05.F · Release bounded receipt | For MaPi logout acknowledge local fence and durable intent with confirmed or explicit pending Kratos outcome. Clear browser handle. An existing offline token remains bounded by expiry. |
| F05.H · Reconcile linked grants asynchronously | Control enumerates registered lanes including draining ones, pages B07 pending close IDs, records its own intent and starts B20 with a stable ID. Revisit pending rows after interrupted scans or starts. Workflow validates exact grant scope, issues idempotent cleanup and records settlement after authoritative readback. |

<a id="f06"></a>
## F06 · Hydra mint or refresh release

Hydra → Browser & Session → Engine. Private client foundation only. Full cross-service race fencing requires replay on exact artifacts. [S5](#source-s5) · [S8](#source-s8)

[Mermaid flow](flows/f06-hydra-release.mmd)

| Step | Operation and data movement |
| --- | --- |
| F06.A · Stage Hydra response after mint | Hydra reads its private durable issuer/client/grant → Kratos session/identity/handle mapping. Hold staged token response in Hydra memory. |
| F06.B · Verify exact associated Kratos session | Call named session-check binding with trusted scope and expected IDs. Resolve and validate through F04 on the current PostgreSQL primary and Session DO. |
| F06.C · Fence still permits release? | Hydra checks its own final fence before bytes leave. Confirm binding and generation. No access on inactive, unavailable, missing or mismatched proof. |
| F06.D · Release by Hydra | Return tokens only in Hydra response. Kratos returns a minimal result. No token payload crosses into Kratos. |
| F06.E · Close and reconcile affected grant | Withhold bytes. When authoritative denial and mapping establish a targeted grant needing cleanup, close the exact grant in Hydra, record remediation and coordinate F05. |
| F06.F · Withhold tokens and reconcile original attempt | An unavailable, missing or ambiguous proof yields a token-free result. Keep the original attempt for reconciliation. Require authoritative denial and a verified mapping before using F06.E. |

<a id="f07"></a>
## F07 · Scoped identity ownership and operator reads

Control or Browser & Session → Engine. Owner and operator read behavior is evidenced separately. The recommended Engine placement preserves caller-specific entrypoints; current operator has a dedicated read role. [S6](#source-s6)

[Mermaid flow](flows/f07-operator-identity-reads.mmd)

| Step | Operation and data movement |
| --- | --- |
| F07.A · Resolve owner or authorize operator query | Owner lookup inputs are trusted scope and normalized password identifier. Operator uses scoped actor, action, identity ID or page size and cursor. No password in either lookup. |
| F07.B · Confirm binding and read scoped records | Use a dedicated read role/routine through cache-disabled Hyperdrive. Validate exact DB/project/org/schema/generation, hold matching binding, and join owner records. Operator keyset uses created_at and ID, with cursor validated in that scope. |
| F07.C · Still current and permitted? | Recheck route, grant and committed read boundary before releasing. Typed result distinguishes empty/missing vs unavailable. No DB write in the read path. |
| F07.D · Return smallest projection | Owner returns ID or null. Operator returns ID, state, schema and timestamps only, including identities with no sessions. |
| F07.X · Deny or fail closed | Exclude foreign scope, mismatched profile and invalid cursor. |

<a id="f08"></a>
## F08 · Provision, update or disable a scoped identity

Control → Engine + Browser & Session. Local transactional create/receipt evidence. Broader mutations require approved methods and replay. [S6](#source-s6) · [S8](#source-s8)

[Mermaid flow](flows/f08-identity-mutations.mmd)

| Step | Operation and data movement |
| --- | --- |
| F08.A · Authorize a scoped command | Operator grant, exact org/project/network/schema, action, stable external ID or identity ID and request key. Validate schema and reject unapproved methods. |
| F08.B · Check receipt and current owner | Read PostgreSQL scope and receipt for actor, project, generation, operation and key. Replay matching request digest; conflicts return safely. Never use a password or unkeyed low-entropy secret as receipt content. |
| F08.C · Close affected release when needed | For disable or credential replacement reserve identity epoch and close affected managed sessions via private binding; handle a failed or ambiguous mutation through reconciliation before reopening. |
| F08.D · Commit identity and durable receipt | Engine validates traits; on approved credential ops use F16 for native hash generation. In one SQL action/verified transaction write identity/credential or state and owner mapping plus receipt. Use owner uniqueness and active generation checks. Proposed stronger profile commits an encrypted outbox, sequence and receipt with each identity write and confirms the independent journal append before acknowledgment. |
| F08.E · Reconcile and return operation receipt | Read exact committed outcome after uncertain response. Persist any required session cleanup before final success; re-enable via new epoch, never revive old handles. Release redacted audit/receipt. |
| F08.X · Return prior outcome or conflict | Matching digest returns original committed result. Different digest rejects without applying a second mutation. |

<a id="f09"></a>
## F09 · Invitation and registration

Edge → Browser & Session → Engine. The adopted pilot activates an existing admin-provisioned account. Public self-registration is a separately proposed path. Retained-browser activation is not in the pinned private browser slice. [S1](#source-s1) · [S8](#source-s8)

[Mermaid flow](flows/f09-registration.mmd)

| Step | Operation and data movement |
| --- | --- |
| F09.A · Open approved registration or invitation | Use trusted project, configured activation policy and browser CSRF. Where required, read/validate expiring invitation verifier and status from primary SQL. |
| F09.B · Validate scoped identity and input | Resolve the pre-provisioned identity and invitation under trusted project and organization for activation. Validate schema, ownership, CSRF, expiry and allowed input. Keep password in request memory. |
| F09.C · Activate existing identity and consume invitation | Engine binds the invitation to the existing admin-provisioned identity. Use Verifier if a credential must be set. Commit activation, credential update, one-use consume and scoped receipt under a verified consistency boundary. Do not create another identity. The stronger production profile appends the encrypted journal record before acknowledgment. |
| F09.G · Create identity if separately adopted | Public registration requires a separate product decision, identifier uniqueness, abuse controls and a qualified creation contract. Commit identity, owner mapping and receipt. The journaled profile adds an encrypted outbox and confirmed append. |
| F09.D · Apply chosen activation policy | Require verification when selected and follow F11/F13. After activation use fresh F02 sign-in unless a separately qualified session hook issues through the F03 authority checks. |
| F09.X · Reject or expire safely | Invalid or stale proof, collision or unavailable store yields no activation and no new usable session. |

<a id="f10"></a>
## F10 · Authenticated settings and sensitive credential changes

Edge → Browser & Session → Engine + Verifier. Settings-password replacement tested locally in recovery. Regular settings, identifier changes and other strategies require adoption. [S7](#source-s7) · [S8](#source-s8)

[Mermaid flow](flows/f10-settings.mmd)

| Step | Operation and data movement |
| --- | --- |
| F10.A · Start or resume scoped settings | Validate session and policy-required freshness/AAL or F12 settings-only grant. Write/read bounded settings flow in SQL and browser context in DO. |
| F10.B · Classify and authorize submitted change | Validate CSRF, flow, field whitelist and schema. Basic trait update uses current session; credential or identifier change requires the corresponding stronger proof. |
| F10.C · Persist basic profile change | Engine writes approved traits and updates flow with required receipt/audit. No credential payload is sent to async systems. |
| F10.D · Apply sensitive change and close releases | Engine verifies/generates via F16 as needed. Revalidate authority version at commit. Update password or address, invalidate affected sessions/grants and write outcome. Stage address verification via F11 when policy requires it. Proposed stronger profile commits an encrypted outbox, sequence and receipt with each identity write and confirms the independent journal append before acknowledgment. |
| F10.E · Return safe result or start fresh login | After reset do not upgrade restricted grant; invalidate it and require fresh login. Ambiguous commits require current-state reconciliation; leave required fences closed. |
| F10.X · Reject flow or require fresh proof | No mutation when unauthorized or stale. |

<a id="f11"></a>
## F11 · Verify an email address with a code

Edge → Browser & Session → Engine; Courier consumes committed mail. Opt-in stock-compatible code path was exercised locally against PostgreSQL. Retained-browser adoption and sending remain separate. [S7](#source-s7) · [S8](#source-s8)

[Mermaid flow](flows/f11-verification.mmd)

| Step | Operation and data movement |
| --- | --- |
| F11.A · Initialize or resume verification flow | Check scope, browser binding, expiry and CSRF. Engine writes/reads verification flow in primary SQL; Browser & Session may retain short-lived cookie context. |
| F11.B · Request delivery for eligible recipient | Resolve exact scoped address and policy. Store code verifier/expiry and courier job, with address match and durable consistency proof. Return indistinguishable public outcome when address is ineligible. |
| F11.C · Validate submitted code | Use flow proof, code in memory, current address, attempt/expiry and one-use state. Revalidate the address version. Send code only through the private Courier path. |
| F11.D · Consume code and verify address | Conditionally redeem code once, set verification flag/timestamp and update flow with verified consistency. Apply only approved activation policy. No automatic application session. |
| F11.X · Reject safely or show generic request result | Wrong, expired, already-used or foreign code cannot change verification state. Any retry uses bounded attempts and expiry. |

<a id="f12"></a>
## F12 · Recover account, replace password and revoke old sessions

Edge → Browser & Session → Engine + Verifier; Courier and reconciliation async. Opt-in local PostgreSQL code fixture. Production closure across commits and concurrent session races needs qualification. [S7](#source-s7) · [S8](#source-s8)

[Mermaid flow](flows/f12-account-recovery.mmd)

| Step | Operation and data movement |
| --- | --- |
| F12.A · Initialize or resume account recovery | Read or write scoped flow in SQL and set short-lived browser context. Validate exact action, CSRF and request limits. |
| F12.B · Request recovery code | Look up eligible recovery address and persist code verifier/expiry plus queued job under reviewed consistency rules. Uniform public result for known and unknown address. |
| F12.C · Redeem code once | Lock or conditionally consume using scoped flow, address and deadline from current primary. Wrong/expired/replayed code cannot obtain settings privilege or revoke existing sessions. |
| F12.D · Issue settings-only recovery privilege | Perform native staged writes and close old sessions/fence per policy; return restricted browser cookie/continuation. App and Hydra live checks deny this privilege. |
| F12.E · Replace password through settings | Read restricted capability and expiry; pass new password to F16 in memory. Commit hash, receipts and effective invalidation of sessions created during reset; preserve fail-closed fence while unresolved. Proposed stronger profile commits an encrypted outbox, sequence and receipt with each identity write and confirms the independent journal append before acknowledgment. |
| F12.F · Consume restricted privilege and require fresh login | Clear the capability and temporary browser state; record redacted outcome. App authorization starts with new password via F02/F03. Reconcile any pending Hydra grants. |
| F12.X · Return generic result or fail closed | Avoid enumeration. If a response was lost, read committed outcome rather than redeeming again. |

<a id="f13"></a>
## F13 · Create, relay, deliver and settle courier work

Engine commits the job. Courier Sweep DO scans Engine through B13 and publishes B15 wakeups. Queue → Courier → Engine and provider. Local scan, lease and scheduled opaque Queue wakeup exist. Sender, fenced settlement, DLQ policy and provider ambiguity handling below are proposed. [S7](#source-s7) · [S9](#source-s9) · [C2](#source-c2)

[Mermaid flow](flows/f13-courier.mmd)

| Step | Operation and data movement |
| --- | --- |
| F13.A · Commit job and flow obligation | Engine writes stock courier row plus any durable repair metadata in PostgreSQL. Treat ordered upstream writes as separate until parity or atomic enqueue is proven. |
| F13.B · Publish opaque wakeup from durable scan | Cron → per-lane Sweep DO reads cursor and scans eligible ID page through Engine job port. Send only opaque job ID in a trusted lane Queue. Write cursor only after Queue accepts page; wrap after last page. |
| F13.C · Consume and atomically lease | Courier checks lane and calls Engine claim with ID and current generation. SQL checks eligible state, TTL, suspension and lease epoch. Terminal or expired rows durably retire; a live competing lease defers. |
| F13.D · Recheck lease and submit to sender | Read only claimed recipient/rendered content in memory. B13 beginDispatch rechecks scope, epoch, lease and eligibility, and durably records an attempt before egress. Only a fresh grant permits the initial send. Reconcile an outstanding attempt using its provider key or park it. |
| F13.E · Classify outcome and settle with lease | On acceptance persist a minimal provider receipt under lease/generation. Retry explicit transient failure while eligible. Permanently failed or expired jobs settle terminally. Unknown outcome reconciles provider status or parks for operator review. |
| F13.F · Acknowledge, retry or dead-letter | Ack after durable terminal/accepted/parked disposition or authoritative no-op. Otherwise retry with backoff; broker owns DLQ. Periodic sweep recovers missing wakeups; Control requests scoped Engine redrive through B12. After eligibility and generation checks, Courier publishes via its next sweep. Uncertain provider outcomes remain parked. |
| F13.X · Stop stale attempt | Stale/fenced worker cannot settle or extend a newer lease. Provider send cannot be undone; deduplicate, query or park instead of blind retry. |

<a id="f14"></a>
## F14 · Database outage, restore and verified reopen

Control → Authority Recovery Workflow → Engine + Browser & Session. Failure closure and isolated qualification pieces exist. Verified zero-loss recovery/reopen remains a production gate. [S3](#source-s3) · [S8](#source-s8) · [S10](#source-s10) · [C3](#source-c3)

[Mermaid flow](flows/f14-authority-recovery.mmd)

| Step | Operation and data movement |
| --- | --- |
| F14.A · Detect loss or receive authorized recovery request | Use health/readiness, approved actor, lane/generation and opaque operation ID. Outage does not select a different authority automatically. |
| F14.B · Close traffic and freeze old writers | Update Control registry generation/fence. Close Browser & Session and Courier admissions by lane and freeze database writers. Record operation and independent proof pointers. |
| F14.C · Restore or promote one primary | Workflow verifies backup/WAL provenance and directs the restoring Engine through B12. Engine alone reads B27 pages from Control, applies the approved range idempotently and returns a receipt. Workflow history retains only operation metadata and receipts. |
| F14.D · Verify recovered security state | Read current primary: accepted password/disable/revoke effects, owner mapping, schema/signing secret continuity and one writer. Reconcile courier ambiguity and dependent cleanup. Bump serving and session epochs before reopening. Compare the independent journal through its sealed high-water mark against Engine receipts for all covered identity, session and courier operations. |
| F14.E · Publish and reopen after review | Control commits verified binding and monotonic generation under the recorded independent decision. Confirm representative deny and allow/readiness checks, then resume selected jobs. |
| F14.X · Keep affected lane fenced | Incomplete WAL, mismatching receipt, split ownership or unknown primary blocks reopen. Retry only safe scoped steps or leave pending. |

<a id="f15"></a>
## F15 · Cohort import, authority flip and reversal

Control → Cohort Cutover Workflow → Engine + Browser & Session. Proposed production rehearsal and reviewed handoff. [S8](#source-s8) · [S10](#source-s10) · [C3](#source-c3)

[Mermaid flow](flows/f15-cohort-cutover.mmd)

| Step | Operation and data movement |
| --- | --- |
| F15.A · Select and validate the cohort | Read versioned allowlist, source/target authority and expected generation. Approve schema mapping, identifiers, compatible hashes or forced re-enrollment through a private transfer path. |
| F15.B · Stage idempotent import | Engine validates and records owned identities, verified addresses and allowed credentials under scoped receipts. Quarantine ambiguous matches. Workflow sees only operation/reference IDs and progress. Proposed stronger profile commits an encrypted outbox, sequence and receipt with each identity write and confirms the independent journal append before acknowledgment. |
| F15.C · Freeze source and compare final delta | Control closes admission and old writes, drains in-flight changes, and Engine compares target, accepted receipts and ownership. Keep one eligible writer. |
| F15.D · Move route and invalidate old session era | Control publishes target binding only after validation. Browser & Session invalidates old handles/epochs, Courier/Workflows recheck generation, and Hydra cleanup remains scoped. |
| F15.E · Verify and either finish or reverse safely | Check new current primary and canonical deny/allow behavior. Reversal freezes target and reconciles post-switch accepted writes and revocations before another fresh epoch and single-writer publish. |
| F15.X · Leave cohort fenced | Incomplete deltas or conflict prevent flip and unsafe reversal. Resume the same operation by reading durable receipts. |

<a id="f16"></a>
## F16 · Native password compare and generation

Engine → Verifier Worker → Verifier Container DO. Deployed privately with the pinned verifier in Stage A. Future scaling and concurrency are qualification work. [S3](#source-s3)

[Mermaid flow](flows/f16-password-verifier.mmd)

| Step | Operation and data movement |
| --- | --- |
| F16.A · Receive compare or generate request | Engine supplies password and, for compare, the selected stored encoded hash. Private binding validates operation and bounds; no subject or tenant PII required. |
| F16.B · Run native approved Argon2 policy | Verifier Worker routes to Container DO. Native runtime uses stored hash parameters for compare and approved policy for generation. Keep bytes in memory and bound concurrent native work. |
| F16.C · Return result to Engine | Compare returns a match result, generate returns encoded hash. Only Engine can persist the latter as part of the credential mutation. |
| F16.X · Return unavailable on capacity or transport failure | Distinguish failed dependency from wrong credentials internally. No hash downgrade, persisted password, Queue or Workflow retry. |

## Evidence anchors

MaPi sources are pinned to the locally available `origin/main` revision `f382595459cedc4b289d1512dd964b4c812aaeb4`. The upstream comparison is [Kratos OSS v26.2.0](https://github.com/ory/kratos/releases/tag/v26.2.0).

<a id="source-s1"></a>
- **S1** · Private browser, scope checks, route allowlist. [README.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/README.md) · [private-browser.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/private-browser.mjs) · [prototype-scope.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/prototype-scope.mjs) · [browser-adapter.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/browser-adapter.mjs)

<a id="source-s2"></a>
- **S2** · Session bindings, browser, inventory and logout evidence. [session-authority.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/session-authority.mjs) · [logout-authority.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/logout-authority.mjs) · [kratos-prototype-browser-sessions.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-prototype-browser-sessions.md)

<a id="source-s3"></a>
- **S3** · Engine runtime, native verifier, pins and private staging results. [worker.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/kratos-workers-poc/worker.mjs) · [verifier-worker.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/kratos-workers-poc/verifier-worker.mjs) · [kratos-workers-poc.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-workers-poc.md) · [kratos-private-staging.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-private-staging.md)

<a id="source-s4"></a>
- **S4** · Optional scoped SQL reader and browser status proof. [live-session-reader.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/live-session-reader.mjs) · [live-session-digest-sql.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/live-session-digest-sql.mjs) · [browser-session-projection.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/browser-session-projection.mjs)

<a id="source-s5"></a>
- **S5** · Browser logout and private Hydra release foundation. [logout-kratos.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/logout-kratos.mjs) · [release-authority.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/release-authority.mjs)

<a id="source-s6"></a>
- **S6** · Scoped owner, provision receipts and operator reads. [identity-postgres.go.in](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/identity-postgres.go.in) · [identity-owner-service.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/identity-owner-service.mjs) · [worker.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/operator/worker.mjs) · [kratos-operator-reads.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-operator-reads.md)

<a id="source-s7"></a>
- **S7** · Local browser verification and code recovery contract. [email-flows.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/kratos-workers-poc/email-flows.mjs) · [README.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/kratos-workers-poc/README.md)

<a id="source-s8"></a>
- **S8** · MaPi product profile and security acknowledgment contract. [source-spec.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/mapi/kratos/docs/source-spec.md) · [recovery.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/mapi/kratos/docs/recovery.md)

<a id="source-s9"></a>
- **S9** · Local courier scan, lease, scheduled Queue and sweep DO. [courier-relay.mjs](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/operator/courier-relay.mjs) · [courier-lease.sql](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/kratos/courier-lease.sql) · [kratos-courier-scan.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-courier-scan.md)

<a id="source-s10"></a>
- **S10** · Isolated outage evidence and production recovery/cutover plans. [kratos-isolated-origin-evaluation.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/kratos-isolated-origin-evaluation.md) · [PLAN.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/kratos/phase/0016-recovery-failover/PLAN.md) · [PLAN.md](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/kratos/phase/0017-cohort-cutover/PLAN.md)

<a id="source-c1"></a>
- **C1** · [Service bindings and named RPC entrypoints](https://developers.cloudflare.com/workers/runtime-apis/rpc/)

<a id="source-c2"></a>
- **C2** · [Queue delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/)

<a id="source-c3"></a>
- **C3** · [Workflow retry and durability rules](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)

<a id="source-c4"></a>
- **C4** · [Durable Object SQLite storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

<a id="source-c5"></a>
- **C5** · [Hyperdrive query caching](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/)
