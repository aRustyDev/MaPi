# H17 hosted qualification evidence matrix

**Blank execution record.** All entries are **Planned**. Copy this sheet into the dated Stage report when the [entry gates](index.md#entry-gates) clear. Count four independent RP journeys, six required PKCE denials and two official issuer results separately. A blocked case keeps its claim open. [Approved allocation](../../adrs/hydra/0019-supplemental-s256-module.md) · [RC1 wire oracle](../h16-wire-and-claims.md)

Use one result line **per issuer, route variant and attempt** where applicable. Retain failed attempts beside any rerun. In protected custody bind each line to the actual issuer/project, serving version pair, candidate digest, harness/lock or suite digest, enrollment revision, authorized window, command/config reference and UTC observation interval. Share aliases, redacted status/headers, assertion booleans, counts, timestamps and receipt references. Exclude credential-bearing URLs, headers, cookies, secrets, JWTs/claims, PKCE values, subjects and raw suite/browser logs from the published record.

| Row / issuer / variant / attempt | Observed versus expected and control | Verdict | Receipt and digest | Cleanup or unresolved scope | Operator / reviewer / date |
| --- | --- | --- | --- | --- | --- |
| _ID, A or B, route/RP, attempt_ | _result, including public and owner observations_ | _Planned / Passed / Failed / Blocked / Inconclusive / Skipped_ | _safe reference_ | _settlement or action, owner and due date_ | _names and UTC_ |

## Entry sheet

| ID | Owner | Required receipt | Initial verdict |
| --- | --- | --- | --- |
| <a id="gate-h17-h14"></a>H17-H14 | Prototype reviewer | H14 disposition on the opaque predecessor, H10 scope, complete H13 results including healthy refresh and race, independent review, and matching and mismatched W-001 controls. | Planned |
| <a id="gate-h17-h16"></a>H17-H16 | Release and conformance reviewers | Accepted native signed manifest, H16 package/build and size, cold metadata, four local native cells and two distinct score sheets with 17 RC1 and 7 ENROLL verdicts. Record fixture-only schedules and H16 closeout. | Planned |
| <a id="gate-h17-stage"></a>H17-STAGE | Stage operator | Window/operation authorization, pre-run readbacks across A and B, both served versions, modules, asset, routes, bindings, namespace state and writer history match approved signed release. Record the post-run readback under H17-CLOSE. | Planned |
| <a id="gate-h17-enroll"></a>H17-ENROLL | Stage, JS/Go RP and trust owners | Two issuer/admission records, four client/callback readbacks, suite config, separate TLS and inventory trust, verified purpose keys, approved pins, both adapters' retired-root denials and reviewer signature. Use the [enrollment fields](index.md#stage-enrollment). | Planned |
| <a id="gate-h17-recovery"></a>H17-RECOVERY | RP custodian and Issuer owner | Isolated post-response crash rehearsal finds the original grant after loss of in-memory credentials, settles it, proves target denial and neighbor survival and retires temporary access. | Planned |

## RP journeys

Each cell starts from its own registration, synthetic session and fresh grant. The RP uses real discovery, creates its own state, nonce and S256 verifier, performs real login/consent with the controller, checks the exact callback/state and exchanges the code with confidential Basic and the original redirect. Each cell must independently satisfy all three assertions below. Pinned independent adapters (local source: `docs/reports/hydra/purpose-rp-pins.json`) · [Run procedure](index.md#execute-the-hosted-window)

1. Code and refresh return 200 with exact `token_type=Bearer`, granted scopes and expiry. Verify both signed tokens against that issuer's fresh JWKS and separately authenticated purpose inventory. Access uses RS256, `typ=at+jwt` and singleton audience [own U]. ID uses its distinct RS256 key and singleton audience [registered client ID]. Enforce the closed header/claim sets and temporal rules in the [claims matrix](../h16-wire-and-claims.md#signed-claims-matrix).
2. Validate the code nonce, ID/access subject binding and `at_hash`. GET UserInfo returns exactly the ID subject. Rotate the consented offline refresh once. Require a new opaque refresh, fresh token identifiers, stable subject and original authentication time, absent refresh-ID nonce, recomputed `at_hash`, and a second matching UserInfo response.
3. Revoke the owned grant. Require empty 200 and subsequent empty UserInfo 401 with the `invalid_token` Bearer challenge. Retain independent RP verdict plus redacted code/refresh, subject-equality, revoke and denial witnesses. Record cleanup by the original operation reference. [Closure and offline expiry controls](#hosted-public-contract)

| Cell | Operator and enrolled fixture | Required observation | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h17-rp-a-js"></a>H17-RP-A-JS | JS RP owner, A/JS callback, A inventory | JS completes assertions 1–3 against A. | Planned / — |
| <a id="gate-h17-rp-a-go"></a>H17-RP-A-GO | Go RP owner, A/Go callback, A inventory | Native Go completes assertions 1–3 against A. | Planned / — |
| <a id="gate-h17-rp-b-js"></a>H17-RP-B-JS | JS RP owner, B/JS callback, B inventory | JS completes assertions 1–3 against B. | Planned / — |
| <a id="gate-h17-rp-b-go"></a>H17-RP-B-GO | Go RP owner, B/Go callback, B inventory | Native Go completes assertions 1–3 against B. | Planned / — |

## PKCE denials

The product conformance owner runs each row with the indicated issuer's registered client. Record the canonical and alias observations under that row. For authorization, keep the client, exact redirect, allowed scopes, response type/mode and supplied state valid. For token redemption, use a fresh S256-authorized code per attempt, valid Basic and the original redirect. Pair each denial with a successful S256 control on an independent grant. All responses carry `Cache-Control: no-store` and token responses also carry `Pragma: no-cache`. Compare callback destination and state in the protected controller. Publish only comparison results. [Public error contract](../h16-wire-and-claims.md#wire-matrix)

| Case | Change one input | Expected wire and side effect | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h17-pkce-a-missing"></a>H17-PKCE-A-MISSING | A, omit PKCE | Trusted 302 to the exact callback with `error=invalid_request` and original state. No code issued. | Planned / — |
| <a id="gate-h17-pkce-a-plain"></a>H17-PKCE-A-PLAIN | A, present a plain challenge | Same trusted 302, error and state. No code issued. | Planned / — |
| <a id="gate-h17-pkce-a-verifier"></a>H17-PKCE-A-VERIFIER | A, validly formed mismatched verifier | 400 JSON containing only `error=invalid_grant`. No credentials released. | Planned / — |
| <a id="gate-h17-pkce-b-missing"></a>H17-PKCE-B-MISSING | B, omit PKCE | Trusted 302 to B's exact callback with `error=invalid_request` and original state. No code issued. | Planned / — |
| <a id="gate-h17-pkce-b-plain"></a>H17-PKCE-B-PLAIN | B, present a plain challenge | Same trusted 302, error and state. No code issued. | Planned / — |
| <a id="gate-h17-pkce-b-verifier"></a>H17-PKCE-B-VERIFIER | B, validly formed mismatched verifier | 400 JSON containing only `error=invalid_grant`. No credentials released. | Planned / — |

For each denial retain the status, callback/error assertions or JSON key set, no-store headers, owner issuance/release count and control receipt. On each issuer also record malformed S256 on a trusted callback (same 302) and a separate untrusted redirect (direct 400 JSON `invalid_request`, no Location). Account for outstanding code/consent fixtures during cleanup. [AUTH-02 definition](../../adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases)

## Official Config OP

The suite custodian and conformance reviewer use the [pinned plan and exact image](index.md#execute-the-hosted-window). Each row needs its own protected plan ID, module/run ID, issuer, signed candidate and suite digests, effective plan, variants, complete module list, timestamps, terminal status, result, reason and reviewer disposition. Record module output in scrubbed form.

| Row | Mounted issuer and effective plan | Expected terminal result | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h17-config-a"></a>H17-CONFIG-A | A, `oidcc-config-certification-test-plan`, discovery + static_client | Sole module `oidcc-discovery-endpoint-verification` against A, FINISHED / PASSED or a qualified disposition below. | Planned / — |
| <a id="gate-h17-config-b"></a>H17-CONFIG-B | B, fresh plan with the same name and variants | Sole module `oidcc-discovery-endpoint-verification` against B, FINISHED / PASSED or a qualified disposition below. | Planned / — |

Preserve FINISHED / WARNING or REVIEW literally and attach the independent reviewer's accepted disposition and receipt before counting the row. Record the reason for every incompatible, failed, skipped, interrupted or missing module and keep that issuer's official claim open. Keep the December 5 `oidcc-ensure-request-with-valid-pkce-succeeds` entry as **superseded for RC1**. Report only official configuration coverage, the four RP positives and the product denials under their respective headings. [Approved scoring allocation](../../adrs/hydra/0019-supplemental-s256-module.md) · Scorer requirements (local source: `scripts/hydra-signed-profile-contract.mjs`)

## Hosted public contract

Use separate A and B result lines for every applicable row and both directions for isolation. The IDs in parentheses trace to the [frozen RC1 cases](../../adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases). Use that table and the [H16 evidence matrix](../h16-local-qualification/evidence-matrix.md) as the variant list. For each variant identify the actual Stage observation, the H16-only deterministic evidence, or a gap. A local receipt cannot establish hosted behavior.

| Case and owner | Fixtures and expected public result | Evidence and cleanup | Verdict |
| --- | --- | --- | --- |
| <a id="gate-h17-routes"></a>H17-ROUTES · Edge (ROUTE-01/02) | On both mounted issuers verify exact discovery URLs and capability arrays, canonical methods, aliases including POST without redirect, public-only JWKS, 404 unknown/disabled and 405 with exact Allow. Compare status, body, challenge, cache and redirect against RC1. | Per-issuer route grid and metadata/JWKS fingerprints. Use H16 for cold-store instrumentation. | Planned |
| <a id="gate-h17-grant"></a>H17-GRANT · Issuer and RP (AUTH-01/02, TOKEN-01/02) | Alongside the four journeys, omit offline consent and confirm no refresh. Check selector rejection on both spellings, changed refresh scope, incorrect Basic and ineligible defaults against the wire table. Preserve the trusted callback versus direct error distinction and an eligible client control. | Scope/set and audience equality results, error shapes, mutation counts, cleanup receipts. Record the named enrollment and generation. Link H16 for forced generation races, restarts and stale private writes under ENROLL-01–07. | Planned |
| <a id="gate-h17-isolation"></a>H17-ISOLATION · RP and Issuer (TOKEN-02/03, KEY-01, REVOKE-01) | A→B and B→A with matching synthetic labels. Foreign bearer gives empty 401 invalid_token, foreign code/refresh with valid receiving-client Basic gives 400 invalid_grant. Foreign revoke with valid receiving-client Basic gives empty 200 under healthy lookup. RP rejects wrong issuer/key/audience. | Record one receipt per direction and prove the issuing grant and receiving neighbor still work. Reconcile both after the controls. | Planned |
| <a id="gate-h17-keys"></a>H17-KEYS · Key custodian and RP (KEY-01/02, TOKEN-03) | Observe approved normal rotation on disposable Stage scope. For each purpose record publication ≥60 s before first activation, predecessor availability ≥330 s after switch, independent issuer inventory lifetime ≤60 s, unique purpose match and fresh JWKS. Valid overlapping tokens verify until expiry. At now ≥ exp they fail. | Per-purpose timed public membership and eligible-key verdicts, one bounded unknown-kid refresh, sibling continuity. Link H16 for instrumented boundary/command conflicts. Retire disposable trust on its approved schedule. | Planned |
| <a id="gate-h17-live"></a>H17-LIVE · Edge, Session and Issuer (TOKEN-03, LIVE-01/02/03) | Compare absent bearer (bare 401), ambiguous presentation (400 invalid_request), ID/refresh or definitively invalid/closed bearer (401 invalid_token), and a healthy current bearer (200 with exactly sub). Apply RC1's 403 insufficient_scope to the state-matched live missing-openid case. | Exact empty bodies, challenges, no-store and live neighbor control. Identify where the missing-scope fixture and deterministic B05/final-read ordering are H16-only. Close owned fixtures. | Planned |
| <a id="gate-h17-reuse"></a>H17-REUSE · Issuer and RP (REUSE-01/02) | Observe an uncontested 200 rotation, then replay the predecessor after confirmed release on a fresh grant. Replay and subsequent successor refresh return 400 invalid_grant, successor access is denied online and neighbor remains usable. | Reconcile one healthy rotation with mutation, decision and release receipts. Link H16 for forced close-before-release and dropped-response schedules. Account for every attempt before retry. | Planned |
| <a id="gate-h17-close-live"></a>H17-CLOSE-LIVE · Issuer, Session and RP (REVOKE-01/02, LIVE-03, LOGOUT-01) | Use separate grants for exact owned access revoke, refresh revoke, managed form logout and SDK logout. Revoke gives empty 200, form logout 303 to login, enabled SDK DELETE 204, bad CSRF 403. On acknowledged close the next UserInfo gives 401 invalid_token and later refresh gives 400 invalid_grant. | Observe close before acknowledgment, neighbor survival and both JS/Go offline checks on previously valid access before and at expiry. Record token lifetime ≤300 s and verifier time offset, including up to 330 s elapsed for a 30 s slow verifier. Dispose of protected tokens after the final probe. | Planned |
| <a id="gate-h17-outage"></a>H17-OUTAGE · Stage, Issuer and Session | In separately scoped conditions observe healthy → required authority unavailable → restored. Unknown live status yields empty 503 without challenge. Required token/revoke lookup or settlement failure yields 503 JSON containing only temporarily_unavailable. A healthy owner-local revoke can close during Nextgen outage. | Record no credential/claim/Location, healthy recovery, original settlement and neighbor. Document which fault/order variants were H16-only. Retain a blocker for missing required hosted observations. | Planned |

## Closeout and handoff

| ID | Owner | Acceptance criterion | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h17-w002"></a>H17-W002 | Conformance and CI evidence owners | Using the exact candidate and suite digests, project the four unique successful issuer/RP cells and one official record per scorer invocation. Assert the official issuer set equals {A, B} before scoring twice. Link six separate denial receipts and the public contract results. Record the passing W-001/RC1 match and rejection of independent method/alias, discovery, scope, status and unsupported-claim mutations. | Planned / — |
| <a id="gate-h17-close"></a>H17-CLOSE | Stage, Issuer, Session and RP custodians | Complete the [cleanup ledger](index.md#cleanup-and-interruption) for every grant/session, suite-only registration, temporary trust/access and held target. Attach target/neighbor readbacks, retirements or verified quarantine and post-window identity matches for both issuers. | Planned / — |
| <a id="gate-h17-h18"></a>H17-H18 | H17 reviewer → H18 runtime and release reviewers | Sign dated scope, results, exception dispositions and outstanding owners. Hand over both serving identities and provenance, the case-level report with safe references, cleanup and incident records. H18 compares its independent readbacks on the same pair before combining conformance and operational evidence for the MVP decision. | Planned / — |

On a failed control, unexpected cross-issuer effect or serving drift, identify the exposed case set, stop the affected run and retain the observed failure. Record original and rerun receipts against their actual versions. The reviewer forwards a partial packet with blockers until each required result and its cleanup or authorized containment can be traced. [H18 handoff contents](index.md#h18-handoff)
