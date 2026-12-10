# Kratos Control Worker specification

**Exposure** · Private. **Production Worker** · `mapi-kratos-private-control-<commit_hash>`. **Status** · Proposed production contract based on MaPi `f382595459cedc4b289d1512dd964b4c812aaeb4` and Kratos OSS `v26.2.0`. Own private operator admission, route generations, independent recovery journal and lifecycle Workflows.

[Seam inventory](../../../diagrams/kratos-cloudflare/flow-analysis/index.md) · [Data and bindings](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md) · [Flow evidence](../../../diagrams/kratos-cloudflare/flow-analysis/step-data.md)

[Shared service and event contracts](../service-contracts.md) · [Stateful release, recovery and cleanup](../stateful-release.md) · [Operational signal definitions](../observability.md)

[Wasm qualification · operator scope](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-operator) · [Revocation and grant cleanup](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-revoke) · [Journal and replay](../../../../.agents/plans/kratos/delivery/wasm-qualification.md#task-wasm-replay)

## Stage specifications

Architecture decisions · [Public ingress](../../../../.agents/plans/kratos/adrs/0001-public-edge-and-private-bindings.md) · [Revocation and reconciliation](../../../../.agents/plans/kratos/adrs/0005-session-revocation-and-control-workflows.md) · [Independent journal](../../../../.agents/plans/kratos/adrs/0008-independent-journal-and-replay-authority.md) · [Restore and cutover](../../../../.agents/plans/kratos/adrs/0009-held-restore-and-one-writer-cutover.md)

Binding progression · [Route resolution (B02)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b02) · [Session lifecycle (B07)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b07) · [Engine operations (B12)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b12) · [Private operations and Workflows (B18–B22)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b18) · [Independent journal (B25–B28)](../../../../.agents/plans/kratos/delivery/roadmap/binding-matrix.md#b25)

Control first exists as a **local scope and receipt fixture in the prototype**. The private MVP is the first proposed deployment of the combined operator and reconciliation role. The pinned private ingress, scope registry and operator surfaces are its predecessors. The full independently journaled Control Worker belongs to production. Enable [observability](#telemetry-and-observability) from the first Worker deployment. Binding IDs refer to the [target inventory](../../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#bindings).

<a id="poc"></a>
### PoC

**Bindings and stores** · Model the scoped operation and its acknowledgment against the Engine transaction fixture. An independent Control Worker, registry, Workflow and JournalState store are unnecessary for this proof.

**Promotion gate** · Lose a commit reply, look up the original scoped receipt and identify which acknowledgment classes will require evidence independent of the primary. [PoC task](../../../../.agents/plans/kratos/delivery/tasks/poc.md#task-poc-control) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/poc.html)

**Compatibility and rollback** · Model a versioned command and its receipt in the Engine fixture. Redeliver the same operation after a lost reply and reject changed arguments. Preserve the redacted replay case when the disposable actors and receipts are removed. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-poc)

**Retirement** · Drop test actors, decisions and scratch receipts after capturing the redacted scenarios. Keep the acknowledgment inventory.

<a id="prototype"></a>
### Prototype

**Bindings and stores** · Resolve origin, owner, schema and generation from the local registry/scope fixture (future B02/B19). Send scoped provision commands to Engine (future B12). Exercise synthetic hold, encrypted append, checkpoint and key fixtures in a separate test lane.

**Promotion gate** · After owner admission works, reject stale generation and foreign scope. A repeated identical append returns its receipt. A later append waits for the earlier durable outbox entry. A conflicting digest or an unresolvable gap holds the affected lane. [Prototype task](../../../../.agents/plans/kratos/delivery/tasks/prototype.md#task-prototype-control) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/prototype.html)

**Compatibility and rollback** · Use the registry/ledger fixture to replay an older command, resume its original intent and deny an incompatible generation. Verify a prior-format synthetic journal envelope after switching fixture versions. Roll back the fixture before discarding synthetic namespaces and keys. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-prototype)

**Retirement** · Remove seed operators, isolated journal state and test keys after fixture verification. Retain the cases for conflicting retries and independent readback.

<a id="mvp"></a>
### MVP

**Bindings and stores** · For the split pilot, B18 authenticates operators, B02 resolves routes from B19 registry/scope DOs, and B12 reaches scoped Engine operations. The scheduled B07 close scan persists intent, B20 starts reconciliation and B21 reaches Hydra for verified grants. Pin actor trust roots and protected operation receipts. Exercise B22 recovery and B25–B28 only in the isolated rehearsal that needs them.

**Promotion gate** · Qualify operator reads and both sides of the Hydra race. Lose a Workflow start or settlement reply and verify exact cleanup after resumption. During 0012, the affected lane denies release, the neighbor stays healthy and the same endpoint recovers. [MVP task](../../../../.agents/plans/kratos/delivery/tasks/mvp.md#task-mvp-control) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/mvp.html)

**Compatibility and rollback** · On the private split, interrupt an older B20 reconciliation instance after intent is durable. Resume by the same scoped operation ID and re-read B07/B12/B21 receipts before settling. During rollback, keep the old instance owner and its narrow step grants until sleeping or ambiguous work settles or is independently reconciled. B22 and B25–B28 stay isolated. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-mvp)

**Retirement** · Settle or retain pending operations. Remove fault-provider grants, test decisions, Hydra controllers and synthetic topology only after owner readback. Retain live fences and pilot receipts.

<a id="production"></a>
### Production

**Bindings and stores** · Keep B02/B07/B12/B18–B22. Enable B20 authority-recovery and cohort-cutover Workflows for their approved scopes. Engine uses B25/B26, only the restoring Engine reads B27, and Control alone accesses independent B28 JournalState. Keep checkpoint evidence, verification roots and recovery key custody outside the primary restore domain.

**Promotion gate** · After W-009, test the held-lane bootstrap, sealed replay and oldest supported restore with usable keys. A gap or stale backup stays held. 0017 requires the 0016 recovery receipt and a one-writer reversal. Reopen needs an independent decision. [Production task](../../../../.agents/plans/kratos/delivery/tasks/production.md#task-production-control) · [Stage architecture](../../../diagrams/kratos-cloudflare/stages/production.html)

**Compatibility and rollback** · Verify B19 Registry and Scope namespace IDs and transfer them separately from B28 JournalState. Both serving and rollback owners must preserve the hold, sequence, decision roots and sealed checkpoint. Stop old Workflow starts and account for sleeping instances by class and operation. Keep the lane held if the old owner cannot enforce the generation or the independent journal profile. [ADR 0011](../../../../.agents/plans/kratos/adrs/0011-versioned-contracts-and-stateful-release.md#compat-production)

**Retirement** · Stop new starts on the old owner, reconcile sleeping Workflows and transfer registry and journal classes with verified namespace identity. Retain checkpoints, holds, receipts and key versions through restore and rollback.

## Worker flow

Relevant flows are F05, F08, F14, F15. This diagram presents the proposed boundary.

```mermaid
flowchart TD
 A["Authenticated request"] --> B{"Operation"}
 B -->|"Owner append"| C{"Sequence and digest?"}
 C -->|"Next verified entry"| N["Append and commit receipt"] --> D["Return receipt"]
 C -->|"Identical retry"| D
 B -->|"Operator restore"| E["Authorize and commit independent hold"] --> F["Start or resume Workflow"]
 F --> G["Workflow directs Engine through B12"]
 G --> K["Restoring Engine reads B27 pages and returns B12 receipt"] --> H{"Verified and separately approved?"}
 H -->|"Yes"| I["Publish new generation"]
 H -->|"No"| J["Keep scope held"]
 C -->|"Earlier entry pending"| W["Wait for ordered outbox drain"] --> C
 C -->|"Unresolvable gap or conflict"| J
```

An unresolvable sequence gap, missing key, uncertain owner state or unverified checkpoint keeps the affected lane held.

## Service binding API and callers

```ts
interface ControlEvents {
  scheduled(controller: ScheduledController): Promise<void>
}

interface Resolve {
  route(origin: string): Promise<ScopeV1>
}

interface Operate {
  submit(command: OperatorCommandV1): Promise<ReceiptV1>
  status(scope: ScopeV1, operationId: string): Promise<ReceiptV1>
}

interface Journal {
  append(record: JournalRecordV1): Promise<ReplyV1<JournalReceiptV1>>
  admission(scope: ScopeV1, generation: number): Promise<ReplyV1<AdmissionV1>>
  replay(request: ReplayReadV1): Promise<ReplyV1<ReplayPageV1>>
}
```

A per-environment Cron trigger invokes `scheduled` to sweep pending intents. Edge and Browser & Session call B02 Resolve. Authorized operator calls B18 Operate. Engine calls B25 append and B26 admission. Bind B27 `Journal.replay` only to the authorized restoring Engine. Check its recovery grant, operation, target generation and sealed range on every page. The recovery Workflow sends the scoped command over B12 and receives only its receipt. Restrict B28 journal storage access to the Control journal handler. Co-located Workflow code shares a deployment trust boundary with that handler. Verify handler access and deployment bindings separately.

These signatures are proposed v1 contracts. The shared contract defines envelopes, typed failures, binding authority and compatibility. ScopeV1 identifies environment, org, project, origin, network/database, schema ID/version and authority generation. Derive it from verified routing or an authenticated operator and revalidate at each receiver. ReceiptV1 contains an opaque operation ID, version, outcome and generation. JobRefV1 contains a version and opaque ID within a trusted lane. Propagate a deadline. Use stable scoped idempotency keys for mutations. A timeout after dispatch is ambiguous and is reconciled against the original owner.

Keep v1 available throughout the longest outstanding flow, Queue, Workflow, retry and rollback window before retiring it. Reject unsupported versions as unavailable or quarantine broker delivery. Test mixed-version compatibility and schema rollback before promotion.

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | B07 SESSION_CONTROL → Browser & Session; B12 KRATOS_OPS and MAINTENANCE → Engine; B21 HYDRA_GRANTS → Hydra. |
| Workflows | B20 RECONCILE, AUTHORITY_RECOVERY and COHORT_CUTOVER. A private scheduled sweep enumerates B19 registered lanes, pages B07 pending close IDs and persists Control intent before starting the stable scoped instance. Revisit draining lanes until owner settlement. Retry a missed start from the Control ledger. |
| Enqueue / dequeue | None. |
| Durable Objects | B19 REGISTRY and SCOPE_BINDINGS SQLite DOs keyed by project/environment hold routes and generation. B28 JOURNAL_STATE SQLite DO keyed by authority lane holds encrypted ordered records, receipts, checkpoints and holds in an independent restore domain. |
| K2 Streams | None. |
| Secrets Store | Control holds pinned Engine envelope-verification public keys. The Engine holds replay encryption/decryption access, with versions retained by an independent recovery custodian. Separate operator and approval verification roots and recovery provider credentials. |
| Basin Pipelines, Streams, or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | B22 recovery provider; independent signed checkpoint custody. Logpush → R2 account level. |

## Secrets, vars, config, domains and routes

Set `REPO=github.com/aRustyDev/mapi`, `COMMIT=<full build SHA>`, `BRANCH=<source ref>`, `MAPI_ENV`, `RELEASE_ID` and `VERSION_METADATA`. Role configuration includes Actor audiences, lane, journal contract and verification key versions, workflow versions and provider profile. Bind only the listed role secrets. Resolve actual domains, account IDs, secret IDs and named custodians from the authorized environment inventory.

| Environment | Worker and routing |
| --- | --- |
| Production | `mapi-kratos-private-control-<commit_hash>`. Private binding only. No route, public domain, workers.dev or preview URL. |
| Staging | `mapi-kratos-private-control-staging-<commit_hash>`. Private binding and isolated Stage state. |
| Preview / Dev / Test | `mapi-kratos-private-control-dev-<slot>-<commit_hash>`. Private binding and synthetic slot state. |

Edge evaluates environment-specific `kratos.release` after authorizing the tester cohort. Resolve it to a fixed set of same-environment bindings and compatible contracts. Keep selection stable across a browser flow. Select an approved baseline or return unavailable when no target is eligible. Control owns writer admission and generation. This Worker receives the trusted selected binding and holds no direct Flagship binding. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release and rollback

Stop new lifecycle work and appends, reconcile receipts and Workflow instances, transfer Registry and Journal classes separately with namespace and key continuity, then verify checkpoints and holds. Record source SHA, artifact digest, Worker/version IDs, schema, bindings, namespaces, key versions, Queue/Workflow ownership and generation. Reconcile lost responses against their original owner. Retain the old compatible composition and its state dependencies through the rollback window. Persisted effects require a separate recovery and replay procedure.

## Staging, test and dev artifact cleanup

Stop synthetic operations, settle Workflows and receipts, retain approved evidence, verify namespace and checkpoint dependencies, then retire only synthetic journal, keys, registry and workflow resources. Read back environment and ownership before deletion. Remove release selection and ingress, quiesce triggers, reconcile in-flight operations, verify shared references, retire slot-owned resources and check absence. Retain independent receipts, checkpoints, keys and approved diagnostic evidence through their retention horizon.

## Telemetry and observability

Enable Workers Logs, Traces, Issues, version metadata and Logpush in every environment. Record sanitized structured outcomes with opaque correlation, environment, release, generation and duration. Initial production sampling is 100% structured outcome logs and 10% traces, while controlled Stage/Dev validation uses 100% traces. Sampled traces provide diagnostics. Owner receipts remain authoritative. Exclude passwords, cookies, codes, hashes, email addresses, raw request bodies, URLs and provider payloads from emitted logs, traces and Issues.

```jsonc
{
  "observability": {
    "enabled": true, "redact_query_string": true,
    "logs": { "enabled": true, "invocation_logs": false, "head_sampling_rate": 1 },
    "traces": { "enabled": true, "head_sampling_rate": 0.1 },
    "issues": { "enabled": true }
  },
  "version_metadata": { "binding": "VERSION_METADATA" },
  "logpush": true
}
```

Set Stage/Dev trace sampling to 1 for controlled checks. Account-level Logpush sends an allowlist of script/version, event time, outcome and reviewed structured logs from `workers_trace_events` to a private per-environment R2 bucket. The archive operator owns destination credentials, with no Worker bucket binding. Proposed diagnostic retention is 30 days production and 7 days Stage/Dev pending review. Verify paid entitlement, delivery and synthetic redaction. [Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/) · [Issues](https://developers.cloudflare.com/workers/observability/issues/)

**Signals** · hold age, append gaps, journal availability, checkpoint coverage, workflow progress and restore outcomes. **Healthy** · registry, independent journal and Workflow probes. **Ready** · current scope, grant, journal custody and required decisions.

| Alert and proposed threshold | Owner | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| `kratos-control-availability` · any sequence gap or inaccessible key, or Workflow stalled for 5 minutes | Kratos Control on-call, assigned in release record | List held scopes and journal sequence/checkpoint status by generation, then inspect Workflow last-progress age. | Keep scope held. Check custody and the original sequence and reconcile only under its recorded operation. | Remove a synthetic journal segment and key. Verify alert, no reopen and an unaffected neighboring project. |
| `kratos-control-reconcile-stalled` · oldest pending close exceeds the approved reconciliation interval without progress | Kratos Control on-call | Compare oldest B07 pending age with the last completed sweep, B20 starts and owner receipts for the restricted lane. | Restore the sweep or resume the original scoped operation. Keep the local fence closed. | Interrupt between B07 discovery and B20 start, then lose a settlement reply. Verify one logical cleanup, alert clearance and an unaffected neighbor. |
| `kratos-control-archive-gap` · No expected R2 record for 15 minutes during verified synthetic traffic | Observability on-call, assigned in release record | Compare script/version invocations with Logpush delivery status and latest R2 partition timestamp. | Check setting, job filter, destination credentials and delivery errors. Preserve owner receipts. | Suspend delivery under synthetic traffic, confirm alert, restore and verify redacted archive record. |

Stage verifies alert destination, diagnostic query, mitigation and clear condition before production adoption. Missing telemetry generates a separate alert. See the shared operational signal definitions.

## Recovery, custody and data lifecycle

Apply the [Control acknowledgment and custody matrix](control.md#recovery-journal-and-acknowledgment-matrix). Each record has an owner and approved recovery window. A supported restore requires a verified checkpoint, contiguous records and usable keys. Maximum restore age is measured coverage bounded by the oldest usable backup and shortest receipt, tombstone, checkpoint or key horizon. Pin the cutoff and sealed high-water mark in the release record. When evidence, keys or coverage are missing, keep the affected scope held and preserve neighboring scopes.

The proposed qualified primary-loss objective is zero lost acknowledged critical security changes with RTO at most 60 minutes from detection and fence to verified reopen. Provider, custody and objectives require independent approval and measured rehearsal. Rotate the session era and require fresh sign-in where restored sessions cannot be proven.

## Recovery journal and acknowledgment matrix

This journaled profile is a proposed production contract. Engine commits the identity mutation, scoped receipt, monotonically ordered lane sequence and encrypted replay outbox together in PostgreSQL. Cover create/import, profile and address changes, credential replacements, enable/disable, deletion, ownership mapping, session issuance and revocation, and courier enqueue and delivery disposition. Record exact committed replay data in an owner-encrypted envelope. Only the authorized Engine can decrypt it. Control verifies the signed scope, ciphertext digest and sequence with the pinned Engine public key and stores ciphertext without decrypting. An encoded password hash may be included when required for recovery. Plaintext passwords and codes never enter the journal.

Engine appends the same scoped operation, sequence, payload digest and ciphertext through B25. JournalState commits the encrypted record and receipt in its independent SQLite namespace. Identical retry returns the original receipt. A conflicting digest holds the scope. A later sequence waits until the earlier durable outbox entry is appended. A missing or unresolvable sequence holds the scope. A successful identity mutation, session issuance, direct revoke, courier enqueue or terminal delivery disposition requires both its SQL commit and confirmed journal receipt. Where stock upstream writes span transactions, qualify an equivalent repair boundary before exposing that acknowledgment. If the SQL reply is lost, query the original transaction receipt. If the journal reply is lost, retry the identical append. Journal admission B26 prevents new affected writes when the authority cannot prove a current open generation. Keep affected traffic held while reconciliation is uncertain. A committed operation whose response was lost is replayed with the same receipt, so it can take effect even when the client never saw success. See the detailed ordering and fencing protocol in the release runbook.

B27 permits only the authorized restoring Engine to page the exact scope between an approved checkpoint and sealed high-water mark. Replay each sequence idempotently with an Engine receipt, preserve deny records and compare reconstructed state to independent evidence. Both old writer and affected browser release remain fenced. Control publishes a new generation only after one-writer readback and an independently recorded reopen decision.

| Acknowledgment class | Surviving record and writer | Reader and replay | Retention and key custodian |
| --- | --- | --- | --- |
| Identity create/import, profile/address, password change, enable/disable, deletion and owner mapping | Engine SQL mutation and receipt with encrypted outbox, followed by independent Control journal append receipt. | Restoring Engine reads exact B27 pages, applies each sequence once and compares current primary state to the independent receipt. | Replay data, receipts, checkpoints and key versions last through measured supported restore age and any pending retry. Independent recovery custodian holds journal keys and checkpoint evidence. |
| Session issuance | Engine commits session/device receipt and encrypted journal outbox, then Control appends independent issuance metadata. Browser & Session owns the local DO binding. | Session owner reads current primary and rechecks its fence. Replayed issuance metadata identifies the old session but does not reconstruct bearer material. Rotate the session era and require fresh sign-in if restored state cannot be proved. | Through session expiry, allowed retries and supported recovery horizon. Engine and session custodians retain needed keys and namespace references. |
| Logout and revoke | Engine revoke receipt and journaled revocation/epoch, Session DO close intent and linked Hydra grant receipt. | Engine reapplies journaled denial under B12 direction. Workflow reconciles the exact Hydra grant. Session checks the current fence before release. | Tombstones, cleanup receipts and keys last through affected credential lifetimes and supported restore horizon. Journal custodian and Hydra owner retain independent proofs. |
| Courier enqueue and provider settlement | Engine commits job or disposition with encrypted journal outbox, and Control independently records the scoped enqueue and terminal disposition. Provider owns acceptance evidence. | Replay restores job and terminal disposition in sequence. Courier inspects exact job and provider idempotency/status and parks unknown sends until reconciled. | Through retry, code expiry, approved provider dispute window and supported restore horizon. Courier owner retains sender credential history. Queue acknowledgment is broker settlement. |
| Operator action and authority transition | Control intent, independent hold, signed decision, checkpoint and owner readback. | Authorized Control Workflow verifies the sealed checkpoint and one writer before the recorded reopen decision. | Intent, decisions, trust roots, keys and checkpoints last throughout supported restore and rollback. Independent recovery custodian owns approval trust roots. |

The maximum supported restore age is measured coverage from an independently verified checkpoint with contiguous records, tombstones, receipts and usable keys. It cannot exceed provider backup availability or the shortest evidence horizon. Pin cutoff and high-water mark in each release. Garbage collection first proves no supported restore, live credential, pending intent or retry depends on the material. Production retention periods and named human custodians belong in the approved release record.

### Recovery qualification

Record the independent restore or hold result for every acknowledgment class promised by the release. Stage 0016 names the required checks and the evidence used to establish the approved cutoff. [Recovery coverage](../../../../.agents/plans/kratos/phase/0016-recovery-failover/SPEC.md#acknowledgment-coverage)

Take a pre-change backup and acknowledge synthetic create, import, profile/address, password replacement, disable/delete and revoke. Restore the backup, replay through the sealed mark and compare scoped receipts and primary state. Verify the new password works, the old password fails, revoked and disabled access stays denied, and a neighboring lane remains available. Repeat with a missing journal segment or key, duplicate and conflicting append, lost replies, post-commit crash, concurrent close and replay restart. Keep the affected scope held on each unresolved result. Record the measured recovery time and accepted RPO under the approved fault model.

## Operator and Workflow authority

Resolve is read-only. For DLQ redrive, Control invokes Engine Operator.redrive through B12 with an authorized scope and operation ID. Engine checks the job and generation and makes only an eligible job visible to Courier’s next sweep. Uncertain provider outcomes remain parked. Operator actions require an independently authenticated actor, audience, environment, action, exact scope, expiry, operation ID and expected generation. Restore and reopen require distinct independently recorded decisions, verified against pinned trust roots. A reference to an approval does not itself authorize an operation. On B07 the reconciler reads the scoped close, confirms the B12 revoke, verifies any B21 grant outcome and returns receipt references to the Session owner. An unknown mapping or missing receipt leaves the intent pending. Each Workflow step re-reads the current hold and owner receipt before a mutation, and retry uses the same scoped operation ID. The operation ledger outlives platform Workflow execution history. Sweep durable intents when starting an instance fails or the start result is lost. Keep credentials and journal plaintext out of Workflow arguments, outputs, history and telemetry.

A loss of the JournalState namespace, its independent checkpoints, signing roots or the key custodian's usable decryption versions prevents proving a safe reopen. Keep the affected lane held until independent custody and contiguous history are restored and validated. Review simultaneous owner/journal loss as a separate fault model.
