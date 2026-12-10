# Hydra · Phase 1 · Private issuer integration

**Underway** · [Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/7)

## Objective

The prototype integrated a private Hydra Worker, request-scoped PostgreSQL bridge, Nextgen session authority and Durable Object release fence. The SQLite MVP uses that adapter as a reference and applies the exact-build requirement to its own package and evidence. [SQLite MVP plan](../phase/02-mvp/sqlite-issuer.md)

## Exit gate

Link the reviewed implementation and pinned prototype to transaction affinity, denied runtime DDL, hosted login and consent, strict rotation, and unavailable-authority evidence for its storage design. W-001 requires matching build evidence for each candidate. The SQLite equivalents use one DO transaction and startup-only schema migrations.

The isolated SQLite pair and settlement path have local evidence. A subsequent [local workerd journey](../../../../docs/reports/hydra/client-provisioning-local.md) registered clients through the deployable service entrypoints, and [real-authority race tests](../../../../docs/reports/hydra/live-authority-local.md) exercised rotation, outage and logout. Relocation fencing and other provisioning limits remain open. The [hosted preflight](../../../../docs/reports/hydra/hosted-preflight.md) identifies RP and public-profile work and unverified remote prerequisites. The milestone remains underway until its hosted and exact-artifact gates are met.

The current local candidate links each minted access-token signature hash to its exact release receipt and checks the buffered response signature and live fence before release. [Access-receipt evidence](../../../../docs/reports/hydra/access-receipt-local.md) covers local rollback, restart, concurrency and size; this link is not full bearer authentication, and hosted qualification remains open.

The [local revocation candidate](../../../../docs/reports/hydra/revocation-local.md) adds exact-grant closure and authenticated opaque-token revocation in one issuer transaction. Its successor [local replay evidence](../../../../docs/reports/hydra/refresh-replay-local.md) demonstrates both strict replay orderings with real Nextgen, checks the durable attempts, and repeats isolation across 128 grants. The candidate can release zero responses when replay closes the grant before release; whether the final profile requires exactly one successful response remains unresolved. Hosted and exact-deployment gates remain open.

The same candidate's [post-commit authority fault evidence](../../../../docs/reports/hydra/postcommit-authority-local.md) covers simulated unavailable and exception outcomes for both code and refresh, including exact receipt matching, denial and cleanup. Actual post-commit provider replacement and hosted qualification remain open.

[Local managed logout evidence](../../../../docs/reports/hydra/logout-release-local.md) covers real Nextgen form and SDK-style session-revocation routes after the final authority check for both code and refresh, including CSRF rejection and a separate session. The SDK route was called directly rather than through the SDK UI.

The [browser-capable local candidate](../../../../docs/reports/hydra/browser-candidate-local.md) fixes a missing login asset and flow-enabled Nextgen build, and passes the actual component, Hydra consent, S256, ID-token verification, refresh, revocation and logout in local workerd. The new pair remains below the size budget; hosted and deployment-identity evidence remain open.

The [Hydra-specific qualification RP](../../../../docs/reports/hydra/hosted-rp-readiness.md) now passes a local rehearsal, including wrong S256 proof, same-session grant isolation and eight concurrent refreshes. Read-only account checks found neither configured Worker, but do not prove namespace freshness. Hosted execution, remote version provenance and the remaining fault and migration gates remain open.

A [retained pair and version-module check](../../../../docs/reports/hydra/retained-pair-provenance.md) adds a locally exercised, fingerprinted package, post-commit fault checks and 128-grant isolation on its inputs, and a read-only comparison of named Cloudflare version modules. The latter has only synthetic API evidence so far; hosted deployment, static assets, bindings, routing, propagation and namespace history remain unverified.

The [retained-candidate lifecycle checks](../../../../docs/reports/hydra/retained-lifecycle-local.md) cover two full local service-pair restarts, reusing the original logged-out session cookie, plus emulated schema migrations and bounded settlement. An actual prior-release upgrade and hosted replacement remain open.

The [gated qualification rehearsal](../../../../docs/reports/hydra/qualification-package-local.md) prepares a separate fingerprinted config and preserves the measured module bytes; its real browser journey passes locally with those prebuilt modules. The origin is a non-routable placeholder and the candidate is not hosted evidence.

[Prebuilt-module race evidence](../../../../docs/reports/hydra/prebuilt-races-local.md) now adds an eight-way live-authority refresh race with durable receipts, injected pre-admission outage, managed logout, two full restarts and scoped revocation across 128 grants. Hosted qualification remains open.

[Post-commit proxy evidence](../../../../docs/reports/hydra/prebuilt-postcommit-local.md) exercises unavailable, exception and timeout outcomes with the earlier measured modules and a separate local authority proxy. Held active responses also failed release after scoped revocation or managed logout closed the fence. A later status-logging run found that all four managed-logout schedules returned `503`, leaving the specified `invalid_grant` contract unmet for that candidate.

The [replacement local candidate](../../../../docs/reports/hydra/fence-fix-local.md) distinguishes a confirmed closed fence from uncertain release and returns `400 invalid_grant` for the held revocation and four logout schedules. Its exact prebuilt modules also pass the browser journey and post-commit authority-failure checks within the size budget. Hosted and actual old-release migration evidence remain open.

