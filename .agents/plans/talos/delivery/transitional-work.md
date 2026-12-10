# Talos intermediate work and retirement

These checkpoints bridge the PoC, Prototype, MVP and Production variants. They are proposed work, with W-series status and authorizations retained in the [stage index](../phase/INDEX.md). Record the run or slot, responsible custodian, concrete resources, evidence location, retirement condition and next review date when each temporary capability is created. Harness source can remain as a regression fixture after its deployed hooks, privileged grants and synthetic data have been retired.

[Forward sequence](index.md#forward-build-sequence) · [Feature tracks](feature-tracks.md) · [Task register](implementation-tasks.md)

<a id="window-manifest-and-closeout"></a>
## Window manifest and closeout

Before the first allocation or mutation, the creating task records its expected resource class, creation intent, exact environment and candidate, scoped authority, run/slot, rollback references, retention/hold, responsible operator and independent verifier in the protected manifest. Add provider-assigned IDs and observed state when known. Use the approved evidence window and required restricted file access. Keep credentials out of the manifest. Reused assets need their pin, custodian and references.

At every pass, fail, abort or interrupted attempt, stop new work in the smallest owned scope. Reconcile the original intent, journal, message ID or provider receipt before removing dependent state or grants. A timed-out mutation or ambiguous deletion stays open while an authorized readback compares ownership and authoritative state. Retry the same operation only under the original verified authority and scope. Preserve unmodified reconciliation evidence. Never use a fresh issue request, broad purge or deletion of the only evidence to settle uncertainty.

Record separate attempt and closeout dispositions. For each resource, record either verified revocation, absence or settlement with timestamp and verifier, deliberate retention with owner, reason and review date, or the unresolved state, owner and next check. Do not reuse an affected slot or record a passing gate on unknown cleanup. Verify an unaffected neighbor and readability of surviving evidence where relevant. Where a resource is shared, remove only the current window's authority and retire the resource at its last compatible reference. [Review and artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md) · [Stage cleanup runbook](../../../../docs/src/talos/stateful-release.md#stage-test-and-dev-cleanup)

| Evidence window | Creation or use | Closeout task |
| --- | --- | --- |
| W-001 local comparison | [Runtime](implementation-tasks.md#task-runtime) and [project harness](authority-tasks.md#task-authority-poc-transaction) | [PoC closeout](implementation-tasks.md#task-poc-closeout) |
| W-002–W-004 local and approved hosted fixtures | [Lifecycle](implementation-tasks.md#task-lifecycle), [inventory](implementation-tasks.md#task-admin-inventory) and [maintenance](implementation-tasks.md#task-maintenance) | [Prototype closeout](implementation-tasks.md#task-prototype-closeout) |
| W-005 admission/credential matrix | [Deployment](implementation-tasks.md#task-deployment) and [admission](implementation-tasks.md#task-admission) | [Admission closeout](implementation-tasks.md#task-admission-closeout) |
| W-006 local prep and hosted load/observer | [Preflight](implementation-tasks.md#task-load-prep) and [hosted attempt](implementation-tasks.md#task-observability) | [Load closeout](implementation-tasks.md#task-load-closeout) |
| Isolated staging Recovery and optional Jobs | [Staging Recovery](implementation-tasks.md#task-staging-recovery) and [Jobs fixture](jobs-tasks.md#task-jobs-mvp-fixture) when used | [Drill closeout](implementation-tasks.md#task-mvp-drill-closeout) |
| W-007 primary-loss drill | [Custody](implementation-tasks.md#task-custody) and [recovery](implementation-tasks.md#task-recovery) | [Recovery closeout](implementation-tasks.md#task-recovery-closeout) |
| W-008 Jobs, cutover and reversal | [Audit Jobs](implementation-tasks.md#task-audit-jobs) and [release rehearsal](implementation-tasks.md#task-release) | [Release closeout](implementation-tasks.md#task-release-closeout) |

<a id="transition-oracle"></a>
## PoC to Prototype

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Native oracle, generated SDK, synthetic project tokens and disposable SQLite objects · experiment owner | W-001 uses the pinned native binary and local Worker to compare behavior in two project scopes. The recorded local run exercises four operations. | Compare the later candidate evidence for the six W-001 operations and negative transport cases. Keep the reproducible oracle, pin, safe fixtures and redacted results. Retire run-owned credentials, temporary storage and test routes after confirming no shared references. [W-001](../phase/0001-provenance-and-wire-contract/SPEC.md) · [PoC evidence](../../../../docs/reports/talos/local-poc.md) |
| Pinned artifact and staging compatibility facade · Authority and build owners | Keep the selected native/Worker oracle and compatibility routes available while the Prototype adds current project scope and inventory. | Compare the actual module, bindings and schema of the successor against the predecessor and rerun affected SDK cases. Inspect the promoted package for fixture secrets, test routes and fault controls. Retain the predecessor for its evidence and permitted rollback window. [Boundary invalidation](../refs/boundaries.md#evidence-scopes) |
| Synthetic seeded inventory, operator grants and owner intents · MaPi Owner and Authority | W-002 and W-003 need distinct principals, two projects, deliberately ordered IDs and same-request replay. | Resolve pending operations under original IDs, revoke fixture grants, verify foreign-project denial and preserve redacted receipt and pagination evidence. Retire only run-owned records once no repeat or incident requires them. [Lifecycle task](implementation-tasks.md#task-lifecycle) · [Inventory task](implementation-tasks.md#task-admin-inventory) |

<a id="transition-faults"></a>
## Prototype fault rehearsal

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Controlled clocks, delayed alarm and injected transaction or audit failure · Authority test owner | Reproduce expiration, stale last-used work, rotation rollback and audit failure against synthetic projects. | Verify first denial at expiry even while the stored status remains active, no partial mutation, no stale status change and an unaffected neighbor. Remove clock overrides, test routes and fault permissions from the candidate configuration. Keep rerunnable tests and safe verdicts. [W-004](../phase/0004-expiry-and-maintenance/SPEC.md) |
| Lost-response relay and late-call barriers · Admin and MaPi Owner test owners | Drop an issue, rotation, revoke or owner-settlement reply after the relevant commit. Race a scoped cancellation with delayed execution. | Resolve the original nonce, verify one effective transition and no second secret, and preserve terminal journal evidence. Remove deployed relay and fault privileges when no further scoped reproduction needs them. Do not clear an unresolved owner barrier merely to retire a fixture. [W-002](../phase/0002-lifecycle-replay/SPEC.md) |

<a id="transition-bindings"></a>
## Prototype to three-Worker MVP

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Incumbent private candidate and closed integration bridge · release operator, Admin and Authority owners | Keep the incumbent as a source of scope-bound reference evidence. Assemble new Admin, Authority and staging-only Recovery bindings on isolated synthetic projects with intake closed. | Verify deployed scripts, entrypoints, namespaces, source and module digests, scopes and serving versions. Exercise valid, denied and unavailable calls before enabling the approved test route. Repeat W-002/W-005 cases invalidated by the new graph. Reconcile pending intents, account for old callers and grants, and retire temporary compatibility bindings only when no accepted run or rollback depends on them. [MVP integration](implementation-tasks.md#task-admission) · [Evidence handoff](../refs/mvp-evidence.md) |
| Fixture-only Admin evidence and Keto grants · MaPi Owner and qualification owners | Observe scoped key and audit outcomes and exercise independent credential lanes on synthetic projects. | Verify the actual authority, remove disposable key and permission grants, and prove ordinary callers cannot invoke evidence controls. Preserve nonsecret evidence and any necessary reconciliation record. Do not expose qualification entrypoints through the serving facade. [W-005](../phase/0005-hosted-admission/SPEC.md) |

<a id="transition-load"></a>
## MVP capacity preparation and observation

Close out every attempted run, including a failed preflight that allocated resources. Tie each grant, listener, scheduler, journal prefix, synthetic key and state directory to its run and owner. On interruption retain the authenticated original journal, retire the verified prefix and keep the uncertain suffix held for same-ID reconciliation. Preserve the observer’s post-drain window and exact deployment inventory. Revert temporary diagnostics and verify neighboring slots and the retained archive. A bridge shared with a fallback has a separate last-reader retirement date. [Run closeout](implementation-tasks.md#task-load-closeout) · [Fixture shutdown #491](https://github.com/aRustyDev/MaPi/issues/491) · [Interrupted journal #558](https://github.com/aRustyDev/MaPi/issues/558)

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Scheduler, collector and protected preflight manifest · load writer and independent observer | W-006-A rehearses scheduling and failure categories locally while W-006-C prepares observation. The incumbent is comparative evidence. The release run targets the selected three-Worker build. | Before hosted W-006-B or live W-006-C capture, authenticate W-005-D for the selected exact deployment and obtain the existing approved profile and observation window. Record 180,000 scheduled slots and pre/post identities. Reconcile incomplete work and retire run-owned credentials and grants. Retain safe manifests, summaries and protected raw evidence under the approved policy. [W-005-D](../phase/0005-hosted-admission/SPEC.md#w-005-d--authorize-and-verify-the-owner-commitment) · [W-006](../phase/0006-capacity-and-redaction/SPEC.md) |
| Temporary loopback relays, canaries and diagnostic sampling · test and observability owners | Use local-only gated relays and synthetic valid/invalid sentinels within the approved fixture and observation scope. | Stop and retire the exact relays and fixture credentials, restore reviewed sampling and alert routes, and inspect Logs, Traces, Issues and private R2 for redaction and correct serving version. Preserve the verdict and reconcile any unexpected persistent state. Diagnostic configuration changes require rechecking affected deployment evidence. [Evidence handoff](../refs/mvp-evidence.md#when-evidence-expires) |

<a id="transition-recovery-jobs"></a>
## MVP to Production qualification

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Staging-only Recovery controls, held project and independent witness · Recovery owner | Drill scoped hold, wrong-target rejection and same-operation reconciliation without adding Recovery to live MVP admission. Prepare synthetic codec and artifact tests. | Record the isolated scope and preserve drill evidence. For Production, independently prove the live fence, ordered seal, exact-head replay and required key epochs. Revoke drill-only grants and ensure test control cannot act on Production. [Staging task](implementation-tasks.md#task-staging-recovery) · [Recovery task](implementation-tasks.md#task-recovery) |
| Disposable replacement primary, snapshot parts and neighboring control project · Recovery and security custodians | W-007 injects failures around local commit, immutable redo, head and activation. Restore after acknowledged revoke and scope-reducing rotation. | Prove zero lost acknowledged access-affecting changes and verified reopen within 60 minutes in the approved primary-loss scope. Missing history, old checkpoint or unavailable keys keep the target held. Retain authenticated evidence and key references for their approved horizon before removing disposable targets and test grants. [W-007](../phase/0007-replacement-primary-recovery/SPEC.md) |
| Isolated Queue, DLQ, synthetic audit events and sink · Jobs and Authority owners | Test versioned event bytes, redelivery, sink conflict, broker expiry and re-drive before connecting production export. | Compare each message with the retained outbox and sink digest, drain or account for the test consumer and DLQ, and verify that only activated events publish. Retire the isolated grants and sink after retention and evidence requirements clear. Keep authoritative audit and any production outbox. [Jobs task](implementation-tasks.md#task-audit-jobs) |

<a id="transition-release"></a>
## Cutover and rollback overlap

For each Dev, Test or Stage slot, record owner, run/release, resource IDs, live references, retention deadline and evidence location before withdrawing intake. Record each resource as retired with a negative access check, or retained with its reason, owner and next review. Verify the neighbor and readability of retained evidence. Apply the same accounting to incomplete drills. [Shared slot runbook](../../../../docs/src/talos/stateful-release.md#stage-test-and-dev-cleanup)

| Temporary work and owner | Entry and use | Exit and retirement proof |
| --- | --- | --- |
| Predecessor scripts, compatibility readers and rollback slots · release operator and state owners | Maintain compatible RPC, receipt, SQLite, Queue, Workflow, checkpoint and redo readers during an approved staged handoff. Inventory exact deployed identities and affected movement unit. | W-008 proves old-writer exclusion, current namespace ownership and replay of a post-cutover acknowledgment. Hold and reconcile before reversal. Retire each slot or reader only after its last pending operation, delayed delivery and rollback eligibility has cleared. [Release task](implementation-tasks.md#task-release) · [Compatibility matrix](../../../../docs/src/talos/service-contracts.md#mixed-version-deployment) |
| Old signing, cursor, recovery and audit verification epochs · Security and service custodians | Preserve key versions needed by live credentials, cursors, unsettled operations, checkpoints and rollback. | Check active readers and the oldest supported restore, retry, audit and legal-hold horizons. Record logical retirement and verify current and retained versions before physical destruction. Missing custody or unproved history keeps the affected scope held. [Custody protocol](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention) |
| Sleeping Workflows, alarms, source Queue, DLQ and prior consumer · Recovery, Authority and Jobs owners | Account for in-flight and delayed attempts across the release, including Control's own movement and independent hold. | Drain on a compatible owner or prove same-intent continuation. Confirm source outbox and audit sink bytes, remove temporary consumers and grants only after pending and re-drive horizons clear. Preserve event IDs, receipts and approved independent evidence. [Stateful release](../../../../docs/src/talos/stateful-release.md#cutover-and-rollback) |
