# Hydra Rust/Wasm first-tranche local evidence

December 11, 2026. Branch `codex/first-tranche-hydra` in its dedicated linked checkout. The base is `389308184490dc14a579d79fbd9827bb43b298da`. This run qualifies the narrow synthetic post-consent arm for continued local comparison. Runtime selection remains held for matched evidence and an independent component reviewer. Reproduce from the repository root with `node src/experiments/hydra-rust-issuer/qualify.mjs`. [Signed H16 wire contract](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/h16-wire-and-claims.md) · [I11 order matrix](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

## Local run

The fixture ran on Node 26.14.0, Miniflare 5.20261118.0-beta, workerd 1.20261118.1, compatibility date 2026-11-18, rustc 1.99.0, Cargo 1.100.1 and wasm-bindgen 0.2.129. The manifest and dependency lock are in the experiment folder. The harness SHA-256 was `dfb2032ecac4c33142169870aead2daaa1fb39d0c73c16afb1eec7957e80bc90`. Each issuer had an independent disposable SQLite object and distinct ephemeral signing keys. The local Session object contributed T04/T07 or U04 under exact fixture scope. The caller, signer and SQL fixture state used no hosted bindings.

| Check | Observed outcome |
| --- | --- |
| Signed exchange and rotation | Code produced an RC1-shaped access and ID response independently verified with Node crypto. Refresh returned distinct signed credentials and a rotated predecessor. Checked purpose-specific keys, audience, scope, nonce, original auth time, at_hash, no-store and pragma. Canonical UserInfo returned only sub. |
| Negative controls and scope | Expired code, wrong verifier, invalid client, explicit audience, replay and wrong-purpose/foreign bearers were denied. A refresh replay closed its scoped grant. Same-issuer different-client and other-issuer same-client neighbors remained usable. |
| Transaction fault | Raised a fixture error after spend and successor insertion but before mint receipt insertion. The code remained unspent, no successor or receipt persisted and the original code completed after the fault reset. |
| Session and owner faults | Initial B05 unavailable produced a token-free 503 with no mint attempt. A post-commit inactive B05 produced token-free 400 and one denied receipt. Final owner outage produced token-free 503 with a denied mint receipt. UserInfo returned empty 503 during the outage, then recovered. |
| Restart | The same disposable SQL directories were reopened in a fresh workerd. Old-generation access remained denied and both neighbors remained usable. |

The candidate-side ordering cells used barriers at the named phase. Code and refresh each reached one durable mutation and an active final Session read before the controlled ordering. The caller separately checked the wire outcome.

| Operation | Clear and same-URI re-enroll before owner decision | Owner decision before clear and same-URI re-enroll, with delivery held |
| --- | --- | --- |
| Code | 400 invalid_grant, one denied attempt, zero releases | 200, one release of the original committed attempt. Later access using the old generation denied. |
| Refresh | 400 invalid_grant, one denied attempt, zero releases | 200, one release of the original committed rotation. Later access using the old generation denied. |
| Canonical GET UserInfo | Empty 401 invalid_token and unchanged credential and attempt counts | 200 with only sub and unchanged credential and attempt counts. A subsequent old-generation read denied. |

The harness passed 13 outcome groups, including these six fixture-side orderings. It stopped workerd and verified deletion of temporary SQL, keys and build outputs. The probe process used a loopback listener. The only permanent test material is source and redacted evidence.

| Local fixture input module | Uncompressed bytes | SHA-256 |
| --- | ---: | --- |
| Rust Wasm | 210,895 | `6faa7e782543040236ea745a52270dd06b2dd89ee1cfced98c6ec0fb19a48038` |
| wasm-bindgen glue | 10,746 | `d4aa5ccce2cde5acd6846aa632f47a1e9cf6cb05c1a2e2e3675b832a710d9e81` |
| Host/fixture | 17,439 | `effa71393a049185fc037b01484bca8e6f213693d9ee3e1612b08894d435676e` |
| Total | 239,080 | Individual inputs above |

## Go reference and outstanding gates

The retained Go/Wasm H16 manifest SHA-256 `fa5632980f557fbc3d732ffeae097498810c84f4e4cc5124b7d2d82a74a05941` and all six application, bootstrap and Issuer package module digests were rechecked read-only. The Go Issuer bundle inputs total 57,420,258 bytes. The independent accepted historical run uses Go Hydra/Fosite at `0b84568fffccf151dc5e6c7955fdfb738555bf4b`, real Nextgen Session and the H16 sources and configuration in its own manifest. Its earlier acceptance and artifact measurements apply to that exact package. The Rust fixture has a different storage and Session composition, so neither a language-only size or performance gain nor the full H16 verdict can be drawn from these results. [Historical H16 evidence](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/reports/hydra-h16-signed-bearer-local.md)

- **Matched I11 and full RC1 · held.** Wire the Rust implementation through the accepted ingress and real Session boundary. Implement and verify remaining client enrollment administration and recovery, login and consent, discovery and JWKS, signer inventory and rotation, revoke/logout, and loss/reconciliation behavior. Then use the actual owner SQLite ABI and per-arm fixture to run the 17 RC1 and seven supplemental sheets, including six matched orderings on each arm. The known Go manifest is a retained reference, with its original inputs held read-only. [H16 evidence matrix](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/h16-local-qualification/evidence-matrix.md)
- **Performance qualification · held.** Matched correctness, independent reviewer and isolated per-arm timing windows are prerequisites. Uncompressed fixture module bytes above are the available packaging measurement. Warm/cold latency, misses, CPU, isolate memory and hosted upload size remain open. [I11 method and readiness](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/wasm-experiments/i11-paired-placement.md)
- **H17 and H18 · held.** Require accepted H14, matching signed H16 evidence, exact hosted pair and scoped owner-approved conformance and runtime windows. The component and release owners choose the release runtime after the recorded evidence review. [H17 entry](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/h17-hosted-qualification/index.md) · [H18 conditions](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/docs/src/hydra/h18-hosted-runtime/index.md) · [Exact release evidence issue](https://github.com/aRustyDev/MaPi/issues/190) · [Hosted workload issue](https://github.com/aRustyDev/MaPi/issues/135)
