# Kratos Workers proof of concept

## Scope and environment

This report records the stock-control checkpoint for password login and live session revocation. The control ran on December 2, 2026, using the experiment in `src/experiments/kratos-workers-poc` at repository revision `ea267e9021dca23e70f0ae91efca83400f34975c`, with uncommitted experiment changes. It used Docker, PostgreSQL 17 Alpine and Playwright Chromium on macOS. The Kratos image was `oryd/kratos:v26.2.0` at digest `sha256:2a13bb8d362c7a7ae33bd7c0f5168aee46921f15c916a06346db91c06dc76643`, reporting source commit `9d7085948039ffb8960160d4979f71527b5cf4d5`. PostgreSQL's image digest was `sha256:eee6c6e1b0894fa4fe0075eb054af9fd1cf39a35321c2d4110626cfe506411fb`.

## Results

`just -f .justfile control` passed with a disposable PostgreSQL database, stock migrations and stock Kratos configured for Argon2. Synthetic credentials were generated per run. Browser checks covered a valid password, an invalid password, missing CSRF, expired login flow and logout. Two independent sessions returned 200 from WhoAmI. The admin session DELETE returned 204, the first subsequent WhoAmI for the revoked session returned 401, and the other session still returned 200. PostgreSQL readback confirmed the first session was inactive and the second active.

An initial fixture with no explicit hasher setting generated bcrypt. The final fixture explicitly selects Argon2 and checks the encoded hash type. The December 2–3 runs used a five-second login flow lifetime. The checked-in reproducer uses 30 seconds and waits for the expiration returned by Kratos. The current harness checks selected outcomes rather than recording the complete normalized browser contract.

## Local Worker results

The reduced Worker entry point uses Go 1.26.9 and the Kratos password, login, logout and session handlers. For this bounded profile it disables Jsonnet, Jaeger UDP and non-password strategies. The verifier is built from the same Kratos source and uses its `hash.Compare` implementation. The local suite runs it as a native process. A private Container Worker and Linux image also pass Wrangler packaging validation.

The same browser harness passed in local workerd using Miniflare's Hyperdrive binding backed by PostgreSQL and using a SQLite Durable Object initialized from stock Kratos migrations and fixture rows. The December 2 local and hosted runs used the same optimized Wasm SHA-256 `ee8f1292a2715f2fba409483a789a006e99147864c2d1b6c300302908db5f76f`, 66,766,546 bytes, built with Binaryen 133. The local Hyperdrive result exercises its simulated binding. The harness creates new synthetic credentials for each run.

Both local backends passed forced device-write failure after session insertion. Session and device row counts remained unchanged and a fresh retry committed one session and device. When the local verifier process was stopped, a fresh password login failed and an existing session remained readable and revocable. The SQLite object was restarted after revocation. The original revoked session remained denied and the neighboring session remained valid.

The SQLite bridge runs Kratos's persistence callback synchronously in `transactionSync`, reusing MaPi's SQL value bridge. It infers timestamp columns by name from the stock fixture schema. The checked browser flow and rollback cases passed, but general SQLite type, schema and migration compatibility remain unqualified. The harness checks selected outcomes rather than storing the complete normalized contract.

## Hosted results

On December 2, 2026, the browser suite passed on hosted Workers in the Woven account against both a SQLite Durable Object and a cache-disabled Hyperdrive configuration. Each run checked the first WhoAmI after admin revoke, the surviving session and storage state. Both also passed the injected device-write rollback and retry check. The hosted SQLite object passed the restart check. The hosted runs used the private native verifier Container. Hosted verifier outage and hosted PostgreSQL Worker restart were not tested.

The PostgreSQL origin was a disposable local PostgreSQL 17 container connected through a dedicated Cloudflare Tunnel and Workers VPC service. Migrations and fixture setup used the owner role. Hyperdrive used a separate runtime role. The local test origin used a self-signed certificate with VPC certificate verification disabled. The database, Hyperdrive configurations, VPC services and tunnel were removed after the run. The hosted PostgreSQL Worker therefore has no live origin. The gated SQLite fixture and private verifier remain deployed for inspection.

