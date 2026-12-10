# Hydra signed bearer v1 · wire and claims freeze candidate 1

**Approved RC1 scope · December 8, 2026.** The project decision-maker approved this W-002 wire contract for the two-Worker MVP and its two enrolled relying parties. The receipt identifies the archived matrix, cases and suite image by digest. H16 qualifies native output on the revised signed pair. Approval and pins (local source: `docs/reports/hydra/purpose-rp-pins.json`) · [Original inputs](../../reports/hydra/rc1/README.md) · [Evidence crosswalk](../../reports/hydra/h16-entry.md)

## Wire matrix

`I` is the exact registered HTTPS origin plus `/oauth/<projectId>`, with no trailing slash. `U` is `I + "/userinfo"`. All suffixes below are under I. Every in-scope protocol response, redirect and error carries `Cache-Control: no-store`. Token responses also carry `Pragma: no-cache`. A JSON response uses `application/json`. An empty response has zero body bytes. Alias requests use the same handler, authentication and response as the canonical path, including both POST forms. [ADR 0003](../adrs/hydra/0003-public-routes-and-error-responses.md)

| Method, canonical suffix | Alias | Input and successful response | Cases |
| --- | --- | --- | --- |
| GET `/oauth2/auth` | `/authorize` | Exact registered client and callback, code/query, S256, required openid and optional consented offline_access. Echo supplied state on the final 302 callback. Bind the optional nonce to the code. | ROUTE-01, AUTH-01/02, TOKEN-02 |
| POST `/oauth2/token` | `/token` | URL-encoded form and confidential Basic. Code requires original redirect and verifier. Refresh requires an eligible single-use opaque predecessor. Return 200 with Bearer token_type, signed access_token and id_token, integer expires_in and the granted scope string. Return an opaque refresh_token only on offline-eligible code or successful rotation. | AUTH-01/02, TOKEN-01/02, REUSE-01/02 |
| POST `/oauth2/revoke` | `/revoke` | URL-encoded form, Basic, one nonempty token, optional advisory token_type_hint. Exact owned access or refresh credential closes only its grant. Return empty 200 after durable local close. Under complete, healthy lookup, repeat, unknown, modified and foreign credentials also return empty 200. | REVOKE-01/02 |
| GET `/userinfo` | — | One bearer in the Authorization header. Return 200 JSON containing exactly the verified subject, which the RP compares with the ID token. | LIVE-01/02/03, TOKEN-03, LOGOUT-01 |
| GET `/.well-known/openid-configuration` | — | Return 200 with the discovery fields below for the admitted signed composition. | ROUTE-02 |
| GET `/.well-known/jwks.json` | `/jwks` | Return 200 JSON with keys from this issuer's eligible public verification set and their overlapping generations. | ROUTE-02, KEY-01/02 |

Browser routes under I are GET `/phase0/login`, GET `/phase0/continue`, POST `/phase0/accept`, and GET/POST `/phase0/consent`. Managed logout uses the registered app origin. Form POST `/logout` returns 303 to login on success. The enabled SDK DELETE `/__nextgen/api/v1/sessions/me?project_id=<projectId>` returns 204 on success. Bind session and CSRF, deny bad CSRF with 403 and close applicable grants before credential-dependent session deletion and acknowledgment. The existing login, asset and session allowlist stays scoped to the app. [Edge SPEC](workers/edge.md) · [ADR 0004](../adrs/hydra/0004-refresh-rotation-and-revocation.md)

| Boundary, in evaluation order within each surface | Public failure |
| --- | --- |
| Unknown origin/project, path, alias, disabled capability | Empty 404. An enabled path with the wrong method gives empty 405 and Allow listing its permitted methods. |
| Authorize before trusting the client/redirect | Direct 400 JSON with only error=invalid_request and no Location. Unsupported response mode gives direct empty 400 without Location. |
| Trusted authorization callback | 302 to registered redirect with error and original state if supplied. Missing/plain/malformed S256 or any resource/audience selector → invalid_request. Missing/disallowed scope → invalid_scope. Unsupported response type → unsupported_response_type. User refusal or ineligible default → access_denied. |
| Token/revoke form parse or validation failure | 400 JSON with only error=invalid_request for unsupported media type, duplicate sensitive fields or missing required fields. On token, presence of resource or audience is invalid even if empty, repeated or exactly U. |
| Well-formed token/revoke request, unsupported or failed client auth | 401 JSON with only error=invalid_client and `WWW-Authenticate: Basic realm="hydra"`. Authenticate before credential lookup. |
| Token grant failure | 400 JSON with only error=invalid_grant for bad verifier, replay, expiry, closure or ineligible stored audience. Unsupported grant type → unsupported_grant_type. Explicit refresh scope differing from the stored set → invalid_scope. |
| UserInfo ambiguous/malformed/oversize presentation | First reject query/body credentials, duplicate or comma-joined Authorization, empty Bearer or a header value over 8,192 bytes. Empty 400, `WWW-Authenticate: Bearer error="invalid_request"`. |
| UserInfo absent credential or a single unsupported scheme | Empty 401, `WWW-Authenticate: Bearer`. |
| UserInfo bearer fails validation or definite live eligibility | Empty 401, `WWW-Authenticate: Bearer error="invalid_token"`. Includes expiry, scope/receipt mismatch and a committed earlier close. |
| UserInfo live and current, missing openid | Empty 403, `WWW-Authenticate: Bearer error="insufficient_scope", scope="openid"`. Exercise with controlled state-matched issuance. |
| Required authority unavailable or settlement unknown | 503, no challenge, Location, credential or claim. Token/revoke JSON contains only error=temporarily_unavailable. Other protocol routes have an empty body. Healthy local revoke needs no Nextgen read. |

