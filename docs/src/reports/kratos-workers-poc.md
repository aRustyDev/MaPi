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
