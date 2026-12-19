# Keto Rust/Wasm first-tranche qualification

## Scope and decision

Local candidate for MaPi's private Admin evaluator using the enrolled roster and grant policies. The Worker accepts the existing bounded snapshot, applies the pinned role and same-project team rules in Rust/Wasm, and returns the existing nonce-bound decision. The original Nextgen Owner authenticates the request, owns SQLite and audit records, and rechecks the current projection inside its transaction. The Rust implementation admits the two compiled policies only. General OPL and the independent indexed point-check graph remain with their existing implementations.

The candidate passes the local Admin product correctness gate below. Hosted selection remains open under [#208](https://github.com/aRustyDev/MaPi/issues/208) and [#150](https://github.com/aRustyDev/MaPi/issues/150). The [#291](https://github.com/aRustyDev/MaPi/issues/291) attribution lane and the prepared-Go comparison remain separate.

## Pins and resources

- MaPi base `389308184490dc14a579d79fbd9827bb43b298da` with the candidate and test-only selection changes in `codex/first-tranche-keto`.
- Pinned Nextgen source `b0b74cd4a198428ea9b82910c217259ffc62b65c`, Go `1.26.9`, split Owner module SHA-256 `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`, SQLite baseline `a149f71ce1663fc485fbaeb93c16bb76a94998b08750d70d3c11c9fb718212c8`.
- Go language control rebuilt from Keto Community v26.2.0 commit `e4393662cd2e744deeb79de77669e07b6ccf51f3` and the current MaPi overlay. The verified source archive SHA-256 is `f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c`.
- Rust `1.100.0`, target `wasm32-unknown-unknown`, wasm-bindgen `0.2.129`, release size optimization and the checked-in Cargo lock. Local harness inputs were pinned Node `26.14.0`, Wrangler `4.165.0`, workerd `1.20261118.1` and Workers compatibility date `2026-11-18`.
- The mutation policy SHA-256 is `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d`. The roster policy SHA-256 is `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2`.

## Local correctness

| Fixture | Result |
| --- | --- |
| Pinned Go reactor | Parsed OPL, evaluated a nested permission, failed closed on storage faults and invalid input, enforced read limits, and isolated prepared invocation facts. An older retained Go artifact denied the changed fixture and was replaced in the disposable worktree by the current reproducible build. |
| Split Admin roster (both arms) | 30 case records, two direct evaluator decisions, and two viewer write denials per arm. Matched exact pages and membership, authorized empty roster, isolated unavailable response, healthy neighboring scope, held stale write denial with zero grants, audits and receipts, and signed continuation rejection on changed authority. Exercised ordinary eviction, policy change and owner-generation change. |
| Split Admin receipts (both arms) | 24 create and 19 delete assertions per arm. Verified grant and revoke status, scope isolation, audit and receipt rollback, no duplicate effects, and exact outcomes after restart. |
| SQLite transaction checks | Three existing tests passed for revoked-actor state, intervening changes and the indexed 100-row bound. |
| Rust snapshot compatibility | The existing product fixture exposed a nullable catalog `source_hash`. The candidate accepts that pinned schema representation, and its rebuilt product fixtures passed. |

Workerd emitted local denial and eviction logs while exercising the fixture controls. The enclosing assertions required and verified the expected outcomes. Cleanup stopped each fixture Worker and removed its temporary state. Builds and alias-only evidence remain in the worktree. Hosted state and credentials were outside these runs.

## Matched evaluator measurements

Three isolated loopback workerd pairs ran in Go/Rust, Rust/Go and Go/Rust order. Each fresh process supplied one first-use roster result after readiness and 80 warm serial requests across five declared workloads. Both arms completed all 243 requests with matching nonce-bound decisions and zero failures or misses. The timing includes request serialization and the private evaluator response. The full Admin correctness fixture above supplies Owner and SQLite evidence separately.

| Local metric | Fresh Go/Wasm | Rust/Wasm |
| --- | ---: | ---: |
| Median first result after readiness | 161.022 ms | 7.736 ms |
| Median per-run warm p50 | 40.186 ms | 1.178 ms |
| Median per-run warm p95 | 43.319 ms | 1.666 ms |
| Median per-run warm p99 | 49.060 ms | 2.297 ms |
| Median sampled CPU delta, Wrangler process tree | 4.67 s | 0.13 s |
| Largest of the process-tree RSS snapshots | 1,081,504 KiB | 508,704 KiB |
| Wasm module bytes, local and uncompressed | 54,217,813 | 92,148 |

Go module SHA-256 `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`. Rust module SHA-256 `8ce92f936b3a007d275ee401c2958ccde4ba3e63b853809814914ba128af31ff` plus 6,165 bytes of generated input JavaScript glue.

The Rust arm reuses its stateless module instance. The Go arm instantiates a full OPL reactor per request. These results apply to the evaluator implementations and their initialization behavior together. CPU and RSS are process-tree observations from readiness and the two phase transitions. Peak isolate memory, linear-memory high water, prepared-Go attribution, exact hosted upload bytes and hosted capacity remain unmeasured. The aggregate and per-operation results reside in the worktree’s `.mapi/keto-sqlite-do/tranche-evidence/local-evaluator-profile.jsonl`.

## Reproduction

Bring up the repository's pinned Node dependencies, Nextgen source and SQLite baseline with its existing [setup procedures](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/README.md) before building the split Owner.

```sh
just -f src/experiments/keto-sqlite-do/.justfile reactor
just -f src/experiments/keto-sqlite-do/.justfile rust-admin
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 node scripts/build-phase1-owner.mjs
node src/experiments/keto-sqlite-do/owner-snapshot/test.mjs
node --test src/experiments/keto-sqlite-do/owner-snapshot/transaction-state.test.mjs
node scripts/test-admin-cursor.mjs
node scripts/test-admin-cursor.mjs --rust-evaluator
node scripts/test-admin-grant-receipts.mjs --split
node scripts/test-admin-grant-receipts.mjs --split --rust-evaluator
node src/experiments/keto-sqlite-do/owner-snapshot/profile-rust-admin.mjs
```