Discovery advertises exactly issuer=I and authorization_endpoint, token_endpoint, revocation_endpoint, userinfo_endpoint and jwks_uri at the canonical URLs above. The capability arrays are response_types_supported=[code], response_modes_supported=[query], grant_types_supported=[authorization_code, refresh_token], token_endpoint_auth_methods_supported and revocation_endpoint_auth_methods_supported=[client_secret_basic], code_challenge_methods_supported=[S256], subject_types_supported=[public], id_token_signing_alg_values_supported=[RS256], scopes_supported=[openid, offline_access]. The opaque Prototype retains its own discovery contract. Dynamic registration, public introspection, Admin and RP-initiated logout have no public route or advertised endpoint in this profile. [Discovery contract](../adrs/hydra/0003-public-routes-and-error-responses.md)

## Signed claims matrix

| Field | Access, code and refresh | ID on code | ID on refresh |
| --- | --- | --- | --- |
| Serialization and protected header | Compact JWS, RS256, nonempty issuer-scoped kid, required typ=at+jwt | Compact JWS, RS256, distinct ID-purpose kid, typ absent or JWT | Same ID rules |
| iss, sub | Exact I, stable opaque issuer subject | Same issuer and subject | Same issuer and subject |
| aud | JSON singleton array [U] | JSON singleton array [registered client_id] | Same |
| client_id, scope | Registered client, one space-delimited string of unique effective scopes in lexical order | Both absent | Both absent |
| iat, exp, jti | Integer NumericDates, 0 < exp−iat ≤ 300 seconds, new opaque issuer-unique jti each mint | Same | Fresh dates and jti under same bounds |
| auth_time | Absent | Verified authentication time | Original verified authentication time |
| nonce | Absent | Exact supplied value, absent if omitted | Absent |
| at_hash | Absent | Base64url without padding of the left 128 bits of SHA-256 of the accompanying compact access token's ASCII bytes | Recompute for the new access token |
| rat | Absent | Optional integer original request time on pinned native path | Same |
| Additional headers/claims | Closed allowlist. Omit nbf, scp, ext, profile data and internal IDs | Omit azp, profile data and other claims | Same |

Verify exact issuer and expected purpose from trusted configuration. Require a unique eligible public RSA key of at least 2,048 bits and exactly kty=RSA, use=sig, alg=RS256, kid, n and e. Authenticate the separate per-issuer inventory, bind revision, issue time and exclusive expiry to kid, purpose and RFC 7638 SHA-256 thumbprint, then compare fresh public JWKS membership and material. Distinct keys and kids serve access and ID. Cap inventory lifetime at 60 seconds. Permit one bounded refresh for an unknown kid. Publish a new key at least 60 seconds before use and keep the predecessor public at least 330 seconds after switching. Reject iat > now+30 and now ≥ exp with no expiry grace. A verifier up to 30 seconds slow can accept a 300-second token for up to 330 elapsed seconds. [ADR 0001](../adrs/hydra/0001-signed-token-format-and-keys.md)

## Grant and live decision matrix

The December 8 amendment requires fresh consent after a client is re-enrolled. The original RC1 cases retain their approved digest. H16 also records [ENROLL-01–07](../adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md#supplemental-conformance-cases).

| Point | Data and authoritative decision | Cases |
| --- | --- | --- |
| Enrollment and consent | Private version-checked enrollment persists eligible U per (I, client_id) in Issuer SQLite. Legacy clients start unenrolled. Consent records exactly [U], effective scopes and the current enrollment generation. Clearing permanently retires that generation. Any explicit audience/resource selector on either authorize/token spelling is rejected before mutation. | AUTH-02, TOKEN-02 |
| Code and refresh | At final release recheck stored and currently eligible [U] and matching issuer/client enrollment generation. Refresh scope may be omitted or repeat the stored set. Zero reuse grace. Cap each new refresh at 24 hours from mint and at grant/session eligibility. | TOKEN-01/02, REUSE-01/02 |
| Live bearer | Validate presentation and signed bytes → resolve requester and exact released receipt → compare issuer, client, subject, recorded scopes, active access row, epoch and project generation → B05 current session → final local read of admission, client default and enrollment generation, expiry, key eligibility, receipt and fences → enforce openid. Reads create no keys, credentials or positive cache. | TOKEN-03, KEY-01, LIVE-01/02/03 |
| Refresh replay and revoke | Healthy valid first rotation settles once. Close before release suppresses credentials. Release first permits one success and reuse closes that grant. Count mutation, decision and delivery separately, including a dropped response. A recognized revoke acknowledges committed owner-local denial, retry reconciles the same close, and a neighbor stays live. | REUSE-01/02, REVOKE-01/02 |
| Logout and offline expiry | Managed logout closes the bound session's grants before acknowledging. A prior valid offline JWT can verify until its own expiry. Online checks see committed closure at their next decision. | LIVE-03, LOGOUT-01 |

[ADR 0002](../adrs/hydra/0002-resource-audiences-and-live-authorization.md) · [ADR 0004](../adrs/hydra/0004-refresh-rotation-and-revocation.md) · [Case definitions and expected verdicts](../adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases)
