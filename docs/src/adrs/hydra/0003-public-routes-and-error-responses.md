---
status: accepted
date: 2026-12-08
---

# ADR 0003 · Which public routes and responses should the signed profile expose?

## Context and Problem Statement

Edge owns the registered issuer hostname and allowlist. Issuer owns the protocol decisions and responses. H15 must agree on exact methods, aliases, discovery and public errors before H16 can expose UserInfo. [Edge response contract](../../hydra/workers/edge.md#public-response-contract)

## Decision Drivers

Preserve the established authorization-code clients and route aliases. Keep the wire contract deterministic across projects and releases. Separate malformed input, authentication failure, denial and authority failure without exposing private state.

## Considered Options

- Keep the scoped GET-only authorization and UserInfo surfaces, confidential Basic credentials and mandatory S256.
- Add OIDC Core method parity and revisit client authentication support for a separately scoped conformance target, with S256 still mandatory.
- Remove compatibility aliases from the signed profile.

## Decision Outcome

On December 8, 2026 the project decision-maker accepted GET-only authorization and UserInfo, confidential Basic and mandatory S256 for the scoped MVP. The project decision-maker subsequently approved the RC1 wire matrix. All paths in the table are suffixes of the exact issuer `I` in [ADR 0002](0002-resource-audiences-and-live-authorization.md). Edge dispatches aliases internally to the same owner. Advertise only canonical URLs.

| Method | Canonical suffix | Alias | Contract |
| --- | --- | --- | --- |
| GET | `/oauth2/auth` | `/authorize` | Registered confidential client and exact redirect URI. `response_type=code`, query response mode, mandatory S256, exact optional `state` echo and optional OIDC `nonce`. |
| POST | `/oauth2/token` | `/token` | URL-encoded form and `client_secret_basic`. Allow `authorization_code` with the original redirect and a valid S256 verifier, or `refresh_token` under ADR 0004. |
| POST | `/oauth2/revoke` | `/revoke` | URL-encoded form and `client_secret_basic`. Follow ADR 0004 for eligibility and acknowledgement. |
| GET | `/userinfo` | None | Bearer header only. Run live authorization through the approved Issuer. |
| GET | `/.well-known/openid-configuration` | None | Exact issuer metadata below. |
| GET | `/.well-known/jwks.json` | `/jwks` | Eligible public keys for this issuer only. |

Retain `GET /phase0/login`, `GET /phase0/continue`, `POST /phase0/accept`, and `GET` and `POST /phase0/consent` under `I` as browser flow routes. Managed form logout and the enabled project-origin SDK session DELETE stay on their existing allowlisted routes. Public introspection, dynamic registration, Hydra Admin, RP-initiated logout and implicit, hybrid, client-credentials and device grants are outside v1. Edge's approved browser and asset routes remain governed by its Worker spec. [Edge route scope](../../hydra/workers/edge.md) · Existing ingress method allowlist (local source: `worker/hydra-ingress.js`)

The signed discovery document exposes `issuer`, `authorization_endpoint`, `token_endpoint`, `revocation_endpoint`, `userinfo_endpoint` and `jwks_uri` using the canonical values above. Its exact capability entries are:

| Field | Value |
| --- | --- |
| `response_types_supported` | `["code"]` |
| `response_modes_supported` | `["query"]` |
| `grant_types_supported` | `["authorization_code","refresh_token"]` |
| `token_endpoint_auth_methods_supported`, `revocation_endpoint_auth_methods_supported` | `["client_secret_basic"]` |
| `code_challenge_methods_supported` | `["S256"]` |
| `subject_types_supported` | `["public"]` for the stable opaque issuer subject |
| `id_token_signing_alg_values_supported` | `["RS256"]` |
| `scopes_supported` | `["openid","offline_access"]` |

Edge and Issuer expose the signed metadata only when the exact composition qualifies the advertised routes and owner bindings. The Prototype keeps its narrower metadata until then. Return `Cache-Control: no-store` on every in-scope protocol response, including redirects and errors, and `Pragma: no-cache` on token responses. The JWKS `no-store` rule applies to the alias. Enrolled RPs receive independently authenticated inventory as specified in [ADR 0001](0001-signed-token-format-and-keys.md#decision-outcome). Protocol JSON objects use `application/json`. Public responses carry no internal reason, identifiers or credentials beyond the permitted success payload.

| Surface and condition | RC1 wire response |
| --- | --- |
| Unknown origin/project, path or disabled capability | `404`, empty body. A recognized and enabled path with a wrong method returns empty `405` with `Allow`. |
| Authorize before trusted client and redirect are established | Direct `400` JSON `{"error":"invalid_request"}`, with no redirect. |
| Authorize with an unsupported response mode | Direct empty `400`, with no redirect. |
| Authorize with a trusted callback | `302` to the exact registered callback. Return `code` on success or `error` on recoverable user/protocol denial, and the original `state` if supplied. Missing, plain or malformed PKCE and explicit audience selectors use `invalid_request`. Missing or disallowed scope uses `invalid_scope`. Other response types use `unsupported_response_type`. User refusal or an ineligible client resource default uses `access_denied`. Required authority failure uses direct `503`. |
| Token success | `200` JSON with `token_type: "Bearer"`, signed `access_token`, integer `expires_in` for the released token, space-delimited `scope`, and `id_token` for the approved code and refresh flows. Include an opaque `refresh_token` on an eligible code exchange and every successful rotation. |
| Token/revoke with an unparseable or malformed form | `400` JSON `{"error":"invalid_request"}`. This includes unsupported form media types, duplicate security-sensitive fields and missing required operation fields. A token request with `resource` or `audience` also uses `invalid_request`. |
| Token/revoke with failed or unsupported client authentication on a well-formed request | `401` JSON `{"error":"invalid_client"}` and `WWW-Authenticate: Basic realm="hydra"`. |
| Token request with a known bad, replayed, expired or closed grant, bad verifier or an audience policy that no longer permits the grant | `400` JSON `{"error":"invalid_grant"}`. Unsupported grant type uses `unsupported_grant_type`. An explicit refresh scope set differing from the stored grant uses `invalid_scope`. |
| UserInfo bearer absent or a single unsupported authorization scheme | `401`, empty body and `WWW-Authenticate: Bearer`. |
| UserInfo ambiguous, malformed or oversized credential presentation | `400`, empty body and `WWW-Authenticate: Bearer error="invalid_request"`. Reject query or body credentials, duplicate or comma-joined Authorization, an empty Bearer value, and Authorization values over 8,192 bytes. This check precedes interpreting a single authorization scheme. |
| UserInfo one bearer with an invalid token under healthy authority | `401`, empty body and `WWW-Authenticate: Bearer error="invalid_token"`. Wrong use, foreign or expired token, ineligible or closed grant and definitively absent receipt or key fall here. |
| UserInfo valid and live bearer lacks `openid` | `403`, empty body and `WWW-Authenticate: Bearer error="insufficient_scope", scope="openid"`. |
| UserInfo authorized | `200` JSON with exactly `sub`. |
| Revoke acknowledged | Empty `200` under [ADR 0004](0004-refresh-rotation-and-revocation.md). |
| Enabled protocol route times out or required authority cannot decide | `503`, with no redirect, credential, claim or auth challenge. Token and revoke use JSON `{"error":"temporarily_unavailable"}`. Other routes use an empty body. |

### Consequences

Canonical metadata and the aliases can be checked together. The public methods intentionally reflect the scoped profile. OIDC Core requires support for both GET and POST at the authorization and UserInfo endpoints. The scoped profile therefore carries a standards gap that is accepted for the scoped MVP. [OIDC authentication request](https://openid.net/specs/openid-connect-core-1_0.html#AuthRequest) · [OIDC UserInfo](https://openid.net/specs/openid-connect-core-1_0.html#UserInfo) · [Bearer challenge rules](https://www.rfc-editor.org/rfc/rfc6750#section-3.1)

### Confirmation

Compare every advertised URL to the approved origin and the same running composition's allowlist. Exercise methods and aliases, denied redirects, successful callbacks, PKCE, stable JSON/error headers, and no-store on all public outcomes. [Proposed conformance cases](0005-conformance-and-h16-gate.md#hydra-conformance-cases)

## Pros and Cons of the Options

- **Scoped methods with aliases** preserve current callers and give H16 a small ingress surface. The profile cannot claim full OIDC Core method support.
- **Adding method and client-auth parity** improves standards coverage. It changes the ingress and threat model and needs a new qualified matrix.
- **Removing aliases** reduces route drift. It breaks the compatibility paths described in the current specs.

## More Information

### H16 qualification

RC1 freezes the methods, aliases, response and header shapes, 8,192-byte limit and discovery fields. H16 verifies the signed composition serves these exact bytes. [Adapter results and enrollment inputs](../../../reports/hydra/purpose-rp-local.md)
