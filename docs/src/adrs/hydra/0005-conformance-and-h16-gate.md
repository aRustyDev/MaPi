---
status: accepted
date: 2026-12-08
---

# ADR 0005 · What evidence should qualify H15/W-002?

## Context and Problem Statement

H15 freezes the product contract and the qualification method. H16 implements and proves the exact signed pair locally. H17 qualifies the admitted Stage pair with two independent RPs across two distinct origins and the approved official suite. The local browser, refresh and JWT evidence provides inputs to this decision. [H15 profile decision](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-15-freeze-bearer-profile.md) · [H16 local proof](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md) · [H17 hosted proof](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-17-hosted-bearer-conformance.md)

## Decision Drivers

Keep S256 mandatory across all qualification. Require repeatable product verdicts for methods, claims, failures and close order. Name an honest OpenID Foundation (OIDF) scope and record exact provenance across RPs, test cases and deployed bytes.

## Considered Options

- Score the strict Hydra profile with two independent RPs, target Config OP for official scoped discovery evidence, and declare Basic OP outside the proposed MVP certification claim.
- Require Basic OP certification as part of the MVP and approve any necessary compatible profile changes while preserving mandatory S256.
- Run only the independent RP and Hydra cases and request explicit approval to omit official-suite qualification from the MVP.

## Decision Outcome

On December 8, 2026 the project decision-maker selected the Hydra cases, four independent RP journeys and full Config OP discovery coverage. The scoped MVP retains mandatory S256, GET-only authorization/UserInfo and confidential Basic as recorded in [ADR 0003](0003-public-routes-and-error-responses.md).

### Independent RP matrix

