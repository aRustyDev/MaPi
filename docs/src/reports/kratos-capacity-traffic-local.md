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

## Candidate live-session tuple reader

`live-session-service.mjs` is an unbound private RPC candidate for inspecting
an already trusted session/identity tuple. Its example Worker has no public
route and is not bound to the browser or session authority. It pins project,
origin, object, organization, database and stock network; verifies the current
database binding and generation; and reads the stock session, identity and
owner rows with server-side timeouts. A missing, revoked, expired, inactive or
foreign tuple is unauthenticated; a database failure or unsupported assurance
profile is unavailable. It returns no stock token, cookie or credential data.
The reader accepts only the narrow password AAL1 profile and rejects identities
with other credential types. A dedicated least-privilege role and independently
verified cache-disabled Hyperdrive would be required before any deployment.

The disposable stock Kratos v26.2.0/PostgreSQL and local workerd fixture
compared live, revoked, expired, inactive and foreign tuples, verified a
neighboring session, and tested a missing-column privilege as unavailable.
It also found a **blocking compatibility gap**: after the stock session token
is replaced, the old token fails stock WhoAmI with 401 but the tuple still
looks active to this reader. Stock WhoAmI also verifies the signed cookie and
applies its configured assurance-level policy. The current tuple read does
neither. It must not be connected to authorization until a separately reviewed
credential and assurance fence proves equivalent behavior. This local slice
does not address the observed hosted memory failures or establish a capacity
improvement; those require an exact candidate and hosted measurement.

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
