# Talos Go/Wasm local proof of concept

**Scope and environment** · December 2, 2026. Ory Talos OSS v26.2.0 at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`. Go 1.26.9, Node 26.9.0, Wrangler 4.165.0, macOS arm64 and local workerd. The experiment builds its native oracle from an unmodified archive of the pinned source. The Worker build overlays a WASI entry point and the MaPi SQLite bridge onto a separate copy.

**Result** · The generated Go SDK completed issue, verify, rotate and revoke against both targets. A separate HTTP harness compared the lifecycle statuses and checked the one-time secret and retry behavior. After an acknowledged revoke, all 16 immediately started Worker verifications returned `is_valid: false` and `VERIFICATION_ERROR_REVOKED`. The replaced predecessor denied. The test repeated the request ID in another project with the same HMAC material, verified cross-project denial and confirmed the second project remained valid. An injected failure between the rotation insert and revoke left the original key valid and the row count unchanged. The revoked key remained denied and the second project remained valid after restarting workerd with the same local state.

The observed Wasm artifact was 64,761,360 bytes with SHA-256 `b036c27bb28a308e7a1c24d5de6832f62ccfabba54d6d0799a8916f035f30c66`. This describes the local build and is close to the current 64 MiB Worker size limit. A hosted build and deployment have not been evaluated. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)

One successful full-recipe run printed an esbuild deadlock trace while shutting down Wrangler for the restart. The lifecycle and restart assertions still passed. A subsequent test-only run passed without that trace, so the shutdown noise remains intermittent.

## Reproduce

See `src/experiments/talos-poc/README.md` in the repository. The checked run used a local pinned checkout via `TALOS_SOURCE`, an isolated Go module and build cache, and loopback-only servers. Native migrations and Worker's schema are derived from the pinned archive. Data, request credentials and project tokens were synthetic and were not retained.

## Boundaries and gaps

- The four admin operations are local test surfaces. There is no production authentication, final resource admission, or recovery protocol.
- The PoC disables last-used processing, licensed caching, telemetry exporters, list pagination, derived token verification and all non-selected routes. The upstream OSS nil network ID is isolated by routing each project to its own object.
- The parity harness asserts the principal lifecycle fields, HTTP statuses and selected headers. It does not establish equality of every response field, all errors, race interleavings, old-key recovery, or full SDK compatibility.
- The test proves revocation for direct verifications admitted after an observed response in one local workerd process. It does not prove a distributed final-admission fence, hosted throughput, regional latency, production failover, or replacement-primary recovery.
- The Go/Wasm bridge handles the SQL statements and timestamp columns exercised here. Broader query, timestamp and schema compatibility require their own tests. The current artifact size leaves little room under the published platform limit.

## Ambiguous reply characterization

On December 3, 2026, the full local recipe passed on macOS arm64 with the pinned Talos revision, Go 1.26.9 and Node 26.14.0. The native server and Worker both returned the same redacted issuance receipt after a repeated request, including after changing the name. This is a compatibility observation and a gap against #195: MaPi requires a changed canonical body to conflict, and its authenticated principal ownership rule has not been implemented.

For each target, the harness raced two rotations of a verified active key: exactly one request succeeded, the old key was denied and the successor verified. A later rotation retry failed without returning a secret; the Worker row count increased by exactly one. A successful revoke followed by a retry returned 409, and verification denied the successor. The harness discards a completed response to model a client losing a reply; it does not inject a transport failure after commit. It does not test concurrent requests across hosted instances, principal ownership, persisted redacted rotation receipts, or recovery lookup. These remain open for #195.

## Synchronous expiry characterization

On December 3, 2026, the existing local native and Worker harness passed an expiry check using a five-second issued key on each target. Each key verified before its returned expiry time, then the first verification after that time returned `VERIFICATION_ERROR_EXPIRED`. A direct read of each backing SQLite row showed its stored status had not changed, so that denial did not require an expiry status update by a sweeper. The Worker build's last-used tracker was disabled; the native oracle remained unmodified. The test waits until each server-reported expiry and adds 50 milliseconds for clock precision; it does not wait for maintenance.

The local fixture measures the first post-expiry check at millisecond precision.

### Delayed last-used maintenance

The Workers fixture enables `TALOS_LAST_USED=1` and holds the alarm. Successful verification queues an observation with the project, key ID, and row generation. The test injects a scheduling failure and verifies that a later check retries scheduling without changing the verification decision. It then revokes one queued key, removes another, and restarts workerd with the same data directory.

Two invocations of the same alarm handler update the eligible active key’s `last_used_time` once. The revoked key retains its complete metadata and still denies verification. The missing key remains absent and the other project is unchanged. The test drives the alarm handler deterministically through a loopback fixture. Hosted schedule delivery and load overhead remain measurements for the integrated candidate. [Maintenance tracking](https://github.com/aRustyDev/MaPi/issues/197)

## Generated SDK and route contract

On December 3, 2026, the local harness ran the pinned generated Go SDK against the native OSS server and the local inventory candidate. Both issued a key, fetched its detail, found it in an actor-filtered list, verified it, rotated it, and revoked the successor. The SDK asserted HTTP statuses and the key ID and actor in detail. This is local synthetic evidence for the selected routes, not a hosted adoption or full provenance gate.

With redirects disabled, native Talos and the local Worker both returned 404 for an issue path with a trailing slash, PUT or DELETE on the issue path, and an unknown POST route. For a POST with a doubled slash, native Talos returned 307 with the canonical issue path in `Location`; the Worker returned 404 without a redirect. The Worker returned no redirect for every tested variant, and its key count was unchanged. This matrix does not establish the response envelope for all methods or routes; the private staging candidate and project-scoped authorization limitations remain as described above.

## Private issuance ownership increment

On December 3, 2026, the full local recipe passed for the candidate based on MaPi `cb02433` and pinned Talos `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, on macOS arm64 with Go 1.26.9, Node 26.14.0 and local workerd using `src/experiments/talos-poc/wrangler.jsonc` (no named environment). The native oracle remained unmodified. The private Durable Object RPC was called through a loopback fixture that maps distinct synthetic bearer secrets to two project-authorized principals.

