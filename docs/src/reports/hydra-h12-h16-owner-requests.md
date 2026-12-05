# Hydra H12 and H16 owner requests

December 5, 2026 · Prepared by Sol for owner review. Each reply should identify the accountable owner, decision date, selected scope and linked evidence. Use the protected workflow for raw provider identities, payloads and credentials. `aRustyDev` is the recorded adoption and patch owner and can identify the decision owners. These requests are ready to send. [Authorization boundaries](../../../.agents/plans/hydra/AUTH.md) · [Adoption decision](https://github.com/aRustyDev/MaPi/issues/137)

## Recheck on merged main

Fetched `main` at `229292fa8f250453b5fcb8e6aeb306fa565f37b4`. #563 changed four plan and report files. The #539 verifier and packaging inputs are identical to the ones checked at `6bb93b5`. On Node 24.22.3, the retained artifact and module check passed and reproduced checker fingerprint `8fba52a2330d5c8536dd84e6c9356ecfe8ba704a8f96d5cb0076d260ff5d4779`. Use the 32 passing offline checks and matched dry runs within their recorded scope. [Merged reconciliation](https://github.com/aRustyDev/MaPi/pull/563) · [Verification after #539](hydra-539-reconciliation.md)

Authenticated GitHub reads found no new decisions on the tracked issues. #133, #134, #163, #164, #190 and #191 remain open and unassigned with no comments. The visible GitHub release, tag, retained Actions artifact and deployment inventories were empty. #156 remains open and concerns the historical Hydra integration. The scoped H11 provider inputs were absent and the protected CLI session was unavailable. H12 and H16 remain blocked. [#156](https://github.com/aRustyDev/MaPi/pull/156) · [Prior-release inventory](hydra-h10-prior-release.md) · [H11 provider history](hydra-h11-namespace-preflight.md)

## H12 release, namespace and change-window requests

All three requests concern retained Prototype manifest `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`, the private `mapi-hydra-issuer-isolated-staging` Worker and the Hydra-disabled `mapi-hydra-app-isolated-staging` bootstrap. Keep the H09 rollback/restart and Wrangler receipts attached as local evidence. [Manifest](hydra-staging-review-candidate.json) · [H09 lifecycle cases](hydra-staging-review-local.md#migration-limits-and-next-decision) · [Dry-run receipt](hydra-staging-prebuilt-review.json)

### H10 release owner

Please return either an authenticated predecessor packet or a dated first-release decision for this issuer and candidate.

- **Predecessor packet.** Identify the immutable old release, source revision, deployment provenance, recorded schema, exact configuration and old issuer and matching app package manifests and bytes. Identify the approved disposable copy. The migration receipt must cover one exchange of the retained S256 code, replay denial, continued live refresh, keys and Nextgen session, and continued denial of the revoked grant across restart. Link both manifests, the harness digest and case results.
- **First-release decision.** Record your name and date, the exact issuer and candidate, the release and artifact stores and protected deployment and migration history searched, and their coverage limits. Record whether the old-release upgrade case is inapplicable to this first release only. Require the real upgrade case before the next applicable deployment that replaces a deployed SQLite issuer or migrates its state. Reopen H10 if an earlier applicable release surfaces or the issuer or candidate changes. [H10 disposition criteria](hydra-h10-prior-release.md#proposed-disposition-for-the-release-owner)

### H11 staging account custodian and independent reviewer

Please supply scoped Workers and Durable Objects read access, Audit Logs Read, and the protected app identities, or equivalent authenticated readbacks. Include the current disabled app version, deployment, route, bindings and app/registry SQLite identities. Cover issuer Worker and version history, SQLite namespace creation, migration and transfer lineage, prior binding holders and handlers, effective routes and Version URLs, triggers and open or queued events. Repeat the bounded audit with the corrected cursor handling and state the searched windows and coverage limits. [H11 provider evidence and custody](hydra-h11-namespace-preflight.md#candidate-and-observations)

Please record one dated reviewer decision on the selected candidate.

- **First creation.** Approve the exact first-version action on provider-backed creation and no-transfer/no-prior-handler evidence, with an exclusive operator window. Specify which evidence is available before creation and which provider operation, migration tag, namespace owner/class/type and version receipts must be captured before invocation or app binding.
- **Existing namespace.** Identify every previous writer and any relevant active or queued event. Attach provider-backed drain evidence and the supported promotion mechanism for the settlement barrier. Hold admission if lineage, writers or events are unresolved.
- **Inert predecessor, if proposed.** Attach the settlement contract owner's explicit exception or revision, exact inert module and version, creation and transfer history, binding access and old-event treatment. The local rehearsal is supporting material for that decision. [H11 creation and drain criteria](hydra-h11-namespace-preflight.md#creation-and-drain-decision)

### H12 staging operator and independent reviewer

Please record the named operator and independent reviewer, date and exclusive staging window, exact account and Worker targets, manifest and no-bundle config hashes, secret upload order, permitted operations and abort response. Attach the accepted H09, H10 and H11 records before any issuer write. The runbook must preserve the disabled, unbound bootstrap until the issuer's private version, upload module digests, migration, SQLite namespace and complete bindings match provider readback. After final app binding, capture both single active versions at 100% traffic, all three namespace identities, routes and sampled asset. Specify the hold response and how the original provider operation will be reconciled after an ambiguous write. [H12 stage](../../../.agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-12-stage-pair-deploy.md) · [Recorded bootstrap](hydra-staging-review-local.md#hosted-app-bootstrap)

## H16 profile and source requests

### #133 refresh qualification owner

Please record whether exactly one durable rotation satisfies #133 with zero successful HTTP responses when reuse closes the fence before release and one when release wins first. For the zero-response schedule, both responses are token-free `invalid_grant`. For the one-response schedule, the sole success has a matching release receipt and later reuse closes the chain. Require one success in the healthy uncontested control and preserve neighboring grants. If #133 instead requires exactly one successful HTTP response in the contested schedule, record that availability requirement and review the changed ordering before implementation. Link both retained local schedules and limit the decision to the approved profile. [#133](https://github.com/aRustyDev/MaPi/issues/133) · [H15 rotation proposal](hydra-h15-bearer-profile.md#proposed-133-winning-rotation)

### #134 bearer profile and conformance owners

Please record approval or amendments to H15 v0.1.0 and identify the exact approved revision for #191. Freeze the methods and aliases, confidential Basic authentication, grants and scopes, nonempty issuer-local resource audience, signed claims, signing and validation rules, zero-grace policy, RFC 7009, GET UserInfo, live revocation, offline expiry, key overlap and advertised exclusions. Explicitly disposition the GET-only authorization and UserInfo scope and keep S256 mandatory. [#134](https://github.com/aRustyDev/MaPi/issues/134) · [H15 draft](hydra-h15-bearer-profile.md) · [#191](https://github.com/aRustyDev/MaPi/issues/191)

Please also approve this exact conformance allocation or specify the replacement suite pin, plan and variants.

- Suite `release-v5.3.4` at `23353b36957d6466010de767c812d2c91ed37638`.
- Full `oidcc-config-certification-test-plan` with `server_metadata=discovery` and `client_registration=static_client`.
- Separate `oidcc-ensure-request-with-valid-pkce-succeeds` module from `oidcc-test-plan` with discovery, static client, `client_auth_type=client_secret_basic`, `response_type=code`, `response_mode=default` and `client.scope=openid`.
- State the Basic OP and RP-Initiated Logout dispositions explicitly. The draft holds Basic OP pending resolution of its mandatory no-PKCE and other unsupported cases, and excludes RP-Initiated Logout from this profile. Name both independent JS and Go RPs and two isolated project origins for the later hosted matrix. [H15 exact variant matrix](hydra-h15-bearer-profile.md#proposed-official-conformance-selection) · [H17 RP handoff](hydra-h17-offline-rps.md)

### Hydra patch maintainer and H16 implementer

Please provide a reviewed, immutable build source reference and the H08 case-to-artifact matrix that H16 will consume. Include the pinned upstream sources and toolchain, patch and overlay, build and harness digests, effective configs, source and module hashes, and the retained package inventory. The missing paths on main include issuer `main.go`, `worker.js`, the complete `src/experiments/hydra-sqlite-do` subtree and `scripts/hydra-test-inputs.mjs`. The local source copy rehashed to the retained issuer tree `115c66f404bce97667d5594d76b52032df556acde4ef2e71f29d701ac0ca901f` and ingress tree `b9d00317d81bfc8c1ce19a76f607c62d22708c9b87f6bb12c5d8a56919b9395e`. The file comparison found 89 retained issuer or experiment paths absent from main and four absent and nine changed retained ingress paths. Sol retained the path-and-digest inventory beside the worktree. [Issuer build](../../../src/workers/hydra-issuer/build.sh) · [H08 retained cases](hydra-staging-review-local.md#local-behavior)

Name the reviewed source to be used. Carry the retained receipts only for matching inputs and rerun affected H08 cases if those inputs change. In particular, main's ingress tree at `351006d38b05470344023df2f180fc19b6ace265f8ece1aff2e182e80a41bf82` differs from the retained input. H16 can start once the owner-approved profile and matching H08 handoff are available. Its result is a separately built signed candidate with its own manifest and local release matrix. [H16 stage](../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md)

H11 read-only work can resume once the custodian provides scoped evidence or protected read access. H12 deploy and H16 implementation remain held at their respective gates. H14's W-001 release enforcement remains open and has its own owner and evidence requirements. [W-001 evidence and gap](hydra-539-reconciliation.md#h14-artifact-verification)