The same report records a local transition from the previous exact prebuilt pair to the replacement over persisted schema-v3 state, including an S256 code, live and revoked refresh grants, keys and sessions. Both are local candidates rather than deployed releases; a prior-schema release upgrade and hosted replacement remain open.

A [bounded prior-release inventory](../../../../docs/reports/hydra/staging-review-local.md#prior-release-inventory) found no visible GitHub release, current Actions artifact or repository deployment record, and no committed issuer path in the local refs. It does not cover all deployment and artifact histories; an owner-reviewed first-release disposition or authentic older release remains necessary.

The [staging review packet](../../../../docs/reports/hydra/staging-review-local.md) identifies a distinct proposed-origin manifest, no-bundle size receipt and repeat local browser, post-commit fault, 128-grant and exact-candidate emulated migration checks. Injected v2 and v3 migration failures now roll back on the exact candidate before a successful local retry and restart; an emulated future version fails before changing recovery and grant state. An earlier live inventory found no namespace for the issuer, an audit search found no Worker-name matches in the records it inspected, and neither configured Worker had a deployment at that earlier check. A pagination flaw leaves completeness of that audit search uncertain; namespace transfer history and deployment provenance also remain unverified. The user selected public access for the isolated synthetic cohort, and separate staging secrets have a verified protected backup. A tested candidate-config and version-binding comparison is ready for deployed versions; hosted binding provenance and genuine prior-schema release migration remain open.

The [repeated migration checks](../../../../docs/reports/hydra/staging-review-local.md#migration-limits-and-next-decision) now compare all non-internal SQLite schema definitions through injected failures and successful v1/v2 emulated upgrades. Their oracle is the same candidate's original schema, and the genuine prior-release and hosted migration gates remain open.

The [updated staging review](../../../../docs/reports/hydra/staging-review-local.md#candidate-specific-staging-decision-for-the-reviewer) records the corrected bounded audit scan, current namespace and deployment observations, and the user's approval of a staging-only exception with exclusive change control. The prior-release migration check remains open and no first-release conclusion has been made.

The [private issuer upload](../../../../docs/reports/hydra/staging-review-local.md#hosted-issuer-creation-and-pre-invocation-checks) has matched the retained modules, version bindings, current SQLite namespace and provider traffic selection. The subsequent hosted synthetic attempts and their unresolved outcomes are recorded in the staging packet.

A [receipt-anchored race preparation](../../../../docs/reports/hydra/staging-review-local.md#read-only-refresh-race-receipt-preparation) records protected, token-free markers and builds a read-only query for a future hosted race. The query matched a real local concurrent refresh on the exact retained pair; it has not observed a hosted race. The second hosted journey left an open synthetic grant after an undiagnosed ID-token verification failure, and the proposed one-session recovery is awaiting the separate reviewer decision. Prototype and the genuine prior-release migration check remain open.

The [paired app deployment](../../../../docs/reports/hydra/staging-review-local.md#paired-staging-app-deployment) now matches both selected versions, modules, bindings, namespace IDs and one served login asset. The hosted synthetic journey and remaining fault and lifecycle gates are still open.

The same packet records a local closed-bootstrap rehearsal using exact candidate modules and a separate no-bundle receipt. A premature private discovery call left a persistent pending barrier, so provider-backed exclusivity and version/event evidence remain necessary before any fresh-namespace attestation or hosted promotion.

The public app bootstrap was deployed for the user-selected synthetic staging cohort. The [hosted bootstrap evidence](../../../../docs/reports/hydra/staging-review-local.md#hosted-app-bootstrap) matches that deployment, uploaded app modules, bindings, SQLite namespace inventory and served login asset to the reviewed candidate. Hydra was disabled in that bootstrap; the issuer was uploaded later as recorded above. This does not satisfy the hosted Hydra journey, issuer freshness, or genuine prior-schema migration gates. Prototype remains underway.

The same bootstrap now passes a [hosted Nextgen browser session](../../../../docs/reports/hydra/staging-review-local.md#hosted-bootstrap-session): synthetic login, logout and rejection of the original cookie after logout. A [remote-binding probe](../../../../docs/reports/hydra/staging-review-local.md#hosted-disabled-authority) reaches the private authority with fake identities, and a subsequent [live-session probe](../../../../docs/reports/hydra/staging-review-local.md#hosted-live-session-authority) observes fail-closed results for a real active synthetic session while the Hydra gate is disabled. The actual issuer-to-authority binding, enabled active-session verification and Hydra journey remain untested in staging.

A [local real-authority gate rehearsal](../../../../docs/reports/hydra/staging-review-local.md#real-authority-gate-outage-rehearsal) now checks admission-time code and refresh denial, unchanged selected issuer state and recovery with the retained modules. The test uses a private test caller; hosted outage and protected-resource evidence remain open.

A proposed [inert issuer bootstrap](../../../../docs/reports/hydra/staging-review-local.md#inert-issuer-bootstrap-proposal) now has a reproducible dry run and a local transition test, including a premature private caller. It has not been deployed. Because it would itself be a prior handler version, the existing settlement rule still requires an independently reviewed exception or revision and provider-backed namespace and version evidence before using the fresh-namespace assertion.

The [proposed hosted sequence](../../../../docs/reports/hydra/staging-review-local.md#proposed-hosted-qualification-sequence-for-review) makes the candidate-specific creation, verification, test scope and abort conditions reviewable. A [first-version secret upload proposal](../../../../docs/reports/hydra/staging-review-local.md#first-version-secret-packaging) now has a synthetic-secret dry run against the exact issuer package. The user later approved the candidate-specific staging sequence and namespace exception; hosted fault and lifecycle mechanisms and genuine prior-release migration remain open.

The RP's [128-grant rehearsal](../../../../docs/reports/hydra/staging-review-local.md#large-grant-rp-rehearsal) now uses the exact prebuilt staging candidate locally: after one revoke, all 127 other refresh credentials succeeded. Its opt-in hosted case still requires an approved load and deployment, and does not inspect durable receipts.

A [provenance bracket](../../../../docs/reports/hydra/staging-review-local.md#provenance-bracketed-hosted-rp-preparation) now composes the existing deployment, version, binding, namespace and asset checks around the hosted RP and fails on changed snapshots. Synthetic command tests check success, drift and failure ordering; a separate simulated-API test compares the candidate's full-size modules. The bracket later ran against the hosted pair but its RP journeys failed; no passing hosted receipt was produced.

The [W-001 review](../../../../docs/reports/hydra/staging-review-local.md#w-001-artifact-gate-review) confirms the local comparator rejects changed candidate fields, but did not establish an enforcing CI workflow or a binding between case evidence and hosted deployment identity. The release gate remains open.

The subsequent [qualification receipt verifier](../../../../docs/reports/hydra/staging-review-local.md#qualification-receipt-comparison) checks selected identity hashes and retained package bytes against a fingerprinted wrapper receipt. Synthetic mismatch and command tests pass; real hosted evidence, authenticated selection and CI promotion enforcement remain open.

A [signed evidence check](../../../../docs/reports/hydra/staging-review-local.md#signed-qualification-evidence-preparation) now verifies distinct selection and receipt signatures against a pinned policy in synthetic tests. No production trust policy, authorized signers, hosted receipt or enforcing CI gate has been established.

The [reusable CI evidence job](../../../../docs/reports/hydra/staging-review-local.md#reusable-ci-evidence-job) now runs that verifier against a fixed same-run artifact and independently supplied policy pin. It has only local lint and verifier-test evidence; a reviewed caller, configured trust and demonstrated promotion enforcement remain open.

A [curated evidence bundle builder](../../../../docs/reports/hydra/staging-review-local.md#curated-ci-evidence-bundle) now verifies signed inputs before and after copying only the candidate and evidence files. Synthetic signatures and the retained pair passed locally; an actual signed hosted receipt and enforcing caller remain open.

The selected issuer Wasm now has a [repeatable same-host rebuild](../../../../docs/reports/hydra/staging-review-local.md#issuer-wasm-rebuild) from two clean pinned source archives. Both outputs match the exact retained candidate. Two fresh Nextgen builds and staging dry runs also reproduce the [full service-pair module inventory](../../../../docs/reports/hydra/staging-review-local.md#service-pair-package-rebuild) when the recorded baseline epoch and separately rebuilt issuer Wasm are supplied. Independent builder authentication and hosted issuer identity remain separate evidence.

## Issue sequence

1. [#132](../docs/existing-work.md#issue-132) Integrate Hydra Wasm with hosted Postgres and Nextgen sessions
2. [#163](../docs/existing-work.md#issue-163) Reconcile the issue’s acceptance criteria with the evidence
3. [#164](../docs/existing-work.md#issue-164) Complete operational and security qualification
4. [#133](../docs/existing-work.md#issue-133) Qualify Hydra refresh rotation and session revocation
5. [W-001](../docs/github-issues.md#w-001) Gate Hydra release evidence on exact artifact identity · existing gates [#132](../docs/existing-work.md#issue-132) · [#163](../docs/existing-work.md#issue-163) · [#164](../docs/existing-work.md#issue-164) · [#190](https://github.com/aRustyDev/MaPi/issues/190)

Build provenance work can run alongside the existing integration evidence reconciliation.

## Phase plans

- [F-001 Authorization, Nextgen login and consent](../phase/01-prototype/f-001-authorization-and-consent.md)
- [F-002 Authorization-code and refresh grants](../phase/01-prototype/f-002-code-and-refresh.md)
- [F-004 Logout and grant-scoped revocation](../phase/01-prototype/f-004-logout-and-revocation.md)
- [C-001 Hydra Wasm and hosted PostgreSQL](../phase/01-prototype/c-001-workers-runtime-and-provenance.md)
- [C-002 Private ingress and authoritative session adapter](../phase/01-prototype/c-002-private-binding-and-session-authority.md)
- [C-003 Durable mint release, settlement and cleanup](../phase/01-prototype/c-003-token-release-fencing.md)