An identical normalized replay returned the original ID and Location without a secret; changed input and another principal conflicted. The same request ID in another project created a separate key. Legacy rows without receipts failed closed, and legacy ingress could not replay a receipt owned by the private RPC. Concurrent retries produced one secret. The receipt survived key expiry and workerd restart. An injected failure immediately before receipt insertion rolled back the key insert, and a retry succeeded.

This is local evidence for the private RPC, not production administrator authentication or hosted durability. The existing staging bearer token identifies a project only. A production caller must authenticate and authorize a principal before invoking the RPC. The subsequent rotation receipt increment is described below.

## Private rotation receipt and response loss

On December 3, 2026, the full local recipe passed for the candidate based on MaPi `04559a6` and pinned Talos `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, on macOS arm64 with Go 1.26.9, Node 26.14.0 and local workerd using `src/experiments/talos-poc/wrangler.jsonc` (no named environment). The native oracle remained unmodified. The local adapter authenticated synthetic project-bound principals before calling the private Durable Object RPC. A mismatched project was rejected by issue, rotation and receipt lookup against the selected named object.

Two concurrent rotations produced one success and one terminal conflict, with one secret; the old key denied and the successor verified. The receipt lookup returned only predecessor and successor IDs to the authorized principal. A second principal, a different project, and the shared project token could not read it. An injected receipt-write failure rolled back both rotation and receipt, leaving the old key valid.

For response loss, a proxy listening on a designated loopback-only route read each complete successful Worker response and then destroyed the downstream socket before sending any response bytes. A lost issue response was recovered by an identical same-owner HTTP retry with the same ID and Location and no secret; another principal conflicted. The client observed a transport failure, and the same authorized principal recovered the successor ID from the redacted receipt. A repeat rotation was terminal, the predecessor denied, and the successor could be revoked; the repeated revoke returned 409 and retained detail showed revoked. The revoke response was also lost through the proxy before the terminal retry. The receipt survived a workerd restart. Neither lost secret was recovered.

This demonstrates a committed response lost between the loopback proxy and client, not every network failure or hosted durability scenario. Production authentication, private ingress wiring and external recovery remain unimplemented; #195 is not closed by this evidence alone.

On December 3, 2026, the full local recipe also passed with this rotation increment rebased onto integrated maintenance and trusted replay at `ab2ef7b`. The run exercised both receipt recovery and the delayed last-used fixture, including their checks after restarting local workerd.

## Native Admin session prerequisite

On December 4, 2026, `node scripts/test-native-console-management-session.mjs` passed on macOS arm64 with Node 26.14.0 at MaPi `6942522792ff5e18afc1b5269c78f79843c16523` plus the two-session fixture change. The test starts a disposable local native Nextgen instance, creates two synthetic users in one project, signs each in with a separate session, and checks that each verified session returns its own user ID. Both initially fail the management query; after separate fixture grants, both succeed. Revoking the first grant denies that user while the second remains authorized and the first session remains valid. The fixture grants are direct local database writes, not a production grant workflow.

This establishes a useful two-admin session prerequisite only. The native management handler derives its principal inside the authenticated request context; the Talos issuance RPC accepts a principal from a trusted caller. The later local-only private owner identity bridge below joins authenticated session identity to an existing Admin policy, but does not connect to Talos. A future lifecycle operation must apply its appropriate current authorization before passing that verified principal to Talos, with the owner and lifecycle fences and failure behavior established. A separate session read followed by a management query does not establish an atomic or current authorization decision. The synthetic staging key-control principal is not an Admin identity. No Talos replay, hosted operation, or production ingress was tested here; #195 and its authorization dependency remain open.

### Local private owner identity bridge

On December 4, 2026, the opt-in local-only Phase 1 owner build was tested on macOS arm64, Node 26.14.0 and Go 1.26.9, based on MaPi `f7c1324` plus this bridge. The pinned Nextgen revision was `b0b74cd4a198428ea9b82910c217259ffc62b65c`. `MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner` followed by `node scripts/test-admin-session-identity.mjs` passed with local workerd, `scripts/admin-session-identity-test.wrangler.jsonc`, no named environment, temporary isolated storage and synthetic accounts. The test installs Admin grants directly in fixture storage. The expected stale and frozen route rejections produce local workerd error logs.

The private method requires the local-test and bridge opt-ins, the Admin owner build and its readiness and route fence. In one synchronous owner turn it reads the live session with the supplied cookie, then invokes the existing project Admin-list authorization using that same cookie. It returns only the live session's user ID and the fenced project after both succeed. The test observed distinct identities for two granted users, rejection before grant and for an ordinary user, an invalid cookie, a real foreign-project session and a logged-out session, and rejection of a stale, mismatched or frozen owner route. The second Admin remained accepted after the first logged out; revoking the second Admin grant then denied the bridge while its session remained live.

This method has no HTTP route and does not invoke Talos. The Admin-list decision is evidence of that existing policy only, not authorization for key lifecycle operations. An approved lifecycle policy, production identity entrypoint, CSRF and origin handling for any eventual HTTP adapter, cross-object ordering and final fence, real credential replay ownership, and hosted qualification remain open for #195.

### Local session-to-Talos replay composition

On December 4, 2026, the synthetic composition passed on macOS arm64 with Node 26.14.0 and Go 1.26.9, based on MaPi `ccdcdb8` plus this fixture. The owner used Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`; Talos used `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`. The commands were `MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner`, `just -f src/experiments/talos-poc/.justfile build`, and `node scripts/test-admin-talos-replay.mjs`. The last command uses local workerd, `scripts/admin-talos-replay-test.wrangler.jsonc`, no named environment, fresh synthetic keys and temporary isolated storage.

