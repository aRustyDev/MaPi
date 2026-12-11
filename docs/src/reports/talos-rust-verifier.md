# Talos first-tranche Rust/Wasm verifier

## Scope and pins

The local candidate replaces the issued-only read path for private machine checks in an experiment. Rust verifies the Talos v1 Base58/HMAC-SHA256 proof and timestamp bounds, then evaluates the row's status, expiry, CIDR restriction, actor and scopes. The host resolves the same named project Durable Object, reads the same canonical SQLite table and calls the existing generation check. The pinned Go/Wasm Authority remains the sole lifecycle writer and supplies the issue, rotation and revoke receipts. No active service route selects this candidate.

- MaPi base `389308184490dc14a579d79fbd9827bb43b298da`, branch `codex/first-tranche-talos`. The experiment and its report are the worktree changes.
- Talos OSS v26.2.0 at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` and the tracked MaPi overlay were rebuilt using Go 1.26.9. The earlier cached Go artifact predated the latest verification and receipt exports and was replaced before the scored parity run.
- Local Node 26.14.0, Wrangler 4.165.0, workerd 2026-11-18 and compatibility date 2026-11-18. Rust 1.99.0 targets `wasm32-unknown-unknown` with wasm-bindgen-cli 0.2.129. The synthetic fixture uses two SQLite objects, one current HMAC key and no client IP.

| Local artifact | Uncompressed bytes | SHA-256 |
| --- | ---: | --- |
| Pinned Go reactor | 64,777,497 | `5187bd57ebb276e0974fcb68d25a4d48eaff988533dec140e78660560414fd47` |
| Rust verifier module | 121,688 | `f4b3dffddb974d36e959338600312db8eb8b61ee89c15822c961764c82796355` |
| Rust generated host glue | 8,098 | `a39005c6289fb6e74bfab75f79dfbe9b1bf7fe813a6f7f10397b87f10fcc58c7` |

The Rust module size covers the verifier. The local fixture includes the Go mutation/reference reactor and its surrounding JS. Hosted upload size, storage or service costs, and limits require exact deployment evidence.

## Qualification

| Check | Disposition |
| --- | --- |
| Locked Rust build and native unit tests | Passed. Three tests covered malformed credentials, signed clock bounds and corrupt persisted scopes. |
| Stock native vs. existing Go/Wasm Worker | Passed. The existing harness exercised upstream wire, issued-key lifecycle and inventory against the stock server and the selected workerd build, including expiry, revocation, isolation, restart, and delayed maintenance. |
| Prepared lifecycle fence on exact Go pin | Passed. The existing harness covered prepared commit or cancellation, redacted replay, scoped receipts, rollback when audit or journaling fails, and restart. |
| Rust vs. Go private machine verify | Passed all 22 paired cases. They covered both synthetic scopes, changed authentication proof, absent or invalid lifecycle data, restriction without client IP, storage unavailability, and generation transitions. |
| Receipt readback and cleanup | Passed. The Go owner replayed issuance without returning a secret, scoped the rotation receipt to its owner and preserved it across restart. The revoked successor stayed denied and the neighbor stayed available until teardown. Every paired case preserved its SQLite row and alarm digest. |

The proof harness keeps credential and HMAC material out of reported output and zeros copied request buffers used at the Rust proof boundary. Runtime-level custody and redaction stay under the hosted qualification gates. Normal verification is read-only, including when the owner enables last-used observations on other routes. During the run the harness reads row and alarm digests before and after each paired request. After completion it revokes intact witness keys and verifies temporary state disposal for the full fixture, including the deliberately corrupted rows.

## Local verifier performance

Three alternating matched pairs used fresh workerd processes and one identical persisted synthetic verifier workload. Each arm completed all three first-use calls and all 288 warm calls, with zero failures or timeouts. Warm batches ran at concurrency four. The table uses medians of three trials unless stated otherwise. [Redacted observations](talos-rust-verifier-results.json)

| Measurement | Go/Wasm | Rust/Wasm |
| --- | ---: | ---: |
| First verify after HTTP readiness | 246.77 ms | 4.38 ms |
| Warm p50 / p95 / p99 | 7.09 / 10.12 / 10.88 ms | 4.62 / 7.01 / 7.25 ms |
| Warm throughput | 500.5 requests/s | 773.3 requests/s |
| Process-tree CPU after readiness through warm samples | 1.25 s | 0.18 s |
| Maximum sampled process-tree RSS | 1,222.3 MiB | 1,063.7 MiB |
| Initialized Wasm linear memory after warm load | 46 MiB | 1.125 MiB |

The sample uses loopback requests and fixed batches. Both modules are bundled in each arm, and process-tree RSS includes Wrangler and workerd. CPU and RSS measurements include the verification path and its supporting processes. The two paths use different host glue and SQL projection, so the comparison attributes the difference to the verifier path as a whole. The first-use interval excludes Wrangler build and workerd start before readiness. Larger workloads, per-isolate memory and exact hosted capacity remain open.

Use the setup in `src/experiments/talos-rust-verifier/README.md`, then rerun `node src/experiments/talos-rust-verifier/verify.mjs --bench` from the worktree root.

## Disposition

The narrow verifier is an experimental Rust candidate. Whole-Authority selection remains open. The Rust arm still needs scoped lifecycle implementations and parity for durable commit, versioned replay, lost replies, and receipt/audit fault rollback before claiming equivalence. The used columns and restricted private operations bound this proof. Key custody rotation, external Admin composition, Keto policy coupling, protected observation, and full awaited recovery remain separate gates.

Hosted dispatch remains held without a W-005-D commitment for the exact composition, an authorized load and observation window, and an independent observer. W-006-B/C and W-006-D stay open for the selected candidate. Reuse qualified self-service infrastructure, the existing held predecessor and independently verified retirement. [Stage plan](https://github.com/aRustyDev/MaPi/blob/389308184490dc14a579d79fbd9827bb43b298da/.agents/plans/talos/phase/0006-capacity-and-redaction/PLAN.md) · [Capacity tracker](https://github.com/aRustyDev/MaPi/issues/199)
