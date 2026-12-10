# Keto per-flow charts

[Full flow chart](full-flow.md) · [Architecture and store inventory](index.md)

- [Product admission and scope routing](#op-admission) · Serving
- [Fresh point permission check](#op-check) · Serving
- [Proposed machine PointCheck and dispatch](#op-machine-pointcheck) · Private enrollment pending
- [Shared private Keto evaluation](#op-evaluate) · Serving
- [Create an Admin grant](#op-create) · Serving
- [Delete or revoke an Admin grant](#op-delete) · Serving
- [List project administrators and continue a page](#op-list) · Serving
- [Relay committed product audit](#op-relay) · Async
- [Consume, deduplicate and settle audit delivery](#op-delivery) · Async
- [Validate, stage and activate policy](#op-policy) · Control
- [Checkpoint, fence, restore and hand off authority](#op-recovery) · Control
- [Pause, drain and resume a scoped graph](#op-lifecycle) · Control
- [Upstream and experimental Keto surfaces](#op-parity) · Reference

<a id="op-admission"></a>
## Product admission and scope routing

The entry point is MaPi. The private owner repeats the product authorization checks needed for each operation. The proposed Talos route has its own [machine admission flow](#op-machine-pointcheck).

```mermaid
flowchart TD
  I01["I01 · MaPi HTTPS request or private Product caller"]
  I02["I02 · Validate identity, request and origin"]
  I03{"I03 · Required identity and request valid?"}
  I04["I04 · Derive scope and call a scoped owner entry point"]
  I05["I05 · Resolve the current graph owner"]
  I06{"I06 · Route eligible and owner ready?"}
  I07["I07 · Dispatch the allowed product action"]
  I08["I08 · Return scoped admission error"]
  I01 --> I02 --> I03
  I03 -->|Yes| I04 --> I05 --> I06
  I03 -->|No| I08
  I06 -->|Yes| I07
  I06 -->|No| I08
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| I01 | Product caller or trusted Worker | Route, method, credential, origin, CSRF when applicable, bounded request body. | Request memory only. |
| I02 | MaPi Ingress and identity owner | Session or machine credential against the existing identity owner, origin/route, cookie CSRF, input bounds. | Read existing identity/session state. Discard raw credentials outside the existing authentication path. |
| I03 | MaPi Ingress | Verified stable principal or bounded failure class. | None. |
| I04 | MaPi Ingress or trusted Worker | Trusted tenant/project/actor, action and approved resource type. Client selectors can narrow the verified context. | RPC carries minimal context and, where the existing owner must authenticate, the required credential on the trusted path only. |
| I05 | Project Authority, Control and registry DO | Verified tenant/project or approved logical lookup key. | Resolve current graph, epoch, active owner and generation through read-only Routing and enforce the local owner fence. No graph creation on request miss. |
| I06 | Project Authority | Matching scope, open owner fence, protocol compatibility. | None. |
| I07 | Project Authority | Check, create, delete or list. Bind the authorized caller to one contract. | None. |
| I08 | MaPi Ingress or Project Authority | Malformed, missing credentials, invalid CSRF, foreign/unprivileged or dependency failure. | No graph write. Preserve route-specific 400/401/403/404/503 mapping. |

<a id="op-check"></a>
## Fresh point permission check

The Product check and the proposed PointCheck share owner-side evaluation. The Product binding returns a boolean or typed error. The dedicated machine binding returns the scoped and revision-bound decision used by the MaPi resource owner. The isolated machine project.read candidate supplies narrower historical evidence. A separate protected action still needs its own final gate.

```mermaid
flowchart TD
  Q01["Q01 · Accept named permission and canonical target"]
  Q02["Q02 · Read a fresh bounded graph view"]
  Q03{"Q03 · Usable and within budget?"}
  Q04["Q04 · Evaluate the scoped view with pinned Keto"]
  Q05{"Q05 · Decision current and scope released?"}
  Q06["Q06 · Return allow or deny"]
  Q07["Q07 · Return unavailable"]
  Q01 --> Q02 --> Q03
  Q03 -->|Yes| Q04 --> Q05
  Q03 -->|No| Q07
  Q05 -->|Yes| Q06
  Q05 -->|Repeat within budget| Q02
  Q05 -->|Held, invalid or budget exhausted| Q07
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| Q01 | Project Authority DO | Verified actor kind and ID, tenant/project scope, allowed action and canonical resource. | Request memory. |
| Q02 | Project Authority DO | Fence, active policy digest, graph revision, relevant subject edges and activity/expiry state. | Read owner SQLite under one view. Capture the time horizon and graph closure. A graph already running Keto locally can evaluate there. |
| Q03 | Project Authority DO | Owner ready, policy supported, depth/width/row/byte/time limits. | None. |
| Q04 | Project Authority and Evaluation | Request-local nonce, scoped projection, action and view version. | Private Evaluate RPC or colocated reactor. No evaluator storage write. |
| Q05 | Project Authority DO | Verify reply binding and re-read current generation, policy, revision, temporal validity and scope release state. | Read owner state. In the strong journal profile a pending ordinal holds protected reads. An expired or overtaken decision fails closed. A bounded new evaluation is permissible when the scope is open. |
| Q06 | Project Authority DO | Decision for this operation and read point. | Return the minimal Product outcome or the scoped revision and validity bound to the PointCheck invocation. Discard request-local state after the call. |
| Q07 | Project Authority DO | Lost owner/evaluator, cap, malformed decision, unsupported expiry or stale view with retry budget exhausted. | 503 or equivalent internal unavailable. Graph unchanged. |

<a id="op-machine-pointcheck"></a>
## Proposed machine PointCheck and dispatch

This private project-status route and its fence await joint MaPi/Keto approval under [Talos ADR 0010](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md#recommended-option). Talos verifies the raw key. Keto receives a credential-free request. MaPi owns the final dispatch turn and reads the durable fence written by the [covered revoke path](#op-delete).

```mermaid
flowchart TD
  M01["M01 · Match the enrolled route and verify the key with Talos"]
  M02["M02 · Bind the verified principal, scope, route and operation"]
  M03["M03 · Call private credential-free PointCheck"]
  M04{"M04 · Keto decision matches and allows?"}
  M05["M05 · Run the final Talos key check"]
  M06{"M06 · Key current and local route, deadline and fence match?"}
  M07["M07 · Start the handler in the same MaPi owner turn"]
  M08["M08 · Deny or return unavailable with zero handler starts"]
  M01 -->|Verified key and route| M02 --> M03 --> M04
  M01 -->|Rejected or unavailable| M08
  M04 -->|Matching allow| M05 --> M06
  M04 -->|Denied, mismatched or unavailable| M08
  M06 -->|Verified| M07
  M06 -->|Invalid, stale or unavailable| M08
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| M01 | MaPi resource owner and Talos Authority | Enrolled route, raw machine key on the Talos verification hop, trusted project. | Talos reads current key authority. The raw key remains in the verification path. |
| M02 | MaPi resource owner | Verified stable principal and key scope, tenant/project, route, action/resource and bounded deadline. | Intersect same-project key scope and canonical route. Build the request in invocation memory. |
| M03 | MaPi resource owner and Keto Project Authority | Credential-free PointCheckV1 from the enrolled private binding. | Keto verifies caller enrollment and frame, then reads its current scoped graph, policy and released revision. [PointCheck contract](../../../src/keto/service-contracts.md#machine-pointcheck-and-dispatch-fence) |
| M04 | MaPi resource owner | Bound result, original operation ID and exact request context, scope/epoch/generation, revision and validity. | Check the echoed route, principal, action/resource and authority context. Continue only on a current matching allow. |
| M05 | MaPi resource owner and Talos Authority | Original verified key context, current key generation and expiry, request deadline. | This is the final remote call. Talos checks current key eligibility. |
| M06 | MaPi resource owner | Final positive key result, current route and owner generation, deadline, and policy fence for the scoped revision. | Read local authority synchronously. A covered revoke that advanced the fence bars an older allow. Missing, stale or unreadable evidence fails closed. |
| M07 | MaPi resource owner | Current local comparison and exact admitted request. | Start the protected handler in the same turn without another await. Work admitted before the fence advance may finish. |
| M08 | MaPi resource owner | Bounded denial, mismatch, expiry or dependency failure. | No handler starts or protected effects. Omit raw credentials and request data from diagnostics. |

<a id="op-evaluate"></a>
## Shared private Keto evaluation

The staged Admin evaluator accepts bounded snapshots on a service binding and returns a decision and digest. The proposal generalizes that contract with action-specific versions and removes durable storage from the evaluator.

```mermaid
flowchart TD
  E01["E01 · Accept bounded evaluation envelope"]
  E02{"E02 · Scope, policy and bounds valid?"}
  E03["E03 · Evaluate direct, nested and OPL branches"]
  E04["E04 · Return bound allow or deny"]
  E05["E05 · Return unavailable"]
  E01 --> E02
  E02 -->|Yes| E03
  E02 -->|No| E05
  E03 -->|Completed| E04
  E03 -->|Error or cap| E05
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| E01 | Evaluation | Version, trusted caller capability, scope and action, nonce, active policy digest and graph projection. | Input stays in request memory. |
| E02 | Evaluation | Canonical subject and action match the projection and locally supported immutable policy version. | Read immutable policy and pinned Wasm from bundle. Reusable compiled policy or Wasm may be held in memory. |
| E03 | Evaluation | Projected tuples, namespace/relation model, subject sets and explicit budgets. | Compute in request-local scratch memory. Storage/runtime errors must fail closed even under negation. |
| E04 | Evaluation | Nonce/request digest and policy version, allow flag. | Return through the binding to the originating owner operation. Dispose of request projection and scratch data. |
| E05 | Evaluation | Schema/limit/policy/evaluation failure or timeout. | Minimal typed failure. No raw graph in diagnostics. |

<a id="op-create"></a>
## Create an Admin grant

The Project Authority runs native credential and scope checks and owns the whole product transaction. An intervening revoke or revision change invalidates an earlier admission. The journal branch is proposed for a qualified strong SQLite profile. Each other profile releases results only after its required durability is verified.

```mermaid
flowchart TD
  G01["G01 · Authenticate intent and capture current authority"]
  G02["G02 · Evaluate delegation for create"]
  G03{"G03 · Valid allow received?"}
  G04["G04 · Open owner transaction and recheck current authority"]
  G05{"G05 · Current authority and proof valid?"}
  G06["G06 · Look up eligible keyed receipt"]
  G07{"G07 · Receipt result?"}
  G08["G08 · Resolve target and determine effect"]
  G09["G09 · Commit local result and any pending redo and fence"]
  G10["G10 · Return committed or replayed result"]
  G11["G11 · Return scoped error or unknown outcome"]
  G12["G12 · Return key conflict"]
  G13{"G13 · Required durability path?"}
  G14["G14 · Append or look up the exact pending redo"]
  G15["G15 · Independently accept or read back the matching receipt"]
  G16["G16 · Owner matches receipt and settles local ordinal"]
  G17["G17 · Hold scope and reconcile the original operation"]
  G18{"G18 · Scope open and result released?"}
  G01 -->|Admitted| G02 --> G03
  G01 -->|Reject or unavailable| G11
  G03 -->|Yes| G04 --> G05
  G03 -->|No| G11
  G05 -->|Yes| G06 --> G07
  G05 -->|No| G11
  G07 -->|Same digest after fresh authorization| G18
  G07 -->|Different digest| G12
  G07 -->|Absent or no key| G08 --> G09
  G09 -->|Known rollback| G11
  G09 -->|Committed| G13
  G13 -->|Strong journal profile| G14 --> G15
  G13 -->|Other profile durability verified| G18
  G13 -->|Durability uncertain| G17
  G14 -->|Call unavailable| G17
  G15 -->|Matching receipt returned| G16
  G15 -->|Reply or acceptance uncertain| G17
  G16 -->|Owner release verified| G18
  G16 -->|Readback uncertain| G17
  G18 -->|Verified| G10
  G18 -->|Closed or pending| G17 --> G11
  G17 -.->|Authorized exact journal reconciliation| G14
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| G01 | Project Authority DO | Scope, verified stable actor, native session/CSRF as applicable, target, action, optional idempotency key and canonical body digest. | Read actor, assignment/team/catalog data, epoch, generation, policy and monotonic revision. Preflight cannot commit. |
| G02 | Project Authority and Evaluation | Bound owner snapshot, nonce, intended operation and policy digest. | Private Evaluate RPC. No transaction waits across RPC. |
| G03 | Project Authority DO | Allow/deny/unavailable, request binding and scope. | None. |
| G04 | Project Authority DO | Current session/credential validity as applicable, owner fence, native privilege and same policy/graph revision/proof. | Read current SQLite authority state inside the same transaction. Rejected work rolls back. |
| G05 | Project Authority DO | Allow still current including intervening changes, expiry and lifecycle fence. | None. |
| G06 | Project Authority DO | Tenant, logical dataset epoch, project, stable principal, operation, idempotency key and digest. | Read receipts after current authorization. An omitted key follows normal API semantics. |
| G07 | Project Authority DO | Same digest, different digest or absent. | None. |
| G08 | Project Authority DO | Scoped user/team identifier or current grant ID, role and existing-effect state. | Read authoritative identities/assignments. A privacy-preserving no-op follows the existing route contract. |
| G09 | Project Authority DO | Scoped effect or eligible receipt-only result, new revision and audit/outbox as applicable, stable operation ID and sealed redo for the journal profile. | Commit in one owner transaction. In the journal profile, co-commit pending redo and the serving fence. A privacy no-op leaves the graph revision, audit and outbox unchanged. |
| G10 | Project Authority DO | Released 201, empty 202 where applicable, or freshly authorized stored result. | Return the native response. An authorized matching-key retry can recover a previously released response after a lost reply. |
| G11 | Project Authority DO | Native denial, dependency failure, known storage rollback or ambiguous durability receipt. | Preserve concealed 404, dependency 503 and native rollback 500. A failed durability acknowledgment after local commit leaves an unknown outcome. Reconcile the original operation under hold before strong success. |
| G12 | Project Authority DO | Same scoped key with different canonical digest. | 409. No additional effect. |
| G13 | Project Authority DO | Configured candidate profile and durability evidence for the local commit. | The strong SQLite path requires independent history. A different profile must meet its own gate, including synchronous durability of the entire protected transaction if it claims replicated-primary recovery. |
| G14 | Authority and Control AcceptedHistory | Scope, epoch, ordinal, expected head, writer proof, stable operation ID and original sealed bytes or commitment. | Call append or exact lookup via [KETO_ACCEPTED_HISTORY](index.md#int-history) outside the owner transaction. A lost reply is reconciled using the original identity and commitment. |
| G15 | Independent journal | Writer generation and expected predecessor, exact accepted entry or append request. | Atomically append and advance the independent head, or read the existing matching receipt. This settles journal acceptance. |
| G16 | Project Authority DO | Matching independent receipt, current fence and exact pending ordinal. | Verify and settle the ordinal in an owner transaction. Mark its outbox eligible where applicable and clear the pending fence only for an open scope. |
| G17 | Project Authority and scoped reconciliation | Pending ordinal, missing or conflicting evidence, closed scope or uncertain readback. | Preserve held state and original operation identity. Block protected results and publication pending verified settlement and authorized reopening where required. |
| G18 | Project Authority DO | Open scope, current authorization for replay and verified result at the released durability point. | Permit response or keyed replay. Only released, eligible outbox rows for real effects can drive publication. Response delivery is independent of relay wake-up. |

<a id="op-delete"></a>
## Delete or revoke an Admin grant

The Project Authority runs native credential and scope checks and owns the whole product transaction. A revoke follows the same profile-specific durability gate as a create. For the proposed machine route, any revoke of a covered permission also needs the MaPi resource owner's durable fence before it can return success, including an authorized same-key replay. [Fence contract](../../../src/keto/service-contracts.md#machine-pointcheck-and-dispatch-fence)

```mermaid
flowchart TD
  R01["R01 · Authenticate intent and capture current authority"]
  R02["R02 · Evaluate delegation for delete"]
  R03{"R03 · Valid allow received?"}
  R04["R04 · Open owner transaction and recheck current authority"]
  R05{"R05 · Current authority and proof valid?"}
  R06["R06 · Look up eligible keyed receipt"]
  R07{"R07 · Receipt result?"}
  R08["R08 · Resolve target and determine effect"]
  R09["R09 · Commit local result and any pending redo and fence"]
  R10["R10 · Return committed or replayed result"]
  R11["R11 · Return scoped error or unknown outcome"]
  R12["R12 · Return key conflict"]
  R13{"R13 · Required durability path?"}
  R14["R14 · Append or look up the exact pending redo"]
  R15["R15 · Independently accept or read back the matching receipt"]
  R16["R16 · Owner matches receipt and settles local ordinal"]
  R17["R17 · Hold scope and reconcile the original operation"]
  R18{"R18 · Scope open and mutation durability verified?"}
  R19["R19 · Advance or look up the MaPi dispatch fence"]
  R20{"R20 · Matching durable fence receipt and current release authority?"}
  R21["R21 · Withhold success and reconcile the original fence"]
  R01 -->|Admitted| R02 --> R03
  R01 -->|Reject or unavailable| R11
  R03 -->|Yes| R04 --> R05
  R03 -->|No| R11
  R05 -->|Yes| R06 --> R07
  R05 -->|No| R11
  R07 -->|Same digest after fresh authorization| R18
  R07 -->|Different digest| R12
  R07 -->|Absent or no key| R08
  R08 -->|Found| R09
  R08 -->|Missing or foreign| R11
  R09 -->|Known rollback| R11
  R09 -->|Committed| R13
  R13 -->|Strong journal profile| R14 --> R15
  R13 -->|Other profile durability verified| R18
  R13 -->|Durability uncertain| R17
  R14 -->|Call unavailable| R17
  R15 -->|Matching receipt returned| R16
  R15 -->|Reply or acceptance uncertain| R17
  R16 -->|Owner release verified| R18
  R16 -->|Readback uncertain| R17
  R18 -->|Verified for other scope| R10
  R18 -->|Verified for covered machine permission| R19 --> R20
  R20 -->|Confirmed| R10
  R20 -->|Missing, stale or uncertain| R21 --> R11
  R21 -.->|Authorized exact fence reconciliation| R19
  R18 -->|Closed or pending| R17 --> R11
  R17 -.->|Authorized exact journal reconciliation| R14
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| R01 | Project Authority DO | Scope, verified stable actor, native session/CSRF as applicable, target, action, optional idempotency key and canonical body digest. | Read actor, assignment/team/catalog data, epoch, generation, policy and monotonic revision. Preflight cannot commit. |
| R02 | Project Authority and Evaluation | Bound owner snapshot, nonce, intended operation and policy digest. | Private Evaluate RPC. No transaction waits across RPC. |
| R03 | Project Authority DO | Allow/deny/unavailable, request binding and scope. | None. |
| R04 | Project Authority DO | Current session/credential validity as applicable, owner fence, native privilege and same policy/graph revision/proof. | Read current SQLite authority state inside the same transaction. Rejected work rolls back. |
| R05 | Project Authority DO | Allow still current including intervening changes, expiry and lifecycle fence. | None. |
| R06 | Project Authority DO | Tenant, logical dataset epoch, project, stable principal, operation, idempotency key and digest. | Read receipts after current authorization. An omitted key follows normal API semantics. |
| R07 | Project Authority DO | Same digest, different digest or absent. | None. |
| R08 | Project Authority DO | Project selector, grant ID and current assignment state. | Resolve in the authorized project. Apply native missing/foreign-target error semantics. |
| R09 | Project Authority DO | Revoke, index and revision changes, audit, eligible receipt, outbox and sealed redo for the journal profile. | Commit in one owner transaction. In the journal profile, co-commit pending redo and the serving fence. |
| R10 | Project Authority DO | Released empty 204 for a successful revoke or freshly authorized replay. | Return the native response. A fresh decision after acknowledgment observes the revoke. An older machine allow cannot start the covered handler after the confirmed fence advance. |
| R11 | Project Authority DO | Native denial, dependency failure, known storage rollback or ambiguous durability receipt. | Preserve concealed 404, dependency 503 and native rollback 500. A failed durability acknowledgment after local commit leaves an unknown outcome. Reconcile the original operation under hold before strong success. |
| R12 | Project Authority DO | Same scoped key with different canonical digest. | 409. No additional effect. |
| R13 | Project Authority DO | Configured candidate profile and durability evidence for the local commit. | Require independent history in the strong SQLite profile. Verify the configured durability evidence for any other qualified profile. |
| R14 | Authority and Control AcceptedHistory | Scope, epoch, ordinal, expected head, writer proof, stable operation ID and original sealed bytes or commitment. | Append or look up the exact record outside the owner transaction through [KETO_ACCEPTED_HISTORY](index.md#int-history). |
| R15 | Independent journal | Writer generation and expected predecessor, exact accepted entry or append request. | Atomically append and advance the head, or read back the existing matching receipt. |
| R16 | Project Authority DO | Matching independent receipt, current fence and exact pending ordinal. | Verify and settle the ordinal in an owner transaction. Make the outbox eligible and clear the pending fence only for an open scope. |
| R17 | Project Authority and scoped reconciliation | Pending ordinal, missing or conflicting evidence, closed scope or uncertain readback. | Preserve the hold and original operation. Block protected results and publication until the evidence permits release. |
| R18 | Project Authority DO | Open scope, current authorization for replay and verified result at the released durability point. | For a revoke covered by the proposed machine contract, check the dispatch fence before success or keyed success replay. Only released and eligible outbox rows can drive publication. |
| R19 | Project Authority and MaPi resource owner | Original revocation operation, verified writer, route, graph scope/epoch/generation and policy revision. | Call the proposed private fence binding outside the owner transaction. MaPi durably advances its local minimum revision and records the matching receipt. Exact retry or lookup reads the original receipt. |
| R20 | Project Authority DO | Matching independently returned MaPi receipt and current scope and authorization for release. | Verify exact operation, route, scope and revision before returning the result. The MaPi resource owner reads this fence at M06. |
| R21 | Project Authority and MaPi resource owner | Missing, stale or ambiguous fence confirmation. | Withhold success. Preserve the committed revoke and reconcile the original operation and revision. A retry cannot repeat the revoke effect or regress the MaPi fence. |

<a id="op-list"></a>
## List project administrators and continue a page

Each page repeats viewer authorization. The protected listing is an indexed product roster query with its own ordering and cursor contract.

```mermaid
flowchart TD
  L01["L01 · Admit viewer and normalize page request"]
  L02["L02 · Evaluate list privilege"]
  L03{"L03 · Viewer allowed?"}
  L04["L04 · Open owner read transaction and verify exact view"]
  L05{"L05 · Cursor and view usable, scope released?"}
  L06["L06 · Read deterministic page from indexed roster"]
  L07["L07 · Sign next cursor if more rows remain"]
  L08["L08 · Return 200 rows or authorized empty"]
  L09["L09 · Return 409 restart required"]
  L10["L10 · Return invalid, denied or unavailable"]
  L01 -->|Admitted| L02 --> L03
  L01 -->|Reject or unavailable| L10
  L03 -->|Yes| L04 --> L05
  L03 -->|No| L10
  L05 -->|Current and valid| L06 --> L07 --> L08
  L05 -->|Authorized stale continuation| L09
  L05 -->|Held, invalid or unavailable| L10
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| L01 | Project Authority DO | Verified viewer, scope, normalized filters if offered, page limit and optional continuation. | Request memory. Capture scoped authority and revision from owner SQLite. |
| L02 | Project Authority and Evaluation | Viewer, action, nonce, scoped projection, active list policy version. | Private Evaluate RPC. No rows released. |
| L03 | Project Authority DO | Bound allow, deny or unavailable result. | None. |
| L04 | Project Authority DO | Current viewer and serving fence, policy and graph revision, optional signed cursor. | Read current state and signer key. Validate signature/version/scope/viewer/page contract and compare revision. In the strong journal profile, a pending ordinal blocks protected listing. |
| L05 | Project Authority DO | Valid first page or matching continuation, malformed cursor, stale continuation, or concurrently invalidated first page. | None. |
| L06 | Project Authority DO | Scoped membership, stable composite sort position, bounded page size. | Read same owner SQLite transaction. Stable tie-breaker, with duplicate elimination where necessary. |
| L07 | Project Authority DO | Scope/viewer/page contract and position, logical epoch, generation, graph revision, policy digest and expiry. | Owner signs with private key. Cursor held by caller. No server paging state required. |
| L08 | Project Authority DO | Only contract-minimal fields, optional cursor. Authorized empty has no continuation. | No graph write. |
| L09 | Project Authority DO | Verified continuation of an obsolete graph, policy or owner generation. | Zero rows and no cursor. Observed wire type mapi.admin_list_restart maps to list_restart_required in the client. |
| L10 | Project Authority DO | Malformed/foreign cursor, denied viewer, owner/evaluator failure or overtaken first page beyond retry budget. | No rows. Preserve 400 cursor, concealed 404 and 503 availability distinctions. |

<a id="op-relay"></a>
## Relay committed product audit

A DO alarm and a private reconciliation sweep drain the authoritative outbox. The initial delivery contract is audit export, so graph/order-sensitive projections are excluded from this queue.

```mermaid
flowchart TD
  O01["O01 · Wake for committed outbox work"]
  O02{"O02 · Active owner and outbox released?"}
  O03["O03 · Send each scoped event reference"]
  O04{"O04 · Broker acknowledged publication?"}
  O05["O05 · Advance relay state"]
  O06["O06 · Retry publication with the same event ID"]
  O07["O07 · Lease eligible rows in a bounded batch"]
  O08["O08 · Leave held or pending rows for reconciliation"]
  O01 --> O02
  O02 -->|Yes| O07 --> O03 --> O04
  O02 -->|Held or pending| O08
  O04 -->|Yes| O05
  O04 -->|No or unknown| O06 --> O01
  O05 -->|Aged and unresolved| O06
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| O01 | Authority relay/DO alarm | Committed event ID, opaque owner locator, scope and retry schedule. | Owner DO alarm or private reconciliation detects pending rows. Re-arm pending work on restart and reconcile missed wakes independently. |
| O02 | Authority relay/DO alarm | Open scope, active owner generation and outbox row state. | Read owner state and verify eligibility before leasing. For the strong journal profile, each event must be at or below the owner-verified released ordinal, with the serving fence clear. |
| O03 | Authority relay and Cloudflare Queue | Event ID, opaque owner locator and schema version. The reference is not a replay command. | Put Queue message. Row stays recoverable while send outcome is uncertain. |
| O04 | Authority relay | Queue acceptance or timeout/error. | None. |
| O05 | Authority relay/DO alarm | Event ID and send outcome. | Record published state and time, honoring an already recorded export completion. Keep it until durable sink confirmation and retention policy allow cleanup. |
| O06 | Authority relay/DO alarm | Pending row and backoff/lease expiration. | Re-arm DO alarm. Reconciler also checks aged published-but-unconfirmed rows and quarantines persistent failures. |
| O07 | Authority relay/DO alarm | Released rows, stable event IDs and lease bounds. | Lease a bounded batch under the active generation. |
| O08 | Authority relay/DO alarm | Held scope or unsettled ordinal. | Keep original outbox rows for scoped reconciliation. No lease or Queue send is due while held. |

<a id="op-delivery"></a>
## Consume, deduplicate and settle audit delivery

The Audit Delivery Worker can export an existing audit and confirm delivery through narrow owner entry points. It has no graph-changing capability.

```mermaid
flowchart TD
  D01["D01 · Queue delivers scoped event reference"]
  D02["D02 · Fetch matching audit export record"]
  D03["D03 · Write or verify sink record by event ID"]
  D04["D04 · Confirm durable export to the owner"]
  D05["D05 · Acknowledge message"]
  D06["D06 · Retry or dead-letter"]
  D07["D07 · Inspect and redrive approved DLQ item"]
  D01 --> D02
  D02 -->|Verified record| D03
  D02 -->|Lookup fails| D06
  D03 -->|Stored or same digest| D04 -->|Confirmed| D05
  D03 -->|Write or verification fails| D06
  D04 -->|Confirmation fails| D06
  D06 -->|Retry| D01
  D06 -->|DLQ case accepted| D07 --> D01
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| D01 | Cloudflare Queue | Event ID, opaque scope locator, schema version and delivery attempt. | Read Queue message. Duplicate or reordered delivery is expected. |
| D02 | Audit Delivery | Active owner route or fenced hold, event job entitlement and durable event metadata. | Read through Owner AuditExport only. If unavailable or broken reference, retry or quarantine. An already-confirmed event still goes through stored-byte verification and idempotent confirmation. [Settlement contract](../../../src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement) |
| D03 | Audit Delivery | Minimized audit record and digest, scoped partition, stable ID across relocation. | Conditional immutable write or matching-existing verification at private audit R2 sink. Mismatched bytes require quarantine. |
| D04 | Audit Delivery | Scoped event ID and verified sink digest. | Persist owner export completion idempotently. Protect records needed to resolve retries within retention. |
| D05 | Audit Delivery | Verified sink bytes and matching durable owner confirmation for this reference. | Settle the individual message. A lost acknowledgment may redeliver. |
| D06 | Audit Delivery and Cloudflare Queue | Transient failure, malformed reference, mismatch or exhausted attempts. | Retry per message; Queue moves exhausted delivery to private DLQ. Alert and keep outbox unresolved. |
| D07 | Private Control | Redacted reason, exact event ID/original scope, valid audited operator approval. | Validate through private control and redrive same reference with same ID. Durable audit export dedup still applies. |

<a id="op-policy"></a>
## Validate, stage and activate policy

This is a proposed private PolicyRelease Workflow with resumable, idempotent steps. Installing code or uploading OPL does not activate a policy for a graph.

```mermaid
flowchart TD
  P01["P01 · Admit approved policy release job"]
  P02["P02 · Verify staged artifact and compile and compare"]
  P03{"P03 · Artifact compatible and evaluator ready?"}
  P04["P04 · Advance pointer in each authorized graph owner"]
  P05["P05 · Verify each scope and report status"]
  P06["P06 · Hold or remediate failed activation"]
  P01 --> P02 --> P03
  P03 -->|Yes| P04 -->|Committed| P05
  P03 -->|No| P06
  P04 -->|Stale or unavailable| P06
  P05 -->|More approved scopes| P04
  P05 -->|Sentinels fail| P06
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| P01 | Control and PolicyRelease Workflow | Operator role and approval, finite target scopes, immutable OPL/Wasm compatibility manifest, deployment provenance and content digest. | Persist scoped job and approval metadata to control DO. Start Workflow with a stable job ID only. |
| P02 | PolicyRelease Workflow | Signed artifact manifest, syntax, compatibility limits and expected allow/deny fixtures. | Read private policy R2 artifact staged by release principal. Record content-addressed result and compact test metadata, not raw input or errors, in control state. |
| P03 | PolicyRelease, Project Authority and Evaluation | Signature, approved digest, oracle cases and supported evaluator version. | Control requests readiness through Project Authority, which calls Evaluation with allow/deny sentinels for old and new policy versions. No active policy change. |
| P04 | PolicyRelease and Project Authority DO | Still-valid approval, scope, expected active generation/revision, old and requested digests. | Scoped owner transaction changes pointer and revision and records control audit. Graph operations see one active version per view. Process target scopes idempotently. |
| P05 | PolicyRelease Workflow | Read active digest and generation, run allow/deny sentinels, track per-scope completion. | Persist status in control DO. Workflow checkpoint stores opaque IDs/status only. |
| P06 | PolicyRelease Workflow | Validation failure, stale approval or partially activated scope list. | Keep failed scopes closed where policy is uncertain. Roll back through a new forward revision with approved digest and revalidate. Preserve control audit. |

<a id="op-recovery"></a>
## Checkpoint, fence, restore and hand off authority

This is a proposed private Recovery Workflow. Regular checkpoint/export uses B01–B03 and B10. A planned move can drain the reachable owner at B04. Sudden primary loss takes B11 and B12 before selecting the older checkpoint. Both restore paths require independently verified exclusion and a known accepted point before B05.

```mermaid
flowchart TD
  B01["B01 · Admit checkpoint or approved recovery job"]
  B02["B02 · Produce or select an owner checkpoint"]
  B03["B03 · Write or verify protected recovery artifacts"]
  B04["B04 · Planned handoff closes, drains and fences the old owner"]
  B05["B05 · Restore or import into isolated candidate"]
  B06["B06 · Validate loss objective and closure"]
  B07["B07 · Compare-and-switch owner then reopen"]
  B08["B08 · Record completed recovery"]
  B09["B09 · Record failure and preserve any existing fence"]
  B10["B10 · Record completed checkpoint"]
  B11["B11 · Close scoped admission through surviving authority"]
  B12["B12 · Independently exclude old writer and seal the accepted point"]
  B01 -->|Checkpoint or planned handoff| B02 --> B03
  B01 -->|Primary unreachable at detection| B11 -->|Closure verified| B12
  B11 -->|Closure uncertain| B09
  B12 -->|Exclusion and accepted point verified| B02
  B12 -->|Exclusion or accepted point uncertain| B09
  B03 -->|Checkpoint complete| B10
  B03 -->|Planned handoff| B04 -->|Fence and accepted point verified| B05
  B03 -->|Primary-loss artifact and independent fence verified| B05
  B04 -->|Old primary lost before exclusion verified| B11
  B05 -->|Replay verified| B06
  B02 -->|Checkpoint error| B09
  B03 -->|Artifact or manifest invalid| B09
  B04 -->|Fence uncertain with owner reachable| B09
  B05 -->|Replay unavailable| B09
  B06 -->|Verified| B07 -->|Readback passes| B08
  B06 -->|Unverified| B09
  B07 -->|Switch uncertain| B09
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| B01 | Control and Recovery Workflow | Scoped scheduled backup entitlement or operator approval, operation ID and dataset identity. | Control DO persists job and audit. Start Workflow by stable job ID with an opaque reference. |
| B02 | Recovery and Project Authority DO | Scope, dataset epoch, owner generation, base revision, policy digest, schema, integrity metadata and covered accepted point. | For a reachable owner, read consistent checkpoint/PITR metadata. After sudden loss, select and verify a previously retained export from the recovery store while the scope is held. |
| B03 | Recovery Workflow | Scoped encrypted graph, audit, receipt and outbox export as applicable, manifest and coverage. | Private recovery R2 stores immutable blobs and manifest. DO PITR is a per-object recovery aid. For primary-loss restore, match the older base to the independently established accepted point before replay. |
| B04 | Recovery, registry and reachable Project Authority DO | Approved planned job, old route and generation, expected registry state, in-flight work and barrier revision. | Close admission, drain or reconcile admitted work, and verify the old writer fence and terminal point. A primary that became unreachable before verified fencing takes the independent loss path. |
| B05 | Recovery and candidate Project Authority DO | Verified base and complete ordered accepted history through the approved durability point, compatible schema/policy and successor generation. | Private fenced owner restores/imports and replays approved data idempotently. Carry logical epoch for same dataset, original receipt provenance and sufficient delivery state. |
| B06 | Recovery Workflow | Expected history watermark, receipt/audit counts, allow/deny/revoke sentinels, matching scope and policy, proof no old writer remains. | Read candidate and control evidence. Store redacted verification in control DO. |
| B07 | Recovery, registry DO and candidate owner | Expected closed old route, ready candidate and new generation, plus distinct still-valid reopen approval. | Registry compare-and-switch and fenced owner handshake. Reopen only after readback and sentinels; advance fence and invalidate old cursors. |
| B08 | Recovery Workflow | Verified graph and route generation, outcome and audit references. | Control DO persists completion. Scheduler/relay can resume only on active generation. |
| B09 | Recovery Workflow | Uncertain exclusion or accepted point, missing replay evidence, failed sentinel or stale approval. | Record failure and alert the assigned owner. Keep the affected scope held when authority is uncertain. A standalone failed backup has no authority effect. |
| B10 | Recovery Workflow | Artifact digest, covered base revision and checkpoint status. | Control DO records completion. Normal serving continues. |
| B11 | Recovery and surviving admission authority | Detection time, affected scope, active generation and independently authorized closure. | Record detection for the RTO clock and close the affected scope using the surviving authority, with no old-owner cooperation. Neighboring scopes remain eligible. |
| B12 | Recovery and independent custody or failover authority | Retired generation, outstanding operation identity and signed seal/head or verified failover commit and timeline. | Exclude the old generation and attest the accepted point while the old store is unreachable. Include a raced operation only if independently accepted before sealing. A delayed append or returning stale writer must fail after exclusion. [Loss-first qualification](../../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md#gate-loss-before-fencing) |

<a id="op-lifecycle"></a>
## Pause, drain and resume a scoped graph

The proposed private Recovery Workflow has a lifecycle-only mode for a pause, credential rotation or disable. The owner uses the same admission and commit fences without replacing the dataset.

```mermaid
flowchart TD
  F01["F01 · Admit approved scope lifecycle job"]
  F02["F02 · Close scoped admission and gate in-flight work"]
  F03["F03 · Resolve the admitted work with scoped reconciliation"]
  F04["F04 · Observe paused or disabled state"]
  F05["F05 · Require fresh approval and validate resume"]
  F06["F06 · Advance fence and reopen"]
  F07["F07 · Return reopened status and allow eligible retries"]
  F08["F08 · Record rejected or uncertain transition"]
  F01 -->|Pause or disable| F02 -->|Fenced| F03 --> F04
  F01 -->|Resume request| F05
  F01 -->|Rejected| F08
  F02 -->|Fence uncertain| F08
  F03 -->|Unresolved| F08
  F04 -->|Subsequent approved resume| F05
  F05 -->|Ready| F06 -->|Verified| F07
  F05 -->|Not ready| F08
  F06 -->|Ambiguous| F08
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| F01 | Control and Recovery Workflow | Graph scope, operator approval and reason, requested pause/disable/resume action, current generation and credential fence. | Control DO records scoped intent and audit. Launch or resume by stable job ID. |
| F02 | Recovery, registry and Project Authority DO | Registry route and owner generation, committed-operation watermark and current local fence. | Mark scope closing and then enforce the command fence in the owner SQLite transaction. Finish previously committed effects and cancel or tombstone uncommitted work under the fence. |
| F03 | Recovery and Project Authority DO | Operation IDs, existing terminal receipts, committed state and audit. | Read and reconcile unresolved operations using a distinct operator capability. Preserve durable effects, audit history and eligible receipts. |
| F04 | Recovery Workflow | Closed scope, known unresolved work and fence evidence. | Persist scoped closed state and audit. Reject new protected work and user receipt retrieval whenever admission is closed. |
| F05 | Recovery Workflow | Approved current scope, surviving authoritative state, compatible policy, cleared or verified reconciliation, and replacement credential/authority generation where required. | Read verification from Control and owner. A revoked credential cannot resolve a receipt. |
| F06 | Recovery, registry and Project Authority DO | Expected closed route/generation, fresh approved credential epoch, healthy owner and verified policy/graph. | Update local fence and registry in an ordered readback handshake, preserving dataset epoch. Retire prior generation and invalidate old cursors. |
| F07 | Recovery Workflow | Fresh currently authorized credential for same stable principal, action/key/digest for eligible receipt. | Record operator outcome. New user calls re-enter admission and current authorization before reading receipts. |
| F08 | Recovery Workflow | Invalid approval, stale scope/generation, unresolved effects or failed validation. | Preserve current admission and any existing fence. Persist redacted reason and retry only verified steps. |

<a id="op-parity"></a>
## Upstream and experimental Keto surfaces

The pinned upstream Keto daemon and MaPi synthetic adapters establish separate contracts for raw Keto operations. These are reference flows, outside the proposed MaPi product bindings. The daemon has read, write, syntax and metrics listeners sharing its registry and SQL persistence.

```mermaid
flowchart TD
  U01["U01 · Keto daemon starts or loads configuration"]
  U02["U02 · Dispatch by declared API or CLI operation"]
  U03["U03 · Check or BatchCheck"]
  U04["U04 · Raw tuple list / namespace list / Expand"]
  U05["U05 · Tuple PUT or PATCH / gRPC Transact"]
  U06["U06 · Filtered tuple DELETE"]
  U07["U07 · Validate syntax, serve metrics or migrate"]
  U08["U08 · Encode operation-specific result"]
  U01 --> U02
  U02 --> U03 --> U08
  U02 --> U04 --> U08
  U02 --> U05 --> U08
  U02 --> U06 --> U08
  U02 --> U07 --> U08
```

| Step | Accountable actor | Required input | Store access, mutation and timing |
| --- | --- | --- | --- |
| U01 | Pinned Keto or fixture runtime | Config, SQL DSN, schema version, SQL network ID and configured OPL sources. | Pinned upstream initializes shared registry and resolves network row. OPL watcher updates parsed runtime model after validation. |
| U02 | Pinned Keto or fixture runtime | HTTP/gRPC request, method, network context, tuple or filter, optional syntax input or probe. | Legacy/experimental access relies on the appropriate listener or fixture binding. |
| U03 | Pinned Keto or fixture runtime | Tuple(s), subject IDs or sets, depth/options and active OPL. | Read-only identifier mapping then network-scoped traversal; encode per-item decisions and route-specific statuses. |
| U04 | Pinned Keto or fixture runtime | Filter and upstream page token, requested namespaces or subject set and bounds. | Read mappings and network-scoped tuple rows, cached parsed namespaces, or build bounded expansion tree. Return raw page, namespaces or tree. |
| U05 | Pinned Keto or fixture runtime | Insert/delete deltas with namespace, relation, object and subject. | Upstream maps identifiers and applies writes transactionally. MaPi synthetic patch uses its graph DO fixture and local transaction/receipt where enabled. |
| U06 | Pinned Keto or fixture runtime | Network selector and filter. | Resolve identifiers read-only; delete matching tuples in SQL. Return after confirmed write. CLI calls the corresponding remote API. |
| U07 | Native Keto operator or runtime | OPL input, aggregate runtime stats, or privileged schema migration context. | Syntax and metrics write no tuples. Migration updates schema/mapping/tuple data under separate operational authority. |
| U08 | Pinned Keto or fixture runtime | Native wire status, body/token or bounded error. | No extra product audit/receipt is implied by upstream trace events or snapshot tokens. |