The fixture creates two real user sessions and local Admin grants in one project and a third in another. It resolves each through the local private owner identity bridge, applies a fixed synthetic lifecycle allowance, and calls the real private Talos issuance RPC using the resolved principal. The caller discards a complete committed response by throwing before returning it to the test; this does not simulate a network failure. A same-owner retry returns the original key ID and Location without a secret. Changed input and the other same-project Admin conflict without revealing the key ID. The same request ID creates a separate key in the other project. Each project's committed audit contains its authenticated issuing user and key ID, with no duplicate row on replay or conflicts.

The fixed allowance is fixture code, not lifecycle policy or product authorization. The asynchronous call between the owner and Talos permits session, grant or route changes after identity resolution. This test does not close that race, prove a final lifecycle fence, exercise hosted response loss or establish production ingress. #195 remains open.

## Cold private machine checks and local storage

On December 4, 2026, an isolated checkout at MaPi `8763739199a3e97eaaf0bcf916d70a3553c3b5d5` plus the local fixture assertions exercised the actual `TalosMachine` binding and project-named SQLite Durable Objects using `node src/experiments/talos-poc/verify.mjs`, `src/experiments/talos-poc/wrangler.jsonc`, no named environment, and disposable local persistence. The environment was macOS arm64, Node 26.14.0, Wrangler 4.165.0, pinned Talos OSS `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, and the previously built unoptimized Wasm SHA-256 `b480c49598df40ac77c79095f08c85a677c5412047c7e857cc5640c261d958d6`. The existing fixture sets `TALOS_LAST_USED=1`; all credentials and project names were synthetic. The native and Worker SDK, lifecycle, isolation, rollback and restart suite passed; expected fault-injection errors appeared in local logs.

Before any lifecycle operation in project B, the test measured the object's SQLite schema, `total_changes()`, alarm and test subclass's last-used scheduling count. The baseline was one `__miniflare_do_name` table, change count 1, no alarm and zero scheduled last-used calls. This is Miniflare's local named-object metadata; the experiment does not assert that the platform creates no internal metadata. Empty and arbitrary invalid credentials returned deny; a malformed generation key returned deny; and a valid-shaped key ID on the uninitialized store returned unavailable. Each left the snapshot unchanged. After issuing a real synthetic key in separate project A, verifying that credential in still-uninitialized B returned unavailable and again left B's snapshot unchanged. The snapshot is taken on the same object and connection; it checks application-visible schema and row-change count and alarm state, not every possible internal platform write.

After both stores had been initialized, the existing test checked a valid verification, valid and mismatched generation, foreign credential, malformed credentials and injected SQLite read failure. A strengthened snapshot confirmed unchanged schema, row-change count, alarm and last-used schedule count across those private checks. The schema includes the existing lifecycle audit and pending last-used tables, so row mutations to those tables would increment the measured counter. The fixture's `scheduleLastUsed` override counts scheduling attempts and does not set real alarms; the additional alarm check therefore does not establish production alarm delivery behavior.

The machine path calls `#initializeReactor()` rather than `initialize()`, so it does not run the schema-creating transaction. Its successful generation fence is a SQLite `SELECT`. The optional last-used queue and its scheduling call are in the separate HTTP `handle()` path, not either private machine method. The pinned upstream verifier can publish last-used work, but this Wasm build's local adapter changes tracker construction to a bounded, nonblocking queue with no worker; the fixture does not exercise upstream native tracker writes through the private Worker path. No runtime change is supported by these observations. They do not establish hosted behavior, cross-object admission atomicity, or that every possible future upstream verifier operation is write-free.