The SQLite Worker version was `e4ab9459-4343-4567-9ab5-59f0f6186e38`, the successful PostgreSQL Worker version was `e2640a75-1b40-4624-b188-76eaa70474ef`, and the verifier Worker version was `1f2c30da-4185-4437-8377-c35848918bb2`. The verifier image digest was `sha256:11628ed0a95de9620f0fddb7440ac52c902aad53c5ca02ec7bd752e4c58b998d`. The temporary fixture gateway requires a generated access token, and fixture-only fault controls were enabled in these isolated deployments.

## Package and remaining gates

Wrangler 4.165.0 reported **65,249.97 KiB uncompressed upload** for each hosted Worker. This passes Cloudflare's 64 MiB upload limit and fails MaPi's 55 MiB package gate. Cloudflare reported **118 ms** startup for SQLite and **130 ms** for the successful PostgreSQL version, both below the 750 ms project gate. Whole-isolate peak memory, concurrency, capacity and real-world network failure behavior remain unmeasured. [Cloudflare Worker size and startup limits](https://developers.cloudflare.com/workers/platform/limits/)

## December 3 packed-memory rerun

The same source revision and uncommitted experiment were rebuilt with Go 1.26.9, Binaryen 133 `-Oz`, and Wrangler 4.165.0. The packer extracts the Wasm's active, constant-offset data segments into a gzip-compressed text module. The runtime expands a read-only memory image once per isolate and copies it into each new Wasm instance before running Go. The build instantiates both modules and compares every byte of initialized memory, and checks the import and export lists. Unsupported segment forms fail the build. No additional Kratos feature pruning or Garble compiler was needed.

The original optimized Wasm SHA-256 was `0a2696538da7d05cd184f915329f1311e88616dfa48da470e0131ebf4c733349`; the packed Wasm was `dbed93f650b182219446ab75d43b9344c71116bfd2642b0d6846d2ec52f6c604`, and the encoded image was `f9d6cf6a2d48d191add118601a65515fc911231719ba9ef638f9d685330362ff`. The restored image is 34,968,793 bytes. Wrangler dry runs counted **41,418,594 bytes (40,447.85 KiB)** for the complete upload for each backend, below the 55 MiB gate. The size check counts the Worker bundle, Wasm and both text modules rather than the Wasm alone.

The stock control and both local backend suites passed again. The local tests exercised the browser cases, immediate revoke and storage readback, forced rollback and retry, verifier outage, and SQLite restart. Both hosted backend suites passed the browser, revoke, rollback and retry cases, and hosted SQLite also passed restart. Cloudflare reported 88 ms platform startup for SQLite and 90 ms for Hyperdrive. Hosted tests used the private native verifier Container and fresh synthetic credentials. The tested Worker versions were `921e2e79-f270-4ec0-8e09-02aa36424cd3` (SQLite), `10585c9b-2a9e-47d6-8dab-a2282c6a7bd8` (Hyperdrive), and `10209ac0-7a23-48f4-a23c-def656bc0f9c` (verifier); the verifier image digest was `sha256:58b99ab2489d8d1f12dfe6d5ae1ab712c8998047b6e328f6d9e916295d106dbb`.

The December 3 rerun's gateways, engine Workers, verifier Worker and Container, registry image, Hyperdrive configuration, VPC service, tunnel and synthetic databases were removed after testing. The earlier December 2 SQLite fixture described above was not part of this cleanup.

The image consumes additional isolate memory and adds first-request decompression and copying. Platform startup does not measure that work. Peak memory, first-request latency, concurrent request behavior, hosted verifier outage, PostgreSQL restart, cancellation, throughput and full contract parity remain unqualified. The fixture's self-signed database certificate is not verified by the VPC service and is suitable only for this disposable test.

## Host-to-Go cancellation probe

At base revision `92a5b6830fa1dc3719bbd8f3e0ec2957946379ee` with the accompanying probe changes, the local Node/js-wasm harness passed with Go 1.26.9 on macOS arm64. A synthetic asynchronous host operation remained pending until the host aborted its signal; Go observed `context.Canceled`. A signal aborted before entry never started the operation. Both the canceled and successful paths removed their abort listener and discarded the host callback, and the successful operation returned normally. The executable command and prerequisites are in the experiment README.

Qualification in Kratos and workerd still needs pre-commit cancellation and rollback on PostgreSQL and an interruption test for SQLite. Those checks remain open in #213.

## Cancellation inside the PostgreSQL login transaction

The local Hyperdrive fixture now injects an abort after Kratos inserts the session and before it inserts the first device, inside the same PostgreSQL transaction. The Worker supplies its request signal to Go and closes request-owned sockets on cancellation. The fixture observes Go's canceled context and a PostgreSQL socket at the abort boundary. The first subsequent WhoAmI is denied, the session and device counts are unchanged, and the stored Argon2 hash is unchanged. A new browser flow commits one session and one device. Restarting workerd against the same PostgreSQL database preserves that exact session and those row counts.

This check reuses stock Kratos v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5` as the fixture seed and uses Miniflare's local Hyperdrive binding. Run `just -f .justfile test-local <optimized-build>` from the experiment directory. The patched Go 1.26.9 and Binaryen 133 build restored 34,972,889 bytes of initialized Wasm memory and its complete Wrangler upload was 41,424,230 bytes for either backend. The 55 MiB limit applies to all uploaded modules. The SQLite fixture continues to exercise atomic rollback after a device error. A separate local probe did not observe a client disconnect in the downstream service-bound Worker. Disconnect forwarding across service bindings, SQLite interruption, verifier concurrency limits, and peak whole-isolate memory remain open. [Transaction qualification #213](https://github.com/aRustyDev/MaPi/issues/213)

## PostgreSQL browser code flows

The opt-in local Worker profile uses the stock Kratos v26.2.0 code strategy and a disposable stock-migrated PostgreSQL database. The Chromium fixture reads synthetic queued messages from PostgreSQL. It exercises verification, replay, an expired recovery code, known and unknown recovery addresses, and two parallel submissions of one recovery code. Only one submission gets a recovery session. The password settings flow revokes prior sessions, and WhoAmI denies a recovery-only session even when the profile is disabled and the same database and cookie secret are retained.

The private native service generated the replacement Argon2id password hash using the stock implementation. The fixture compares the encoded costs, salt length, and key length with a stock-created credential. The optimized local bundle was **41,811,462 bytes**, below the 55 MiB gate. The Wasm SHA-256 was `c1b83317f9e3fb1eaf4573a12338d4e555a426925737d895613c2d55b07f2a45`. Build with pinned stock Kratos, Go 1.26.9 and Binaryen 133, then run `just -f .justfile test-email-flows <optimized-build>` from the experiment directory.

This test disables the stock password breach lookup only in the synthetic fixture. The approved invite and reset journeys still require the hosted browser composition, a new pinned verifier image, project enablement, and durable courier delivery. [Verification and recovery #225](https://github.com/aRustyDev/MaPi/issues/225)

## December 5 initialization memory comparison

The packed A3 artifact at `1059334fd7f44721bdef08e4e4c68d6a241ffaf1a57b0816783e682138638e11` has 33,647,768 module bytes and 8,113,524 encoded image bytes. Node 26.14.0 on macOS arm64 instantiated the exact module with its matching Go shim and copied the retained, decompressed 35,169,401-byte image into each guest. The probe verified the module and image digests against the build manifest. Each guest started with 36,503,552 bytes of Wasm linear memory.

| Simultaneous initialized guests | Linear memory | Linear memory and retained image |
| ---: | ---: | ---: |
| 1 | 36,503,552 B | 71,672,953 B |
| 2 | 73,007,104 B | 108,176,505 B |
| 3 | 109,510,656 B | 144,680,057 B |
| 4 | 146,014,208 B | 181,183,609 B |

The three-guest total is above the 128 MB Workers isolate limit before JavaScript allocations or Go heap growth. Even with no retained image, four guests' initial linear memories exceed it. The probe measures initialized bytes and cannot establish how many guest instances overlapped in the hosted invocation. The A3 trace independently observed a memory-limit outcome on stock WhoAmI. The scoped reader serves existing browser handles, while sign-in admission still calls stock WhoAmI to verify the newly issued cookie and the authoritative identity before releasing a browser handle. [Cloudflare Workers memory limits](https://developers.cloudflare.com/workers/platform/limits/#memory) · [A3 readiness result](kratos-isolated-origin-evaluation.md#december-5-hosted-readiness-result)

Reproduce from the repository root with the exact packed build directory.

```sh
just -f src/experiments/kratos-workers-poc/.justfile measure-guest-memory /absolute/path/to/packed-build
```

## December 5 private native runtime comparison

The native engine adapter in `src/workers/kratos/native-engine.mjs` keeps the fixed browser routes and the revoke-only admin route on separate named Worker bindings. It forwards stock redirects and cookies without caching. Both listeners in the local control used the checksum-pinned stock Kratos v26.2.0 daemon, whose memory is outside the Worker isolate. The primary retained the scoped reader and cookie verifier. The neighbor used stock WhoAmI.

The local comparison ran the stage 0010 schedule with real Chromium, the pinned ZITADEL 0.7.0 component, local workerd, two synthetic PostgreSQL 18 databases, and the real PostgreSQL owner and operator services. Independent SQL verified 24 owned identities per lane and 20 stock Argon2id credentials per lane with version 19, memory 131072 KiB, one iteration, parallelism 36, a 16-byte salt and a 32-byte key.

| Local workload | Completed | p95 |
| --- | ---: | ---: |
| Primary session reads | 900/900 | 40.8 ms |
| Primary password journeys | 90/90 | 391.8 ms |
| Neighbor session reads | 45/45 | 12.6 ms |
| Primary browser with operator traffic | 20/20 | 874.4 ms |
| Neighbor browser with operator traffic | 20/20 | 842.1 ms |

The other two browser batches completed 20/20 each. Every mixed-mode sign-in overlapped operator reads, with 78 primary and 81 neighbor operator calls. No scheduled calls were missed and no requests errored. Across 53 one-second samples, the two native process RSS peaks were 495,353,856 and 496,648,192 bytes. A separate lifecycle probe on the same composition returned Admin 204, the targeted session's first 401, a separate session 200, sign-out 303 and 401 after sign-out in both lanes. Each run left zero synthetic identities, sessions and ownership rows and preserved the 338-row stock migration ledgers.

The local Worker tests cover the native engine route boundary, the fixed HTTPS VPC transport, stock WhoAmI, cookie and redirect handling, and the real retained browser lifecycle. Hosted transport latency, provider coverage, exact bundle pins, capacity and rollback are separate stage 0010 checks.

```sh
node --test src/workers/kratos/native-engine.test.mjs src/workers/kratos/capacity-traffic-native.test.mjs
```

## Wave 1I browser cancellation

On December 22 the local [W-002 investigation](https://github.com/aRustyDev/MaPi/issues/213) used base `020ce91a2bd862d516f3bc5ec86d539d8efd871c` after [#692](https://github.com/aRustyDev/MaPi/pull/692) and experiment `913644d41c6cd86841e4ac8469ab5d30183ed8a0`. The base guest matched all 17 Wave 1H digests. The instrumented guest was rebuilt from Kratos `9d7085948039ffb8960160d4979f71527b5cf4d5` using Go 1.26.9 and Binaryen 133. The fixture used macOS, Node 26.14.0, Playwright 1.65.1, Chromium 159.0.8154.6, Miniflare 5.20261118.0-beta and workerd 1.20261118.1 with compatibility date 2026-11-25. Only synthetic logins, private bindings and disposable local PostgreSQL 17 and SQLite DO stores were used.

### Locate the first missing acknowledgment

The unchanged Chromium navigation stop missed the caller and engine within 5,022 ms on PostgreSQL and 5,016 ms on SQLite. The PostgreSQL device barrier ended with zero row deltas. This does not prove cancellation. SQLite stopped at comparison. A minimal direct workerd listener after body consumption left both signals live after ordinary close in both passthrough settings. TCP reset aborted both. Explicit abort only reached the joined signal. The fixture bridge separately passed rollback and recovery controls.

The first observable loss is at the direct HTTP ingress. The minimal reproduction excludes Go, SQL and Worker forwarding as necessary causes. [HTTP/1.1 connection teardown](https://www.rfc-editor.org/rfc/rfc9112.html#section-9.6) can include a half-close. The [macOS KJ write-disconnect watcher](https://github.com/capnproto/capnproto/blob/be8fbe7bc7ad6c5cc8106385a1919df7222b1e5e/c%2B%2B/src/kj/async-unix.c%2B%2B#L946-L955) and [workerd disconnect handling](https://github.com/cloudflare/workerd/blob/v1.20261118.1/src/workerd/io/worker-entrypoint.c%2B%2B#L441-L478) explain why a read ending alone need not trigger the request signal. The exact Chromium TCP sequence remains unknown. A point-in-time socket listing is insufficient to infer a FIN. Hosted ingress was not sampled.

[HTTP/2 CANCEL](https://www.rfc-editor.org/rfc/rfc9113.html#section-7) supplies a per-stream decision. In the opt-in TLS arm, Chromium sent code 8 after Page.stopLoading. The local proxy reset that stream's dedicated upstream socket. The caller's actual request signal propagated through the [HTTP service binding](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/http/), engine, [SQLite RPC signal](https://developers.cloudflare.com/workers/runtime-apis/rpc/lifecycle/) where applicable, Wasm host and Go context. A private verifier event marked comparison start and end. The comparison could finish before the abort arrived. No result was consumed after cancellation. The observer retains the local task for drain accounting. Neither its checkpoint reply nor a fixture abort caused this signal.

### Local acceptance and limits

| Arm | Result | Boundary |
| --- | --- | --- |
| Direct listener | Failed | The instrumented driver observed session and device publication after a canceled navigation without a Worker acknowledgment. A rejected WhoAmI alone misses this failure. |
| HTTP/2, PostgreSQL without fence | Failed | Comparison, before, between and precommit stops rolled back. The backend still completed COMMIT with one session and device after the Go acknowledgment while a deferred trigger was blocked. |
| HTTP/2, fenced PostgreSQL | Passed six selected cases | An independent connection durably canceled the armed attempt while COMMIT remained blocked. The deferred [constraint trigger](https://www.postgresql.org/docs/17/sql-createtrigger.html) could no longer claim it. The held case acknowledged in 22 ms. |
| HTTP/2, synchronous SQLite | Passed three observable cases | Comparison, before writes and after commit. [transactionSync](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#transactionsync) has no asynchronous yield between physical writes. |
| HTTP/2, staged SQLite | Passed five selected cases | The between and precommit stops act on private typed session and device intents. One synchronous transaction rechecks identity and credential state, writes the pair and checks counts. Native in-statement interruption remains unmeasured. |

In the two opt-in remedy profiles, nine prepublication stops produced zero session and device deltas, unchanged credentials, no browser response and a denied WhoAmI. Each allowed one fresh successful retry. Both postcommit stops preserved one new active session and device without retry. Neighbor checks, restart readbacks and targeted revocation passed. Restart means replacement of the Worker runtime against the retained PostgreSQL database or eviction and reconstruction of the SQLite object. Every measured remedy stop acknowledged within 25 ms and drained within 444 ms. No tracked database socket remained. Maximum observed guest linear memory at return was 68,157,440 bytes. The two local Wrangler 4.165.0 dry runs measured 41,841,818 bytes each against 57,671,680. These are single-flight observations.

### Decision and remaining risks

Keep all new serving semantics opt-in. Signal forwarding cannot repair a missing ingress event. A deadline bounds abandoned work but cannot recover a commit that preceded it. Closing a socket cannot retract an accepted COMMIT. The PostgreSQL experiment adds a separate connection, per-attempt state, a 20-second expiry and a deferred decision in the same transaction. It would require production access design, schema ownership and retention. The SQLite path moves two cancellable checkpoints into memory and rejects existing sessions. It changes publication ordering. Neither path establishes cancellation inside the last non-yielding interval. Ambiguous ordering stays unqualified and receives no blind retry.

Keep W-002 open for the direct path, serving ingress selection, final race and independent review. Keep native SQLite interruption, hosted startup, whole-isolate peak, verifier concurrency, the two-lane 0010 gate, 0011 and [#458](https://github.com/aRustyDev/MaPi/pull/458) separate. No shared contract or deployed route changed.
