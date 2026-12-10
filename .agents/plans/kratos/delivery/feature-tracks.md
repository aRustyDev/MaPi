# Kratos feature variants

[Roadmap and dependencies](roadmap/index.md#dependencies) · [Release cuts](index.md#release-cuts) · [Tasks and gates](implementation-tasks.md) · [Target flows](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/index.md#per-flow-mermaid)

Read each row from left to right. Start with the smallest PoC and carry its proven invariants forward to the production target. Existing stage and issue status belongs to the canonical Kratos plans. A new composition requires evidence for its exact build and bindings.

<a id="track-runtime"></a>
## Runtime, storage and native password verification

**First** · Establish the pinned stock oracle and the synchronous transactional boundary. Engine owns identity SQL. The native verifier owns compare and generation. [Engine](../../../../docs/src/kratos/workers/engine.md) · [Verifier](../../../../docs/src/kratos/workers/password-verifier.md) · [0002](../phase/0002-runtime-poc/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Go/Wasm and PostgreSQL | Pinned stock oracle and bounded workerd comparison on disposable PostgreSQL/Hyperdrive and SQLite DO fixtures. Prove rollback, cancellation and restart. Production writes use the PostgreSQL lane. | Repeatable build, scoped DB roles and schema identity. Reject unavailable primary and incorrect scope. | Pin actual private Worker, schema, verifier and Hyperdrive. Complete 0010 preflight before 0011 sustained load. | Qualify the split composition, mixed-version state and supported PostgreSQL continuity. |
| Password cost | Native compare/generate on representative stored hash parameters. | Bounded native capacity and failure behavior in real browser path. | Confirm unchanged Argon2 under hosted workload and record memory and latency. | Release digest-pinned verifier and test old/new compatibility and drain. |
| Runtime release | Local synthetic configuration and provenance. | Reproducible private artifact and rollback fixture. | Exact two-lane hosted candidate and evidence. | Commit-named Workers, state migration, compatibility and verified rollback. |

<a id="track-identity"></a>
## Identity, schema and operator ownership

**First** · Project and organization scope is required before credential submission. [F-001](../FEATURES.md#f-001) · [F07–F08](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f07) · [0003](../phase/0003-identity-ownership/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Owner and schema | Seed synthetic identities and compare stock responses. | Bind project, org, network, schema and generation to an owner. Verify unique identifiers and receipt replay. | Qualify two-lane ownership and selected provision methods against current primary. | Journal create/import, trait/address, credential, disable/delete and owner mapping changes. Preserve replay and single writer. |
| Operator mutations and disable | Seed a disposable fixture. | Compare identical scoped retries, digest conflicts and rejection of a foreign owner. | Admin provisions the account before invitation. Disable and re-enable exercise epoch invalidation, stale-attempt denial and fresh sign-in. | Grant each Control command separately. Engine journals the mutation and Browser & Session fences release under the specified contract. |
| Private reads | Fixture list/detail only. | Prove scoped owner lookup and deny foreign identities. | Authorized operator list/detail, scoped cursor, empty child lists and projected fields. | Versioned operator contracts, audited access and release-safe compatibility. |

<a id="track-browser"></a>
## Browser admission, password and release selection

**First product path** · Browser ownership and route scope depend on runtime and identity mapping. [Edge](../../../../docs/src/kratos/workers/edge.md) · [Browser & Session](../../../../docs/src/kratos/workers/browser-session.md) · [F01–F03](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f01)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Browser protocol | Stock browser flow, password success/failure and CSRF control. | Local retained ZITADEL flow, alias, cookie, origin and one-use handoff. | Private hosted exact asset and two-origin approved matrix, including bad CSRF and foreign flow. | Public Edge and stable browser host, typed bindings, no-store and compatible assets. |
| Flagship and deployment | Fixed local scope and binding. | Exact origin allowlist and two private lanes. Reject a forged host or mismatched binding. | Pinned private composition and measured serving versions. | Public Edge uses Flagship to select among prebound, compatible same-environment versions. Preserve method, origin, response, cookie and redirect policy. Writer changes require Control’s separate decision. |

<a id="track-session"></a>
## Live sessions, logout and Hydra

**First security boundary** · Depends on owner, browser and primary session commit. [F04–F06](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f04) · [0005](../phase/0005-live-session-contract/spec.md) · [0009](../phase/0009-hydra-grant-lifecycle/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Current session | Stock session/device insertion and immediate direct revoke fixture. | WhoAmI plus local final fence, expiry, foreign scope and outage denial. | Real hosted validity and loss behavior on exact candidate and approved origins. | Fresh current-primary read, release recheck and journaled session issuance/revocation through writer changes. |
| Logout and Hydra | Synthetic revoke and neighboring-session control. | Persist scoped close intent and reconcile ambiguous logout locally. | Verify real Hydra mapping, final release race and exact grant cleanup on hosted binding. | Preserve close, receipts and targeted cleanup through restore and migration. Offline tokens follow their expiry policy. |
| Reconcile a close across Workers | Seed an exact session and a neighboring control. | Atomically close the local fence with an intent. Page pending IDs, repeat the same close and keep it pending when ownership is uncertain. | Exercise Control’s B07 sweep and B20 missed-start recovery with the real B21 grant receipt. Confirm the neighbor and the preserved denial after a lost settlement response. | Drain pending intents through generation changes, restore and Workflow owner transfer. Retain grant/revoke receipts through the approved horizon. |
| Session inventory | Basic fixture. | Local bounded scoped self-list with live rechecks. | Authorized private identity session list and pagination. | Versioned list contracts through transfer and recovery. |

<a id="track-courier"></a>
## Courier, Queue and provider settlement

**Required for the adopted invitation journey** · Engine persists job before wakeup. Provider acceptance is a distinct outcome. [Courier](../../../../docs/src/kratos/workers/courier.md) · [F13](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f13) · [0013](../phase/0013-courier-delivery/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Job and delivery | Stock queued-row and synthetic delivery fixture. | Local job scan, opaque Queue wakeup, lease, duplicate and sweep cursor. Recover a lost wakeup. | For the adopted invitation, prove fenced completion and original-reference lookup or durable parking after a lost reply. | Queue, Sweep DO and DLQ redrive. Journal enqueue and terminal disposition before their acknowledgment. Qualify consumer handoff. |
| Provider attempt and redrive | Use a synthetic provider and stable job identity. | Commit the dispatch marker before send. Crash on either side of egress and require reconciliation or parking on replacement lease. | Qualify one active sender per lane, reconciliation or parking without resubmission, sender suspension, expired lease and DLQ redrive with approved synthetic destinations. | Rehearse sender handoff and stale-backup restoration. Park a pre-loss job when its provider effect cannot be proved. |
| Privacy and safety | Synthetic recipients and no secret-bearing logs. | Scoped job ID and restricted leased payload. | Sender and recipient policy, suspension and failure alerts. | Retention, credential custody and provider ambiguity procedures per lane. |

<a id="track-account"></a>
## Verification, recovery, registration and settings

**Adopted invitation first, project-qualified reset next** · Real delivery requires an approved sender and qualified Courier. Recovery grants settings-only access. Public self-registration and extra settings require separate adoption. [F09–F12](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f09) · [0014](../phase/0014-account-recovery/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Invitation activation (F09) | Seed one provisioned identity. | Bind one expiring invitation to that owner and reject reuse or a second identity. | Hosted one-use activation of the existing account with approved delivery under the launch matrix. A narrower pilot needs a recorded decision. | Keep activation one-use across retries, restore and cohort moves. Preserve owner and activation receipt. |
| Address verification (F11) | Observe stock code flow. | Test expiry, wrong owner and repeat redemption. | Qualify address verification for each selected project with synthetic delivery and uniform public outcomes. | Consume the code with the address update and prove restore preserves the verified state for that owner. |
| Password reset (F12 and restricted F10) | Observe stock reset with a disposable account. | Reject expired and reused codes. Deny application and Hydra access during restricted settings. | Qualified projects only. Replace password, retire old sibling sessions, require fresh sign-in and preserve the foreign organization’s session. | Recover the changed credential and denial receipts after loss. Prove consumed authority stays unusable through restore and reversal. |
| Authenticated settings (F10) | Identify allowed fields in the stock oracle. | Exercise safe projections, recent authentication for sensitive changes and session invalidation. | Limit exposure to adopted settings actions, including the reset-only action above. | Qualify each enabled trait/address/credential change, epoch fence and journal receipt before public exposure. |
| Public self-registration (broader F09 branch) | Route closed. | Keep closed and test route denial. | Excluded by the pilot matrix. Invitation activation cannot create users. | Separately scoped product decision. If adopted, qualify schema, identifier uniqueness, abuse controls and replay of identity creation before opening the route. |

<a id="track-journal"></a>
## Independent acknowledgment journal

**Design early, enforce before production** · The target profile adds an independent live dependency. Earlier pilots use their documented acknowledgment contract. [Control journal](../../../../docs/src/kratos/workers/control.md#recovery-journal-and-acknowledgment-matrix) · [B25–B28](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#b25)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| SQL and append | Simulate transaction failure and lost response. | Scope receipt, ordered encrypted SQL outbox and idempotent synthetic append. Exercise gap and conflicting digest. | Exercise duplicate commands, direct Workflow denial on B27 and an interrupted page apply on an isolated candidate. The pilot retains its approved acknowledgment scope. | Gate all specified identity, session and courier acknowledgments on owner commit plus journal receipt. Fail closed when journal authority is unavailable. |
| Coverage and custody | Identify records and minimum replay material. | Test checkpoint, ciphertext, key version and sealed sequence. B12 carries a command and receipt. Only the restoring Engine pages B27. | Measure retention and validate independent restore domain and key recovery. | Pin the oldest usable backup within contiguous receipt, tombstone, checkpoint and key coverage. Replay through the seal. Hold a lane that predates that evidence until independent continuity is proved. |

<a id="track-recovery"></a>
## Outage, recovery and one-writer cutover

**Production gate** · Runtime, session fences and journal continuity precede restore. [F14–F15](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f14) · [0016](../phase/0016-recovery-failover/spec.md) · [0017](../phase/0017-cohort-cutover/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Workflow authority and retries | Model a held operation with a scoped ID. | Persist intent before start. Retry a lost start and reject stale generation under the same ID. | Private operator grants, typed pending/held status and isolated exercises for interrupted steps. | Control owns reconciliation, recovery and cutover Workflows. Check actor, scope, hold and operation ledger at each step. Require a separate reopen decision. |
| Failure and recovery | Disposable storage failure and restart. | Local hold, generation rejection and interrupted restore. | Isolated hosted outage proof and recovery preparation on pinned candidate. | Restore pre-change backup, replay through sealed mark, verify password/revoke/disable and neighbor, and measure approved RPO/RTO. |
| Cohort move and reversal | Synthetic identity export or fixture. | Idempotent scoped import and conflict quarantine. | Prepare source/target inventory and cutover fixture. | Freeze old writer, reconcile final delta, rotate epochs, verify one writer. Reverse only after reconciling post-switch writes. |

<a id="track-operations"></a>
## Observability, cleanup and release

**Every deployed variant** · Healthy and Ready are separate. [Worker specs](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/index.md#worker-specifications) · [0010](../phase/0010-capacity-readiness/spec.md) · [0011](../phase/0011-sustained-capacity/spec.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Signals and privacy | Enable observability on every Worker from first deployment. Use redacted diagnostics for local synthetic fixtures. | Verify trace propagation across active bindings and induce a readiness loss while health probes continue. | Enable logs, traces, Issues and Logpush for deployed Workers. Exercise each alert with its owner, diagnostic query and runbook action. Confirm sanitized Logpush delivery to private R2. | Confirm archive receipts, live thresholds, on-call runbooks and actual serving versions on every Worker. |
| Versioned bindings and events | Pin stock inputs, outputs and failure classes. | Exercise scoped v1 calls, wrong caller, stale generation, deadline and lost result. | Check producer/consumer compatibility for admitted RPCs, Queue job IDs and Workflow commands at the exact private cut. | Retain old readers until in-flight work, retry and rollback windows expire. Record release digests, serving versions, state ownership, grants and secret versions. |
| Environment retirement | Dispose of local seeds and restore fixtures. | Read back fixture ownership, neighboring lanes and empty runs after cleanup. | Close private test routes, drain or park synthetic jobs, reconcile steps and verify DB/DO/Queue and R2 evidence by slot. | Rehearse release rollback, class/namespace transfer and drain. Retain keys, receipts, tombstones and compatible readers through restore and rollback horizons. |
| Load and rollback | Record package and native verifier resource use. | Exercise compatible restart and failure. | Pass 45-second 0010 preflight before the 30-minute 0011 workload. Run 0012 separately with the reviewed artifact and isolated fault bindings. | Repeat material qualification for split composition and stateful transfer. Prove cleanup and rollback on selected state. |

<a id="track-reader"></a>
## Optional Live Session Reader

**Conditional** · The Reader is a performance option with its own policy implementation. [Reader](../../../../docs/src/kratos/workers/live-session-reader.md) · [F04](../../../../docs/diagrams/kratos-cloudflare/flow-analysis/step-data.md#f04)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Proof path | Stock WhoAmI is the oracle. | B29 cookie digest, B23 proof and B24 execute-only SQL routine. Compare each supported policy outcome against stock. | Default to stock WhoAmI. If selected for capacity, qualify exact reader profile, grant and hosted behavior before use. | Enable only with verified schema/AAL policy, current-primary freshness, key isolation and release parity. |

## Scope and flow coverage

The target 16 flows map to browser F01–F03, session F04–F06, identity F07–F08, account F09–F12, courier F13, recovery/cutover F14–F15 and verifier F16. The seven Worker specs are linked by track above. Invitation activation of an existing admin-provisioned identity belongs to the adopted MVP. Its delivery proof is a prerequisite. General registration, broader settings and the optional Reader have independent adoption gates. Public traffic and writer movement have separate release decisions. [Recorded scope](../refs/mvp-review.md)
