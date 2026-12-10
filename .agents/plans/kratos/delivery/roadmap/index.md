<a id="app-kratos"></a>
# Kratos feature roadmap

[PoC → prototype → MVP → production feature matrix](../feature-tracks.md) · [Temporary work and retirement](../transitional-work.md) · [Production requirements](production-requirements.md)

[B01–B29 binding matrix · callers, stores, promotion gates and retirement](binding-matrix.md) · [Architecture decision register](../../adrs/README.md)

Build the first vertical slice around one scoped password login and its revocation. It exercises the stock password policy, transaction boundary, ownership check and live session fence. Those contracts also support invitations, Hydra and recovery. The adopted invitation follows provisioned ownership and qualified delivery. Broader account journeys and public routing can wait. Design stable receipts and generations with the first writes so that the production journal can identify them. [PoC-to-Production feature matrix](../feature-tracks.md) · [Worker specs and 16 flows](../../../../../docs/diagrams/kratos-cloudflare/flow-analysis/index.md#worker-specifications) · [Wasm qualification by function and stage](../wasm-qualification.md)

## Release progression from PoC

| Release | Proof this stage must deliver | Handoff to the next stage |
| --- | --- | --- |
| <a id="mil-poc"></a>PoC · 0001–0002 · [Diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/poc.html) | Pin stock and workerd fixtures, encoded password costs and package. Prove bounded login/revoke on the two storage profiles, interruption before commit, clean retry and restart. Keep any authorized hosted measurement tied to its own artifact. | Hand the pinned stock oracle, two-backend rollback/cancellation traces, hash parameters and measured package to the prototype. Keep unresolved 0002 probes attached to the bounded result. [Runtime](../implementation-tasks.md#task-runtime) · [PoC gate](../implementation-tasks.md#gate-poc) |
| <a id="mil-prototype"></a>Prototype · 0003–0005 · [Diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/prototype.html) | Two synthetic projects prove owner isolation before credential submission, retained frontend parity, nonce-bound handoff, fresh session checks and immediate scoped revocation with a healthy neighbor. | Hand the two-project fixture, versioned owner/session contract and closed-on-uncertainty behavior to private staging. Stage 0006 can start after the bounded 0002 and 0003 handoffs. Hosted browser and operator tests also need 0005. [Ownership](../implementation-tasks.md#task-ownership) · [Browser/session](../implementation-tasks.md#task-browser) · [Prototype gate](../implementation-tasks.md#gate-prototype) |
| <a id="mil-mvp"></a>Private MVP · 0006–0015 · [Diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/mvp.html) | Candidate-attributed evidence for two project lanes, adopted browser journeys, scoped operator reads, real Hydra release/revoke races, provider-backed one-use invitation, capacity and an isolated outage. Include verification/reset for eligible projects. | Hand over one versioned pilot dossier with caller grants, browser/issuer/sender receipts, independent readbacks and cleanup. W-009 independently unlocks an authorized isolated loss rehearsal while this dossier is reviewed. [Private candidate](../implementation-tasks.md#task-hosted) · [Operator](../implementation-tasks.md#task-operator) · [Hydra](../implementation-tasks.md#task-hydra) · [Email gate](../implementation-tasks.md#gate-email) · [MVP gate](../implementation-tasks.md#gate-mvp) |
| <a id="mil-production"></a>Production · 0016–0018 · [Diagram](../../../../../docs/diagrams/kratos-cloudflare/stages/production.html) | A reviewed private pilot, qualified split bindings, independently recoverable evidence, an isolated restore, one-writer reversal and a signed release dossier. The approved fault model, restore age and measured RPO/RTO determine which acknowledgments the release can promise. | Hand the release owner the verified binding set, oldest supported restore point, signed restore/reversal evidence, one-writer decision and stop/rollback procedure. Public routing and live movement require the recorded decisions for the cohort. [Journal](../implementation-tasks.md#task-journal) · [Restore](../implementation-tasks.md#task-recovery) · [Cutover](../implementation-tasks.md#task-cutover) · [Production gate](../implementation-tasks.md#gate-production) |

The phase roadmap records the version pairs, state readbacks and rollback dependencies required at each handoff. [Stage gates in ADR 0011](../../adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc) · [Phased handoffs](phases.md)

## Where each Worker enters the plan

| Target owner | Earliest useful slice | What triggers the next investment |
| --- | --- | --- |
| **Engine** | PoC stock parity on Go/Wasm, SQL rollback and restart. | Scoped writes unlock browser and operator features. Define mutation receipts early. Enable the stronger acknowledgment only when outbox, independent journal and fences pass together. [Runtime](../feature-tracks.md#track-runtime) · [Identity](../feature-tracks.md#track-identity) · [Journal](../feature-tracks.md#track-journal) |
| **Password Verifier** | PoC native compare/generate against current and imported supported parameters. | A bounded, compatible verifier is required before browser login. Size the private Worker/Container under the exact hosted mix before pilot acceptance. [Password costs](../feature-tracks.md#track-runtime) |
| **Browser & Session** | Prototype retained frontend, scoped DO state, one-use exchange and stock WhoAmI. | A proven local fence unlocks hosted session inventory, logout and the real Hydra release race. Reuse that fence for sensitive settings and cutover. [Browser](../feature-tracks.md#track-browser) · [Sessions](../feature-tracks.md#track-session) |
| **Control** | Prototype trusted scope resolution, provision receipt and generation checks. | Private operator admission and workflow intent come before privileged effects. Independent journal, custody and old-writer fencing must pass before claiming restore or reversing a cohort. [Ownership](../feature-tracks.md#track-identity) · [Journal](../feature-tracks.md#track-journal) · [Recovery](../feature-tracks.md#track-recovery) |
| **Courier** | Prototype local job, sweep, lease and synthetic provider. | The adopted invitation makes durable delivery a private MVP prerequisite. When provider acceptance is uncertain, query by stable key or park. Redrive requires a current generation and job disposition. [Courier](../implementation-tasks.md#task-courier) · [Account journeys](../feature-tracks.md#track-account) |
| **Edge** | Prototype tests route admission at private ingress. MVP pins that private ingress to the exact candidate. | Expose the independent public Worker only after allowlist, host/response parity, Flagship selection, compatible rollback and separate public rollout approval. [Admission and routing](../feature-tracks.md#track-browser) |
| **Live Session Reader** | Optional prototype compares the execute-only query to stock WhoAmI. | Select only for a measured read constraint. A selected Reader becomes a hard dependency of that candidate’s parity and capacity evidence. A denied or unavailable read closes authorization. [Reader qualification](../implementation-tasks.md#task-reader) |

Enable observability on every deployed Worker. Environment isolation, restoration, cleanup and contract compatibility apply to each active binding from its first use. Public self-registration, broader settings, external identity strategies and MFA/passkeys have no role in proving the password pilot. Keep routes closed unless separately adopted. [Operational track](../feature-tracks.md#track-operations) · [Profile boundary](../../../../../docs/diagrams/kratos-cloudflare/flow-analysis/index.md#baseline-and-rollout-scope)

<a id="dependencies"></a>
## Dependencies and parallel work

Arrows run from prerequisite to dependent milestone. The private candidate is stage 0006. A dotted edge makes the Reader conditional on selection. The diagram describes delivery order.

```mermaid
flowchart TD
  oracle["0001 stock version and protocol oracle"] --> runtime["0002 transactions and native verifier"]
  runtime --> owner["Scoped owner and schema"]
  owner --> adapter["Local browser contract"]
  adapter --> live["Live session and release fence"]
  owner --> privateCandidate["Private candidate"]
  live --> browserBase["0007 representative browser baseline"]
  browserBase --> hosted["Remaining hosted browser cases"]
  privateCandidate --> browserBase
  hosted --> frontendGate["Final frontend acceptance"]
  live --> operator["Private operator reads"]
  privateCandidate --> operator
  live --> hydra["Hydra grant race"]
  privateCandidate --> hydra
  hydra --> frontendGate
  adapter --> jobFixture["Local durable job and settlement fixture"]
  jobFixture --> courier["Qualify hosted Courier"]
  privateCandidate --> courier
  live --> account["Qualify adopted account journeys"]
  courier --> account
  browserBase --> account
  live --> reader["Optional session Reader"]
  reader -. if selected .-> preflight["Capacity preflight"]
  operator --> preflight
  preflight --> load["Sustained load"]
  privateCandidate --> outage["Isolated outage proof"]
  live --> outage
  load --> workload["W-009 qualification"]
  outage --> workload
  hosted --> mvp["Private MVP handoff"]
  hydra --> mvp
  account --> frontendGate
  frontendGate --> mvp
  account --> mvp
  workload --> mvp
  live --> foundation["Isolated journal protocol foundation"]
  jobFixture --> foundation
  foundation --> journalCourier["Journal-covered Courier integration"]
  courier --> journalCourier
  foundation --> journal["Qualify independent journal"]
  journalCourier --> journal
  journal --> restore["Restore rehearsal"]
  workload --> restore
  restore --> cutover["One-writer reversal"]
  cutover --> prod["Production handoff"]
  mvp --> prod
  workload --> composition["Qualify production binding set"]
  journal --> composition
  composition --> prod
```

- **Journal delivery order breaks the apparent cycle.** Engine and Control first build the isolated [protocol foundation](../implementation-tasks.md#task-journal-foundation) using the accepted job and session fixtures. [Production Courier integration](../tasks/production.md#task-production-courier) uses that working foundation and contributes enqueue/settlement replay evidence to full [journal qualification](../implementation-tasks.md#task-journal); it does not wait for the qualification it helps establish. Only then can the production Engine claim the qualified profile and run the 0016 restore. Join SQL mutation/outbox, B26 admission and B25 independent append before acknowledging any covered write. For restore, prove B12 command/receipt, Engine-only B27 paging and Control’s B28 storage together. A missing key, sequence, sealed range or evidence for the backup age keeps the affected lane held.
- **Courier and account journeys can start together.** A synthetic committed job exercises lease, provider and settlement while the browser team tests activation and reset against fixtures. Join them before accepting the adopted invitation. Scope reset to qualified projects. [Courier](../implementation-tasks.md#task-courier) · [Journey gate](../implementation-tasks.md#gate-email)
- **Hosted work has separate evidence windows.** W-008 requires the scoped owner and live session. W-009 consumes W-005 and W-008. A passing 0010 unlocks sustained load (0011). Prepare 0012 independently and isolate its fault and healthy neighbor from load measurements. Match the fault artifact to the passing 0010 candidate before accepting the combined W-009 result. Real Hydra qualification also waits for #133 and exact grant wiring. [Operations](../implementation-tasks.md#task-operations) · [Hydra](../implementation-tasks.md#task-hydra) · [Work IDs and direct blockers](../../docs/github-issues.md)
- **Rehearsal and admission are separate decisions.** With W-009, an authorized loss topology and journal evidence for the target profile, 0016 can run while the MVP dossier is reviewed. Its receipt unlocks 0017. Stage 0018 needs the MVP, restore and reversal handoffs, plus the application release gates. The [production binding set](../implementation-tasks.md#gate-composition) has its own verification. Public rollout and reopening each require the recorded decision for that scope. [Canonical schedule](../../ROADMAP.md#order-of-hosted-work)

The recorded baseline has two failed capacity preflights. The next candidate uses stock WhoAmI with `highest_available` on both lanes. Attribute login and WhoAmI costs on that profile before considering the Reader as a separately qualified candidate. Carry historical local and hosted results forward only at compatible pins. Dates, provider guarantees, production thresholds and named custodians depend on the release record. [Approved Reader decision](../../../../../docs/src/adrs/kratos/0006-optional-live-session-reader.md#decision-outcome) · [Stock attribution task](../wasm-qualification.md#task-wasm-mvp-attribution) · [Evidence and open gates](../index.md#evidence-and-open-gates) · [Temporary work and retirement](../transitional-work.md)
