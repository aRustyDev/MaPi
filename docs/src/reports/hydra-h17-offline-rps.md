# H17 offline relying-party preparation

December 4, 2026. The [offline fixture](../../../src/experiments/hydra-rp-offline/README.md) passed with independent Node and Go clients against two in-process synthetic issuer origins. H17 hosted conformance remains gated. The worktree started at `c49ebe31891b5550dd2c16eaaea7436367e1c6b1` on `codex/hydra-h17-offline-rps-c49ebe3`. The retained opaque Prototype [manifest](hydra-staging-review-candidate.json), SHA-256 `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`, supplied context only. The exercise used ephemeral IPv4 loopback ports and no Wrangler, Cloudflare, Hydra, Nextgen, or OIDF execution.

## Offline results

| Client | Project A | Project B |
| --- | --- | --- |
| Node standard-library RP | Own discovery, S256 and Basic code exchange, RS256 ID and fixture access token validation, and GET userinfo passed. B's ID token and UserInfo request were denied. | Own journey passed. A's ID token and UserInfo request were denied. |
| Independent Go OAuth2 and OIDC RP | Own journey and B-to-A denial passed. | Own journey and A-to-B denial passed. |

Both fixture issuers used the same client and subject IDs, separate randomly generated signing keys and client secrets, distinct audience strings and distinct userinfo markers. Each RP checked the callback and state, ID-token nonce, issuer signature and audience, fixture access-token signature, audience and subject, and project-local userinfo. The Go client used `oauth2.Config` to construct S256 and use Basic authentication, and `go-oidc` for discovery, token checks and UserInfo. The JS RP used Node's own crypto, HTTP and fetch APIs with no npm dependencies. The clients share the mock issuer only. The mock's RS256, single resource audience, 60-second expiries, `openid` scope and routes are fixture choices pending the H15 owner decision. The test exercises fresh signed fixture tokens and does not establish an expiry-boundary result.

| Source or dependency | Pin |
| --- | --- |
| [Node RP and synthetic server](../../../src/experiments/hydra-rp-offline/offline.test.mjs) | `0988fc55f33aad8d0aa817de1c3c134a968b94a6cbe25191931545f8856e65ff` |
| [Go RP](../../../src/experiments/hydra-rp-offline/rp.go) | `02f2ccad7b9ac93451dbc1c777b81ce205d3fda54d5e1d7c921a113103ed0633` |
| [Go module](../../../src/experiments/hydra-rp-offline/go.mod) and [checksum lock](../../../src/experiments/hydra-rp-offline/go.sum) | `49d47733f214fa2efd518cb377bb6de1527d2568782133147067fc4e9e719490` and `7acda698d4720cc38685ecedca3c3b358eba38387808d83c10d77d9209d42a15` |
| Go modules | `github.com/coreos/go-oidc/v3@v3.21.0`, `golang.org/x/oauth2@v0.38.0`, indirect `github.com/go-jose/go-jose/v4@v4.1.4`. [CoreOS dependency file](https://github.com/coreos/go-oidc/blob/v3.21.0/go.mod) · [Go OAuth2 package](https://pkg.go.dev/golang.org/x/oauth2@v0.38.0) |
| [Offline recipe](../../../src/experiments/hydra-rp-offline/.justfile) | `df8f52ce9ce4b7138cfd6f4a20221ecaf879dd3e10abbe3e85a7a212c02d1e24` |

Pinned Go modules downloaded from the public proxy into the lane's isolated module cache and passed `go mod verify`. With Go 1.26.9 and Node 26.14.0 on macOS arm64, `just -f src/experiments/hydra-rp-offline/.justfile test <lane-build-dir>` built using `GOPROXY=off` and `-mod=readonly`. The Node test reported 3 passes including the JS and Go subtests, with no failures or skips. The sandbox's initial bind returned `EPERM`. The approved retry bound only ephemeral IPv4 loopback ports.

## Hosted matrix

Every cell is awaiting the same signed H16 candidate and owner-approved profile. Register both RPs at each project with separate callback, secrets, cookies, code, state, nonce, and PKCE verifier. Reuse synthetic identifiers across projects to check issuer, audience, key and data isolation. Supply exact origins, project/route generations, expected issuers, approved route and alias map, signing algorithms and key overlap, client and resource audiences, scope-to-claim map, online revocation status and offline expiry boundaries from the signed profile. Keep raw identity and secret inputs in protected custody.

| Independent RP | Approved project A origin | Approved project B origin |
| --- | --- | --- |
| JavaScript Hydra browser RP | A/JS pending. Official Nextgen browser and consent, own grant and UserInfo, B-to-A denial. | B/JS pending. Official Nextgen browser and consent, own grant and UserInfo, A-to-B denial. |
| Go `go-oidc` and `x/oauth2` RP | A/Go pending. Independent discovery, callback, code exchange, signed validation and both own/foreign live checks. | B/Go pending. Independent discovery, callback, code exchange, signed validation and both own/foreign live checks. |

The existing [Hydra browser RP](../../../scripts/test-hydra-hosted-rp.mjs) at this baseline has SHA-256 `3923f9333fdd972fbb538644627853e4deaedd61475ecc10db588312e2cd0b6b` and its [npm lock](../../../package-lock.json) has SHA-256 `5d4f418fa25a77a130943e6e89a28b82e13bd9b37e45465c5dd93f0781f9fc2f`. The [historical RP rehearsal](hydra-hosted-rp-readiness.md) used different bytes. Establish both hosted runners and source and dependency closure on H16, including the approved Nextgen login and consent entry path for the Go RP. The offline Go executable accepts loopback fixture URLs only, and the existing browser RP's prior observed behavior is scoped to the recorded rehearsal.

For each cell, capture the manifest, profile, RP source and dependency hashes, expected and observed endpoint shape, and redacted case ID and result. Score actual signed audience and scope, method/alias and metadata drift, distinct keys and valid overlap and retirement, UserInfo, logout, live revocation and authority outage, and offline expiry. Join the H15-approved official OIDF suite version, plan and variants with redacted module results. Check provider Worker versions, deployments, namespace and binding identities and asset hashes before and after. Hold on deployment drift or missing cases. H18 consumes this matrix on the identical signed versions. [H17 stage and stop point](../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-17-hosted-bearer-conformance.md) · [#134](https://github.com/aRustyDev/MaPi/issues/134) · [#191](https://github.com/aRustyDev/MaPi/issues/191)

H17 stops here with two pinned offline fixtures and a four-cell matrix. Hosted work requires H14 Prototype acceptance, H15 owner-approved profile and suite, H16 signed package and local case matrix, authorized isolated projects, and H11/H12-equivalent provenance and operator review of the actual signed deployment. The profile, candidate and deployment inputs are still outstanding.
