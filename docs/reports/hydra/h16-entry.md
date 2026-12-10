# H16 entry review · December 8, 2026

**H08 is matched. The official release image and independent RP baselines are pinned.** The project decision-maker subsequently approved RC1 and the corrected ARM64 image. The [dated adapter receipt](purpose-rp-local.md) records the implemented revisions, real-consent results and remaining Stage enrollment inputs. The new Worker measurements belong to local H16. The four hosted RP scores and two issuer discovery results belong to H17.

| Review item | Immutable input |
| --- | --- |
| Wire, claims and decision order | [Freeze candidate 1](../../src/hydra/h16-wire-and-claims.md), SHA-256 `29616749e63969fc744be26e12a90e0de41097e5dc88ede778c186a38e00c01c` |
| All 17 case definitions | [ADR 0005 case table](../../src/adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases), SHA-256 `9729769dc3b875b0602d05a24ce38afcdfd43d2833da595806871f4169fe2497` over the UTF-8 case rows in table order, each including its LF |
| Qualification inputs | RC1 input manifest (local source: `docs/reports/hydra/h16-inputs.json`), SHA-256 `ba2794ee9b16afd06f07444ff2987bfcea15f16341eeee61aa2abf02c3b951ea`, binds the matrix, cases, design fixtures, RP sources and locks, official image and individual H08 receipts. Null entries identify unfilled enrollment and scored-runner inputs. |

