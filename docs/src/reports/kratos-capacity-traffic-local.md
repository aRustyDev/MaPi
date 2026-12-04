# Private Kratos capacity traffic client

At the revision containing `capacity-traffic.mjs`, a local test ran the pinned
ZITADEL 0.7.0 standalone component in real Chromium through two separate
private workerd browser entries and two disposable native Kratos v26.2.0
SQLite databases. The primary origin was `https://localhost:18476`; the
secondary was `https://kratos-secondary.localhost:18477`. Distinct hostnames
preserve host-only cookie isolation. The native binary and component hashes
match the [browser proof](kratos-prototype-browser-sessions.md). The test used
macOS arm64 and Node 26.14.0. No hosted service or credential was used.

The test exercised warm sign-in in both lanes, live `/app/session` reads,
password and browser journeys, logout, an aborted held session read and an
aborted submitted login. It verified that normal logout left no active stock
sessions and that an interrupted submit reports incomplete cleanup. It also
checks private manifest permissions, malformed-manifest redaction, exact
origin selection and idempotent closure. The optional management test uses a
synthetic operator RPC, not a hosted operator. A separate local workerd test
checks the loopback operator proxy's named private RPC and redacted response.

## Interface and limits

`createCapacityTraffic({projects, operatorCredentialPaths, warmSessionsPerProject, maxContexts})`
returns `warm`, `session`, `password`, `browser`, `management` and `close`.
The two ordered projects each provide an exact `origin` and absolute
`manifestPath` from the [capacity seed](kratos-capacity-seed-local.md). Only
the two origins above are accepted. Both manifests must be private files owned
by the caller, complete with no pending seed operation, represent different
projects and databases, and have `primary` then `secondary` lanes. The client
maps each workload identity index modulo that lane's password cohort; background
identities are not treated as login accounts. An enclosing fixture must verify
seed counts, authoritative route/database/deployment pins and isolation before
calling this client.

`warm` establishes bounded per-project browser sessions. `session` performs a
fresh, no-redirect HTTPS `/app/session` request using one of those sessions;
`password` and `browser` each create an isolated real Chromium context, sign
in with the retained component, check the exact landing and session, and
perform scoped logout before closing. Chromium receives only PATH, HOME and
TMPDIR from the operator environment. The default maximum is 16 contexts,
including two warm contexts per project; the supported bound is at most 32.
Calls accept the runner's abort signal. After abort, the enclosing fixture must
await `close()` before database cleanup and must treat either
`contextsClosed:false` or `cleanupComplete:false` as unverified cleanup. In
particular, an interrupted submission may leave an upstream session that needs
independent reconciliation. A successful logout is not a substitute for the
seed's exact database cleanup.

The returned `warm:true` means that the client's warmup completed; it does not
measure whether the current isolate is warm. Password and browser callbacks
return `signInStartedAtMs` on Node's monotonic performance clock and `signInMs`
from navigation through the successful live session check. They await logout
and context cleanup before returning `cleanupComplete:true`. The runner checks
that the interval lies inside the callback wall time, computes sign-in p95 from
that interval, and measures management overlap against that same interval.
Context queueing and cleanup are outside the sign-in timing. This client
provides no `observe`, `prepare`, `metrics`, `originUnavailable`,
`characterize`, or database `cleanup` implementation. It cannot by itself
produce a passing #227 qualification or a complete fixture for
`qualification-load.mjs`.

