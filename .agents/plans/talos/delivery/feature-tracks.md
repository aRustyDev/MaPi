# Talos feature variants

Read each row from PoC forward to Production. Each column describes an observable guarantee or the smallest experiment that makes the next stage possible. The production target is the four private Worker specs and their shared contracts. An isolated fixture exercises a later capability without putting it on the serving path. [Release cuts and priorities](index.md#production-target-and-priority) · [F01–F14 acceptance fixtures](../../../../docs/src/talos/service-contracts.md#contract-acceptance-by-flow) · [Delivery tasks](implementation-tasks.md)

## Runtime, provenance and isolation

Authority owns the Go/Wasm reactor and the project SQLite transaction. MaPi supplies the canonical project assignment. Freeze the wire oracle early because a change of pin, environment or named binding can invalidate downstream evidence. [W-001](../phase/0001-provenance-and-wire-contract/SPEC.md) · [Authority spec](../../../../docs/src/talos/workers/authority.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| Runtime and wire compatibility | Pin Talos OSS v26.2.0, native server, generated SDK, Wasm and workerd. Compare one synthetic lifecycle. | Compare canonical routes, wrong method, malformed paths and supported response fields with the native oracle. | Pin actual script/version IDs, module digests and named bindings. Qualify the exact served composition. | Qualified releases preserve adopted CLI/SDK status, Location and error behavior across upgrades. |
| Project isolation and writer identity | Route each synthetic project to a separate SQLite DO and roll back a failed transaction. | Reject foreign object scope and preserve local schema, rows and journal across restart. | Registry and Owner select the current project and writer. Two isolated project fixtures prove denial and neighbor availability. | One admitted writer per project/epoch across holds, moves and reversal. |
| Wire versions and deployment selection | Pin one wire/schema version and retain redacted example requests and results. | Version RPC and durable fixtures. Reject unknown required fields or actions before state changes. | Use a pinned composition and approved fallback. Record compatibility ranges, grants, full commit, bindings and environment. | Compatibility matrix covers RPCs, queue redrive, SQLite, checkpoint/redo, old receipts and sleeping Workflows. Flagship can select only eligible, same-environment compositions. |

## Lifecycle, intent and inventory

Plan **Admin authorization and reconciliation** separately from **Authority lifecycle and replay**. They must agree on the nonce, signed disposition and behavior after a lost reply. Inventory can progress alongside both using seeded project data. [Admin API](../../../../docs/src/talos/workers/admin.md#service-binding-api-and-expected-callers) · [Authority API](../../../../docs/src/talos/workers/authority.md#service-binding-api-and-expected-callers)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| F01, F14 · Admin grants and settlement | Private synthetic caller with explicit project and action. | Model prepare, execute, resolve and settle against the project journal. Race cancellation with delayed execution. Only a proved terminal outcome clears the barrier. | Owner rechecks session, CSRF, scoped Keto result and route generation before signing. Drop the Authority or owner reply and settle the same nonce once. Qualify the actual private bindings. | Signed prepared, read, inspect and cancel grants have distinct purposes. An independently sealed disposition or cancellation tombstone survives replacement before the owner releases its barrier. |
| F02 · Issue and replay | Mint a synthetic key once and verify it. Keep plaintext out of storage and evidence. | Atomically store key, requester, normalized digest, receipt and audit. Identical authorized replay returns the same key ID after restart. | Distinguish client issue request ID from owner nonce. Exercise changed digest, foreign principal and lost response through Admin. | Release one fresh secret after seal, activation and owner settlement. A retry or restore recovers sanitized metadata and Location. |
| F03, F04 · Rotate, receipt and revoke | Roll back an interrupted rotation. After successful rotation or revoke the predecessor denies. | Commit successor and retired predecessor together. Persist scoped receipts. Separate same-nonce resolution from a new revoke on a terminal key. | Resolve rotation receipt via the prepared branch and scope it to original principal and predecessor. Exercise races and dropped replies. | Seal the predecessor tombstone, successor lineage or revoke before success. Recover and roll back without resurrecting a key. |
| F05 · List and detail | Seed local data and compare selected fields. Pagination can wait. | Test descending key-ID order, actor/status filters, unused keys, scoped absence and project/filter-bound pagination. | Use a signed owner read grant, bounded query and approved projection. Foreign project, tampered cursor or held owner cannot return protected rows. | Recheck current owner/sequence before returning scoped metadata. Retain compatible cursor readers through their supported lifetime. |

## Machine admission and maintenance

**Eligibility and final dispatch** deserve one end-to-end track across Authority, MaPi Edge, Keto and MaPi Owner. Expiry and revoke ordering protect access. Last-used is optional, belongs to a different caller and can be omitted from every production request. [Eligibility contract](../../../../docs/src/talos/workers/authority.md#eligibility-at-dispatch) · [F07 resource owner](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/machine-admission.md) · [F08 usage](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/last-used-expiry.md)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| F06 · Credential and synchronous expiry | Verify synthetic keys and prove terminal predecessors deny against the pinned direct verifier. | Evaluate current local status and trusted time even if every alarm is stopped. Cover malformed credentials and unavailable crypto. | Use typed allow/deny/unavailable at a private binding. Bind project, request, key version and expiry. Exercise withheld network evidence and expired keys on the current primary. | A positive result requires live key facts, applicable trusted network signal, exact open Control owner/sequence and an effective deadline still valid after the remote check. |
| F07 · Policy and final dispatch | The recorded local lifecycle experiment uses synthetic project tokens and direct verification. No Keto permission or MaPi resource dispatch is exercised. | Model the owner route and policy adapter locally. Distinguish denial from unavailability and test stale generation. | Intersect key scopes with Keto permission. Hold before the final gate, revoke then release. Verify zero handler starts, including on dependency timeout and expiry during an await. | Recovery orders the final decision against revoke/hold. Owner rechecks trusted time and local route/fence immediately before dispatch. Permitted earlier work can finish. |
| F08 · Usage and cleanup | Disable last-used and sweeps. | Optional direct-only usage row and bounded alarm. A stale flush after revoke or expiry cannot reauthorize a key or alter its status. | Prove the read-only path under load. Run a hosted alarm drill only for a retained compatibility fixture. | Direct verification and opt-in last-used stay in the isolated compatibility profile. Machine verification and its final gate make zero durable usage writes. |

## Key custody and recovery

These tracks have different first proofs. **Epoch custody** proves an authorized project can retrieve the right key versions. **Commit and seal** proves what a success means. **Checkpoint and replacement** proves that those successes can be reconstructed. **Handoff** proves an earlier release can safely resume after newer acknowledgments. [F11 ownership](../../../../docs/src/talos/recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) · [Reply-loss transitions](../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss) · [Movement units](../../../../docs/src/talos/stateful-release.md#cutover-and-rollback)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| F11 · Bootstrap and epoch changes | Use disposable signing material and a fixed synthetic project assignment. | Separate the project signing and cursor keys. Retain version references in rows/receipts and scope resolution by project. | In an isolated fixture exercise current and retained signing/cursor versions, wrong-purpose refs, missing keys and rejected retirement. Pin actual custody references. | MaPi supplies signed assignment, Security attests purpose/version-scoped refs, Recovery controls held genesis and Authority commits refs through F09. Retire only after live key, cursor, restore and rollback checks. |
| F09, F14 · Writer fence and seal | Commit or roll back one local transaction and confirm same-store persistence. | Model the closed writer, local journal and tombstone. Exercise a lost local reply and late competing apply on the same primary. | Recovery drills scoped hold/resume, conditional head and repeated operations on isolated fixtures. Measure the cost separately before putting it on production decisions. | Reserve → apply → seal → activate. Resolve by original operation, prior head and digest after any lost reply. Independently seal terminal cancellation so delayed work stays excluded after replacement. |
| F12 · Checkpoint and retained evidence | Retain synthetic fixture state sufficient for same-object restart. | Specify the canonical delta, manifest, digests and schema versions using local fixtures with receipts and tombstones. | In staging, retry an interrupted indexed part and refuse publication of an incomplete manifest. Exercise a base older than surviving evidence. | Pin the sealed head, transfer bounded encrypted parts, publish a verified manifest and retain a complete replay tail and keys. |
| F13 · Replacement and guarded reopen | Record direct before/after expectations and the fault boundary of a same-store restart. | Compare a reconstructed fixture to a local reference. Missing history leaves the fixture held. | Use staging-only Recovery to demonstrate inspect/hold/resume and refusal of a wrong target. Prepare the independent observer and fault fixtures. | Restore an isolated candidate through the highest acknowledged head. Check receipts, denied predecessors, narrowed scope, readable epochs and neighboring project before separately approved reopen. |
| F13 · Release, move and rollback | Pin schema, source and artifact to a disposable run. | Name owner generation and check it before local work. Exercise interrupted changes and stale callers. | Rehearse predecessor/candidate rebinding, outstanding intents and synthetic cleanup. Record actual namespace identities and compatibility ranges. | Distinguish single-project move from namespace-wide transfer. Hold Control independently during its own move. Reconcile a post-cutover revoke and reopen under a new epoch in either direction. |

The proposed 30-day maximum restore age and 45-day evidence floor need custody approval and continuous coverage. An older backup, missing key, or gap in the tail leaves the affected project held. W-007's objective covers loss of one project primary while independent evidence survives. [Custody by acknowledgment](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention)

## Audit, delivery and observability

**Authoritative audit** starts with the lifecycle transaction. **Export** has its own producer, consumer, reconciliation grant and lag budget. **Operations** starts with the first deployed Worker and adds checks as each dependency becomes live. [Jobs contract](../../../../docs/src/talos/workers/jobs.md#service-binding-api-and-expected-callers) · [Operational qualification](../../../../docs/src/talos/stateful-release.md#qualification-gates)

| Feature | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| F02–F04 · Authoritative audit | Capture redacted outcome evidence in the synthetic harness. | Write audit in the same transaction as the effect. Inject failure to prove neither survives alone. | With tracing disabled, an authorized observer can verify the committed issue, rotate and revoke on the exact candidate. | Reconstruct the scoped audit record and generation with each acknowledged change. |
| F10 · Outbox, Jobs and reconciliation | Omit Queue, DLQ and audit R2. | Specify event scope, stable ID, bytes and retention against local audit. | Keep export off the serving path. An isolated contract fixture can exercise duplicate, reordered and conflicting bytes with the canonical v1 digest. | Publish only activated events. Settle each message on exact sink bytes. An independent operator confirms the digest or requests same-ID replay after broker expiry. Retain outbox until confirmation and retention clearance. |
| F14 · Observability, privacy and alerts | Keep local timing, failures and evidence secret-free. | Enable observability on every deployed private fixture. Establish redacted signals, independent progress probes and role/runbook ownership. | Apply the same baseline to each deployed Worker. Prove missing heartbeat and missing archive separately from empty error counts. Measure exact W-006 load, memory, latency, redaction and zero false allows. | All four Workers emit Logs, Traces, Issues and restricted Logpush to R2. Exercise per-Worker alerts, independent heartbeat and archive probes, clearing tests and protected redaction checks. |
| F14 · Fixture grants, release evidence and cleanup | Disposable local fixtures with a reproducible pin and redacted results. | Isolate synthetic inputs, routing and private test controls. Record resource owner and run ID. | Separate evidence and operator grants. Drain each owned slot, verify surviving evidence and unaffected neighbor, and retire only proven run-owned resources. | Production has no fixture-only grant/evidence entrypoints. Account for retained receipts, run IDs, fallback consumers, hold and key references before retirement. |

## Dependency map

Solid arrows show a capability required by the next capability. Dotted arrows show program qualification order. Jobs can qualify its consumer using fixtures while Recovery is in development. Live publishing waits for an activated authoritative sequence.

```mermaid
flowchart LR
  base["Pinned runtime and project scope"] --> local["Atomic lifecycle, journal and local audit"]
  base --> inventory["Scoped inventory and cursors"]
  local --> admin["Prepared Admin and same-nonce settlement"]
  local --> verify["Current key and synchronous expiry"]
  trust["Registry, owner grants and Keto"] --> admin
  trust --> gate["Final resource admission"]
  verify --> gate
  admin --> admission["W-005-A to C private admission"]
  gate --> admission
  inventory --> admission
  ops["Redacted diagnostics and independent probes"] --> admission
  admission --> commitment["W-005-D candidate commitment"]
  commitment --> hosted["W-006 hosted load and observation"]
  ops --> hosted
  local --> seal["Independent reservation and ordered seal"]
  keys["Assigned project, versioned custody and admitted writer"] --> seal
  seal --> epochs["Sealed epoch change and retirement"]
  seal --> live["Production live freshness and acknowledgment"]
  gate --> live
  seal --> restore["Checkpoint, replay and verified replacement"]
  keys --> restore
  local --> export["Redacted outbox and Jobs reconciliation"]
  seal -->|only publish activated events| export
  restore --> handoff["Fenced handoff and rollback"]
  hosted -.-> accepted["Accepted W-006-D and cleanup"]
  accepted -.-> w7["W-007 primary-loss qualification"]
  epochs --> restore
  live --> restore
  restore --> w7
  w7 -.-> release["W-008 four-Worker disposition"]
  handoff --> release
  live --> release
  epochs --> release
  export --> release
```

| Work that can proceed together | Point at which the tracks must meet |
| --- | --- |
| Inventory fixtures and wire-contract design can progress alongside lifecycle. Admin grant qualification follows W-002-A, and the local policy fixture uses committed lifecycle data. | MVP needs all three milestone results. Runtime machine dispatch consumes live eligibility, permission and the owner fence. It has no inventory or last-used dependency. |
| Authority can design the journal and Recovery can design its head/redo reader against the same fixtures. | Freeze the operation identity, digest and sequence contract before either side acknowledges a sealed write. F11 breaks the bootstrap dependency with a signed assignment, pre-provisioned refs and held genesis. Its first activation and later changes pass through F09. |
| Snapshot codec, epoch inventory and the restore harness can use a pinned fixture before live sealing exists. | A usable checkpoint needs an exact sealed head. W-007 requires a continuous tail, recoverable keys, independent receipts and the accepted W-006 disposition. An epoch cannot be physically destroyed until every supported reader and restore dependency clears. |
| Jobs can test sink idempotence and redrive independently. The observability owner can prepare collectors and queries before load. | Activated outbox and independent digest confirmation enable export and pruning. W-008 additionally checks draining consumers, compatible Workflow continuations, Control holds and post-cutover acknowledgments on the exact release. |

[Task dependencies and owners](implementation-tasks.md) · [Service and event compatibility](../../../../docs/src/talos/service-contracts.md#mixed-version-deployment) · [Program gate order](../ROADMAP.md)
