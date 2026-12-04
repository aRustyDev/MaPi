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