`qualification-fixture.mjs` composes the runner lifecycle with two injected
guarded lane adapters, independent inventory/isolation/Argon2 inspection,
private deployment readback and this traffic client. `createCapacitySeedLane`
adapts the existing seeder using explicitly supplied database, Admin, private
manifest and durable journal; the caller must perform the seed CLI's target,
manifest permission and journal checks and supply a quiescence fence. It does
not read ambient DSNs. `createQualificationObserver` joins the independent
deployment inspection with `qualification-cloudflare.mjs` readback and checks
the two explicitly selected ordered runtime Hyperdrive/database digests and
Worker deployment observations against the complete reviewed Hyperdrive set,
including owner and operator bindings.
Callers must supply actual observations, not reviewed values as observations.
Metrics, outage and characterization remain injected dependencies. Cleanup
waits for any partial preparation and closes traffic before either lane's
guarded cleanup; it refuses success on uncertain session cleanup, and each
subsequent cleanup independently repeats database cleanup and verification.

The local composition tests cover partial seed, abort, repeated cleanup and
readback mismatch. The disposable PostgreSQL fixture exercises one real seeded
lane and a stub lane; the Chromium fixture uses two real traffic lanes and stub
seed/readback adapters. Neither fixture establishes hosted capacity evidence.

The HTTPS client accepts a self-signed certificate only on the two fixed
loopback names. Node session probes and logout connect directly to 127.0.0.1
while retaining the canonical host, session cookie, and logout Origin; Chromium
uses its own pinned secondary host resolver. Run
only trusted loopback relays and verify their ports and private bindings before
use. The first relay's existing upstream is 18788; the second lane composition
must supply its separately reviewed upstream. This test does not establish
hosted routing, runtime isolation, session freshness under races, or capacity.

For optional management traffic, `operatorCredentialPaths` must contain two
distinct absolute mode-0600 files with 43-character operator tokens. The
client sends each token only in the Authorization header to fixed loopback
ports 18880 and 18881. `capacity-operator-local-proxy.mjs` is a local Wrangler
proxy, not a deployable endpoint: its `LOCAL_PORT` and `PROJECT_ID` must be set
from the reviewed lane, and `OPERATOR` must be bound to that lane's private
`KratosOperator` entrypoint. It accepts only `POST /read`, fixes the project and
list operation, and returns status plus the configured project ID on success;
the client checks that ID against the selected manifest. No deployment or remote-binding
configuration is provided here; the enclosing fixture must review and provide
that private composition. Without both token files, `management` reports
unavailable. Operator credentials must never appear in URLs or logs.

## Reproduce locally

From the repository root, install locked dependencies and Playwright Chromium.
The native test requires OpenSSL and the checksum-verified SQLite-enabled
Kratos binary; for a different platform provide its independently verified
`MAPI_KRATOS_BINARY_SHA256`. Ports 18476, 18477, 18880 and 18881 must be free.
The test listens only on loopback and uses disposable files and processes.

```sh
node src/workers/kratos/capacity-operator-local-proxy.test.mjs
node src/workers/kratos/capacity-operator-workerd.test.mjs
node src/workers/kratos/synthetic-https-client.test.mjs
MAPI_KRATOS_BINARY=/path/to/kratos node src/workers/kratos/capacity-traffic-native.test.mjs
```

The HTTPS client test verifies both canonical hosts against IPv4-only TLS
listeners without changing system DNS. On the local test machine, ordinary
secondary lookup returned `::1` outside the sandbox and `ENOTFOUND` inside it;
the client reached the IPv4 listener in either environment. Set
`MAPI_EXPECT_SECONDARY_NON_IPV4=1` to assert that local DNS result when
reproducing on a machine with the same DNS behavior.

The #227 two-project 10,000-identity and 30-minute workload, exact Argon2 cost
comparison, real private management traffic, telemetry, outages, and hosted
cleanup remain open.

## Restricted token-digest read preparation

