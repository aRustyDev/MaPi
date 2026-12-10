# Keto data flow map

[Data-flow report and synthetic object catalogue](../../reports/keto/data-flow-map.md) · [Data movement and trust boundaries](data-journey.mmd) · [Full merged Mermaid chart](worker-seams/full-flow.md) · [Mermaid source](worker-seams/full-flow.mmd) · [Worker deployment and binding inventory](worker-seams/index.md#bindings-and-privileges)

The flows describe the five-role production design. The exception is U01–U08, which describes the pinned native daemon and separate synthetic fixtures. Stage-specific evidence is recorded in the [report](../../reports/keto/data-flow-map.md#revision-and-evidence). Each section links to its canonical per-flow Mermaid diagram and governing sources. Step IDs match those diagrams. Object names refer to the catalogue and are illustrative. **v1** denotes the proposed binding or event envelope, **native** denotes the selected product or oracle implementation's wire revision, and **local** denotes illustrative state with no claimed schema version.

**Authority** is the private Project Authority Worker and **Owner** is its active graph DO. **Registry** is the Authority Registry DO, **Jobs** is the Control Jobs DO, and **Identity** is the existing credential/session authority. **R** and **W** mark persistent reads and changes. An em dash in the store column means the step uses an earlier result or request memory and performs no persistent I/O. The last column names the authoritative source at that step, even where no store is accessed.

## I01–I08 · Admission and scope routing

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-admission) · [Ingress SPEC](../../src/keto/workers/ingress.md) · [Caller, routing and deadlines](../../src/keto/service-contracts.md#caller-routing-and-deadlines)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [I01][source-admission] | Browser admission or machine request, native | Client → Ingress, or approved caller → named private entrypoint | Accept bounded route, method, selector and credential evidence. | Public HTTPS or private check-only capability | — | Caller supplies input, subject to Identity verification. |
| [I02][source-admission] | Native credential → verified context | Ingress ↔ Identity | Check credential, origin and applicable CSRF. Discard copies outside the native auth path. | Existing private identity call, `int-auth` | R session/issuer store | Identity |
| [I03][source-admission] | Verified actor or typed failure, local | Admission validator → Ingress | Reject missing credential, malformed request, bad CSRF or unauthorized binding. | In-worker | — | Auth verdict and product route rules |
| [I04][source-admission] | Product call v1 with minimum native auth | Ingress → Authority | Bind verified tenant, narrow by project and carry native evidence when Owner must authenticate. | Private `int-product` (`KETO_PRODUCT`), adopted check-only caller uses `KETO_CHECK` | — | Identity and verified project selection |
| [I05][source-admission] | Route v1 and owner scope | Authority ↔ Control/Registry, then Owner | Resolve open owner, epoch and generation. Compare local fence without materializing an owner on miss. | `int-route` (`KETO_ROUTING`, `AUTHORITY_REGISTRY`), `int-owner` (`NEXTGEN_APPLICATION`) | R Registry, R Owner | Registry route plus Owner fence |
| [I06][source-admission] | Route and admission decision, local | Authority → handler | Require matching scope, supported protocol and ready, open owner. | Private process | — | Registry and local admission |
| [I07][source-admission] | Scoped owner call v1 | Authority → Owner | Dispatch one allowed operation. | `int-owner` | — | Verified actor and current owner |
| [I08][source-admission] | Bounded native error | Authority or Ingress → caller | Return appropriate 400/401/403/404/503 without disclosing protected state. | Private reply and HTTPS or check binding | — | Product admission contract |

## Q01–Q07 · Fresh permission check

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-check) · [Authority SPEC](../../src/keto/workers/project-authority.md) · [Product and proof contract](../../src/keto/service-contracts.md#product-adapter-and-decision-proof)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [Q01][source-check] | Scoped check v1 | Authority → Owner | Validate named action, verified actor and canonical target. | `int-owner` | — | Owner admission |
| [Q02][source-check] | Current graph view, local | Owner SQLite → Owner | Capture one bounded dependency-complete view and expiry horizon. | Private DO | R graph, fence, policy and revision | Owner |
| [Q03][source-check] | Bounds/readiness verdict, local | Owner → check handler | Check readiness, supported policy and budget before proceeding. | In-DO | — | Owner view and release limits |
| [Q04][source-check] | Evaluate v1, then transient proof | Owner ↔ Evaluation | Send the exact bounded view or invoke a colocated reactor for a qualified profile. | Private `int-evaluate` (`MAPI_KETO_EVALUATOR`) or in-DO | — | Owner supplies graph, pinned evaluator supplies computation |
| [Q05][source-check] | Proof plus current view, local | Evaluation and Owner state → Owner | Reverify the reply, fence, revision and time. Recompute within budget if overtaken. | RPC return and DO read | R current graph metadata | Owner |
| [Q06][source-check] | Minimal check result v1 | Owner → Authority → caller | Return current allow or evaluated deny. | `int-owner` and `int-product` | — | Owner-verified current result |
| [Q07][source-check] | Unavailable v1 | Owner/Authority → caller | Respond on missing dependencies, caps, invalid proof or depleted retry budget. | Private reply and product adapter | — | Owner read-point validity |

## E01–E05 · Private evaluation

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-evaluate) · [Evaluation SPEC](../../src/keto/workers/evaluation.md) · [Exact-byte proof](../../src/keto/service-contracts.md#product-adapter-and-decision-proof)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [E01][source-evaluate] | Evaluate v1 exact UTF-8 bytes | Owner → Evaluation | Admit only the bound capability and bounded envelope. | `int-evaluate` | — | Owner request and deployment binding |
| [E02][source-evaluate] | Policy/ABI pin and scoped view | Evaluator bundle and envelope → validator | Validate schema, fields, scope, deadline and supported digest. | Private evaluator and immutable bundle | R bundled policy/reactor | Release manifest and Owner-supplied active pin |
| [E03][source-evaluate] | Graph view plus OPL → transient decision | Validator → pinned reactor | Evaluate direct, nested and OPL branches with fixed budgets. Propagate dependency failure under negation. | JS/Wasm memory | — | Owner view and pinned OPL engine |
| [E04][source-evaluate] | Bound response v1 | Evaluation → originating Owner operation | Return decision with exact request digest binding. Drop projection and scratch memory. | `int-evaluate` response | — | Proof subject to Owner revalidation |
| [E05][source-evaluate] | Unavailable v1 | Evaluation → Owner | Return typed error on input, policy, bounds or runtime failure. | `int-evaluate` response | — | Evaluator failure and Owner's fail-closed rule |

## G01–G12 · Create an Admin grant

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-create) · [Native statuses and receipt replay](../../src/keto/service-contracts.md#product-adapter-and-decision-proof) · [Strong acknowledgment barrier](../../src/keto/service-contracts.md#independent-history-for-strong-acknowledgments)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [G01][source-create] | Create intent v1 wrapping native body | Authority → Owner | Authenticate again and capture action, scoped body commitment and optional key. | `int-owner`, native authentication | R actor/dependencies and graph view | Identity and Owner |
| [G02][source-create] | Evaluate v1 and proof | Owner ↔ Evaluation | Evaluate delegation for this exact intent before the writer transaction. | `int-evaluate` | — | Bound proof, subject to recheck |
| [G03][source-create] | Delegation verdict v1 | Evaluation → Owner | Admit only a valid allow to the write attempt. | Private RPC return | — | Owner proof verifier |
| [G04][source-create] | Current view and writer fence | Owner SQLite → mutation handler | Start transaction and recheck native privilege, expiry, policy, revision and generation. | In-DO, synchronous transaction | R current authority | Owner |
| [G05][source-create] | Commit eligibility, local | Transaction guard → mutation handler | Refuse stale or invalid proof, including a grant-and-revoke race with equivalent active rows. | In-transaction | — | Current transaction view |
| [G06][source-create] | Scoped key and request digest | Authorized request/Owner SQLite → receipt lookup | Lookup optional key after current authorization using logical epoch, stable principal and action. | In-transaction | R owner receipts | Owner receipt index |
| [G07][source-create] | Receipt match, mismatch or miss | Receipt lookup → mutation handler | Return original result on exact eligible match. Route different digest to conflict. | In-transaction | — | Terminal receipt |
| [G08][source-create] | Scoped user/team locator and effect intent | Owner data → native resolver | Resolve target privately and choose real effect or concealed no-op under contract. | In-transaction | R identity mappings, roles and assignments | Owner and native resolver |
| [G09][source-create] | Grant, receipt, audit and event, local | Mutation transaction → Owner SQLite | Commit real grant, revision, audit, eligible receipt and outbox together. A keyed privacy no-op records only its terminal receipt. | In-DO atomic commit | W graph/audit/receipt/outbox, or eligible receipt only | Owner committed state |
| [G10][source-create] | Original native 201/202, receipt and strong journal evidence | Owner ↔ Control/Journal → Authority and caller | For strong success, resolve original append, verify receipt and clear pending. Replay original response when authorized. | `int-history` (`KETO_ACCEPTED_HISTORY`), `int-owner`, `int-product` | R receipt, R/W journal, W local barrier when applicable | Owner receipt plus independent acceptance for strong result |
| [G11][source-create] | Native error or indeterminate outcome | Owner/Authority → caller or scoped reconciliation | Preserve concealment and rollback errors. A lost acknowledgment can leave committed state to reconcile. Unkeyed ambiguity needs authorized investigation. | Product reply and private reconciliation | No additional effect. R original state when reconciling. | Owner and applicable journal head |
| [G12][source-create] | Native 409 | Owner → Authority → caller | Reject different canonical payload for the same eligible key. | Product reply | — | Original receipt |

## R01–R12 · Revoke an Admin grant

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-delete) · [Native statuses and receipt replay](../../src/keto/service-contracts.md#product-adapter-and-decision-proof) · [Restore requirements](../../src/keto/stateful-release.md#maximum-restore-age-and-reopening)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [R01][source-delete] | Revoke intent v1 wrapping native target | Authority → Owner | Authenticate actor, scope and target. Capture key, body digest and current view. | `int-owner` | R actor/dependencies, graph/revision | Identity and Owner |
| [R02][source-delete] | Evaluate v1 and proof | Owner ↔ Evaluation | Evaluate delete delegation on bound view before opening transaction. | `int-evaluate` | — | Bound proof, subject to recheck |
| [R03][source-delete] | Delegation verdict v1 | Evaluation → Owner | Continue only on a valid allow. | Private RPC return | — | Owner proof verifier |
| [R04][source-delete] | Current view and writer fence | Owner SQLite → mutation handler | Open transaction and recheck credential, native privilege, policy, graph revision, proof expiry and fence. | In-DO, synchronous transaction | R current authority | Owner |
| [R05][source-delete] | Commit eligibility, local | Transaction guard → mutation handler | Reject changed scope, policy or graph even when active rows revert. | In-transaction | — | Current transaction view |
| [R06][source-delete] | Scoped key and request digest | Authorized request/Owner SQLite → receipt lookup | Find optional receipt only under current authorization. | In-transaction | R owner receipts | Owner receipt index |
| [R07][source-delete] | Receipt match, mismatch or miss | Receipt lookup → mutation handler | Replay eligible matching result even if the revoke already removed the target. | In-transaction | — | Terminal receipt |
| [R08][source-delete] | Target and active assignment | Owner graph → revoke resolver | Resolve grant ID inside project and apply native absent/foreign rules. | In-transaction | R owner assignment | Owner |
| [R09][source-delete] | Revoked assignment, audit, receipt and event, local | Mutation transaction → Owner SQLite | Revoke, advance revision, update indexes and commit audit, eligible receipt and outbox. Retain revocation evidence for recovery. | In-DO atomic commit | W graph/audit/receipt/outbox | Owner committed state |
| [R10][source-delete] | Original native 204 and strong journal evidence | Owner ↔ Control/Journal → Authority and caller | Verify strong durable receipt where selected or return matching authorized replay. A fresh check uses current deny. | `int-history`, `int-owner`, `int-product` | R receipt, R/W journal, W local barrier when applicable | Owner plus verified journal for strong result |
| [R11][source-delete] | Native error or indeterminate outcome | Owner/Authority → caller or scoped reconciliation | Distinguish rollback from unknown durability. Reauthorize keyed retry and hold uncertain protected authority. | Product reply and private reconciliation | No additional effect. R original state when reconciling. | Owner and applicable journal head |
| [R12][source-delete] | Native 409 | Owner → Authority → caller | Reject key reuse with changed digest. | Product reply | — | Original receipt |

## L01–L10 · Administrator page and continuation

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-list) · [Native page contract](../../src/keto/service-contracts.md#product-adapter-and-decision-proof) · [Roster qualification](../../../.agents/plans/keto/delivery-roadmap/issue-tasks.md#task-k15)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [L01][source-list] | Native page request in v1 envelope | Authority → Owner | Capture authorized viewer, project, page limit, optional filter and opaque continuation. | `int-owner` | R scoped owner view | Identity and Owner |
| [L02][source-list] | Evaluate v1 and bound result | Owner ↔ Evaluation | Evaluate list for this viewer. | `int-evaluate` | — | Bound proof |
| [L03][source-list] | Verdict v1 | Evaluation → Owner | Require valid allow before any roster rows can leave. | Private RPC return | — | Owner verifier |
| [L04][source-list] | Cursor and current view, native | Caller cursor and SQLite → Owner | Reauthorize and validate signature, scope, viewer, generation, revision and page contract. | Local Owner read and signing interface | R current state and cursor verification key | Owner and active signer |
| [L05][source-list] | First page, accepted or obsolete cursor | Owner guard → page reader | Continue only with valid matching cursor or an authorized first page. | In-DO | — | Current read snapshot |
| [L06][source-list] | Ordered roster rows, native | Owner SQLite → page reader | Read bounded list in the same authorized transaction with stable sort and deduplication. | Private DO | R owner membership/index | Owner |
| [L07][source-list] | Next page token, native | Owner signer → response mapper | Bind exact scope, viewer, sort position, page contract, epoch, generation, revision, policy and expiry. | Owner signing boundary, then native response | R signing key. No durable cursor row. | Owner key and current view |
| [L08][source-list] | Native 200 page | Owner → Authority → Ingress/client | Release minimal allowed rows and optional token. Authorized empty has no continuation. | `int-owner`, `int-product`, HTTPS | — | Owner projection of current page |
| [L09][source-list] | Native 409 restart | Owner → caller | Invalidate valid obsolete continuation. Caller discards token and starts fresh. | Product reply | — | Owner generation, policy and graph revision |
| [L10][source-list] | Native 400/404/503 | Owner → caller | Reject malformed/foreign, denied or unavailable. Return zero rows on every failure. | Product reply | — | Owner and native error contract |

## O01–O06 · Committed outbox relay

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-relay) · [Audit settlement contract](../../src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement) · [Publish binding](worker-seams/index.md#int-publish)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [O01][source-relay] | Committed outbox row, local | Owner SQLite → alarm/reconciler | Find eligible rows after commit or restart, including missed wakes. | DO alarm or approved `int-ops` reconciliation | R source row and alarm state | Owner outbox |
| [O02][source-relay] | Lease and accepted watermark, local | Owner SQLite → relay | Lease event for bounded attempt and require applicable verified journal watermark. | In-DO transaction | R fence and watermark, W lease | Owner state with independent acceptance where required |
| [O03][source-relay] | AuditEvent v1 | Owner relay → Audit Queue | Send stable scoped reference. Retain source if send outcome is uncertain. | `int-publish` (`AUDIT_EVENTS`) | W temporary Queue copy | Owner is source for event |
| [O04][source-relay] | Send acknowledgment or error | Queue → relay | Observe acceptance or ambiguity. | Queue binding response | — | Queue for send, Owner for delivery work |
| [O05][source-relay] | Published state, local | Relay → Owner SQLite | Record send outcome without overwriting a later confirmation. | In-DO conditional update | W relay state | Owner state and settled confirmation |
| [O06][source-relay] | Retry lease or inspected quarantine | Relay/reconciler → Owner | Re-arm same-ID retry, revisit aged published items, retain unresolved rows for operator disposition. | DO alarm and approved `int-ops` | R/W outbox timing, alarm and outcome state | Owner |

## D01–D07 · Export and delivery settlement

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-delivery) · [Audit Delivery SPEC](../../src/keto/workers/audit-delivery.md) · [Export, sink and redrive bindings](worker-seams/index.md#int-export)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [D01][source-delivery] | AuditEvent v1 and broker attempt | Audit Queue → Audit Delivery | Read reference and validate version and safe fields per message. | Queue `queue()`, `int-publish` | R broker copy | Owner IDs, Queue attempt metadata |
| [D02][source-delivery] | Event ref → AuditObject format 1 or existing confirmation | Delivery ↔ Authority/Owner | Resolve original logical epoch, read exact allowlisted bytes/digest or verifiable settlement. Retry inaccessible original. | `int-export` (`KETO_AUDIT_EXPORT`), Authority uses `int-route`/`int-owner` | R registry and Owner event record | Owner export and confirmation |
| [D03][source-delivery] | Immutable audit bytes format 1 | Delivery ↔ private business R2 | Create same deterministic key once. On timeout or duplicate, verify stored bytes against owner's digest. Quarantine mismatch. | `int-audit-sink` (`AUDIT_ARCHIVE`) | Conditional W and R audit R2 | Owner export for expected bytes, R2 for actual bytes |
| [D04][source-delivery] | Scoped confirmation, local | Delivery → Authority/Owner | Persist and verify matching event and digest idempotently. | `int-export` | R/W owner confirmation | Owner confirmation with verified R2 evidence |
| [D05][source-delivery] | Broker settlement | Delivery → Queue | Acknowledge individually after durable confirmation and verified archive. Lost ack may redeliver same reference. | Queue per-message ack | W broker disposition | Owner confirmation plus verified archive |
| [D06][source-delivery] | Unsettled attempt and DLQ ref v1 | Delivery/Queue → Queue or private DLQ | Retry transient work. Exhausted items remain unresolved at source. Isolate malformed or conflicting references. | Queue retry/DLQ, `int-redrive` | W retry/DLQ state | Owner unresolved status |
| [D07][source-delivery] | Approved redrive job and original AuditEvent v1 | Operator/DLQ → Control → Audit Queue | Verify current approved scope and original unresolved event. Send same reference. | Private approvals, scoped source read and `int-redrive` | R DLQ and Owner, W Jobs audit and Queue | Current Control approval and Owner event |

## P01–P06 · Policy validation and activation

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-policy) · [Control SPEC](../../src/keto/workers/control.md) · [Jobs and approvals](../../src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [P01][source-policy] | Approved intent and WorkflowInput v1 | Operator/release principal → Control/Jobs → PolicyRelease | Record fixed scope, digest and argument commitment before start. An ambiguous start resolves the original ID. | `int-jobs` (`CONTROL_JOBS`, `POLICY_RELEASE`) | W Jobs, Workflow runtime state | Approved Jobs intent |
| [P02][source-policy] | Signed policy and compatibility manifest | Release principal/policy R2 → PolicyRelease | Read immutable staged artifact, verify signature, input bounds and compatibility. | `int-artifacts` (`POLICY_ARTIFACTS`) | R policy R2, W compact control result | Signed release artifact |
| [P03][source-policy] | Sentinels under old/new pins | PolicyRelease → Authority ↔ Evaluation | Probe supported digests without changing active state. | `int-ops`, `int-evaluate` | R owner policy metadata and evaluator bundle | Manifest and observed evaluator result |
| [P04][source-policy] | Scoped activation and step receipt | PolicyRelease → Owner | Compare current approval, generation and expected revision. Commit active pin, revision, audit and step receipt. | `int-ops` (`KETO_LIFECYCLE`) | R/W owner metadata and step receipt | Owner pointer and approved Jobs intent |
| [P05][source-policy] | Scoped readback and completion | Owner/Evaluation → PolicyRelease → Jobs | Verify active pin and sentinels. Persist per-scope state and compact references only. | `int-ops`, `int-jobs` | R Owner, W Jobs and opaque Workflow checkpoint | Owner verification and Jobs ledger |
| [P06][source-policy] | Failed/stale/partial activation | PolicyRelease → Control/Owner | Record failure and hold uncertain scopes. A reversal activates an approved digest at a new revision. | `int-ops`, `int-jobs` | W Job status and applicable scope hold/new activation | Control evidence plus Owner and Registry |

<a id="map-recovery"></a>
## B01–B10 · Checkpoint, restore and authority handoff

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-recovery) · [Lifecycle transfer contract](../../src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement) · [Restore and reopen gate](../../src/keto/stateful-release.md#maximum-restore-age-and-reopening) · [Independent accepted history](../../../.agents/plans/keto/adrs/0001-acknowledged-writes-and-primary-loss.md)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [B01][source-recovery] | Approved checkpoint/restore intent, WorkflowInput v1 | Approved operator or scheduler → Control/Jobs → Recovery | Persist scoped job then launch or reconcile original instance. | `int-jobs` (`CONTROL_JOBS`, `RECOVERY`) | W Jobs and opaque Workflow state | Control approval and durable job identity |
| [B02][source-recovery] | Scoped snapshot and base ordinal | Owner → Recovery | Obtain consistent checkpoint under approved job and attest epoch, revision, policy and base coverage. | `int-ops` manifest/chunk access | R Owner graph and checkpoint metadata | Owner snapshot and journal head evidence |
| [B03][source-recovery] | Manifest format 1 and sealed chunks | Owner → Recovery → recovery R2 | Transfer bounded ciphertext and verify part digests before marking manifest complete. | `int-ops`, `int-artifacts` (`RECOVERY_ARTIFACTS`) | W/R recovery R2, W checkpoint status | Signed complete manifest and actual part bytes |
| [B04][source-recovery] | Hold, old writer fence and terminal watermark | Recovery → Registry and old Owner, plus Journal | Close admission, enforce local exclusion or independently prove old writer cannot resume. Seal accepted prefix. | `int-ops`, Registry DO and separately scoped journal seal | R/W Registry, owner fence and journal head | Independent hold and verified old-writer exclusion |
| [B05][source-recovery] | Verified checkpoint plus encrypted ordered redo | Recovery R2 and Journal → Recovery → isolated candidate Owner | Verify, stage chunks idempotently and replay accepted suffix. Preserve epoch, original receipts, revokes, audit and pending outbox. | `int-artifacts`, scoped journal read, `int-ops` staging | R R2 and Journal, W isolated candidate SQLite | Verified manifest and contiguous accepted history |
| [B06][source-recovery] | Reconciliation and fence evidence | Candidate/Journal/Registry → Recovery/Jobs | Check counts, head, matching restore scope and revoke/allow sentinels. Persist compact verification. | `int-ops`, `int-jobs` | R candidate and control records, W Jobs evidence | Verified state plus independent loss evidence |
| [B07][source-recovery] | New generation and distinct reopen approval | Recovery → Registry and candidate Owner | Compare and switch closed route, verify local fence and readiness, invalidate old cursors and reopen. | Registry DO and `int-ops` | R/W Registry and candidate fence/step receipt | Registry and candidate readback with live approval |
| [B08][source-recovery] | Completed handoff evidence | Recovery → Control/Jobs and active relay | Record verified generation and completion. Schedule work only against active generation. | `int-jobs`, re-entry to `int-route` | W Jobs terminal record, R accepted owner | Owner/Registry and terminal evidence |
| [B09][source-recovery] | Failed/held transition | Recovery → Control/Jobs | Record missing history, failed verification or uncertain old writer. Keep affected scope held. A checkpoint-only failure may leave healthy serving open. | `int-jobs`, `int-ops` | W redacted Jobs result and applicable hold, R existing evidence | Independently attested history and fence |
| [B10][source-recovery] | Completed checkpoint reference | Recovery → Jobs | Close backup-only job with verified manifest and base revision. | `int-jobs` | W Jobs completion | Verified R2 checkpoint and Jobs state |

## F01–F08 · Pause, drain and resume

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-lifecycle) · [Job and operator contract](../../src/keto/service-contracts.md#jobs-approvals-and-outbox-settlement) · [Release and cleanup runbook](../../src/keto/stateful-release.md#promotion-rollback-and-cleanup)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [F01][source-lifecycle] | Approved pause/disable/resume intent, WorkflowInput v1 | Operator → Control/Jobs → Recovery | Bind reason, scope, generation and command, then persist and start by stable job ID. | `int-jobs` | W Jobs, opaque Workflow history | Approved immutable Jobs intent |
| [F02][source-lifecycle] | Closing route and owner fence | Recovery → Registry and Owner | Close admission, gate in-flight work and record completed or canceled/tombstoned outcome. | Registry DO, `int-ops` | W Registry/fence/terminal state, R committed watermark | Registry and Owner fence |
| [F03][source-lifecycle] | Original operation and receipt | Owner → authorized Recovery procedure | Resolve original durable receipts and effects without exposing user response paths. | Scoped `int-ops` | R Owner/independent evidence, W authorized reconciliation if required | Owner and applicable journal |
| [F04][source-lifecycle] | Held or disabled scope | Recovery → Control/Jobs | Persist scoped hold evidence and recognize that serving and user receipt lookup are closed. | `int-jobs`, registry readback | W Jobs hold/outcome, R Registry | Independently verified fence |
| [F05][source-lifecycle] | New approval and optional credential-fence reference | Operator and Identity → Recovery | Approve independently, verify current authority and any replacement credential epoch. Credential rotation stays with Identity. | `int-ops`, existing identity control path | R Jobs, Owner and Identity evidence | Current approval, Owner and Identity |
| [F06][source-lifecycle] | Advanced generation and reopen receipt | Recovery ↔ Registry and Owner | Verify ordered fence readback then reopen. Preserve logical epoch and invalidate old cursors. | Registry DO and `int-ops` | R/W scoped Registry and owner fence | Agreement between Registry and Owner |
| [F07][source-lifecycle] | Resume outcome and fresh retry | Recovery → Jobs, caller → Ingress | Record completion. Eligible user replay starts at I01 and requires fresh authorized credentials and same key/digest. | `int-jobs`, then HTTPS and `int-product` | W operator outcome, subsequent R receipt after authorization | Owner and current Identity |
| [F08][source-lifecycle] | Rejected or uncertain transition | Recovery → Jobs | Persist redacted reason and retain existing fence. Retry only verified idempotent steps. | `int-jobs`, `int-ops` if retry justified | W Jobs failure and evidence | Current hold and terminal step evidence |

## U01–U08 · Native Keto and isolated compatibility fixtures

[Per-flow Mermaid and source steps](worker-seams/flows.md#op-parity) · [Pinned local PoC](../../reports/keto/sqlite-do-poc.md) · [Wire evidence issue #203](https://github.com/aRustyDev/MaPi/issues/203)

| Step | Object and version | Producer → consumer | Operation | Boundary and transport | Persistent access | Authority |
| --- | --- | --- | --- | --- | --- | --- |
| [U01][source-parity] | Pinned config, model and SQL network, native | Test operator → native daemon or fixture setup | Initialize configured SQL/OPL. Native watcher refreshes validated model. | Private fixture process and SQL | R oracle store and policy file, W setup only where harness provisions | Pinned source and fixture manifest |
| [U02][source-parity] | Native REST/gRPC request or synthetic call | Oracle client → listener or isolated Worker | Dispatch wire route with fixture network selection. | Fixture HTTP/gRPC or private test binding | — | Oracle route and synthetic profile |
| [U03][source-parity] | Relationship and Check request, native | Listener/fixture graph → engine | Read network-mapped tuples and apply bounded traversal. | Native SQL or fixture DO bridge | R oracle SQL or fixture DO | Selected fixture graph and policy |
| [U04][source-parity] | List, Expand or namespace request, native | Listener/fixture projection → native reader | Return bounded raw page, model view or expansion tree for supported oracle operations. | Native reader and SQL | R graph/mappings and parsed model | Pinned oracle for that operation |
| [U05][source-parity] | Tuple delta, native | Fixture/native writer → oracle SQL or fixture DO | Apply insert/delete batch transactionally with active schema. | Native write or synthetic patch | W oracle SQL or fixture DO | Store for the specific test lane |
| [U06][source-parity] | Network-scoped filter delete, native | Native caller → write API/store | Resolve identifiers then delete the matched scope. | Pinned API and SQL | R mappings, W oracle SQL | Oracle database |
| [U07][source-parity] | Syntax, metrics or schema operation, native | Oracle operator/CLI → native runtime | Validate syntax, query aggregates or run separately authorized migration. | Isolated listener/administrative CLI | R config/schema; W SQL only for migration | Pinned runtime, operator and schema |
| [U08][source-parity] | Native result/status or raw cursor | Oracle/fixture → harness | Record allowlisted output for comparison and tear down fixture-owned resources on schedule. | Fixture response and local evidence | W redacted test evidence only if captured | Pinned native result or named candidate result |

[source-admission]: worker-seams/flows.md#op-admission
[source-check]: worker-seams/flows.md#op-check
[source-evaluate]: worker-seams/flows.md#op-evaluate
[source-create]: worker-seams/flows.md#op-create
[source-delete]: worker-seams/flows.md#op-delete
[source-list]: worker-seams/flows.md#op-list
[source-relay]: worker-seams/flows.md#op-relay
[source-delivery]: worker-seams/flows.md#op-delivery
[source-policy]: worker-seams/flows.md#op-policy
[source-recovery]: worker-seams/flows.md#op-recovery
[source-lifecycle]: worker-seams/flows.md#op-lifecycle
[source-parity]: worker-seams/flows.md#op-parity
