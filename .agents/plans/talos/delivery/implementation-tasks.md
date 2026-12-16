# Talos delivery tasks and gates

[Release cuts](index.md#release-cuts) · [Feature tracks](feature-tracks.md) · [Canonical stage index](../phase/INDEX.md)

This register describes planned deliverables and their acceptance evidence. The W-series plans and issues own milestone status. The [forward feature matrix](feature-tracks.md) shows the capability gained at each stage. The [transition register](transitional-work.md) connects temporary fixtures, release bridges and retirement proof to those tasks. Each deployment gate applies to the exact candidate, scope and enabled features.

## PoC

<a id="task-runtime"></a>
### Pin and reproduce the runtime

[Oracle transition](transitional-work.md#transition-oracle)

- **Sources** · [W-001](../phase/0001-provenance-and-wire-contract/SPEC.md) · [Authority](../../../../docs/src/talos/workers/authority.md)
- **Depends on** · None. **Owner** · Authority build owner.
- **Deliverable** · Pinned Talos source, schema, Go/Wasm artifact, native oracle and synthetic two-project harness with provenance.
- **Acceptance** · Compare the four local SDK and HTTP lifecycle cases, issue, verify, rotate and revoke. W-001 also requires all six canonical SDK operations, including list and detail, plus negative transport cases. Check the later Prototype evidence for a matching pin and candidate, and leave any unmatched case open. Demonstrate transaction rollback, immediate post-revoke denial and persistence after a workerd restart. Record edition, artifact digest, environment and wire gaps. [Existing local evidence](../../../../docs/reports/talos/local-poc.md)

<a id="task-poc-closeout"></a>
### Close out the pinned local comparison

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#poc-and-prototype).
- **Sequence** · W-001 comparison, restart or failed setup. **Owners** · Experiment owner and independent readback reviewer.
- **Depends on** · [Runtime](#task-runtime), [wire test](authority-tasks.md#task-authority-poc-wire) and [restart witness](recovery-tasks.md#task-recovery-poc-witness). Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Record build outputs, scratch directories, SQLite files, token/vars references and children/listeners before use. After the last witness or failed attempt, stop run-owned processes, remove unreferenced scratch and verify listener shutdown and path absence. Retain redacted results and reproducible inputs. Keep unknown ownership or lingering state open before reusing the slot.

<a id="gate-poc"></a>
### W-001 contract gate

- **Sources** · [PoC milestone](../milestone/00-poc.md#exit-gate)
- **Depends on** · [Runtime](#task-runtime), [six-operation comparison](authority-tasks.md#task-authority-poc-wire), [restart witness](recovery-tasks.md#task-recovery-poc-witness), [rollback observations](jobs-tasks.md#task-jobs-poc-observe), and [window closeout](#task-poc-closeout). **Decision owner** · Talos program owner. **Status** · Reuse matching local evidence. The owner selected OSS/SQLite for private synthetic staging. Production adoption remains open. [#141 decision](https://github.com/aRustyDev/MaPi/issues/141#issuecomment-7402681084)
- **Pass** · Pinned native and Worker results cover all six SDK operations and negative transport cases with reviewed, matched evidence. The four-operation local PoC report alone covers its recorded subset. **Blocks** · W-002 and W-003 advancement until W-001 evidence covers the selected pin and contract. Evidence from a later candidate can fill a gap only after its pin, scope and method match are verified.

## Prototype

<a id="task-hosted-cleanup-custodians"></a>
### Assign hosted cleanup custodians and independent verifiers

- **Sources** · [Cleanup review](../../../../docs/reports/talos/cleanup-awareness-review.md#unresolved-decisions) · [Authorization and allowed profiles](../AUTH.md) · [Provider permissions and roles](../../../../docs/reports/talos/cloudflare-permissions-map.md)
- **Sequence** · Confirm before each hosted allocation or mutation, including W-002-C replay, W-005 matrix, live W-006, isolated Recovery and Jobs drills, and W-007/W-008 rehearsal, cutover or reversal. Draft assignments during local or read-only preparation.
- **Owner** · Talos release operator coordinates. The relevant MaPi, Keto, Authority, Recovery, Jobs, Observability or Security resource owner assigns the person authorized to retire their resources. The window owner assigns a separate readback verifier. Individual assignees remain open until the window is approved.
- **Depends on** · Approved scope and authorization for the exact environment, candidate, account and window under the [Talos authority rules](../AUTH.md). Use the [protected manifest](transitional-work.md#window-manifest-and-closeout) and planned resource list before allocation. Confirm effective scope after provider IDs are assigned.
- **Acceptance** · Every manifest entry names the custodian, authorized reconciliation/retirement action, separate verifier and method, grant expiry and recovery of access for interrupted closeout. Record the single mutation writer where required, which owner can resolve an unknown effect, and who verifies settlement or old access denial. A missing assignment or unverifiable authority holds the affected hosted action. Name a manual Admin reconciliation owner for W-008 unless the cohort has qualified unattended operation.
- **Existing issues** · [Hosted replay #195](https://github.com/aRustyDev/MaPi/issues/195) · [Admission #198](https://github.com/aRustyDev/MaPi/issues/198) · [Hosted load #199](https://github.com/aRustyDev/MaPi/issues/199) · [Interrupted cleanup #558](https://github.com/aRustyDev/MaPi/issues/558) · [Recovery #200](https://github.com/aRustyDev/MaPi/issues/200) · [Handoff #201](https://github.com/aRustyDev/MaPi/issues/201) · [Unattended Admin #373](https://github.com/aRustyDev/MaPi/issues/373)

<a id="task-wire-contract"></a>
### Freeze v1 caller, grant and receipt fixtures

- **Sources** · [Common wire types](../../../../docs/src/talos/service-contracts.md#common-wire-types) · [W-002](https://github.com/aRustyDev/MaPi/issues/195).
- **Sequence** · Prototype. Extend the same vectors when new entrypoints and readers appear. **Owners** · MaPi Owner, Admin and Authority.
- **Depends on** · [W-001](#gate-poc).
- **Deliverable** · Producer and receiver vectors for canonical signed claims, normalized argument/result digests and receipt verification, with version/length/deadline limits per binding.
- **Acceptance** · Reject unknown required versions, unsafe sequences, oversize input, noncanonical bytes, expired or wrong-method/audience/environment grants before effects. A read timeout requires fresh authorization. After a mutation timeout, use a fresh restricted lookup grant for the original nonce. Verify historical receipts with their retained trust set.

<a id="task-lifecycle"></a>
### Prove atomic lifecycle and replay

[Fault rehearsal](transitional-work.md#transition-faults)

- **Sources** · [W-002](../phase/0002-lifecycle-replay/SPEC.md) · [Issue flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/issue-replay.md) · [Rotation flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/rotate-receipt.md)
- **Depends on** · [Authority lifecycle implementation](authority-tasks.md#task-authority-prototype-lifecycle) and [wire fixtures](#task-wire-contract). **Owner** · Authority and MaPi Owner.
- **Deliverable** · Project/request-scoped issue receipt bound to its initiating principal and digest, prepared rotation receipt lookup, distinct owner intent nonce, terminal journal, lifecycle audit and one-time response behavior.
- **Acceptance** · Induce lost replies, changed input, foreign principal, failed audit and interrupted rotation. Demonstrate one result and no secret replay, no partial transition, and unchanged neighboring project. Repeat after restart. Compare statuses and Location with the selected upstream contract.

<a id="task-admin-inventory"></a>
### Qualify scoped Admin and inventory

[Prototype fixtures](transitional-work.md#transition-oracle)

- **Sources** · [W-002](../phase/0002-lifecycle-replay/SPEC.md) · [W-003](../phase/0003-scoped-inventory/SPEC.md) · [Admin spec](../../../../docs/src/talos/workers/admin.md)
- **Depends on** · [W-001](#gate-poc). Owner authorization and hosted replay also depend on [lifecycle](#task-lifecycle). **Owner** · MaPi Owner and Admin.
- **Deliverable** · Scoped owner read, prepared command, inspect and cancel grants, exact route, prepared intent settlement, authorized list/detail and project/filter-bound cursor.
- **Acceptance** · Recheck the authorization projection after Keto returns. Deny wrong owner, project, action and CSRF before mutation. Traverse descending key-ID pages, reject foreign cursor and changed filter, and verify read projection contains no credential. Lose a hosted reply and settle the original nonce exactly once on both projects.

<a id="task-maintenance"></a>
### Verify expiry and bounded maintenance

[Maintenance fault rehearsal](transitional-work.md#transition-faults)

- **Sources** · [W-004](../phase/0004-expiry-and-maintenance/SPEC.md) · [Maintenance flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/last-used-expiry.md)
- **Depends on** · [Trusted hosted replay](admin-tasks.md#task-admin-prototype-replay) and [scoped inventory](authority-tasks.md#task-authority-prototype-inventory) precede W-004 qualification. Synchronous expiry uses current project/key rows from [lifecycle](#task-lifecycle). The optional direct-only fixture also uses the versioned usage row. [Inventory](#task-admin-inventory) can expose last-used when available. **Owner** · Authority.
- **Deliverable** · Synchronous trusted-time expiry on all live checks. Only the isolated direct-verify compatibility profile can opt into a version-guarded last-used alarm.
- **Acceptance** · Hold the alarm across expiry, revoke another key, restart, then release delayed work. Expired and revoked keys deny throughout, terminal status is unchanged, and the neighbor remains unaffected. Verify hosted alarm delivery separately if the feature is enabled.

<a id="task-prototype-closeout"></a>
### Close out lifecycle, inventory and expiry windows

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#poc-and-prototype).
- **Sequence** · Each W-002–W-004 local or authorized hosted window. **Owners** · Admin, MaPi Owner, Authority, Recovery and Jobs fixture owners for their own records.
- **Depends on** · [Lifecycle](#task-lifecycle), [Admin and inventory](#task-admin-inventory), [maintenance](#task-maintenance), [Recovery vectors](recovery-tasks.md#task-recovery-prototype-journal) and [audit fixture](jobs-tasks.md#task-jobs-prototype-contract). Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Inventory seeded rows, credentials, grants, nonce/barrier, signed vectors, fault controls, relays and scheduled alarms. Resolve attempts by original nonce before withdrawing scoped controls. Verify scoped denial, settled or explicitly held state, closed listeners and alarm fence, and unchanged neighbor. Preserve receipts, tombstones and audit; purge only eligible manifested test state.

<a id="gate-prototype"></a>
### W-002–W-004 prototype gate

- **Sources** · [Prototype milestone](../milestone/01-prototype.md#exit-gate)
- **Depends on** · [Lifecycle](#task-lifecycle), [Admin and inventory](#task-admin-inventory), [maintenance](#task-maintenance), [W-004 evidence](authority-tasks.md#task-authority-prototype-expiry), [policy fixture](authority-tasks.md#task-authority-prototype-policy), [journal](recovery-tasks.md#task-recovery-prototype-journal), [audit fixture](jobs-tasks.md#task-jobs-prototype-contract), and [window closeout](#task-prototype-closeout). **Decision owner** · Talos program owner. **Status** · Reuse reviewed candidate evidence subject to its original scope.
- **Pass** · Scoped lifecycle, inventory, expiry and restart cases have candidate-matched evidence, with unsupported and untested behavior recorded. **Blocks** · W-005 acceptance for a changed or unproven capability.

## MVP

<a id="task-deployment"></a>
### Freeze the private binding graph after local admission

- **Sources** · [W-005-B](../phase/0005-hosted-admission/SPEC.md) · [Environment and release record](../../../../docs/src/talos/stateful-release.md#environments-and-release-record).
- **Sequence** · W-005-B. Apply the exposure and telemetry checks from the first deployed fixture and repeat them on each added Worker. **Owner** · Release operator and binding owners.
- **Depends on** · [Local W-005-A](authority-tasks.md#task-authority-mvp-admission), [Admin facade](admin-tasks.md#task-admin-mvp-facade) and [isolated Recovery deployment](recovery-tasks.md#task-recovery-mvp-slot).
- **Deliverable** · Readback of exact script/version, full commit, Repo/Branch, named callers and entrypoints, environment-specific namespaces, secret references, triggers, and compatible fallback. Record private routes/domains, workers.dev and preview URLs disabled. Bind only the capabilities in the stage SPEC.
- **Acceptance** · Verify an allowed caller and a refused caller for each entrypoint. Prove Dev/Test slot isolation, no public reachability and no serving grant to staging Recovery. Observe a synthetic failure in Issues and a matching redacted script/version row in private Logpush R2. Validate deployment history and namespace pagination before accepting the pin. An unreadable or contradictory inventory holds qualification. [Inventory follow-up #570](https://github.com/aRustyDev/MaPi/issues/570)

<a id="task-admission"></a>
### Integrate the three-Worker private MVP

For a route that claims current Keto policy at dispatch, collect the [policy fence qualification evidence](adr-resolution.md#qualify-policy-fence) at W-005 and W-006. [ADR 0010](../adrs/0010-policy-revision-at-machine-dispatch.md) · [ADR gap register](../../../../docs/reports/talos/adr-gap-register/index.md#finding-policy-revision)

[Binding bridge](transitional-work.md#transition-bindings)

- **Sources** · [W-005](../phase/0005-hosted-admission/SPEC.md) · [Machine flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/machine-admission.md) · [Admin spec](../../../../docs/src/talos/workers/admin.md)
- **Depends on** · [Frozen graph](#task-deployment), [hosted Admin matrix](admin-tasks.md#task-admin-mvp-qualification), the scoped [Keto oracle #205](https://github.com/aRustyDev/MaPi/issues/205), MaPi registry and Owner. This task completes C. The candidate commitment follows it. Confirm [window custodians and verifiers](#task-hosted-cleanup-custodians) before the hosted action. **Owner** · MaPi ingress and Authority, with Admin and Recovery owners.
- **Deliverable** · Exact private Admin, Authority and Recovery deployment composition. Admin and Authority serve the approved MaPi lanes. Recovery is bound to isolated staging drill controls and does not govern live MVP admission.
- **Acceptance** · Pin actual scripts, entrypoints, namespace IDs, fixture scopes and version receipts. Repeat the affected W-002 and W-005 checks on changed bindings. With Oathkeeper disabled, for the selected project-status route, verify credential scope and resource permission, then hold before the final gate and revoke. Fresh and held requests deny with zero protected effects. Expire a key during the last remote check and compare handler starts with a request admitted before closure. Wrong/mixed credentials, foreign project, missing required network evidence, permission outage and Authority outage fail closed. Run the matrix serially against its shared observation stores. For the documented profile account for two allows, twelve ordinary denials, eight fresh denials, two held denials and four receipt-correlated failures. Verify both Admin paths, OAuth exchange/isolation and one deduplicated signed Ping receipt in project A. Account separately for intended rate-budget writes. [W-005-C cases](../phase/0005-hosted-admission/SPEC.md#w-005-c--run-the-integrated-private-hosted-matrix)

<a id="task-staging-recovery"></a>
### Exercise private Recovery in staging

[Staging Recovery transition](transitional-work.md#transition-recovery-jobs)

- **Sources** · [Recovery spec](../../../../docs/src/talos/workers/recovery.md) · [Recovery flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/recovery-handoff.md)
- **Depends on** · [Isolated drill](recovery-tasks.md#task-recovery-mvp-drill) with its synthetic assignment. Coordinate independent fixture scopes with the capacity-preparation owner. Confirm [window custodians and verifiers](#task-hosted-cleanup-custodians) before the hosted action. **Owner** · Recovery.
- **Deliverable** · Private Recovery Worker with an isolated authorized hold/resume and same-operation reconciliation drill. Use the proposed [storage and reply-loss protocol](../../../../docs/src/talos/recovery-protocol.md#settlement-and-reply-loss) for codec and failure-boundary fixtures.
- **Acceptance** · A staging control request holds only its designated scope, reconciles the original operation, rejects stale control and preserves a neighbor. Verify that the MVP serving admission graph uses Authority and MaPi Owner checks. Report separately that independent seal and replacement recovery remain unqualified.

<a id="task-admission-closeout"></a>
### Close out hosted admission and credential-lane fixtures

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#mvp-and-private-hosted-rehearsals).
- **Sequence** · Each W-005 hosted matrix window, including abort. **Owners** · MaPi Owner, Authority and qualification operator, with Keto and sibling credential owners.
- **Depends on** · [Deployment](#task-deployment) and [admission attempt](#task-admission), including partial outcomes. Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Revoke matrix keys/grants and verify sampled denial, durable outcomes and exact version and scope. Withdraw only that window’s evidence routes, relays and controls. Retain shared OAuth prerequisites, Ping signing authority, compatible fallback and original qualification bytes while later windows reference them. Record the named owner and final reference. Verify owner-side effects independently and leave unresolved fixture state held.

<a id="gate-commitment"></a>
### W-005-D candidate commitment

- **Sources** · [W-005-D](../phase/0005-hosted-admission/SPEC.md#w-005-d--authorize-and-verify-the-owner-commitment) · [Stage index](../phase/INDEX.md#all-stages)
- **Depends on** · [Admission](#task-admission), including its exact W-005-B/C deployment and hosted matrix, and [window closeout](#task-admission-closeout). **Decision owner** · Talos qualification owner. **Status** · Open for the selected three-Worker candidate.
- **Pass** · Authenticate the canonical closed/completed #198, original commitment and selected successor OWNER comment ID against the exact protected bytes, current inventory and raw provenance. A new public commitment requires its own publication authority. A prior candidate's commitment remains evidence for that candidate. **Blocks** · Hosted W-006-B and live W-006-C capture. Local preparation can proceed. [Transition](transitional-work.md#transition-load)

<a id="task-load-prep"></a>
### Rehearse the W-006 schedule and protected journal

- **Sources** · [W-006-A/C scope](../phase/0006-capacity-and-redaction/SPEC.md) · [Scheduler #401](https://github.com/aRustyDev/MaPi/issues/401) · [Postflight #433](https://github.com/aRustyDev/MaPi/issues/433).
- **Sequence** · Local W-006-A alongside W-005-B through D. The observer can prepare offline. **Owners** · One load writer and an independent read-only observer.
- **Depends on** · [Local admission W-005-A](authority-tasks.md#task-authority-mvp-admission).
- **Deliverable** · Reproducible two-project profile, UTC window/region, exact build selectors, slot journal, observation queries and failure labels.
- **Acceptance** · Reconcile slots = attempts + misses and attempts = successes + errors after drain. Distinguish scheduler lateness, concurrency cap and postflight failure. Exercise interruption and bounded shutdown of only the fixture-owned loopback child/listener. Preserve the schedule, verify disposable state retirement and sign off the shared capture window before hosted traffic. [Local shutdown #491](https://github.com/aRustyDev/MaPi/issues/491)

<a id="task-telemetry-retention-stage"></a>
### Set custody and retention for the hosted observation window

- **Sources** · [ADR 0017](../adrs/0017-independent-telemetry-and-diagnostic-archive.md#before-approval) · [Telemetry runbook](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation) · [Cleanup inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#mvp-and-private-hosted-rehearsals)
- **Sequence** · Draft during W-006-A and offline W-006-C. Approve the window policy before live W-006-B/C under the existing commitment and run authorization.
- **Owner** · Observability owner and archive custodian propose the policy. Security reviews disclosure, access and hold rules. The approved observation-window owner approves its use. The independent observer supplies readback.
- **Depends on** · [Hosted custodians](#task-hosted-cleanup-custodians), [W-006 preflight inventory](#task-load-prep), and the exact candidate and UTC window before use.
- **Acceptance** · Record allowed fields and readers, retention and expiry for raw captures and provider diagnostics, and the private Stage/Dev R2 archive. Record who applies and releases incident or legal holds. Seven days for the Stage/Dev archive remains a proposal. Inspect representative redacted archive readback and specify the independent readback due at [run closeout](#task-load-closeout). Keep authoritative audit and recovery evidence under their own policies.
- **Existing issue** · [W-006 observation and redaction #199](https://github.com/aRustyDev/MaPi/issues/199)

<a id="task-observability"></a>
### Qualify observability and capacity on the same build

[Load preflight and cleanup](transitional-work.md#transition-load)

- **Sources** · [W-006](../phase/0006-capacity-and-redaction/SPEC.md) · [Authority telemetry](../../../../docs/src/talos/workers/authority.md#observability-and-operational-qualification) · [Admin telemetry](../../../../docs/src/talos/workers/admin.md#observability-and-operational-qualification) · [Recovery telemetry](../../../../docs/src/talos/workers/recovery.md#observability-and-operational-qualification)
- **Depends on** · [W-006-A preflight](#task-load-prep), [W-005-D commitment](#gate-commitment) and approved writer/observer window for hosted load and live observation. W-006-A and offline W-006-C preparation can run earlier. Approve [Stage telemetry retention](#task-telemetry-retention-stage) before live W-006-B/C. **Owner** · Talos performance owner and independent observer.
- **Deliverable** · Per-Worker logs, traces, metrics, Issues and Logpush archive, role-specific alerts with owner, diagnostic query, action, staging fire and clear evidence, redaction and trace-independent durable audit evidence, exact-candidate load report and cleanup record.
- **Acceptance** · Match offline queries to the authorized run. Verify the sanitized strict outcome, or record the failure and still perform postflight/cleanup. Run the approved 10,000-key two-project 70/30 profile at 100 arrivals/s for 30 minutes and account for all 180,000 slots. Record p95/p99, CPU, memory, bundle, errors, startup, cost, freshness and rejected effects. Require achieved 100/s on the approved full profile. Attribute invocation metrics by serving version and periodic SQL, memory and cost by namespace and UTC window. Repeat held-revoke and fresh denial in both projects under load. Count zero rejected starts and effects. Compare warm regional p95 ≤150 ms, ≥25% memory headroom, proposed 55 MiB uncompressed target and zero false allows or rejected effects. A reduced cohort requires its own measured limits and owner acceptance. Exercise the independent TEL-1 heartbeat and TEL-2 archive checks for each deployed Worker. Verify that healthy idle time produces zero failure events, that missing probe evidence pages its owner, and that restore clears the alert. [Telemetry contract](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation)

<a id="task-load-closeout"></a>
### Account for W-006 fixtures on success, failure or interruption

- **Sources** · [W-006-B/C](../phase/0006-capacity-and-redaction/SPEC.md) · [Journal recovery #558](https://github.com/aRustyDev/MaPi/issues/558) · [Slot cleanup](../../../../docs/src/talos/stateful-release.md#stage-test-and-dev-cleanup).
- **Sequence** · After each W-006-A local preflight that touched fixtures or W-006-B/C hosted attempt, before reuse or W-006-D acceptance. **Owners** · Load writer and independent observer.
- **Depends on** · [Local preflight](#task-load-prep) or [load and observation attempt](#task-observability), including failed or partial outcomes. Use the [window manifest](transitional-work.md#window-manifest-and-closeout).
- **Deliverable** · Signed-off fixture inventory, strict result or recorded failure phase, protected original journal and post-drain identity and archive checks.
- **Acceptance** · On a torn final record, authenticate and retain the original, recover the valid prefix and retire its keys/grants under original IDs. Keep the suffix unresolved until independently reconciled. Record held-probe retirement in both projects. Stop owned relays and revert temporary sampling, verify absent grants/listeners and an unaffected neighbor. Missing evidence blocks fixture reuse and a passing disposition. Record an owner and next review for retained resources. Restore approved sampling and alert routing, then check current heartbeat and archive delivery independently. Reconcile any shared matrix/Ping dependency with the originating owner before retiring it. Use the [window retention decision](#task-telemetry-retention-stage) to verify retained evidence remains readable after temporary observer grants are withdrawn and that old access denies.

<a id="task-mvp-drill-closeout"></a>
### Close out staging Recovery and optional Jobs drills

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#mvp-and-private-hosted-rehearsals).
- **Sequence** · Each isolated drill that ran, alongside W-005/W-006 work. **Owners** · Recovery, Authority and Jobs fixture operators.
- **Depends on** · [Staging Recovery](#task-staging-recovery) and the [isolated Jobs fixture](jobs-tasks.md#task-jobs-mvp-fixture) if used. Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Account for run IDs, holds, Workflow steps, pins, keys, objects and optional broker/sink items. Disable fixture grant/selection after the final read, verify settlement, stale grant denial and unchanged neighbor. Keep ambiguous run or message evidence under its original ID; record retained staging resources with owner and review date.

<a id="gate-mvp"></a>
### W-005/W-006 MVP gate

- **Sources** · [MVP milestone](../milestone/02-mvp.md#exit-gate) · [W-006 decision](../phase/0006-capacity-and-redaction/SPEC.md#w-006-d--decide-the-capacity-and-mvp-gate)
- **Depends on** · [Admission](#task-admission), [Recovery staging](#task-staging-recovery), [Authority observations](authority-tasks.md#task-authority-mvp-observe), [load/observer outcomes](#task-observability), [same-pin durable audit](jobs-tasks.md#task-jobs-mvp-audit), [Recovery alert proof](recovery-tasks.md#task-recovery-mvp-telemetry), [run closeout](#task-load-closeout), and [window closeout](#task-mvp-drill-closeout). **Decision owner** · Talos program owner and capacity reviewer. **Status** · Open for the three-Worker composition.
- **Pass** · Exact candidate satisfies functional, isolation, cleanup, observability and workload bounds, or the owner accepts a separately measured cohort. **Blocks** · Production qualification and a full-profile MVP claim. The earlier compact run missed targets and is evidence of a failure, not a substitute for the selected build.

## Production

<a id="task-custody"></a>
### Establish project key custody and recovery contracts

[Key epoch retirement](transitional-work.md#transition-release)

- **Sources** · [Authority key binding](../../../../docs/src/talos/workers/authority.md#expected-dependencies) · [F11 custody and bootstrap](../../../../docs/src/talos/recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) · [Acknowledgment matrix](../../../../docs/src/talos/recovery-protocol.md#acknowledgments-and-retention)
- **Depends on** · [MVP gate](#gate-mvp) for formal W-007-A, [lifecycle](#task-lifecycle) for records and [custody policy](recovery-tasks.md#task-recovery-production-policy) for acknowledgment and retention decisions. Establish custody and signed assignment before testing F09. End-to-end F11 qualification also uses the independent seal. **Owners** · MaPi project operator for signed Registry assignment, Security for key material and manifest, Recovery for control and seal, Authority for local commit.
- **Deliverable** · Cohort-scoped binding manifest and custody approvals, held-genesis bootstrap, epoch change receipts and retained-version inventory. Qualify canonical delta/manifest readers and recovery keys with the Recovery owner.
- **Acceptance** · Refuse premature retirement while a live credential, cursor, pending intent, supported checkpoint or rollback target needs a version. Reconcile an ambiguous epoch change by operation ID. Verify the oldest supported checkpoint with retained references. Prove independent custody and inaccessible-key hold. Select the proposed 30-day restore age and 45-day evidence floor only after owner approval and coverage checks.

<a id="task-recovery"></a>
### Prove independent seal and replacement

For primary loss with an in-flight reservation, use the [unsealed reservation qualification task](adr-resolution.md#qualify-unsealed-reservation) to document the fault scope and independently verify cancellation, recovery or hold. [ADR 0011](../adrs/0011-unsealed-reservation-after-primary-loss.md) · [ADR gap register](../../../../docs/reports/talos/adr-gap-register/index.md#finding-unsealed-reservation)

[Recovery drill transition](transitional-work.md#transition-recovery-jobs)

- **Sources** · [W-007](../phase/0007-replacement-primary-recovery/SPEC.md) · [Seal flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/commit-and-reconcile.md) · [Recovery spec](../../../../docs/src/talos/workers/recovery.md)
- **Depends on** · [MVP gate](#gate-mvp), the signed assignment and pre-provisioned custody inputs of [F11](#task-custody), and [Recovery staging](#task-staging-recovery) and the [integrated restore evidence](recovery-tasks.md#task-recovery-production-restore). The W-007 drill proves the remaining sealed epoch behavior together with F09. Confirm [window custodians and verifiers](#task-hosted-cleanup-custodians) before the hosted action. **Owner** · Recovery and Authority.
- **Deliverable** · Independently scoped Control DO, encrypted immutable R2 redo and head, reserve/apply/seal/activate contract, snapshot/restore Workflows and primary-loss drill report.
- **Acceptance** · Inject failures before/after local commit, immutable append, conditional head update and activation. Resolve the same ID from exact evidence or retain the hold. Retry an interrupted indexed snapshot part and reject a conflicting digest. Prove a sealed cancellation still prevents delayed execution after restore. Restore a post-backup acknowledged revoke and narrower rotation, compare independent receipts, prove old keys deny, retained scope permits only its policy and the neighbor remains isolated. Missing/corrupt redo, expired evidence, inaccessible epoch, stale writer or unverified backup keeps scope held. Prove zero lost acknowledged access-affecting mutations and verified reopen within 60 minutes for the approved fault model.

<a id="task-audit-jobs"></a>
### Qualify Jobs and audit export

For the export-enabled cohort, gather the [outage and storage reserve evidence](adr-resolution.md#qualify-export-outage) before the W-008 disposition. [ADR 0012](../adrs/0012-audit-export-backlog-and-authority-capacity.md) · [ADR gap register](../../../../docs/reports/talos/adr-gap-register/index.md#finding-export-backlog)

[Queue qualification transition](transitional-work.md#transition-recovery-jobs)

- **Sources** · [Jobs spec](../../../../docs/src/talos/workers/jobs.md) · [Audit event contract](../../../../docs/src/talos/workers/authority.md#audit-event-v1) · [Audit flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/audit-export.md)
- **Depends on** · [Activated Authority outbox](authority-tasks.md#task-authority-production-outbox), [consumer and reconciliation](jobs-tasks.md#task-jobs-production-reconcile) and [Jobs alert qualification](jobs-tasks.md#task-jobs-production-telemetry) for export acceptance. Schema design and isolated tests can start earlier. Confirm [window custodians and verifiers](#task-hosted-cleanup-custodians) before the hosted action. **Owners** · Authority writes the outbox, Jobs writes audit R2, and the independent audit operator confirms sink bytes or requests replay.
- **Deliverable** · Transactional outbox, `AuditEventV1`, source Queue, DLQ, private Jobs consumer and scoped audit R2 projection.
- **Acceptance** · A committed outbox remains withheld until activation. Retry a lost send with the same ID. Verify conditional sink create and matching duplicate before acknowledgment, plus mixed-batch settlement, sink outage, digest mismatch and retry exhaustion. Expire a broker message before sink creation, compare the retained outbox to R2 and replay the original event. Permit pruning only after signed sink confirmation and retention clearance. Verify queue/consumer release handoff and archive/alert tests. Queue and DLQ retention respect actual platform limits.

<a id="task-recovery-closeout"></a>
### Close out primary-loss drill resources

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#production-rollout-and-reversal).
- **Sequence** · Each W-007 isolated drill, including a failed restore. **Owners** · Recovery, Authority and Security owners with independent witness.
- **Depends on** · [Custody](#task-custody) and [recovery attempt](#task-recovery). Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Fence the old writer, reconcile original reservations and sleeping steps, compare Control and R2 head, and verify exact target and retained proof. Revoke drill-only target grants after last read. Record a separate disposition for disposable primary, incomplete objects, key refs and pinned checkpoint. Unproven coverage keeps the scope held and all dependent evidence available.

<a id="gate-recovery"></a>
### W-007 recovery gate

- **Sources** · [Production milestone](../milestone/03-production.md#exit-gate) · [W-007 specification](../phase/0007-replacement-primary-recovery/SPEC.md)
- **Depends on** · [MVP gate](#gate-mvp), [custody](#task-custody), [recovery](#task-recovery), [integrated restore drill](recovery-tasks.md#task-recovery-production-restore), [retention proof](recovery-tasks.md#task-recovery-production-retention), and [window closeout](#task-recovery-closeout). **Decision owner** · Recovery owner and independent reviewer. **Status** · Open.
- **Pass** · Authenticated independent receipts, ordered state and key custody prove the supported primary-loss RPO/RTO and all negative cases. **Blocks** · Production reopening and release.

<a id="task-release"></a>
### Rehearse four-Worker handoff and reversal

Record freeze or drain evidence for every writer in the movement unit when moving Control itself. [ADR gap register](../../../../docs/reports/talos/adr-gap-register/index.md#finding-control-movement)

[Release overlap](transitional-work.md#transition-release)

- **Sources** · [W-008](../phase/0008-handoff-and-release/SPEC.md) · [Authority release](../../../../docs/src/talos/workers/authority.md#stateful-release-and-rollback) · [Jobs release](../../../../docs/src/talos/workers/jobs.md#stateful-release-and-rollback) · [Recovery release](../../../../docs/src/talos/workers/recovery.md#stateful-release-and-rollback)
- **Depends on** · [Recovery gate](#gate-recovery), [Jobs qualification](#task-audit-jobs), [Authority movement rehearsal](authority-tasks.md#task-authority-production-release) and [Admin mixed-version proof](admin-tasks.md#task-admin-production-handoff). Confirm [window custodians and verifiers](#task-hosted-cleanup-custodians) before the hosted action. **Owner** · Release operator with Authority, Jobs and Recovery owners.
- **Deliverable** · Exact four-Worker release manifest, staged namespace transfer and rollback rehearsal, on-call/alerts and artifact retirement record.
- **Acceptance** · Distinguish per-project relocation from class transfer. Fence every writer in the movement unit and test the independent MaPi hold while Control itself moves. Drain or reconcile original operations and sleeping Workflows, account for alarms, queue and DLQ, and prove one writer at each transition. Read back namespace ownership and schema, reject retired bindings, preserve acknowledged lifecycle/receipts and keys, and verify redacted archive records. Run the predecessor against the oldest eligible RPCs, events, receipts, checkpoint and redo, then prove a revoke acknowledged after cutover still denies after reversal. Repeat the affected W-006 profile on the production graph with the live Recovery gate. Compare achieved throughput, warm regional latency, headroom, denial and write-fence blackout to the approved cohort bounds. [Mixed-version contract](../../../../docs/src/talos/service-contracts.md#mixed-version-deployment) If continuity is uncertain retain the hold. Hold an admitted mutation and a queued credential check across reversal. The mutation resolves once, and the queued request requires fresh admission. Verify the neighbor and authorized metadata/history after reopening. Run F01–F14 on the selected four-Worker composition, scan credentials across logs, traces, Issues, broker, Workflow history and permitted artifacts, and rerun role alerts with the live Control and Jobs dependencies. Record each alert owner, saved query, action and staging fire/clear evidence. Flagship at MaPi ingress pins the chosen same-environment graph across retries. On evaluation failure exercise the approved compatible fallback or unavailable, including under hold. [Release gates](../../../../docs/src/talos/stateful-release.md#qualification-gates)

<a id="task-release-closeout"></a>
### Close out Jobs rehearsal, handoff and reversal

- **Sources** · [Window manifest and closeout](transitional-work.md#window-manifest-and-closeout) · [Artifact inventory](../../../../docs/reports/talos/cleanup-awareness-review.md#production-rollout-and-reversal).
- **Sequence** · Each W-008 rehearsal or authorized cutover/reversal, before its disposition. **Owners** · Release operator, state owners and independent audit/release reviewers.
- **Depends on** · [Jobs rehearsal](#task-audit-jobs) and [release attempt](#task-release). Run closeout for any resource the creating task attempted to allocate or change.
- **Deliverable** · Protected per-resource closeout record with independent readback and a redacted handoff.
- **Acceptance** · Record serving version and one writer or an independent hold, account for all pending alarms, Workflows, queues and DLQ, and verify signed sink confirmation before eligible outbox pruning. Close run-specific access and verify the predecessor or target route is in its recorded role. Record retained bindings, epochs and readers with owners, dependency and next review. Defer physical removal through rollback, restore, audit and legal holds.

<a id="task-telemetry-retention-production"></a>
### Approve and verify production diagnostic retention

- **Sources** · [ADR 0017](../adrs/0017-independent-telemetry-and-diagnostic-archive.md#before-approval) · [Telemetry runbook](../../../../docs/src/talos/stateful-release.md#telemetry-and-alert-evaluation)
- **Sequence** · Review policy and exercise lifecycle in the W-008 rehearsal. Record the approval before Production archive enablement or W-008-B GO.
- **Owner** · Observability owner and archive custodian own the proposal and evidence. Security and cost owners review. The release owner records the named Production policy approver, currently open. An independent observer verifies effective settings and retained proof.
- **Depends on** · [Stage retention policy and evidence access](#task-telemetry-retention-stage), [W-006 evidence](#gate-mvp), and [exact release rehearsal](#task-release) for final approval. Drafting can proceed in parallel.
- **Acceptance** · Approve expiry and access for raw captures, provider telemetry, and redacted Logpush objects by environment. Record actual expiry rules, hold exceptions, custodian and verifier, and measure volume, lag, coverage and cost. Thirty days for the Production archive remains a proposal. Verify the release allowlists and destination permissions. In an isolated prefix, demonstrate expiry of eligible diagnostics and continued authorized readback of held evidence after a temporary reader grant expires. Document an approved disposition for provider settings the team cannot control. Keep authoritative audit and recovery evidence outside diagnostic expiry.
- **Existing issues** · [W-006 observation #199](https://github.com/aRustyDev/MaPi/issues/199) · [W-008 production qualification #201](https://github.com/aRustyDev/MaPi/issues/201)

<a id="gate-production"></a>
### W-008 production disposition

- **Sources** · [W-008 release decision](../phase/0008-handoff-and-release/SPEC.md#w-008-b--record-the-talos-release-go-or-hold) · [Production milestone](../milestone/03-production.md#exit-gate)
- **Depends on** · [Recovery gate](#gate-recovery), [Jobs](#task-audit-jobs), [handoff](#task-release), and [window closeout](#task-release-closeout). Require [approved Production diagnostic retention and readback](#task-telemetry-retention-production). **Decision owner** · Named Talos owner with MaPi release owner. **Status** · Open.
- **Pass** · Each gate points to the exact artifact and scoped evidence, rollback owner and operating cohort. Record [#373](admin-tasks.md#task-admin-production-reconcile) if the cohort requires unattended operation, or name its manual reconciliation owner. Attach cleanup evidence or a retained-resource owner, reason and expiry. [Release issue #201](https://github.com/aRustyDev/MaPi/issues/201) **Blocks** · Four-Worker production release and the combined MaPi release decision.

## Temporary capabilities and retirement

The [transition register](transitional-work.md) gives each checkpoint its entry condition, owners and retirement proof.

| Temporary item | Owner and purpose | Retirement evidence |
| --- | --- | --- |
| PoC synthetic tokens, test routes and disposable objects | Experiment owner validates native/Worker parity. | Preserve redacted results, verify no shared bindings, destroy only run-owned fixtures and credentials. |
| Combined staging compatibility routes and fixture evidence entrypoints | Authority and qualification owners preserve existing test contracts. | Complete named Admin and machine contract parity, revoke fixture grants, reconcile pending intent and verify no retained caller before retiring. |
| MVP staging-only Recovery control | Recovery provides isolated drills. Authority retains its durable local audit as a continuing capability. | Verify live independent gate and seal on the production candidate, preserve audit and recovery history, and prove stale drill capabilities cannot act on production. |
| Predecessor scripts, keys, Queue consumers and Workflow instances | Release, key and service owners preserve rollback and settlement. | Drain or reconcile exact IDs, prove the new version reads all supported state and delayed deliveries, meet retention/restore and rollback windows, and check every shared reference before retirement. |

The existing [W-006 evidence handoff](../refs/mvp-evidence.md) governs cleanup and candidate reuse. Fixture operations and deployment approvals remain under the existing runbooks.

<!-- OBS-v1 -->
## Worker observability acceptance

For each applicable task, add the matching role check after working behavior and before refinement. Include independent evidence of success, fault, recovery, signal safety and cleanup. A failed observation holds the affected path. See [Talos OBS-v1](../observability.md#task-observe).