`live-session-digest-sql.mjs` generates installation SQL for a single reviewed
project, organization, database, network, schema, generation and explicit
reviewed WhoAmI assurance policy. A pinned `aal1` policy and a narrowly proven password-only `highest_available` profile may use the active result; all other policies return `fallback`. The caller must
independently verify the policy and fence changes before enabling the path.
It creates a
new private schema and a fixed-search-path `SECURITY DEFINER` function. The
function compares a caller-supplied 32-byte digest to SHA-256 of the current
stock session token in the same scoped statement that reads the session,
identity, owner and binding. It returns only status and expiry. Revoked,
expired, inactive, foreign, missing and token-mismatched rows return
`unauthenticated`; profiles outside the narrow password AAL1 case return
`fallback` and must use stock WhoAmI. The caller must separately validate the
stock cookie before supplying the digest and must retain the final session
fence. A digest supplied by an untrusted caller is not an authentication
receipt.

Installation is deliberately manual and is not connected to any Worker or
browser. The migration principal must select the exact dedicated database and
precreate two isolated roles: a non-login, non-administrative function owner
and a separate non-administrative login reader, neither granted or inheriting
other roles. The generator refuses an existing private schema, unexpected role
attributes, any pre-existing reader read or write access to the referenced
tables, unexpected schema or function ACLs, and unsafe scope values. The
owner receives only the referenced table columns,
including the stock token; the reader receives schema usage and function
execution, not token or credential configuration selection. Inspect the role
memberships, default/public privileges, resulting grants and ownership before
and after any separately authorized installation. Revocation of function
execution and the dedicated schema and role grants are part of a reviewed
rollback; this local preparation installs nothing remotely.

