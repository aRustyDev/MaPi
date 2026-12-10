---
status: accepted
date: 2026-12-08
---

# ADR 0002 · Which audiences can Hydra issue, and what requires a live check?

## Context and Problem Statement

The prototype JWT experiment exercised signed access tokens before an audience policy existed. The MVP must distinguish an access token intended for an issuer's UserInfo resource from an ID token intended for a client, and deny live use after authoritative closure. [Issuer live-check spec](../../hydra/workers/issuer.md#live-bearer-checks-and-get-userinfo) · [JWT experiment](../../../reports/hydra/jwt-experiment.md)

## Decision Drivers

Preserve issuer and client isolation even when projects reuse IDs. Require the live owner to decide every online protected response. Make the offline exposure reportable and keep claims and secrets out of public ingress state.

## Considered Options

- Give each eligible client one default resource, the canonical UserInfo URI, and require live authorization for UserInfo.
- Allow explicit per-request selection among multiple registered resource audiences.
- Accept a correctly signed, unexpired token for UserInfo using local verification alone.

## Decision Outcome

The project decision-maker approved the RC1 per-client resource and live-check contract. The selected MVP verifier cohort and local revocation acknowledgment apply to these cases.

- `I = https://<registered-origin-host>/oauth/<projectId>`, using the exact registered HTTPS issuer origin and canonical path with no trailing slash. `U = I + "/userinfo"`. JWT audience matching is exact. One project's `U` cannot satisfy another project's policy.
- Store one eligible default resource per `(I, client_id)` in Issuer SQLite, with the client and its scope policy. Provisioning requires explicit signed-profile enrollment on the private client writer. Derive U only from registered I and commit it with client eligibility. Legacy clients remain unenrolled until an authorized version-checked policy change. Clearing the default permanently retires its private issuer/client enrollment generation. Dependent signed grants fail at the next owner check, including after re-enrollment to the same URI. Fresh consent binds a new grant to the new generation. [Accepted amendment and supplemental cases](0018-grant-eligibility-after-client-reenrollment.md#amendment-to-adr-0002) The authorization request omits `resource` and `audience`. Reject either parameter on authorize or token with `400 invalid_request` or the validated redirect equivalent defined in [ADR 0003](0003-public-routes-and-error-responses.md). Consent binds `[U]` and the effective scopes to the exact grant. A missing or ineligible default denies grant creation and yields no token. Code exchange and refresh require exact `[U]` from the stored grant and current client policy. There is no widening on refresh.
- Support `openid` and consented `offline_access`. Require `openid` for the public authorization-code profile. Release a refresh token only if `offline_access` was granted. UserInfo requires `openid` and returns only `{"sub":"<issuer-bound subject>"}`. The RP compares this value with the verified ID token before using it. Additional scopes, resources and claims require a new profile decision.
- Edge passes one bounded bearer header to B03 and resolves the project and issuer from the route. Issuer validates the entire token under [ADR 0001](0001-signed-token-format-and-keys.md). Then resolve the pinned Fosite requester, require the exact released signature-linked receipt, check issuer, client, subject, scope, active access row, grant epoch and project generation, and obtain current B05 Session status on the bound tuple. The signature digest is a private correlation key used after signature verification. Missing or mismatched records deny use. Unavailable mandatory reads return a bounded unavailable result.
- After B05, Issuer performs a final local read turn for admission, client default eligibility, expiry, key eligibility, receipt, row and grant/session fences. A closure committed before that decision wins. A response authorized before the close can arrive afterward. Evaluate insufficient scope only after the remaining live checks pass. Treat the path as read-only, with no key generation, credential recreation or positive-result cache.
- UserInfo is the sole public live bearer route in this version. An approved offline verifier may validate exact issuer, purpose, key, audience, expiry and claims for fixture scoring under ADR 0001. Its result says the signed artifact is valid for the allowed resource at that time. It can continue to verify a previously issued JWT until expiry after live closure. It conveys no live authorization and cannot backstop an unavailable Issuer or Session.

### Consequences

A project can qualify two independent RPs with one resource contract. Adding a different audience, enabling public introspection, or relying on offline verification for an application permission requires explicit scope approval. Bearer checks add a private authority call and can return unavailable during failures.

### Confirmation

Use the same synthetic client ID and subject label on two isolated origins with distinct issuer state and keys. Cover cross-origin denial, an otherwise eligible missing-scope fixture, missing or unreleased receipts, stale generation, authority failure, and closure between B05 and the final owner-local decision. A test-only scope fixture must contain a correctly signed token and matching controlled state. The public mint path still requires `openid`. [Proposed conformance cases](0005-conformance-and-h16-gate.md#hydra-conformance-cases)

## Pros and Cons of the Options

- **Single default with live authorization** provides one portable audience and a clear point after which closed credentials are denied. It requires per-client provisioning and current authority on every live read.
- **Explicit resource selection** supports more resource servers. It adds consent, request parsing and refresh policy to H16.
- **Signature-only UserInfo** reduces read latency. It cannot enforce current session or grant eligibility after closure.

## More Information

### H16 qualification

RC1 fixes the sole eligible default [U], private enrollment, claim allowlists and UserInfo check order. H16 proves these rules on the revised signed pair. Hosted qualification needs actual enrolled issuer, client and trust references. [Adapter results and enrollment inputs](../../../reports/hydra/purpose-rp-local.md)