The checkout is based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab` with local December 8 ADR and fixture changes. Owner `aRustyDev` approved v0.1.0 at `8dd57e7317211c73dac2f3f23b251b805c1911a8` on December 5. Its signed candidate completed local H16 with manifest `fa5632980f557fbc3d732ffeae097498810c84f4e4cc5124b7d2d82a74a05941`. Its expiry, settlement, rebuild and size receipts apply to that profile. [Original sign-off](https://github.com/aRustyDev/MaPi/issues/191#issuecomment-7433728849) · [Historical dispatch](https://github.com/aRustyDev/MaPi/blob/656877ba59daa0d67fd86de111c6efe1ae8c19c1/docs/src/reports/hydra-h16-local-dispatch.md) · [Historical signed results](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/hydra-h16-signed-bearer-local.md)

Use the [local qualification runbook](../../src/hydra/h16-local-qualification/index.md) and [evidence matrix](../../src/hydra/h16-local-qualification/evidence-matrix.md) to collect the new signed-candidate receipts.

## Release decision

The project decision-maker subsequently approved local-only H16 dispatch, permanent invalidation of a cleared client enrollment generation, and the RC1 scoring allocation that supersedes the earlier Comprehensive S256 module. H16 verifies ENROLL-01–07 on the new signed bytes in addition to the original 17-case matrix. Named Stage enrollment gates H17. [ADR 0017](../../src/adrs/hydra/0017-local-only-h16-dispatch.md) · [ADR 0018](../../src/adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md) · [ADR 0019](../../src/adrs/hydra/0019-supplemental-s256-module.md)

The table below preserves the original RC1 intake. The approval and adapter pins (local source: `docs/reports/hydra/purpose-rp-pins.json`) close the matrix, image and adapter-revision decisions. The Stage issuer, callback and trust entries still need owner-supplied values.

| Who acts | Disposition requested at intake |
| --- | --- |
| Product/identity, Edge, Issuer and security reviewers | Record names, date and disposition against the matrix and case digests. Review canonical URLs, selector rejection, private enrollment, UserInfo error precedence, exact ID/access claims, clock limits and cache headers. Issuer should identify any native signer changes needed for refresh ID emission, nonce omission and at_hash. Serialized bytes and size are H16 proofs. |
| Release and conformance owners | Approve the verified official ARM64 release digest for scoring in place of the old experimental digest. The tag, Config OP claim, GET-only methods and mandatory S256 are already decided. The December 5 profile separately required a Comprehensive-plan S256 module. The December 8 allocation scores S256 through product and RP journeys. Record that difference with the revised profile. |
| RP and isolated Stage owners | Supply both authorized HTTPS issuer URLs, four issuer/client callback registrations and credential-custody references. Bind each enrollment to its issuer's separately authenticated inventory source, initial public root fingerprint, minimum revision, and fixture-root retirement procedure. Record protected references and the reviewer. |
| RP implementers | Hash the scored JS and independent Go adapters against this matrix. Exercise two local signed fixtures in each and retain wrong issuer, audience, purpose, expiry and retired-root results. Hosted scoring also needs H14 and the admitted revised deployment. |
| Issuer and release owners for H08 | All eight retained receipts match the exact opaque pair, including two-project isolation. Carry that composition prerequisite forward. Repeat the signed column below on revised H16 bytes. |

The December 5 profile advertised short aliases as canonical, allowed one explicit matching audience, bounded refresh from consent, and qualified cached JWKS with 360 seconds of overlap. RC1 advertises the longer canonical paths, rejects every explicit selector, applies a rolling refresh bound under the grant/session cap, and uses no-store JWKS with independent purpose trust. A 360-second overlap meets the new duration minimum. The revised requirements also exercise independent key rotations, inventory expiry and use of retired trust roots. [Previously approved profile](https://github.com/aRustyDev/MaPi/blob/8dd57e7317211c73dac2f3f23b251b805c1911a8/docs/src/reports/hydra-h15-bearer-profile.md)

## RP and suite pins

| Input | Reproduction and scope |
| --- | --- |
| Independent JS and Go sources | Both come from `2e7798bfb46d3b267e3928e20b31803f54ef375d`. JS uses the Node standard library and Go uses go-oidc and x/oauth2. The manifest gives source, recipe, module/lock and executable toolchain hashes. [Immutable source](https://github.com/aRustyDev/MaPi/tree/2e7798bfb46d3b267e3928e20b31803f54ef375d/src/experiments/hydra-rp-offline) |
| Actual dependency run | Restored the original fixtures and replaced their historical v3.21.0/v0.38.0 pair with ADR 0005's **v3.19.0/v0.36.0**, indirect go-jose v4.1.4. Go 1.26.9 verified the modules and built offline with a read-only lock. Node 26.14.0 ran both RPs on macOS arm64. Three tests passed, including both RPs on both synthetic issuers and cross-issuer denial in both directions. |
| Browser driver | [Repository JS RP](../../../scripts/test-hydra-hosted-rp.mjs) SHA-256 `b3c3d48f97943cce610a6a1e6c675c68140c1988df0edeb76697a2c73e755c6f`. The manifest pins its local imports, Node 24.22.3, Playwright/browser builds and npm lock. This driver handles actual Nextgen login and consent. The two loopback fixtures use mock authorization, one signer per issuer for both token types, fixture audiences and short discovery URLs. |
| Before scoring | Give each RP the enrolled issuer/callback and real consent path. Independently verify code and refresh (including at_hash and nonce), exact audiences and purpose, trusted inventory refresh, UserInfo sub, revoke, online denial and offline expiry. Go needs a real browser handoff in place of loopback-only navigation. JS needs signed validation integrated into its hosted driver. The design assertions (local source: `scripts/hydra-signed-profile-contract.mjs`) cover selected boundaries. |
| Official suite | Pin `registry.gitlab.com/openid/conformance-suite@sha256:187c5575e297a2d8ceee01567e40e5f5742d89d580601073078e040a4ef06232`, **linux/arm64**. Verified the official tag index, child manifest, config, layer, JAR and embedded git.commit.id=`23353b36957d6466010de767c812d2c91ed37638`. The compiled plan and discovery module are present. The manifest includes their digests and the tagged source hashes. [Official release](https://gitlab.com/openid/conformance-suite/-/tags/release-v5.3.4) · [Config OP plan](https://gitlab.com/openid/conformance-suite/-/blob/23353b36957d6466010de767c812d2c91ed37638/src/main/java/net/openid/conformance/openid/OIDCCConfigTestPlan.java) |
| Suite verdict | Run `oidcc-config-certification-test-plan` on each signed issuer with discovery and static_client. Its sole module is `oidcc-discovery-endpoint-verification`. Save the effective plan response and module outcome per issuer at H17. The historical image `605026d2…` contains commit `aa5f851eeebd108acb325dc80b54d58eaf018e23`, described in its JAR as `release-v5.3.4-206-gaa5f851`. Its Basic OP results supply no Config OP score. Earlier run (local source: `docs/reports/oidf-conformance.md`) |

To reproduce the two-RP check, start in an empty scratch directory with the pinned Node and Go on PATH. The recipe binds ephemeral IPv4 loopback ports.

```sh
repo=/absolute/path/to/mapi
packet="$repo/docs/reports/hydra/h16-inputs.json"
git -C "$repo" archive 2e7798bfb46d3b267e3928e20b31803f54ef375d src/experiments/hydra-rp-offline | tar -x
mkdir build
build=$(cd build && pwd)
cd src/experiments/hydra-rp-offline
jq -jr .rp.goModuleText "$packet" > go.mod
jq -jr .rp.goChecksumText "$packet" > go.sum
export GOWORK=off GOTOOLCHAIN=local GOMODCACHE="$build/mod" GOCACHE="$build/cache"
go mod download && go mod verify && just -f .justfile test "$build"
```

The offline fixtures use two ephemeral loopback ports and a callback on each fixture origin. The Prototype manifest names one historical Stage app. Neither supplies four authorized RC1 registrations. Keep the four Stage enrollment records empty until the isolated Stage owner supplies approved values.

## H08 receipt crosswalk

The source archive hashes to `60bc36ed947881500e1e968c99e56b6d297a76263585ecc586872225783c9a99` and the December 5 rerun summary to `61020ad5767ab74714ec0ddc52e4e35fc72543eccb45e013d1734c90382ac82f`. This review rehashed all 57 retained inputs, including six upload-module entries, and checked each receipt, log, runner and recorded harness input. All eight report exit zero and unchanged before/after manifest `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`. Names below are receipt keys in the input manifest (local source: `docs/reports/hydra/h16-inputs.json`). Raw logs and synthetic credentials stay in protected custody. Opaque manifest (local source: `docs/reports/hydra/staging-review-candidate.json`) · [Public recheck](https://github.com/aRustyDev/MaPi/blob/656877ba59daa0d67fd86de111c6efe1ae8c19c1/docs/src/reports/hydra-h16-local-dispatch.md)

The browser used real local Nextgen login with temporary origin/secrets. The two-project test used the retained module loader with a historical provisioning harness. Ordered refresh and post-commit faults used a test-only authority proxy. Settlement observations came from disposable SQLite.

| W-002 case | H08 receipt and inherited observation | Required on revised signed H16 bytes |
| --- | --- | --- |
| ROUTE-01 | two-project · project-bound callbacks, secret isolation and hidden Admin | Both origins, every method/alias, wrong-method Allow and disabled routes |
| ROUTE-02 | browser · Prototype key publication for ID verification | Canonical discovery URLs, capability arrays, both JWKS spellings and no-store |
| AUTH-01 | browser, two-project · login/consent, state, S256 and signed ID checks | Signed code result, subject equality and no refresh without offline_access |
| AUTH-02 | browser, two-project · wrong verifier/secret and foreign/unregistered callback | Full PKCE, replay, form/mode/scope errors and redirect trust matrix |
| TOKEN-01 | browser · RS256 ID verification on opaque access profile | Exact access and ID allowlists on code and refresh, timing, nonce, at_hash and jti |
| TOKEN-02 | two-project · identical client labels and separate secrets on exact pair | Enrollment and clearing, same/foreign U, all 36 selector denials and unchanged usable credentials |
| TOKEN-03 | No H08 signed access credential | Wrong use, type, algorithm, future iat and genuinely expired bearer at the boundary |
| KEY-01 | No H08 purpose-bound verifier | Purpose and thumbprint checks on both issuers, denial vs unavailability and no writes |
| KEY-02 | persisted-restart · signing keys and live state persisted | Per-purpose rotation, unaffected sibling, inventory freshness, overlap and retired root |
| LIVE-01 | No H08 signed UserInfo route | Header presentation, exact sub-only success and live missing-openid responses |
| LIVE-02 | post-commit · authority failure suppressed mint release | Missing-openid with closed, inactive, unavailable and healthy authorities. Verify B05/final-read order and wire results |
| LIVE-03 | post-commit, live-refresh-race · held closures and neighbor isolation on mint | Hold UserInfo after B05 and close on either side of final decision, with/without openid and a neighbor |
| REUSE-01 | ordered-refresh, live-refresh-race, browser · healthy control, close-first and eight-way race. One SQLite rotation settled | Both orderings, race, dropped-reply accounting and neighbor on signed outputs |
| REUSE-02 | ordered-refresh · release-first, one matching receipt, reuse closed, successor refresh failed | Deny successor signed access online and match the single release to its durable receipt |
| REVOKE-01 | durable-128, browser-128, two-project · target-only opaque close, 127 browser neighbors refreshed, invalid/foreign controls | Signed access vs opaque refresh, modified credential with original signature segment, repeat/unknown and wire errors |
| REVOKE-02 | durable-128, persisted-restart, post-commit · transaction/restart recovery, held close and unavailable authority on mint | Revoke during B05 outage, unavailable mandatory lookup/close, lost 200 and retry, local denial with journal absent |
| LOGOUT-01 | post-commit, persisted-restart, live-refresh-race, browser · form/SDK schedules and surviving neighbor | Lost reply, both logout surfaces, online close ordering and independent offline expiry |

**Rerun disposition.** H08 needs no rerun. Run the signed column on the revised H16 candidate and record its manifest, harness/runtime identities and measured size below 55 MiB. H17 adds the four enrolled RP journeys, two Config OP discovery results and hosted provenance on the same admitted composition.

To recheck the packet, run `node --test scripts/hydra-h16-inputs.test.mjs` from the repository root. Set `HYDRA_H08_RECEIPTS` to the protected rerun’s receipts directory to also verify all eight original receipts and logs. Packet checks (local source: `scripts/hydra-h16-inputs.test.mjs`)