| RP | Pinned input | Stage origin A | Stage origin B |
| --- | --- | --- | --- |
| JavaScript | Repository browser driver, its imports and npm lock. Independent loopback JS source at commit `2e7798bfb46d3b267e3928e20b31803f54ef375d`, Node 26.14.0. The signed JS adapter (local source: `docs/reports/hydra/purpose-rp-pins.json`) is pinned. | Full code/S256/UserInfo/refresh journey | Same |
| Go | Independent RP at the same fixture commit, Go 1.26.9, go-oidc v3.19.0, x/oauth2 v0.36.0. Exact module/lock bytes and build recipe are in the [RP handoff](../../../reports/hydra/h16-entry.md#rp-and-suite-pins). The independent Go adapter (local source: `docs/reports/hydra/purpose-rp-pins.json`) and real browser handoff are pinned. | Full code/S256/UserInfo/refresh journey | Same |

Give A and B separate approved HTTPS origins, namespace state, signing keys, credentials and registered callbacks. Reuse the same synthetic client ID and subject label across projects where practical. Verify all four cells independently, including state, nonce on code exchange, ID signature and `at_hash`, matching UserInfo subject, signed resource audience, refresh, revoke and live/offline denial semantics. Also present credentials across origins in both directions. Pin the actual local or hosted harness revision and runtime per evidence row. Register the approved callback configuration for each hosted run. Prototype loopback evidence does not score a Stage cell. [Repository JavaScript RP](../../../../scripts/test-hydra-hosted-rp.mjs) · [npm lock](../../../../package-lock.json) · [Go dependency baseline](https://raw.githubusercontent.com/coreos/go-oidc/v3.19.0/go.mod) · [RP readiness evidence](../../../reports/hydra/hosted-rp-readiness.md)

<a id="official-suite-proposal"></a>
### Official suite selection

| Item | Selected scope and required evidence |
| --- | --- |
| Version | Official release-v5.3.4 at `23353b36957d6466010de767c812d2c91ed37638`. The verified linux/arm64 child manifest is `sha256:187c5575e297a2d8ceee01567e40e5f5742d89d580601073078e040a4ef06232`. The project decision-maker approved this corrected scoring pin on December 8. The earlier experimental image contains a later commit. Provenance and JAR hashes (local source: `docs/reports/hydra/h16-inputs.json`) |
| Required official profile | In release-v5.3.4, `oidcc-config-certification-test-plan` contains only `oidcc-discovery-endpoint-verification` and fixes `server_metadata=discovery` and `client_registration=static_client`. Verify these on the scoring image. Use the mounted issuer URL and real discovery. [Tagged Config OP source](https://gitlab.com/openid/conformance-suite/-/blob/release-v5.3.4/src/main/java/net/openid/conformance/openid/OIDCCConfigTestPlan.java) |
| Basic OP disposition | Outside the MVP claim. Its tagged plan includes UserInfo POST (header and body), an authorization POST and a client_secret_post case. Keep the GET-only/Basic/S256 scope and report each Hydra product case separately. [Tagged Basic OP source](https://gitlab.com/openid/conformance-suite/-/blob/release-v5.3.4/src/main/java/net/openid/conformance/openid/OIDCCBasicTestPlan.java) |
| PKCE | Every positive code scenario uses S256. Keep negative no-PKCE, plain and bad-verifier cases. If an official positive case needs missing/plain PKCE, POST support or another client authentication method the selected profile lacks, record the affected module and incompatibility. Record any Basic OP diagnostic separately from Config OP. |
| Claim and evidence | Record every required Config OP module result from the selected plan. Record incompatible, skipped, failed or interrupted modules with their reason and approved disposition. Partial Basic OP evidence carries no certification claim. Config OP coverage is limited to the approved configuration profile. An upstream certificate cannot qualify the MaPi deployment. |

Expanding the MVP claim to Basic OP or full Core coverage would require a separate profile decision and compatible suite plan that preserves S256. [OIDF OP testing guide](https://openid.net/certification/connect_op_testing/) · [OIDF suite tag](https://gitlab.com/openid/conformance-suite/-/tags/release-v5.3.4) · Earlier experimental OP qualification (local source: `docs/reports/oidf-conformance.md`)

### Hydra conformance cases

The following cases supplement the official suite. H16 runs the applicable product cases locally on or against the identified signed pair, with instrumentation-only barriers identified in the evidence. H17 repeats the public contract and isolation checks on Stage and records which deterministic fault and order cases were proved locally. Test traces and reports exclude raw tokens, claims, key material, cookie or challenge values, and sensitive identifiers.

| ID | Fixture and action | Expected result |
| --- | --- | --- |
| ROUTE-01 | Try every canonical method and alias, both registered origins, disabled and neighboring paths, and wrong methods on enabled paths. | Canonical and alias responses are equivalent. A POST alias does not redirect. Wrong methods are `405` with exact `Allow`. Unknown project, path, aliases or disabled capabilities are `404`. |
| ROUTE-02 | Compare discovery and JWKS on the admitted signed composition and the narrower Prototype. | Every published URL is exact and reachable with the announced method on the registered issuer. Capability arrays equal the profile, the signed profile advertises UserInfo and revoke, and discovery exposes neither private nor disabled capabilities. Only eligible public keys are returned. |
| AUTH-01 | Real confidential client, exact callback, code/query, S256 and state/nonce. | Callback preserves state. Code redemption with Basic and the bound verifier releases one credential response, with matching ID and UserInfo subject. Omitting `offline_access` omits the refresh token. |
| AUTH-02 | Missing, plain or malformed PKCE, wrong verifier, duplicate form inputs, wrong client, repeated code and altered callback/origin. Exercise unsupported mode, response/grant type and scope. | Approved error codes and challenges. A callback is used only once trusted. Failed clients receive no code, tokens or foreign claims. |
| TOKEN-01 | Decode fresh code and refresh outputs and verify them with independent keys/validators. | Headers, exact approved claims, scopes, lifetimes and singleton audiences match ADR 0001. At-hash links each corresponding signed access token. Access `jti`, refresh credential and signing purpose are distinct where required. |
| TOKEN-02 | Use two origins with the same client ID, and eligible and unenrolled clients on one origin. On canonical and alias authorize/token requests send resource and audience separately, empty, repeated and equal to U. Exercise code and refresh with a missing, cleared, foreign or widened stored default and a changed refresh scope set. | Healthy code and refresh mint access aud [own U] and ID aud [client_id]. Selectors yield invalid_request before mutation. Missing/ineligible default denies trusted authorize with access_denied, and code/refresh with 400 invalid_grant. A differing explicit refresh scope yields 400 invalid_scope. Unaffected client still succeeds. |
| TOKEN-03 | Present an ID token as bearer, an opaque refresh token as bearer, a tampered, unsigned, wrong-algorithm or wrong-type token, `iat` more than 30 seconds ahead, and a genuinely expired signed access token. Exercise the instant of expiry. | A single presented invalid bearer yields `401 invalid_token`. Acceptance stops at `exp` even if the key is still eligible. Denials produce no mutation or claims. |
| KEY-01 | Sign an otherwise valid access-shaped JWT with the ID key and an ID-shaped JWT with the access key. Reuse kid labels across two independent issuer fixtures. Test foreign, unknown and ineligible keys, then unavailability. Snapshot issuer state. | Purpose-confused or foreign tokens fail cryptographic qualification even with plausible claims. On UserInfo, definitive denial is 401 invalid_token, mandatory key read failure is 503. No implicit regeneration or credential writes. |
| KEY-02 | Rotate access then ID independently against an unaffected sibling. Try a stale version, a changed purpose on retry, and overlapping publication by both purposes. Probe immediately before/at the 60-second prepublication bound and the 330-second old-public-key bound after last activation. Exercise cold start, inventory signature, issuer, thumbprint, revision and exclusive expiry, publisher outage and one bounded unknown-kid refresh. Check retirement of the temporary trust root. | Reject early activation and premature routine removal. Mint with the selected new key, preserve the sibling and eligible overlap keys in a public-only JWKS, deny at token expiry even during overlap. Changed-purpose retries conflict, stale commands have no effect. Record per-purpose versions and timing. |
| LIVE-01 | Header-only UserInfo with a valid bearer, no credential or an unsupported scheme, a malformed or ambiguous credential, and a live controlled fixture without `openid`. | Exact `200` subject, `401` bare challenge, `400 invalid_request`, and `403 insufficient_scope`, respectively. Compare headers, body and no-store to ADR 0003. |
| LIVE-02 | Use signed, state-matched missing-openid fixtures with (a) a closed grant, (b) inactive B05, (c) unavailable B05, (d) unavailable final local read, and (e) all authorities current. Also change only the recorded scopes and try missing/unreleased receipts, stale epochs and wrong subject. | (a,b) 401 invalid_token, (c,d) 503 without challenge, (e) 403 insufficient_scope. Token/record scope mismatch is 401. All bodies empty and no-store. Record B05 and final-decision order and unchanged authority state. |
| LIVE-03 | Pause after B05 and commit closure before the final Issuer turn with and without openid. Separately close after the release decision. Repeat with a neighboring live grant. | Earlier close yields 401 invalid_token even on the missing-openid fixture. An already authorized response may arrive later. Later decisions deny. An unaffected eligible neighbor still returns exactly its own sub. |
| REUSE-01 | Uncontested refresh, replay closing before buffered response release, and an uncontrolled race. | Uncontested refresh succeeds. Close-first produces zero released race responses. The uncontrolled race yields zero or one release. In each healthy race one mutation settles with matching attempt and release accounting, and neighboring grants remain usable. |
| REUSE-02 | Let a successful refresh response release, then reuse the predecessor. | Exactly one response released in this order. Reuse and successor refresh return `400 invalid_grant`. Successor access is denied online after closure. |
| REVOKE-01 | Authenticate and revoke exact owned signed access and opaque refresh credentials separately. Repeat; try unknown, previously closed, foreign and modified inputs with a valid client. Exercise malformed forms and invalid clients. | Empty `200` for qualified results. Only exact owned grants close. Invalid clients and malformed input keep their distinct public error shapes. Known revoked access is denied by UserInfo. |
| REVOKE-02 | Revoke during Nextgen unavailability; inject unavailable close state and a lost response after durable close. With routing healthy, verify the committed local close while the independent journal is absent. | Nextgen unavailability does not prevent an eligible local denial. Uncertain closure/required lookup yields `503`; authenticated retry reconciles the same effect. Retry recovers local denial, leaves the neighbor usable and returns the profiled result. |
| LOGOUT-01 | Complete managed form/SDK logout with lost reply and an adjacent session. Submit the pre-close token to UserInfo and offline verification before and after expiry. | Applicable grants close before successful managed acknowledgement and deletion. Adjacent session still works. Live checks deny after close; the approved offline verifier records the remaining interval and denies at expiry. |

Run `node --test scripts/hydra-signed-profile-contract.test.mjs` from the repository root for the H15 design checks. They walk the actual Mermaid branches, verify synthetic two-issuer RS256 signatures, exercise independent key replacement and check the release, revocation and conformance scorers. The temporary JS publisher signs exact inventory bytes with an isolated Ed25519 root. That test choice leaves the production provisioning transport open. At H16 run `assertSelectorDenials` through the real local handler with a trusted callback, valid code and refresh fixture. After its 36 negative requests, use each credential successfully and compare owner receipts to prove the negatives created no grant or rotation. Use `assertRefreshSettlement` with authorized owner aggregates and independent wire traces, including a dropped reply after release. Call `assertLocalRevoke` on real responses and scoped before/after state with the Nextgen live reader unavailable and the journal absent. Use `assertConformanceCoverage` on the verified H17 result projection. Use `assertTokenBinding` on real code and refresh outputs using the trusted issuer inventory and `assertUserInfoResponse` on actual HTTP responses. Record the retained pair digest, state snapshots and observed B05/final-read ordering for the cases above. The local design checks alone supply no candidate timing, policy persistence or live-authority evidence. Fixture assertions (local source: `scripts/hydra-signed-profile-contract.mjs`) · Executable checks (local source: `scripts/hydra-signed-profile-contract.test.mjs`)

H16 additionally records ENROLL-01–07 on the native signed candidate. Retain this supplement separately from the frozen 17-case RC1 matrix. [Enrollment conformance cases](0018-grant-eligibility-after-client-reenrollment.md#supplemental-conformance-cases)

### Consequences

The fixture set gives H16 a testable product contract and H17 four independent hosted journeys. Config OP and Basic OP address different claims. The scope of any official result must match what the selected deployed profile actually exposes.

### Confirmation

The [RC1 handoff](../../../reports/hydra/h16-entry.md) matches the suite build, pins the RP baselines and attaches the H08 packet. RC1 and the corrected scoring image are approved. The [adapter receipt](../../../reports/hydra/purpose-rp-local.md) records the revisions, local results and outstanding Stage enrollment. H16 retains a separate signed build and its manifest, route/discovery drift results, test and runtime fingerprints, and qualification under 55 MiB. H17 additionally requires H14, H16 and verified versions, bindings, state and authorized scopes on the actual hosted signed composition. Compare serving identities before and after the run. [H16 entry checklist](../../../../.agents/plans/hydra/adrs/README.md#h16-entry-checklist) · [H08 receipts](../../../../.agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md) · [Implementation tasks](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-profile) · [W-002 tracking](../../../../.agents/plans/hydra/docs/github-issues.md#w-002)

## Pros and Cons of the Options

- **Hydra cases plus Config OP** covers exact product behavior and offers independent configuration evidence. The scoped profile leaves Basic OP and full OIDC Core outside the accepted MVP claim.
- **Basic OP as an MVP gate** yields a broader interoperability target. Required changes may exceed the draft method, client-auth and suite scope.
- **Hydra cases only** removes the official-suite dependency. It requires explicit agreement to a narrower proof than the current H15 plan proposes.

## More Information

### Handoff before H16

The official suite and RP baseline pins and H08 case crosswalk are attached. The project decision-maker approved RC1 and the corrected suite digest. Adapter revisions and local results are retained. H16 may dispatch locally with isolated fixture origins, registrations and trust. For H17 the Stage owners supply the named issuer, callback and trust records. On the verified signed deployment H17 records full Config OP discovery per issuer, four independent S256 RP journeys and product rejection cases. The historical Comprehensive S256 module is superseded for RC1. [ADR 0017](0017-local-only-h16-dispatch.md) · [ADR 0019](0019-supplemental-s256-module.md)