The disposable PostgreSQL 17 and stock Kratos v26.2.0 test checks live,
revoked, expired, inactive, foreign binding/network/identity and malformed
digest outcomes. Replacing the stored stock token makes both stock WhoAmI and
the digest function reject the former token. The test checks that the reader
cannot select token or credential configuration, an unrelated role cannot
execute the function, and unknown assurance metadata or policy returns
`fallback`. With stock `highest_available`, a password AAL1 session whose
identity requires AAL2 receives stock WhoAmI 403 and routine `fallback`.
These tests use a synthetic token digest, not the separately prototyped stock
cookie codec. Browser-issued cookie equivalence, codec integration,
assurance fallback, concurrent fencing, hosted role installation and memory
qualification remain open. [Cookie codec prototype](https://github.com/aRustyDev/MaPi/pull/467) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)


## Password-only highest-available parity prerequisite

At MaPi base `8763739199a3e97eaaf0bcf916d70a3553c3b5d5`, the generated routine admits `highest_available` only when the original network, owner, scope, digest, active and expiry checks pass, cached available AAL is NULL or `aal1`, the authentication methods contain one fully supported password `aal1` entry with conservative UTC RFC3339 time and field types, and the identity has exactly one network-scoped password credential with a known object configuration, nonempty password hash and identifier. Any other credential strategy, malformed or unrecognized configuration, malformed or legacy authentication method, unsupported assurance policy, or AAL2 metadata falls back to stock WhoAmI. PostgreSQL runs the function with UTC timezone to avoid interpreting the stock timestamp-without-time-zone expiry in the reader's timezone. These checks deliberately cover a subset of stock-valid sessions.

The function owner receives the additional password configuration and identifier columns only for a `highest_available` installation; the reader still receives function execution only. Neither credential configuration, password hash, identifier, session token nor input digest appears in the function result. The owner must remain isolated, non-login and unable to grant access; review its permissions and role membership as part of installation. The pinned SQL input must represent the actual effective WhoAmI configuration for the same deployment; stale or changed policy is not detected by the routine itself. Do not wire or install it until deployment policy pinning, stock cookie validation, session fencing, fallback handling, least privilege, and rollback have been independently reviewed.

Local disposable PostgreSQL 17 and checksum-verified native Kratos v26.2.0 tests compared an actual password API login with stock WhoAmI, using the pinned source schema to verify the omitted WhoAmI setting defaults to `highest_available`. They passed the active password case, stock 403 and routine fallback for a TOTP second factor and cached AAL2, unknown credential type, malformed password JSON and case-variant keys, missing identifier, malformed/legacy AMR and timestamps, wrong digest, inactive/expired session, role isolation and a non-UTC reader expiry check. They do not prove a hosted configuration, browser cookie integration, concurrency with changing credentials, broader credential strategies, or the #227 capacity gate.

Reproduce from the repository root with dependencies installed and Docker available:

```sh
node src/workers/kratos/live-session-digest-sql.test.mjs
SYNTHETIC_STAGE_LANE=primary MAPI_KRATOS_SOURCE=/path/to/pinned/kratos MAPI_KRATOS_BINARY=/path/to/checksum-verified/kratos node src/workers/kratos/identity-owner-native.test.mjs
```

The fixture checks the upstream commit and binary hash, uses synthetic credentials and a disposable database, and does not print or return credential hashes. No hosted or vault resources were accessed.

The installer rejects the zero network UUID and requires a nonempty stock session token before comparing a digest. The local native fixture confirms that an empty token and SHA-256 of the empty string are rejected by both stock WhoAmI and the routine. The highest-available installation exports only `read_session_highest_available`; the existing `aal1` and unsupported-policy installations retain `read_session`. The local fixture verifies that each policy's other routine name is absent and cannot be invoked. A later reader must use a fixed allowlist selected from independently verified effective configuration; a distinct name detects a mismatched installation, not runtime policy drift.

The installed schema ID and version must match the effective Kratos schema registry and the selected owner binding; the routine does not read or validate the deployed registry. Provision fresh dedicated owner and reader roles with no previous direct, inherited or default privileges. The guards do not establish that a reused owner has no unrelated pre-existing grants. Before installation and after rollback, inspect role memberships, table and column grants, default privileges and ownership; explicitly revoke the function/schema access and every column grant made to the dedicated owner before removing or reusing either role. This local test uses disposable roles and removes their grants; hosted installation remains separately gated.

## Managed PostgreSQL 18 role preparation

At MaPi base `a96b87ca140c94911a764d72041d80c1b0745ff6`, the generator has an explicit optional `managed` installation scope; omitting it preserves the original isolated-role mode. This mode requires PostgreSQL 18 or later, a named non-superuser migration login that owns the exact selected database, a separate non-superuser `CREATEROLE` provisioner, a non-login definer, a login reader, and the explicitly pinned grantor of the provisioner's role memberships. All role names must be distinct apart from the database owner and migration login, which must be identical. The referenced tables must be grantable by the migration login. Existing owner or reader table privileges, other membership edges touching these four roles, unexpected role attributes and unexpected function or schema ACLs abort installation.

In the local PostgreSQL 18.4 reproduction, the provisioner created the fresh definer and reader. PostgreSQL automatically recorded each provisioner membership as `ADMIN TRUE, INHERIT FALSE, SET FALSE`, granted by the pinned bootstrap role. The provisioner then granted the definer to the migration login with `ADMIN FALSE, INHERIT FALSE, SET TRUE`; this exact temporary edge has the provisioner as grantor. The migration login installed the function while using `SET LOCAL ROLE` for the definer-owned schema and function. It cannot remove its own temporary role membership without administrative authority. PostgreSQL documents the [automatic creator membership](https://www.postgresql.org/docs/18/role-attributes.html) and [independent role membership options](https://www.postgresql.org/docs/18/sql-grant.html).

**The function returns `fallback` until the provisioner revokes the temporary definer-to-migration membership after installation.** On each later call it checks that the pinned database owner and role attributes remain valid and that only the two expected admin-only provisioner edges remain. This is a separately finalized, fail-closed state, not an atomic self-revocation by the installer. The provisioner retains administrative authority and must be trusted: it can grant new memberships, and a check is only a database snapshot. Do not enable a reader until the provisioner has revoked the temporary edge and an independent final-state check verifies the role attributes, exact grantors, all direct and inherited/SET paths, table and column ACLs, schema/function ACLs and selected policy against the actual database. Any additional platform memberships require separate review; this strict mode rejects them rather than guessing their effect.

For rollback, preserve the provisioner's two admin-only memberships until it has granted the temporary `SET TRUE, INHERIT FALSE, ADMIN FALSE` edge back to the migration login. While that edge exists the function returns fallback. The migration owner can then `SET ROLE` to the definer to remove its schema and function, reset role, and revoke every owner column and schema grant it made. The provisioner then removes the temporary edge and drops the dedicated definer and reader roles. Do not discard the last administrator before this work; its loss can make cleanup impossible for the non-superuser migration login. Exact real managed-service capabilities and teardown ownership still require provider-specific verification.

The local fixture uses cached `postgres:18` image ID `sha256:32ca0af8e77bfb8c6610c488e4691f83f972a3e9e64d3b02facf3ab111ad5500` on arm64 and synthetic tables with the routine's required columns; it is not a Neon or stock-migration test. It executes both `aal1` and `highest_available` installations as a non-superuser database owner, proves fallback before revoke and active after, checks no reader/definer SET or inherited membership, rejects direct token/config/identifier reads, and exercises wrong installer/grantor, unsafe role flags, pre-existing owner grant, unexpected membership, runtime drift and provisioner-led teardown. `node src/workers/kratos/live-session-managed.test.mjs` reproduces the local fixture; `MAPI_PG18_IMAGE` may select another already-cached pinned image ID. The existing stock-Kratos/PostgreSQL 17 fixture and generator test also passed. No hosted database or credentials were used.

## Explicit trusted control-role profile

At base `00f0d4c6348e31d92fb658c384a2b6cb6f8e9f85`, the managed installer optionally accepts `trustedControl` with an explicit `acknowledgeUnrelatedMemberships: true`, a pinned grantor for the migration-to-provisioner relationship, the migration role's `INHERIT` flag, and exact provisioner `INHERIT`, `CREATEDB`, `REPLICATION` and `BYPASSRLS` flags. The provisioner must still be a non-superuser login with `CREATEROLE`; the migration login must remain the selected database owner without administrative role attributes. Invalid or incomplete profiles fail before generating SQL. Omitting `trustedControl` retains the prior strict managed mode.

Installation and each function call require the exact migration-to-provisioner membership: pinned grantor, `ADMIN TRUE`, `INHERIT FALSE`, and `SET FALSE`. They also retain the exact two protected definer/reader-to-provisioner admin-only edges and require the temporary definer-to-migration `SET TRUE` edge only during installation. Any other membership touching the protected definer or reader causes installation failure or runtime fallback. Changes to the required control relationship or pinned role flags likewise fail closed. As before, the function returns fallback until the temporary migration edge is removed.

This opt-in treats the migration owner and provisioner as independently trusted control principals. Other memberships involving those control principals are deliberately not pinned or monitored by the routine; an unrelated future admin-only role creation therefore does not stop reads. This is a trust boundary, not a complete role-graph drift detector. It must not be used unless the operator separately reviews the full control-role graph and accepts the principals' authority, including their ability to alter memberships. No additional role may inherit or `SET` the protected definer or reader through an unchecked edge: every direct edge touching either protected role remains in the enforced set. The check is a database snapshot and cannot protect against malicious administrators or changes immediately afterward.

Local PostgreSQL 18.4 tests use synthetic roles with the provisioner flags pinned in the profile, a pre-existing migration admin-only edge, a provider-like membership and an unrelated existing admin-only edge. The non-superuser database owner installed both assurance profiles. Tests confirm fallback on a missing or changed required control edge, changed provisioner flags, an unexpected protected-role edge, a wrong caller and wrong profile, and return to active after restoration. A new unrelated provisioner admin-only edge leaves the trusted-control profile active; the original strict profile continues to reject extra control memberships. Provisioner-led cleanup and the original role tests pass in both modes. Reproduce with `node src/workers/kratos/live-session-managed.test.mjs` and `MAPI_TEST_TRUSTED_CONTROL=1 node src/workers/kratos/live-session-managed.test.mjs`, using the pinned local PostgreSQL image described above. No hosted service, actual role names, or credentials were used.

The trusted profile can additionally pin `inheritGrantor` for exactly one second migration-to-provisioner edge, with `ADMIN FALSE`, `INHERIT TRUE`, and `SET FALSE`. Its grantor must differ from the pinned admin-edge grantor and cannot be the migration, definer, or reader role; the trusted provisioner itself is allowed. Both exact edges must exist, and any additional edge for this role/member pair causes installation failure or runtime fallback. Without this optional pin the original single-edge check remains in force. The inherited edge deliberately gives the trusted provisioner the migration role's inherited privileges even though it cannot `SET ROLE` through that edge; operators must accept that authority independently.

The disposable PostgreSQL 18 fixture models a self-granted inherited edge alongside the bootstrap-granted admin edge. It checks missing and altered edges, incorrect grantors, an extra parallel edge, runtime drift, and restoration, as well as the existing protected-role checks. Revoking the provisioner's admin option requires `CASCADE` when the self-granted edge depends on it; restoring the profile requires restoring both edges. Run `MAPI_TEST_PARALLEL_EDGE=1 node src/workers/kratos/live-session-managed.test.mjs` with the pinned local image. This is local evidence only; no hosted service or credentials were used.

## Stage 0010 local readiness and rollback

The readiness check started from MaPi `c49ebe31891b5550dd2c16eaaea7436367e1c6b1` on December 4, 2026. It reused the closed private staging and operator-read evidence at its recorded pins. Both historical hosted preflights exceeded memory limits. The managed reader rehearsal reported direct table denials in the intended database and effective privileges on two objects in another database. That rehearsal removed its roles and routine before requesting Hyperdrive. [Private staging](kratos-private-staging.md#primary-smoke-and-reader-isolation-check) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)

### Reader scope and stock browser parity

The prebinding check at `8e3bc29c2900c11f4a5a7c66b52cc2b6e4af49f1` passed independent strict, trusted-control and parallel-edge disposable PostgreSQL 18 fixtures. For the managed `highest_available` installation, it rejected unexpected role attributes and membership, schema and routine grants, direct table and column access, and effective connections to other connectable databases. The permitted routine succeeded and the negative token, routine and direct-read checks passed. The fixtures verified that their roles, schema and containers were removed. [Reader prebinding check](https://github.com/aRustyDev/MaPi/pull/532)

Before A3 creates Hyperdrive, the database owner must attest that the exact reader has zero effective data-object privileges in every foreign database through current catalog evidence or an independently verified isolated-origin inventory. PostgreSQL includes privileges granted to `PUBLIC` in every role's effective privileges. Revoking only the reader's grant leaves any grant to `PUBLIC` in force. The database owner verifies object grants separately, including ones in databases the reader cannot connect to. [PostgreSQL 18 REVOKE](https://www.postgresql.org/docs/18/sql-revoke.html)

The stock browser replay used Kratos v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`, managed PostgreSQL 18, local workerd, Chromium and the retained ZITADEL 0.7.0 asset. The cookie Wasm SHA-256 `cb6b605fa3ff29d5a9037fbd763cb970ff2323459882aba8b0ac32ee6ae3e235` matched the hosted cookie-verifier receipt. The verified scoped reads returned 200 without stock WhoAmI. Admin returned 204, the first read for the revoked session returned 401, and a separate session stayed at 200. Stronger assurance invoked stock WhoAmI with a 403 and the browser denied access. The wrong routine returned 503 without a stock fallback. Restoring the routine returned the unaffected session to 200. The independent replay and all seven package, projection and reader tests passed.

The primary browser and reader package dry runs used Wrangler 4.165.0 and synthetic resource IDs. The browser JavaScript was 45,397 bytes and the reader JavaScript was 196,250 bytes. The package sets the browser profile to `kratos-v26.2.0-password-highest-available-v1` and sends the same scope to `KRATOS_COOKIE_DIGEST` and `KRATOS_LIVE_SESSION_READER`. The reader uses `KRATOS_SESSION_POSTGRES` with `KRATOS_SESSION_REQUIRED_AAL=highest_available`. A3 still needs the exact hosted role, dedicated cache-disabled binding, verified origin TLS and a replay on the selected candidate. [Prior local parity](https://github.com/aRustyDev/MaPi/pull/488) · [Package preparation](https://github.com/aRustyDev/MaPi/pull/496) · [Hosted cookie verifier](https://github.com/aRustyDev/MaPi/pull/512)

### Stock rollback rehearsal

Two sequential disposable stock Kratos and PostgreSQL 17 fixtures switched the running browser Worker from the scoped reader back to stock WhoAmI while preserving its origin and Durable Object state. Both sessions survived. The call counter confirmed the stock path. Admin returned 204, the first browser read for the revoked session returned 401, and its neighbor stayed at 200. A separate PostgreSQL client checked the unchanged ordered ledger of 338 migrations through `20260114175904000000` and zero fixture identities, sessions and owner rows before each container was removed. The review independently repeated rollback and the existing highest-available browser fixtures. The hosted rollback still requires current deployment, traffic, binding, TLS, schema and lifecycle readbacks in both lanes. [Rollback runbook](https://github.com/aRustyDev/MaPi/pull/531)

### Short workload and operator overlap

The first real local 45-second run on the base revision completed 899 of 900 primary live reads, all 90 primary password attempts, all 45 neighbor reads and all 80 browser journeys. One primary read missed its scheduled slot and there were zero callback errors. The one-second management cadence overlapped 7 of 20 mixed-mode sign-ins in each lane.

The repaired runner at `ed1c89000745e640e62aab90a52aea5fc8a2b140` kept the workload and browser concurrency and scheduled management calls every 50 ms in the short preflight, with one request in flight per lane. Its 30-minute profile retained the one-second cadence. The repaired local run finished with zero missed arrivals and zero callback errors. [Runner repair](https://github.com/aRustyDev/MaPi/pull/535)

| Operation | Primary completed | Neighbor completed | Primary p95 | Neighbor p95 |
| --- | ---: | ---: | ---: | ---: |
| Live session reads | 900/900 | 45/45 | 25.41 ms | 19.32 ms |
| Scheduled password attempts | 90/90 | | 442.39 ms | |
| Browser sign-ins without management | 20/20 | 20/20 | 789.01 ms | 775.62 ms |
| Browser sign-ins with management | 20/20 | 20/20 | 935.52 ms | 886.49 ms |
| Mixed sign-ins with verified overlap | 20/20 | 20/20 | | |

The management proxy completed 76 calls in the primary lane and 75 in the neighbor lane, about 20 per second during the measured spans. Sign-in samples came from navigation through the active session check. The local driver used real Chromium and workerd with two disposable SQLite-backed stock Kratos processes and one reusable password identity per lane. The loopback operator used a synthetic RPC. The native Kratos executable SHA-256 was `d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4`. The fixture ran Node 26.14.0, Miniflare 5.20261118.0-beta and Playwright 1.65.1 on macOS arm64.

The Node process had 52 one-second RSS samples and a peak of 365,484,304 bytes. The remaining process tree and provider resource limits were outside that observation. The private local driver adapted the native fixture and supplied synthetic inventory, stock Argon2, deployment and diagnostics callbacks. Qualification still needs two 24-identity inventories with independent hash parameter comparison, real private operator traffic and version-attributed provider coverage. Both real runs drained their callbacks, closed listeners and removed temporary databases. [Native fixture and traffic client](#interface-and-limits)
