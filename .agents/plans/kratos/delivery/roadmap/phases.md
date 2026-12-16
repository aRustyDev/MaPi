# Kratos phased implementation roadmap

[Binding progression by stage (B01–B29)](binding-matrix.md)

[Roadmap overview](index.md) · [Worker task index](../implementation-tasks.md#worker-stage-tasks) · [Feature tracks](../feature-tracks.md) · [Temporary work](../transitional-work.md) · [Canonical stage index](../../phase/INDEX.md)

Owners are the capability roles in the task sheets. Dates and individual assignees are open. Each milestone records source, candidate, schema, binding and fixture pins with independently verified evidence. Existing dispositions are carried forward only within their documented scope. See the stage index for current evidence and issue disposition.

<a id="mil-poc-detail"></a>
## PoC · 0001–0002

[Wasm qualification · stock oracle and bounded host benchmarks](../wasm-qualification.md#task-wasm-poc)

[PoC architecture diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/poc.html)

Architecture decisions · [Project SQL authority](../../adrs/0002-project-lanes-and-sql-authority.md) · [Native password verification](../../adrs/0003-native-password-verifier.md)

- **Sequence and dependencies** · Pin the stock oracle first. Qualify Engine transaction and Verifier compatibility on the bounded PostgreSQL and SQLite DO fixtures. In parallel capture Edge and Courier stock behavior, session revoke, acknowledgment classes and the WhoAmI oracle. The 0002 bounded handoff may support 0006 while remaining interruption, verifier concurrency and resource probes continue. [PoC tasks](../tasks/poc.md) · [#212](https://github.com/aRustyDev/MaPi/issues/212) · [#213](https://github.com/aRustyDev/MaPi/issues/213) · [#144](https://github.com/aRustyDev/MaPi/issues/144)
- **Feature tracks** · Runtime and password verification, transaction receipts, initial session fence, browser oracle and job lifecycle. [Feature tracks](../feature-tracks.md)
- **Exit** · Pinned parity, rollback with no usable session, cancellation, clean retry, restart and package measurements with preserved Argon2 parameters; verify stock accepts a generated hash and record the expired-session and healthy-neighbor oracle. Record outstanding probes and artifact-specific limitations. [PoC gate](../implementation-tasks.md#gate-poc)
- **Compatibility and rollback** · Keep the two Engine backends as separate fixtures. Record B09/B10 and the stock wire and hash oracles. Restore the pinned fixture after failure and retain its redacted cases before teardown. [ADR 0011](../../adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)
- **Retirement** · Destroy disposable databases, seeded identities, synthetic secrets and fault controls after evidence capture. Independently inspect candidate routes and bindings. [PoC retirement](../tasks/poc.md#task-poc-retirement)

<a id="mil-prototype-detail"></a>
## Prototype · 0003–0005

[Wasm qualification · browser, verifier and session function benchmarks](../wasm-qualification.md#task-wasm-prototype)

[Prototype architecture diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/prototype.html)

Architecture decisions · [Project SQL authority](../../adrs/0002-project-lanes-and-sql-authority.md) · [Browser and session state](../../adrs/0004-browser-handoff-and-session-state.md) · [Revocation and reconciliation](../../adrs/0005-session-revocation-and-control-workflows.md)

- **Sequence and dependencies** · Establish 0003 identity ownership and schema before 0004 retained browser admission and 0005 session/release fences. Start isolated Courier and journal fixtures after their referenced owner and browser contracts. Begin 0006 after the bounded 0002 handoff, 0003 and the private staging decision, in parallel with late browser work. Reader comparison is conditional. [Prototype tasks](../tasks/prototype.md) · [Private deployment](../implementation-tasks.md#task-private) · [#214](https://github.com/aRustyDev/MaPi/issues/214) · [#216](https://github.com/aRustyDev/MaPi/issues/216) · [#219](https://github.com/aRustyDev/MaPi/issues/219)
- **Feature tracks** · Scope and identity, browser handoff, live sessions, scoped Courier jobs, journal fixture and optional Reader parity. [Feature tracks](../feature-tracks.md)
- **Exit** · Two project lanes and foreign organization prove ownership isolation, atomic session/device writes, frontend parity, nonce/CSRF checks, one-use exchange, no handle after partial exchange, fresh read and immediate scoped revocation with a healthy neighbor. Verify typed verifier failure issues no session. Carry 0003–0005 accepted evidence only at compatible pins. [Prototype gate](../implementation-tasks.md#gate-prototype)
- **Compatibility and rollback** · Start a flow, a mutation and a queued job on the earlier local contract. Resume on the candidate and switch back. Check one-use state and a single provider effect before removing fixtures. Control and the journal remain fixtures. [ADR 0011](../../adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)
- **Retirement** · Remove fixture users, seeders, fake authority and privileged test entrypoints. Independently inspect the promoted composition and unaffected scope. [Prototype retirement](../tasks/prototype.md#task-prototype-retirement)

<a id="mil-mvp-detail"></a>
## Private MVP · 0006–0015

[Wasm qualification · stock path attribution](../wasm-qualification.md#task-wasm-mvp-attribution) · [Hosted capacity acceptance](../wasm-qualification.md#gate-wasm-mvp-capacity)

[Private MVP architecture diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/mvp.html)

Architecture decisions · [Revocation and reconciliation](../../adrs/0005-session-revocation-and-control-workflows.md) · [Optional Reader](../../adrs/0006-optional-live-session-reader.md) · [Courier settlement](../../adrs/0007-courier-leases-and-queue-settlement.md) · [Release evidence](../../adrs/0010-release-evidence-and-observability.md)

- **Candidate and browser** · Read back both 0006 lanes, exact serving candidate, database roles, assets and rollback target. With 0005 and 0006, qualify 0007 browser cases and 0008 operator reads independently. Hosted baseline can supply the browser binding for 0014 before all 0007 cases close. [Private deployment](../implementation-tasks.md#task-private) · [Browser](../tasks/mvp.md#task-mvp-browser-session) · [Operator](../tasks/mvp.md#task-mvp-engine) · [#138](https://github.com/aRustyDev/MaPi/issues/138) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#223](https://github.com/aRustyDev/MaPi/issues/223)
- **Session and Hydra track** · Prepare local fixed-case adapters in parallel. Hosted 0009 consumes the 0005 fence, 0006 candidate, signed hosted browser baseline and Hydra #133. Test both race orderings, lost Workflow start and lost settlement reply; prove the scheduled Control sweep resumes the original close and reconcile created and ambiguous grants. Final #143 disposition consumes applicable 0009 and 0014. [Hydra task](../implementation-tasks.md#task-hydra) · [Control](../tasks/mvp.md#task-mvp-control) · [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142)
- **Courier and account tracks** · Join synthetic 0013 settlement with the approved sender, recipient and project after 0006. Join the adopted 0014 frontend and one-use invitation to that provider evidence. Reset is required for qualified projects. Missing adopted cases block handoff unless an owner approves a narrower scope. [Courier](../tasks/mvp.md#task-mvp-courier) · [Journey gate](../implementation-tasks.md#gate-email) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#221](https://github.com/aRustyDev/MaPi/issues/221) · [#225](https://github.com/aRustyDev/MaPi/issues/225)
- **Capacity and outage tracks** · Repair candidate 0010 and pass its exact 45-second two-lane preflight before 0011 on the same pin. Two earlier preflights failed. Prepare 0012 in parallel and run it alongside load only when fault and healthy-control resources and measurements are independently attributable. A selected Reader requires exact parity, routine, role, digest and rollback qualification before preflight. [Operations](../implementation-tasks.md#task-operations) · [Reader](../tasks/mvp.md#task-mvp-live-session-reader) · [#227](https://github.com/aRustyDev/MaPi/issues/227)
- **Exit** · 0015 joins the approved browser, operator, real Hydra race, adopted journeys, 0011 load and 0012 outage evidence with an exact-candidate dossier. The full 30-minute profile uses 10,000 identities per lane, 20 hot reads and two password attempts per second, one neighbor read per second, both management modes and 80 browser journeys. Account for every arrival, use unchanged Argon2 and meet the canonical per-Worker ≤55 MiB package, ≤750 ms startup and ≤3.5 s warm sign-in p95 requirements. The 45-second preflight alone cannot close W-009. [MVP gate](../implementation-tasks.md#gate-mvp) · [0011 SPEC](../../phase/0011-sustained-capacity/SPEC.md)
- **Compatibility and rollback** · Before retiring a private predecessor, cross the old and candidate binding versions on both lanes and read back the rollback target against candidate-written state. Verify the selected Reader or stock profile and preserve pending work, keys and owner grants. [ADR 0011](../../adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)
- **Retirement** · Reconcile grants, provider effects and jobs, then retire test access, load seeds and scoped outage and mail resources after their windows. Retain redacted evidence and any required rollback dependencies. [MVP retirement](../tasks/mvp.md#task-mvp-retirement)

<a id="mil-production-detail"></a>
## Production · 0016–0018

[Wasm qualification · release, restore and rollback](../wasm-qualification.md#task-wasm-production)

[Production architecture diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/production.html)

Architecture decisions · [Public ingress](../../adrs/0001-public-edge-and-private-bindings.md) · [Independent journal](../../adrs/0008-independent-journal-and-replay-authority.md) · [Restore and cutover](../../adrs/0009-held-restore-and-one-writer-cutover.md) · [Release evidence](../../adrs/0010-release-evidence-and-observability.md) · [Versioned contracts and state continuity](../../adrs/0011-versioned-contracts-and-stateful-release.md)

- **Journal track** · First build the isolated [protocol foundation](../implementation-tasks.md#task-journal-foundation) with Engine's ordered encrypted outbox and Control's B25 append, B26 admission, Engine-only B27 replay and B28 state. Integrate [Courier](../tasks/production.md#task-production-courier) against that foundation and use its receipts to qualify the full journal; then qualify [Engine](../tasks/production.md#task-production-engine) and [Control](../tasks/production.md#task-production-control) for the promised profile. Validate identity writes and covered session and Courier dispositions before claiming the stronger acknowledgment. Bootstrap on a held lane with a verified checkpoint and sealed high-water mark. [Journal qualification](../implementation-tasks.md#task-journal) · [#229](https://github.com/aRustyDev/MaPi/issues/229)
- **Recovery and cutover** · 0016 needs qualified W-009, target journal evidence and an authorized isolated loss model. It may run alongside 0015 review. Restore a pre-change backup and compare independent receipts through the seal. Keep a scope held when coverage or keys are missing or a backup exceeds the approved restore age. The 0016 receipt unlocks the 0017 one-writer transfer and reversal. [Recovery](../implementation-tasks.md#task-recovery) · [Cutover](../implementation-tasks.md#task-cutover) · [#229](https://github.com/aRustyDev/MaPi/issues/229) · [#231](https://github.com/aRustyDev/MaPi/issues/231)
- **Exit** · 0018 consumes signed pilot, recovery and reversal handoffs, compatible versioned contracts, operational ownership and exact artifact provenance. Measure zero acknowledged loss and ≤60 minutes as proposed targets under the approved loss model. Verify one writer and old-session denial in both transfer directions. Application release and public routing require their respective decisions. [Production gate](../implementation-tasks.md#gate-production) · [#232](https://github.com/aRustyDev/MaPi/issues/232) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189)
- **Compatibility and rollback** · In 0018, reverse the qualified binding set against surviving state under hold. Verify namespace IDs, old-event and sealed-record decoding, one writer and one sender. Preserve state and key versions through retry, rollback and the supported restore horizon. [ADR 0011](../../adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)
- **Retirement** · Drain or park in-flight work and retire isolated rehearsal resources only after independent authority and evidence readback. Keep receipts, tombstones, checkpoints, keys and compatible releases for the approved restore and rollback windows. [Production retirement](../tasks/production.md#task-production-retirement)

## Owner decisions before qualification

| Stage | Decision or evidence required | Effect while open |
| --- | --- | --- |
| 0009 · Hydra lifecycle | Option 1 recommends one durable decision point for the private MVP pending hosted stage 0009 qualification. Kratos session and Hydra issuer owners must demonstrate both orders on the exact pair and verify the routes and receipts for local logout, direct revoke and Hydra-managed logout. [ADR 0015](../../adrs/0015-cross-owner-token-release-order.md) · [0009 acceptance](../../phase/0009-hydra-grant-lifecycle/SPEC.md#observable-behavior) | Hosted release ordering and composed logout qualification remain open. |
| 0010 · Capacity preflight | The approved next private MVP candidate uses stock WhoAmI on both lanes. Instrument the corrected stock path and verify the exact candidate. The Reader is deferred. [ADR 0006](../../../../../docs/src/adrs/kratos/0006-optional-live-session-reader.md) | Hosted capacity qualification is open. A passing 45-second 0010 preflight unlocks the 30-minute 0011 run on the same pin. B29 custody applies only upon a later Reader selection. |
| 0013–0014 · Delivery and account journeys | Qualify reconcile-or-park with one active sender per lane. For enrolled shared accounts, qualify the proposed single credential owner and each sibling’s denial when freshness cannot be verified. The Kratos component and journey owners review the hosted account-code settlement and reset evidence. [Courier decision](../../../../../docs/src/adrs/kratos/0007-courier-leases-and-queue-settlement.md) · [Reset proposal](../../adrs/0014-sibling-project-password-reset.md) · [Journey gate](../implementation-tasks.md#gate-email) | Hosted provider and sibling-reset qualification are open. An unverified sibling holds the reset and prevents success. |
| 0016–0017 · Restore and transfer | The first rehearsal covers primary loss with separate journal release permissions and trusted shared account administration. The first rehearsal must meet the [60-minute timing criterion](../../phase/0016-recovery-failover/SPEC.md#rehearsal-timing). The approved recovery point objective is zero lost acknowledged changes across all five classes. Use the [generated development custodian](../../phase/0016-recovery-failover/SPEC.md#development-rehearsal-custodian), [measure the restore window and test both sides of its cutoff](../../phase/0016-recovery-failover/SPEC.md#measured-restore-window), and independently verify each class before reopen. Production retention is open. Record independent reopen authority. [Approved model](../../../../../docs/src/adrs/kratos/0013-journal-deployment-isolation.md) · [0016 coverage](../../phase/0016-recovery-failover/SPEC.md#acknowledgment-coverage) | Recovery qualification is open. Incomplete proof holds the affected scope. Stage 0017 waits for the 0016 recovery receipt. |
| 0018 · Component dossier | Qualify the [development audit decision](../../../../../docs/src/adrs/kratos/0010-release-evidence-and-observability.md) using owner-held receipts linked by operation ID and generated identities. Verify privileged-action evidence independently of diagnostic delivery. [Composition gate](../implementation-tasks.md#gate-composition) | Production assignments and privileged-audit retention remain open. Component sign-off requires audit evidence and the pilot, recovery and transfer handoffs. |

[ADR review follow-up](../../reports/adr-review.md#follow-up-dispositions)

## Cross-stage operating acceptance

Every deployed Worker has observability enabled and versioned contracts. The operating tasks require independent health and readiness checks, scoped configuration and rollback. Pilot and production evidence includes redacted traces, logs and metrics, issue detection, Logpush to R2, and an owner, diagnostic query, runbook action and staging test for each alert. For every completed temporary-work window, the handoff records cleanup readback or a named unresolved item with a reason, next check and retention dependency; no unresolved effect is called cleaned up. [Stage operating tasks](../implementation-tasks.md#worker-stage-tasks) · [Cleanup task evidence](../transitional-work.md#cleanup-task-dependencies-and-evidence)

Changes to a Wasm build, schema, verifier, binding or browser asset require an impact review and replay of affected qualification. Records must identify the actual artifact and environment. The Reader is conditional and public rollout is separately authorized. No calendar dates or production retention periods are assumed. [Canonical dependencies](../../ROADMAP.md#dependency-and-requalification-rules)

<!-- OBS-v1 -->
## Worker observability acceptance

Require the Observed checkpoint for each working slice before refinement and at each stage exit. Schedule isolated hosted observation at first deployment and by Prototype exit for serving Workers. Keep pilot and release gates separate. See [Kratos OBS-v1](../../observability.md#task-observe).
