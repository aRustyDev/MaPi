# Worker implementation tasks by stage

Each delivery and retirement task derives from the linked Worker stage SPEC. Shared tasks identify execution and release joins, and retain their own prerequisites and acceptance rules. A Worker task can be prepared in parallel, but acceptance consumes the matching shared evidence. Record actual owners, candidate identity, environment and verdict in the stage packet. All deployed Workers enable observability. [Shared tasks](implementation-tasks.md) · [Retirement register](transitional-work.md)

For every newly deployed role, check the environment's commit-named script against `REPO`, `BRANCH`, full `COMMIT`, effective routes and bindings. At first hosted use, exercise an allowed operation and a denied one. Find the expected version and redacted outcomes in Logs, Traces and the private Logpush R2 archive, check Issues is enabled and verify credential/PII sentinels are absent. Repeat for each new script before switching traffic or consumers. [Release contract](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract) · [Telemetry acceptance](implementation-tasks.md#task-production-operations)


## PoC

<a id="task-poc-edge-delivery"></a>
### Edge · PoC delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#poc) · [poc-flow](implementation-tasks.md#task-poc-flow)
- **Sequence and dependencies** · The [pinned issuer runtime](implementation-tasks.md#task-poc-runtime), [Control’s seeded clients](#task-poc-control-delivery) and [Session fixture](#task-poc-session-delivery) supply the inputs for the two-origin route test. The issuer SQLite DO owns OAuth state.
- **Owner** · Edge role owner and the shared task owners.
- **Deliverable** · Local route fixture and synthetic RP call the pinned issuer using a fixed origin and a second issuer as the isolation control.
- **Acceptance** · Complete the S256 journey and reject a wrong issuer or redirect without releasing credentials. Record the fixture and candidate fingerprints.

<a id="task-poc-edge-retire"></a>
### Edge · PoC retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#poc) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-poc-edge-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Edge role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · Build owners exclude fixture routes, reset hooks and synthetic origins from the retained package. Preserve the local regression harness. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-poc-session-delivery"></a>
### Session · PoC delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#poc) · [poc-flow](implementation-tasks.md#task-poc-flow)
- **Sequence and dependencies** · Disposable issuer and SQLite state with active, inactive, unavailable and wrong-project fixture tuples.
- **Owner** · Session role owner and the shared task owners.
- **Deliverable** · A local authority fixture supplies synthetic identity and session results to the issuer experiment.
- **Acceptance** · The fixture distinguishes all four outcomes and does not release a credential for an ineligible tuple. Preserve candidate-specific evidence.

<a id="task-poc-session-retire"></a>
### Session · PoC retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#poc) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-poc-session-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Session role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · Build and test owners exclude fake bindings, seeded identities and fault controls from the retained release while keeping the local harness. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-poc-issuer-delivery"></a>
### Issuer · PoC delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#poc) · [poc-runtime](implementation-tasks.md#task-poc-runtime) · [poc-flow](implementation-tasks.md#task-poc-flow) · [poc-settle](implementation-tasks.md#task-poc-settle) · [poc-record](implementation-tasks.md#task-poc-record)
- **Sequence and dependencies** · Pinned source and patches, workerd, local authority and test-only Admin fixture. The issuer DO owns grants and keys.
- **Owner** · Issuer role owner and the shared task owners.
- **Deliverable** · The local experiment runs pinned Hydra/Wasm with one disposable SQLite DO per issuer and synthetic session authority. It exercises S256, opaque access and refresh, ID-token signing and scoped revocation.
- **Acceptance** · H00 records the adoption decision and exact artifacts. Demonstrate atomic rollback, replay handling, independent grant and issuer isolation, and persisted restart.

<a id="task-poc-issuer-retire"></a>
### Issuer · PoC retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#poc) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-poc-issuer-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Issuer role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The build owner excludes synthetic keys, Admin fixtures, seed state and fault controls from the retained pair. Keep the reproducible test harness. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-poc-jobs-delivery"></a>
### Jobs · PoC delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#poc) · [poc-settle](implementation-tasks.md#task-poc-settle)
- **Sequence and dependencies** · Use the target and neighboring grants from the [synthetic OAuth flow](implementation-tasks.md#task-poc-flow), then interrupt cleanup after its first durable batch.
- **Owner** · Jobs role owner and the shared task owners.
- **Deliverable** · The Issuer harness exercises bounded cleanup against disposable grants. A separate Jobs Worker is not required for this stage.
- **Acceptance** · An interrupted cleanup can be repeated and the unrelated grant remains usable. Record the candidate and fixture evidence.

<a id="task-poc-jobs-retire"></a>
### Jobs · PoC retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#poc) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-poc-jobs-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Jobs role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The test owner disposes of synthetic job state after capturing the results and retains the regression fixture. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-poc-control-delivery"></a>
### Control · PoC delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#poc) · [poc-flow](implementation-tasks.md#task-poc-flow)
- **Sequence and dependencies** · Start from the [disposable issuer runtime](implementation-tasks.md#task-poc-runtime). Seed clients and two issuer scopes before the Edge flow runs.
- **Owner** · Control role owner and the shared task owners.
- **Deliverable** · Disposable local scripts seed projects and clients through the fixture path. No standalone Control Worker is required.
- **Acceptance** · Setup can be reproduced and distinct issuer and client scopes remain isolated. Preserve nonsecret evidence.

<a id="task-poc-control-retire"></a>
### Control · PoC retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#poc) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-poc-control-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Control role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The fixture owner removes test credentials, seed state and fixture privileges from the retained pair. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

## Prototype

<a id="task-prototype-edge-delivery"></a>
### Edge · Prototype delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#prototype) · [prototype-browser](implementation-tasks.md#task-prototype-browser) · [prototype-stage](implementation-tasks.md#task-prototype-stage) · [prototype-hosted](implementation-tasks.md#task-prototype-hosted)
- **Sequence and dependencies** · Real Nextgen and project registry, private issuer binding, approved route allowlist and immutable SDK asset. H08 joins matching app and issuer bytes.
- **Owner** · Edge role owner and the shared task owners.
- **Deliverable** · The public MaPi app performs the Edge role and calls the private Issuer. Session code in the app resolves the registered origin and owner. The app serves the pinned login asset.
- **Acceptance** · H08 proves browser login and consent on the retained pair. H12–H14 verify Stage origins, binding identity, asset digest, negative routing and observability. For the held H13 refresh, correlate app ingress with the private Issuer call on the accepted H12 versions. [H13 control](implementation-tasks.md#task-h13-control)

<a id="task-prototype-edge-retire"></a>
### Edge · Prototype retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#prototype) · [Shared retirement task](implementation-tasks.md#task-retire-bootstrap) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-prototype-edge-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Edge role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The Stage operator retires bootstrap routes, temporary probe access and unused synthetic callbacks after verified activation and reconciliation of uncertain outcomes. Retain compatible assets while supported pages can use them. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-prototype-session-delivery"></a>
### Session · Prototype delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#prototype) · [prototype-session](implementation-tasks.md#task-prototype-session) · [prototype-browser](implementation-tasks.md#task-prototype-browser) · [prototype-revoke](implementation-tasks.md#task-prototype-revoke) · [0012 browser logout completion](implementation-tasks.md#gate-adr-0012) · [0016 private caller compatibility](implementation-tasks.md#gate-adr-0016)
- **Sequence and dependencies** · Real Nextgen, project registry, issuer challenge and close operations, and current owner generation. Issuer closes its fence before session deletion.
- **Owner** · Session role owner and the shared task owners.
- **Deliverable** · Nextgen in the public MaPi app owns project registry, browser and session state. Private calls provide the B04 and B05 equivalents, with B06-equivalent owner access.
- **Acceptance** · H03/H04/H08 prove real login and consent, correct scope, stale generation and unavailable authority. Exercise lost close and deletion replies, CSRF denial and a neighboring session. For the H13 control distinguish active, inactive, unavailable and transport failure at the initial and final authority calls. [Hosted attribution](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7503527819)

<a id="task-prototype-session-retire"></a>
### Session · Prototype retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#prototype) · [Shared retirement task](implementation-tasks.md#task-settle-synthetic-grant) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · Exercise fault proxies locally and exclude their bindings from the retained H08 pair. Retire staged access after the grant and the Nextgen session are separately reconciled. [Fixture exclusion](implementation-tasks.md#task-retire-poc-fixtures) · [Window closeout](transitional-work.md#h13-window)
- **Owner** · Session role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The test and Stage owners retire fault proxies, barriers and bootstrap access after reconciliation. Dispose of synthetic sessions through the reviewed scoped procedure. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-prototype-issuer-delivery"></a>
### Issuer · Prototype delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#prototype) · [prototype-package](implementation-tasks.md#task-prototype-package) · [prototype-fence](implementation-tasks.md#task-prototype-fence) · [prototype-revoke](implementation-tasks.md#task-prototype-revoke) · [prototype-settle](implementation-tasks.md#task-prototype-settle) · [prototype-schema](implementation-tasks.md#task-prototype-schema) · [0007 namespace admission](implementation-tasks.md#gate-adr-0007) · [0013 exact evidence](implementation-tasks.md#gate-adr-0013)
- **Sequence and dependencies** · H01/H02 package, H03/H04 authority and browser integration, H05 transaction evidence, and current issuer generation. Close commits before session deletion.
- **Owner** · Issuer role owner and the shared task owners.
- **Deliverable** · The private Issuer uses real Nextgen authority and owns clients, grants, receipts, release fences and bounded alarm cleanup in its SQLite DO.
- **Acceptance** · H05–H08 prove atomic receipt linkage, both refresh replay orderings, unknown-attempt settlement and restart-safe cleanup. H09–H14 add schema, prior-release disposition and hosted proof on matching bytes within the 55 MiB budget. H13 requires a healthy rotation joined to its release receipt before the eight-request race can be reconsidered. Bind both ordered cases to their wire and durable outcomes. [H13 control](implementation-tasks.md#task-h13-control)

<a id="task-prototype-issuer-retire"></a>
### Issuer · Prototype retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#prototype) · [Shared retirement task](implementation-tasks.md#task-retire-bootstrap) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · After H05–H07 capture fault receipts, exclude test bindings and barriers before accepting the retained H08 pair. At H12 disposition only obsolete bootstrap privileges. Hold the authenticated predecessor through the selected upgrade and rollback window. [Package exclusion](implementation-tasks.md#task-retire-poc-fixtures) · [Upgrade and drain rehearsal](transitional-work.md#writer-drain-fixture)
- **Owner** · Issuer role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The issuer and release owners remove faulting bindings and barriers from the serving build. Retain migration evidence and a compatible predecessor for its approved rollback window. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-prototype-jobs-delivery"></a>
### Jobs · Prototype delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#prototype) · [prototype-revoke](implementation-tasks.md#task-prototype-revoke) · [prototype-settle](implementation-tasks.md#task-prototype-settle)
- **Sequence and dependencies** · Issuer fence and durable job state, owner-local transaction and restart-safe alarms. No Queue consumer is needed for this stage.
- **Owner** · Jobs role owner and the shared task owners.
- **Deliverable** · The Issuer DO commits closure and cleanup work together, persists its cursor and resumes through alarms.
- **Acceptance** · H06/H07/H08 prove restart rediscovers committed work, makes bounded progress and preserves immediate denial and neighboring grants. Capture the original cursor before restart and its terminal state after retry. Scope the ≥101-grant hosted case to H13. [Hosted matrix](implementation-tasks.md#task-prototype-hosted)

<a id="task-prototype-jobs-retire"></a>
### Jobs · Prototype retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#prototype) · [Shared retirement task](implementation-tasks.md#task-retire-poc-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · Use H06/H07 instrumented results to identify test controls, then inspect the H02 retained package before H08. Repeat restart and rediscovery on the fixture-free pair. [Fixture exclusion](implementation-tasks.md#task-retire-poc-fixtures)
- **Owner** · Jobs role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The build owner excludes crash, alarm and cursor fault controls from the retained pair. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-prototype-control-delivery"></a>
### Control · Prototype delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#prototype) · [prototype-pair](implementation-tasks.md#task-prototype-pair) · [prototype-hosted](implementation-tasks.md#task-prototype-hosted)
- **Sequence and dependencies** · Private issuer and Nextgen entrypoints, stable operation identity, current owner generation and protected credential delivery.
- **Owner** · Control role owner and the shared task owners.
- **Deliverable** · Scoped operator procedures provision synthetic projects and clients through the current state owners.
- **Acceptance** · H08 verifies scoped provisioning and reconciliation of the original intent after a lost response. H12–H14 account for Stage access and interrupted synthetic journeys. For H13, verify custody of the existing client and callback, zero registrations, reconciliation of each grant and a separate Nextgen inactivity/absence receipt. [Window cleanup](transitional-work.md#h13-window)

<a id="task-prototype-control-retire"></a>
### Control · Prototype retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#prototype) · [Shared retirement task](implementation-tasks.md#task-settle-synthetic-grant) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · Reconcile each intent at its owner when its window closes. Retain the one approved persistent synthetic client in custody for the next authorized use. Withdraw window-specific grants and access on closeout. [H13 disposition](transitional-work.md#h13-window)
- **Owner** · Control role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The Stage custodian expires one-off operator privileges when operations are reconciled and records residual state and custody. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

## MVP

<a id="task-mvp-edge-delivery"></a>
### Edge · MVP delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#mvp) · [mvp-profile](implementation-tasks.md#task-mvp-profile) · [mvp-userinfo](implementation-tasks.md#task-mvp-userinfo) · [mvp-stage](implementation-tasks.md#task-mvp-stage) · [mvp-rps](implementation-tasks.md#task-mvp-rps) · [0015 on-call qualification](implementation-tasks.md#gate-adr-0015)
- **Sequence and dependencies** · Matching H08, approved H15 and the [local dispatch disposition](../adrs/README.md#gate-h16-enrollment) precede H16. H17 and H18 require the verified signed pair and H14. The accepted scope is GET-only authorization and UserInfo, confidential Basic and mandatory S256. Public JWKS, including its alias, is no-store. The RP receives signing-purpose trust independently. See the [H16 entry checklist](../adrs/README.md#h16-entry-checklist).
- **Owner** · Edge role owner and the shared task owners.
- **Deliverable** · The public MaPi app exposes the approved signed profile and delegates live UserInfo and protocol responses to Issuer.
- **Acceptance** · Edge and Issuer supply the [native wire verdicts](implementation-tasks.md#task-rc1-native-wire) and [cold metadata receipts](implementation-tasks.md#task-rc1-cold-metadata). H16 checks the frozen routes, aliases, discovery, no-store and UserInfo responses. H17 runs the complete Config OP discovery plan on each issuer and verifies all four independent JS/Go × origin journeys against the same deployed pair. Basic OP remains outside this claim. H18 scores the same pair.

<a id="task-mvp-edge-retire"></a>
### Edge · MVP retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#mvp) · [Shared retirement task](implementation-tasks.md#task-retire-signed-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-mvp-edge-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Edge role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The RP and Stage owners retire suite clients, synthetic callbacks and temporary access after scoring and any required repeat run. Retain an opaque candidate only for a documented compatible use. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-mvp-session-delivery"></a>
### Session · MVP delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#mvp) · [mvp-live](implementation-tasks.md#task-mvp-live) · [mvp-rotation](implementation-tasks.md#task-mvp-rotation) · [mvp-rps](implementation-tasks.md#task-mvp-rps) · [0012 logout retry scope](implementation-tasks.md#gate-adr-0012) · [0018 enrollment policy](implementation-tasks.md#gate-adr-0018)
- **Sequence and dependencies** · H15 profile and matching H08 precede H16. The signed Issuer must use the current scoped session tuple and a final local fence for token release and UserInfo. A Nextgen live-read outage leaves authenticated issuer-local revocation available when route resolution and Issuer storage remain healthy. Managed logout still confirms the applicable grant closures before deleting its session.
- **Owner** · Session role owner and the shared task owners.
- **Deliverable** · The MaPi app supplies current Nextgen status for signed token release and live UserInfo. Nextgen remains the owner of browser mutations and sessions.
- **Acceptance** · H16 and H17 exercise inactive, stale and unavailable authority, close-before-release and managed logout across the approved origins. With Nextgen live verification unavailable and routing healthy, confirm recognized local revoke still closes the grant. With required close authority unavailable, expect credential-free 503. Claim repeatable cookie clearing only after CLOSE-1 proves completion recovery.

<a id="task-mvp-session-retire"></a>
### Session · MVP retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#mvp) · [Shared retirement task](implementation-tasks.md#task-retire-signed-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-mvp-session-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Session role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The Stage owner retires test sessions and diagnostics after scoring and follow-up. Keep authenticated completion proof and lookup keys for their supported retry horizon. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-mvp-issuer-delivery"></a>
### Issuer · MVP delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#mvp) · [mvp-profile](implementation-tasks.md#task-mvp-profile) · [mvp-issue](implementation-tasks.md#task-mvp-issue) · [mvp-live](implementation-tasks.md#task-mvp-live) · [mvp-rotation](implementation-tasks.md#task-mvp-rotation) · [mvp-signed-package](implementation-tasks.md#task-mvp-signed-package)
- **Sequence and dependencies** · H08 matching inputs, approved H15 and the [local dispatch disposition](../adrs/README.md#gate-h16-enrollment) precede H16. Signer and JWKS policy, scoped client configuration and B05-equivalent Session authority must agree. The MVP acknowledges a recognized owned revoke after its durable local close. It has no journal dependency. Under uncertain close authority, return token-free 503. With healthy complete lookup, repeats and unknown/foreign credentials yield empty 200 and leave adjacent grants intact.
- **Owner** · Issuer role owner and the shared task owners.
- **Deliverable** · A separate signed candidate implements the approved H15 profile, including resource audience and live UserInfo. Issuer checks the released receipt, grant, Nextgen status and final local fence.
- **Acceptance** · Run the [seven H16 re-enrollment cases](implementation-tasks.md#h16-reenrollment-cases) against the [retired enrollment generation](../adrs/README.md#gate-client-reenrollment) and verify fresh consent binds a new grant. H16 proves signed issuance, read-only validation, expiry and key overlap using trusted issuer/kid/purpose/thumbprint inventory. On raced refresh, prove one settled mutation, zero releases if closure wins, one release if the decision wins, and a lost reply after release. Uncontested eligible refresh succeeds. Verify issuer-local revoke and live denial after closure. Co-score all 17 RC1 rows on the signed bytes, including the two healthy race schedules and lost delivery. [Signed case crosswalk](../../../../docs/reports/hydra/h16-entry.md#h08-receipt-crosswalk) H17/H18 use the same signed pair for conformance and scored runtime.

<a id="task-mvp-issuer-retire"></a>
### Issuer · MVP retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#mvp) · [Shared retirement task](implementation-tasks.md#task-retire-signed-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · Before retaining H16 bytes, inspect the signed package and negatively probe test-only key, clock and receipt surfaces. After H17/H18 scoring, disposition the temporary grants and access under Transition 4.
- **Owner** · Issuer role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The issuer owner excludes experiment keys, audience overrides, fake clocks and receipt inspection surfaces from the retained signed build. Preserve evidence and key material needed for supported attempts and verification. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-mvp-jobs-delivery"></a>
### Jobs · MVP delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#mvp) · [mvp-runtime](implementation-tasks.md#task-mvp-runtime)
- **Sequence and dependencies** · Signed Issuer candidate and approved H18 test windows. Queue preparation uses isolated synthetic state and does not change the serving cleanup owner.
- **Owner** · Jobs role owner and the shared task owners.
- **Deliverable** · Issuer alarms advance post-commit cleanup. The durable local closure governs the MVP revoke response. A Job or Queue acknowledgment cannot complete an uncertain close. An isolated Queue and DLQ can prepare the production message and continuation contract.
- **Acceptance** · H18 measures alarm cleanup lag and foreground impact on the signed candidate. Record lag alongside foreground latency under the [#135 workload](implementation-tasks.md#task-mvp-runtime). Record isolated Queue outcomes as preparation for the production seam.

<a id="task-mvp-jobs-retire"></a>
### Jobs · MVP retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#mvp) · [Shared retirement task](implementation-tasks.md#task-retire-signed-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · When the optional isolated Queue rehearsal finishes, reconcile test envelopes against issuer state and dispose of its temporary resources. Record the serving alarm owner at H18. [Queue rehearsal](transitional-work.md#jobs-canary)
- **Owner** · Jobs role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · Jobs and Issuer test owners retire isolated consumers, grants and synthetic messages after the results are retained. Keep issuer alarm rediscovery. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-mvp-control-delivery"></a>
### Control · MVP delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#mvp) · [mvp-profile](implementation-tasks.md#task-mvp-profile) · [mvp-issue](implementation-tasks.md#task-mvp-issue) · [mvp-rps](implementation-tasks.md#task-mvp-rps)
- **Sequence and dependencies** · H15 decision, scoped provisioning, exact issuer/session authority and matching signed pair. The private issuer publishes both signing purposes. The two RP owners receive a separately authenticated issuer inventory with revision, validity, kid, thumbprint and purpose from their trusted provisioning path. Control prepares the later independent journal and replay design at H20.
- **Owner** · Control role owner and the shared task owners.
- **Deliverable** · Manual private owner procedures enroll the two origins, manage ordinary signer overlap and document the approved acknowledgment and recovery boundary.
- **Acceptance** · Record provisioning and credential custody on both origins. Demonstrate controlled retirement and reissue or quarantine after loss of a one-time secret. Record trust-root custody and retirement of temporary publisher access. Use four disposable registrations and isolated trust for local H16. Supply [owner-verified registrations](implementation-tasks.md#task-stage-enrollment-inputs) and verify the named cohort on the deployed signed pair before H17 scoring. [RC1 entry](../../../../docs/reports/hydra/h16-entry.md#release-decision) Prove both RPs reject the retired fixture root.

<a id="task-mvp-control-retire"></a>
### Control · MVP retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#mvp) · [Shared retirement task](implementation-tasks.md#task-retire-signed-fixtures) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · End fixture-root trust after both RPs have been exercised in isolation. Retire seeded grants and enrollment rights once H16 proves explicit client eligibility. Retire dedicated suite credentials after H17/H18 and any approved follow-up. [Trust rehearsal](transitional-work.md#rp-inventory) · [Enrollment transition](transitional-work.md#client-enrollment)
- **Owner** · Control role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The conformance and recovery owners retire suite clients, test approvers and disposable restore state after evidence capture and required follow-up. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

## Production

<a id="task-production-edge-delivery"></a>
### Edge · Production delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#production) · [production-edge-session](implementation-tasks.md#task-production-edge-session) · [production-flagship](implementation-tasks.md#task-production-flagship) · [production-transfer](implementation-tasks.md#task-production-transfer) · [0006 composition and fallback](implementation-tasks.md#gate-adr-0006) · [0016 binding versions](implementation-tasks.md#gate-adr-0016)
- **Sequence and dependencies** · Compatible same-environment bindings, verified route and asset manifests, private Session and Issuer, and at least two eligible compositions for cohort selection. State-writer changes require transfer proof.
- **Owner** · Edge role owner and the shared task owners.
- **Deliverable** · The standalone public Edge dispatches through B02 Session and B03 Issuer, serves B08 assets, and uses Flagship for qualified cohort selection.
- **Acceptance** · SDK-1 preserves the pinned asset across a flag change and reversal. Fetch the old digest from every eligible Edge and expect 404 for an unknown digest. Exercise failure of Flagship and denial of an ineligible binding set. Verify canonical issuer URLs, cookies, redirects, fallback, redaction and versioned telemetry. Rehearse the first Edge split only on Stage with the same writers. Intermediate production exposure requires the [separate cohort gate](../../../../docs/src/adrs/hydra/0006-worker-split-and-release-selection.md#intermediate-production-cohort-gate). H21 qualifies the full five-role composition.

<a id="task-production-edge-retire"></a>
### Edge · Production retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/edge.md#production) · [Shared retirement task](implementation-tasks.md#task-retire-predecessors) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-production-edge-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Edge role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The release operator retires old binding slots, SDK assets and Logpush selections after supported pages, rollback references and archive receipts are accounted for. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-production-session-delivery"></a>
### Session · Production delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#production) · [production-edge-session](implementation-tasks.md#task-production-edge-session) · [production-commands](implementation-tasks.md#task-production-commands) · [production-restore](implementation-tasks.md#task-production-restore) · [production-transfer](implementation-tasks.md#task-production-transfer) · [0012 browser completion](implementation-tasks.md#gate-adr-0012) · [0009 writer transfer](implementation-tasks.md#gate-adr-0009)
- **Sequence and dependencies** · Edge and Issuer bindings, scoped Control commands, independently approved recovery, owner-local barriers and compatible DO namespace and key material.
- **Owner** · Session role owner and the shared task owners.
- **Deliverable** · Private Session exposes Browser, SessionAuthority, SessionOps and SessionRecovery. It owns Registry and NextgenApplication state and checks B20 admission and B21 replay.
- **Acceptance** · Pass CLOSE-1, RESTORE-1 and RELEASE-1 where applicable. Verify namespace continuity, stale-writer denial, restore under hold and unaffected neighboring scope. Lose the close and deletion replies independently. A retry with valid original proof finishes cookie clearing once. Expired proof and a new login cannot delete the new session. [Session settlement](../../../../docs/src/hydra/workers/session.md#logout-settlement-and-current-admission)

<a id="task-production-session-retire"></a>
### Session · Production retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/session.md#production) · [Shared retirement task](implementation-tasks.md#task-retire-predecessors) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-production-session-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Session role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The state owner revokes retired writer access at handoff. Remove old bindings, readers and lookup-key versions after supported retry, restore and rollback windows close. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-production-issuer-delivery"></a>
### Issuer · Production delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#production) · [production-commands](implementation-tasks.md#task-production-commands) · [production-jobs](implementation-tasks.md#task-production-jobs) · [production-signer](implementation-tasks.md#task-production-signer) · [production-restore](implementation-tasks.md#task-production-restore) · [production-transfer](implementation-tasks.md#task-production-transfer) · [0014 signer cutoff](implementation-tasks.md#gate-adr-0014) · [0008 recovery coverage](implementation-tasks.md#gate-adr-0008) · [0009 transfer](implementation-tasks.md#gate-adr-0009)
- **Sequence and dependencies** · Control and independent custody, Jobs and Queue, signer and verifier policy, DO namespace continuity, owner-local barriers and a qualified transfer procedure.
- **Owner** · Issuer role owner and the shared task owners.
- **Deliverable** · Private Issuer publishes committed cleanup through B09, serves B11, uses B18 where the approved acknowledgment requires it, and checks B20/B21 for admission and recovery.
- **Acceptance** · H19 proves emergency retirement. H20 proves the approved recovery boundary, including REVOKE-1 when journaled acknowledgment applies. H21 proves a single writer through cutover and reversal. Before namespace reuse, qualify the issuer barrier against stale bindings, alarms and in-flight writes on disposable state. [Verified-drain task / #589](implementation-tasks.md#task-writer-drain)

<a id="task-production-issuer-retire"></a>
### Issuer · Production retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/issuer.md#production) · [Shared retirement task](implementation-tasks.md#task-retire-predecessors) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-production-issuer-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Issuer role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The issuer and recovery custodians revoke old writer capability at handoff. Retain verification and lookup keys, tombstones, compatible readers and the alarm for their required horizons. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-production-jobs-delivery"></a>
### Jobs · Production delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#production) · [production-jobs](implementation-tasks.md#task-production-jobs) · [production-commands](implementation-tasks.md#task-production-commands) · [production-transfer](implementation-tasks.md#task-production-transfer) · [0010 settlement and redrive](implementation-tasks.md#gate-adr-0010) · [0016 reader retirement](implementation-tasks.md#gate-adr-0016)
- **Sequence and dependencies** · Committed issuer outbox and cursor, one attached Queue consumer, compatible envelope readers, DLQ and authorized job inspection/redrive.
- **Owner** · Jobs role owner and the shared task owners.
- **Deliverable** · Private Jobs consumes B10, invokes B11 and emits B12 continuations. Issuer publishes B09 and the broker sends exhausted messages to B19. Control and Issuer operator paths support scoped redrive.
- **Acceptance** · JOB-1 proves duplicate handling, lost continuation acknowledgment, bounded DLQ behavior and reconciliation against issuer-owned state. Verify lost initial enqueue is rediscovered by the alarm. Acknowledge each message only for done/stale or after acceptance of the required continuation. Malformed/unknown versions exhaust to DLQ. Redrive checks the original ledger even if the alarm already finished. Confirm a single attached consumer and compatible pending envelopes.

<a id="task-production-jobs-retire"></a>
### Jobs · Production retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/jobs.md#production) · [Shared retirement task](implementation-tasks.md#task-retire-predecessors) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-production-jobs-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Jobs role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · Jobs and release owners retire a previous consumer and reader only after pending outbox, in-flight Queue and DLQ references are accounted for. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<a id="task-production-control-delivery"></a>
### Control · Production delivery

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#production) · [production-commands](implementation-tasks.md#task-production-commands) · [production-custody](implementation-tasks.md#task-production-custody) · [production-restore](implementation-tasks.md#task-production-restore) · [production-workflows](implementation-tasks.md#task-production-workflows) · [production-transfer](implementation-tasks.md#task-production-transfer) · [0011 Workflow family approval](implementation-tasks.md#gate-adr-0011) · [0008 independent custody](implementation-tasks.md#gate-adr-0008)
- **Sequence and dependencies** · Independent approver and custody, scoped Session and Issuer operations, compatible Workflow checkpoints, separate restore domain and retained evidence keys.
- **Owner** · Control role owner and the shared task owners.
- **Deliverable** · Private Control owns scoped intent and ControlState, invokes owner operations and Workflows through B13–B17, and provides B18, B20 and B21 where applicable.
- **Acceptance** · Pass ADMIN-1 and RESTORE-1. Prove same-operation Workflow retries, held admission on missing evidence and distinct restore and reopen approvals. Verify recovery against the real reconciled inventory and separately controlled approvers. Try a replay gap, loss of ControlState and reuse of restore approval for reopening. Both owners stay held until each has replayed through the sealed checkpoint and a distinct reopen decision exists. [Recovery issue dependencies](implementation-tasks.md#task-production-restore)

<a id="task-production-control-retire"></a>
### Control · Production retirement

- **Sources** · [Worker stage SPEC](../../../../docs/src/hydra/workers/control.md#production) · [Shared retirement task](implementation-tasks.md#task-retire-predecessors) · [Retirement register](transitional-work.md)
- **Sequence and dependencies** · The [delivery task](#task-production-control-delivery) establishes what the temporary component supports. The linked retirement task specifies when removal is safe. Preparation and inventory can begin earlier.
- **Owner** · Control role owner and the custodian recorded in the linked retirement task.
- **Deliverable and acceptance** · The Control and release owners drain or qualify sleeping Workflow runs and revoke retired mutation authority. Retire substitute custody and old readers after replay and rollback windows. Record the resource, custodian, disposition, required retention horizon and proof in the stage packet.

<!-- OBS-v1 -->
## Worker observability acceptance

For each applicable task, add the matching role check after working behavior and before refinement. Include independent evidence of success, fault, recovery, signal safety and cleanup. A failed observation holds the affected path. See [Hydra OBS-v1](../observability.md#task-observe).
