---
status: accepted
date: 2026-12-08
---

# ADR 0001 · What signed token format and key policy should Hydra use?

## Context and Problem Statement

H15/W-002 must specify what Hydra signs, what a relying party can validate, and how routine rotation affects tokens already issued. The pinned native Hydra experiment exercised RS256 but did not qualify the hosted signed profile. [Issuer signed issuance](../../hydra/workers/issuer.md#signed-access-issuance) · [JWT experiment](../../../reports/hydra/jwt-experiment.md)

## Decision Drivers

Use the pinned Hydra/Fosite signing path. Give access and ID tokens distinct validation rules. Keep identities and internal authorization state out of portable access tokens. Bound the lifetime of issued tokens and retain the signed Worker upload below 55 MiB.

## Considered Options

- Sign scoped access tokens with RS256 and a dedicated access-token key. Set an explicit JWT access-token type and a minimal claim set.
- Retain the upstream JWT defaults and distinguish token use by key and verifier context.
- Keep access tokens opaque until a signed profile can pass qualification.

## Decision Outcome

The project decision-maker accepted the enrolled-RP key-purpose policy on December 8, 2026. The project decision-maker subsequently approved RC1, including the token serialization and timing details below. `I` is the exact registered issuer URL, and `U` is its UserInfo resource URI as defined in [ADR 0002](0002-resource-audiences-and-live-authorization.md).

| Field | Signed access token | ID token issued on code exchange or refresh |
| --- | --- | --- |
| Protected JOSE header | `alg: RS256`, `typ: at+jwt`, nonempty issuer-scoped `kid` | `alg: RS256`, nonempty issuer-scoped `kid` from a distinct key, `typ` absent or exactly `JWT` |
| `iss` | Exact `I` | Exact `I` |
| `sub` | Stable opaque subject within `I` | Same subject as the corresponding access token and UserInfo response |
| `aud` | Singleton array `[U]` | Singleton array with the registered OAuth client ID. `azp` is omitted. |
| `client_id` | Registered client ID recorded on the grant | Omitted. The client is identified by `aud`. |
| `iat`, `exp` | Integer NumericDates. At most 300 seconds apart. | Integer NumericDates. At most 300 seconds apart. |
| `jti` | New unique opaque string per issuer and mint, including refresh | New unique opaque string per issuer and mint |
| `scope` | One space-delimited string of unique effective scope names in lexical order | Omitted |
| `auth_time`, `nonce`, `at_hash` | Omitted | `auth_time` is the verified authentication time. On code exchange, echo the exact `nonce` when supplied. Omit `nonce` on refresh. Include `at_hash` for the accompanying access token using the OIDC RS256 calculation. |
| Other claims | Omit `nbf`, `scp`, `ext`, direct profile attributes and internal identifiers | Allow integer `rat` when emitted by the pinned ID-token path as the original request time. Omit other claims, including profile attributes and internal identifiers. |

The access profile requires compact JWS with exactly the listed claims. Reject unexpected protected headers, embedded or remote key selectors, unsigned tokens and signature algorithm substitution. Resolve the key in issuer-scoped state by `kid` and token purpose. Each signing key uses RSA with a modulus of at least 2,048 bits. Publish only eligible public keys, with `kty: RSA`, `use: sig`, `alg: RS256`, `kid`, `n` and `e`. IDs are unique across both key purposes within an issuer. Keep private material encrypted in the Issuer SQLite DO. Edge has no signing or key-management binding. A public JWK identifies an eligible verification key. Both purposes have the same public `use` and `alg`. The two enrolled RPs authenticate a separate inventory through preconfigured trust. Each authenticated record binds the canonical issuer, inventory revision and issue/expiry times to entries containing kid, access/ID purpose and RFC 7638 SHA-256 thumbprint. Check the exact public RSA key against that thumbprint and JWKS membership. Use the trusted issuer and expected token purpose from verifier configuration. Reject expired, unauthenticated, conflicting or foreign records. Allocate distinct key material and kids across purposes within the issuer. The public JWKS remains the union across overlapping generations of both purposes.

A verifier allows `iat` at most 30 seconds ahead of its clock, rejects `exp <= iat`, and denies at `now >= exp` with zero expiry grace. An Issuer mints within the applicable verified grant and session bounds. Qualify approved offline verifiers within 30 seconds of the issuer clock. The maximum acceptance window is 300 seconds from mint on the issuer clock and up to 330 elapsed seconds if an approved verifier's clock is slow by the full margin. An inventory is usable for at most 60 seconds from issue, with expiry exclusive. An unknown kid permits one bounded refresh from the configured issuer's trusted provisioning source. Reject if the required refresh fails or still cannot resolve the key. An RP can use independently provisioned public key material within its freshness window. Qualification compares it with a fresh fetch of the public no-store JWKS. Publish a replacement at least 60 seconds before activation. Stop signing with the old key at activation and keep its public verification key eligible for at least 330 seconds after that point. Apply the same envelope to both signing purposes, including independent rotations. Emergency retirement follows H19.

The native access-session header helper supplies `kid`. The native code supports a configurable `nbf` and multiple scope representations. The ID-token signer already emits a `jti`, and the native refresh path can issue a new ID token. Confirm the exact serialized contract on the H16 artifact. If configuration cannot emit `at+jwt` or the proposed claims, the Issuer owner scopes a narrow signing-path change with a new candidate digest. The wire choices are informed by RFC 9068. Qualification applies to this specific profile. [RFC 9068](https://www.rfc-editor.org/rfc/rfc9068.html) · [Pinned Hydra access-session source](https://raw.githubusercontent.com/ory/hydra/0b84568fffccf151dc5e6c7955fdfb738555bf4b/oauth2/session.go) · [OIDC ID token](https://openid.net/specs/openid-connect-core-1_0.html#IDToken)

### Consequences

Token use can be checked by type, key purpose and audience. The signed subject and client identifiers are correlatable within an issuer. Treat them as sensitive. Changing the upstream token shape can add maintenance and verification work to H16.

### Confirmation

Run TOKEN-01 through TOKEN-03 and KEY-01 through KEY-02 against the selected candidate. Include genuinely expired signed tokens and compare key state before and after read failures. [Proposed conformance cases](0005-conformance-and-h16-gate.md#hydra-conformance-cases)

## Pros and Cons of the Options

- **Explicit signed profile** gives independent verifiers a small contract and clear token-use separation. Hydra may need a scoped change to emit it.
- **Upstream defaults** reduce fork maintenance. The resulting header and claim representation need their own pinned verification contract.
- **Opaque access tokens** preserve the Prototype shape. They cannot satisfy the independent signed-token proof in H16.

## More Information

### H16 qualification

RC1 freezes the JOSE, claim and time rules. The local predecessor emitted incompatible code and refresh tokens. H16 qualifies the corrected native signing path and package size on its own manifest. [Adapter results and enrollment inputs](../../../reports/hydra/purpose-rp-local.md)