### Integrated admission storage observations

On December 4, 2026, local workerd ran the integrated admission fixture at clean MaPi revision `30979d40a626146f6b293a048015912d1e02b6ec` with two disposable projects and the same pinned Wasm inputs as the [prepared-Keto sustained run](talos-admission-runner.md#sustained-loopback-with-held-revocation). The startup matrix passed two allowed requests, 12 ordinary denials, eight fresh and two held denials after revoke, and four injected dependency failures. MaPi owners recorded zero rejected handler starts or audit entries. Their SQLite counters and the registry matched the expected state. Both Talos project stores and both Keto graph stores recorded zero rejected SQLite changes, with stable boot identities, schemas and alarm presence at the sampled boundaries. Talos captured the intentional revoke checkpoint before acknowledging it, so the fresh probe followed the acknowledgment directly.

The following short schedule completed all 1,000 reads. Both in-load held probes passed and retired their disposable keys. The additional Talos and Keto snapshots cover the startup matrix. The timed section retains the owner and registry checks. Deliberate setup, revoke and cleanup writes and the hold and outage coordinators are outside the authority snapshot comparison. The fixture measures alarm presence and per-store snapshots. Hosted effects, atomicity across stores and sustained capacity require separate evidence. [Authority evidence #536](https://github.com/aRustyDev/MaPi/pull/536)

```sh
node src/experiments/talos-machine-composition/capacity-local.mjs 10 /tmp/talos-authority-evidence.json --authority-evidence --reactors --held-load
```
