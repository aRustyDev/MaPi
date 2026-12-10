# Hydra gated qualification package: local rehearsal

December 4, 2026. This is a synthetic, local-only preparation and browser rehearsal. No Worker was deployed or contacted. The rehearsal manifest (local source: `docs/reports/hydra/qualification-rehearsal.json`), SHA-256 `45e8ff97f91c86ee404c7bead90012ff6568f78b4ee2ea197befa215d7d089a4`, intentionally uses the non-routable origin `https://issuer.example.invalid`. It is a distinct configuration candidate from the retained base (local source: `docs/reports/hydra/retained-candidate.json`), SHA-256 `f4c91e03a98f4dbc4cf216bf547c750eec217fddc9109df483ce1b7fdd84238d`; results associated with the base are not a hosted qualification of this configuration.

The [preparation script](../../../scripts/prepare-hydra-qualification.mjs) verifies the retained pair's manifest, source inputs, artifact files, module sets and pinned Node/Wrangler/workerd versions before copying them into a new private directory. It leaves the repository and input pair intact. In the staging environment of the copy it sets the selected origin on both app configs, enables the final app's Hydra gate and the issuer gate, and leaves the bootstrap app gate disabled. The default repository configs remain disabled. It then runs all three explicit staging dry runs, rejects any module-name or byte difference from the base, checks the 55 MiB budget, records the altered config hashes and preparation-script hash, and writes a new manifest. It refuses an existing output and rejects symlinks in copied inputs. A failed run can leave an incomplete new output; inspect and remove it manually.

To prepare an isolated local rehearsal, use a new absolute output path under a protected existing parent, after creating the base pair as described in the [retained-pair report](retained-pair-provenance.md):

```sh
node scripts/prepare-hydra-qualification.mjs \
  /absolute/protected/base-pair /absolute/protected/base-candidate.json \
  /absolute/protected/qualification-pair https://issuer.example.invalid

MAPI_HYDRA_TEST_PAIR_DIR=/absolute/protected/qualification-pair \
MAPI_HYDRA_CANDIDATE_MANIFEST=/absolute/protected/qualification-pair/candidate.json \
MAPI_HYDRA_TEST_QUALIFICATION=1 MAPI_HYDRA_TEST_PREBUILT=1 MAPI_HYDRA_RP_RUNNER=1 \
node scripts/test-hydra-browser.mjs
```

The qualification copy used Node 24.22.3, Wrangler 4.165.0 and workerd 1.20261118.1. The issuer and app module sets matched the base byte for byte. Wrangler reported 56,056.92 KiB for the issuer and 52,681.77 KiB for app and bootstrap, leaving minimum headroom of 269,388 and 3,725,542 bytes respectively. The static login asset is separate. The local rehearsal directory is `/private/tmp/mapi-hydra-qualification-proof-20261204a`; temporary files do not provide durable custody. These results do not prove that a future upload consumes these bytes. [Wrangler bundling and dry runs](https://developers.cloudflare.com/workers/wrangler/bundling/)

The browser harness verified the copied configs, inputs and dry-run module hashes, substituted a loopback origin in a temporary copy, and ran the real Nextgen login component, Hydra consent, S256 exchange and incorrect-verifier rejection, signed ID-token checks, scoped revocation and managed logout. Eight concurrent refresh attempts released one response and replay closed the grant. In prebuilt mode it copied the measured issuer and app module sets, checked the copies against the manifest, and configured local Wrangler to load those modules with `no_bundle`. The local runtime still used a loopback origin and synthetic secrets; this is not proof of the hosted package or its deployed configuration. The [base candidate's lifecycle and fault results](retained-lifecycle-local.md) used the same Wasm, baseline and source but a different configuration; repeat or explicitly reconcile those cases for the eventual hosted candidate.

The separate [prebuilt dry-run experiment](../../../scripts/test-hydra-prebuilt-dry-run.mjs) generated configs pointing to those retained modules with `no_bundle`, checked the asset and each config against the qualification manifest, and repeated the three Wrangler staging dry runs. Every resulting module matched the candidate and the size figures were unchanged. Its receipt (local source: `docs/reports/hydra/prebuilt-rehearsal.json`), SHA-256 `eacc661b0abfcbbd02f7f81885fda5ced22ad2742779a442d32f4abac3e5c5be`, records the candidate and generated-config hashes. The generated configs use absolute local paths and reside in `/private/tmp/mapi-hydra-prebuilt-proof-20261204b`; moving the pair invalidates those paths. This demonstrates a local packaging option, not that a later upload or deployment uses it. `MAPI_HYDRA_PREBUILT_DIR` can select a new absolute directory to retain a repeat run; the experiment does not overwrite an existing directory.

The [RP runner](../../../scripts/test-hydra-hosted-rp.mjs) now requires a prepared qualification manifest whose origin equals the requested remote origin, and checks the preparation-script digest against the workspace. The [served-asset check](../../../scripts/check-hydra-served-asset.mjs) also rejects a mismatch when the manifest names a qualification origin. Guard tests passed for mismatched origins and source inputs; the RP's local loopback mode deliberately substitutes the test origin. A synthetic full-size version-API response also matched the prepared candidate's module bytes. No provider version or asset response was checked.

The preparation leaves the existing fresh-namespace flag enabled in the issuer config: it is an operator assertion, not proof of namespace history. The app staging config also enables `workers.dev`; a bootstrap can therefore expose the application even while its Hydra gate is off. Before any hosted deployment, approve the account, origin, exposure controls and synthetic cohort; independently establish namespace freshness or the old-version drain; arrange managed secrets; preserve the measured candidate in protected storage; and prove what is uploaded and serves the test. No deployment is authorized merely by preparing this directory. The actual hosted origin will produce a different manifest and requires its own evidence. The RP creates a persistent synthetic client, and the current API cannot delete it.

| Tool or fixture | SHA-256 |
| --- | --- |
| Preparation script | `c7900880bb203adc597e60d85b7ce048630a0e23de9f1c3f93d298de34487a58` |
| Preparation tests | `b9143eedf32e5861b32cb47ce711ea9d489f35ea03998ecacec272be1aae69b7` |
| Browser harness | `7dee47953f02eca99df7c847b0e01a7c177fa95fbfb99e1b61334f8741ebe3b7` |
| Hosted RP | `86e95e900ef591f7a6bb70de7e16b439cc912f3afb1882a4c05493823f276b71` |
| Hosted RP guard tests | `e9ed12037db1781bb8047d2a456f0fec0b77476a9530b57391b8bb154a6cb1df` |
| Served-asset checker | `8411cb7cfff76979f8807c9eaed35f6ab9aa1ddf40ade4375cc68011188781c9` |
| Prebuilt dry-run experiment | `e8cf310ae024ea9309138367d86adb0907b0e67142d0f7f5b5a4091dc174fab4` |
