# Hydra Phase 0 local reproducer

These files reproduce the pinned experimental handler and local fence checks described in [the evidence report](../../docs/hydra-phase-0-evidence.md). They include test-only control paths and are intended for disposable local data. Hosted transaction, browser, and fault-injection evidence requires a separate hosted staging setup.

Requirements are Git, Go 1.26.9, Node.js 24 or later, Python 3, lsof, Binaryen 133, Docker, and the repository's installed Node dependencies. The build script checks the upstream commit before copying its tree. `go` may download the pinned toolchain and modules.

```sh
git clone --branch v26.2.0 https://github.com/ory/hydra.git /tmp/mapi-hydra-source
MAPI_HYDRA_WASM_OPT="$(command -v wasm-opt)" \
  experiments/hydra-phase0/build.sh /tmp/mapi-hydra-source /tmp/mapi-hydra-build
node experiments/hydra-phase0/probe-fence.mjs
```

The fence probe uses local workerd and a temporary SQLite persistence directory. It covers release-first and late-commit ordering, restart, scoped retry, and duplicate acknowledgments.

For the Postgres probe, build the native Hydra binary from the same clean pin and run the fixture script. The script starts a disposable `postgres:17-alpine` container bound to loopback, applies migrations, creates a confidential client, runs the workerd probe, and removes its container and temporary credentials on exit. It selects ephemeral loopback ports for Hydra and verifies the fixture process owns the admin listener. The client and system secrets are generated for the run.

```sh
GOTOOLCHAIN=go1.26.9 go -C /tmp/mapi-hydra-source build -o /tmp/mapi-hydra-native .
experiments/hydra-phase0/probe-local-postgres.sh /tmp/mapi-hydra-native /tmp/mapi-hydra-build
```

The probe asserts discovery and synthetic client-credentials issuance over the local Hyperdrive connection. The fence and workerd probes use Miniflare 5.20261118.0-beta. Install the repository dependencies before running them.

`registration-owner.mjs` is a separate, unconnected recovery experiment. Its
private owner stores a Kratos registration and arms an alarm before asking its
trusted database service to create an intent. A matching committed observation
is the only source of its grant ID; absence and unavailable lookups remain
pending. Closure before or after observation schedules exact-grant cleanup.
`node experiments/hydra-phase0/registration-owner.test.mjs` runs a disposable
workerd fixture with a synthetic transactional database, including a lost
commit acknowledgement, restart, cleanup outage and an adjacent grant. This
fixture does not implement the PostgreSQL service, connect this owner to Hydra,
or establish that the owner state itself is a Hydra grant link. Its service
binding must enforce immutable registration, session and grant associations,
and return success for cleanup only after the exact grant is durably revoked.

The standalone owner also has a PostgreSQL intent adapter. To exercise it with
local workerd and a disposable loopback `postgres:17-alpine` container, install
`pg` separately and set `PG_TEST_MODULE` to its absolute `lib/index.js` path:

```sh
PG_TEST_MODULE=/absolute/path/to/pg/lib/index.js \
  experiments/hydra-phase0/registration-postgres.test.sh
```

The fixture creates minimal synthetic tables with Hydra's relevant `nid`,
`request_id` and `signature` columns. It commits a provider-specific intent
from the code row, loses the acknowledgement, restarts workerd, and checks
exact cleanup while an adjacent grant and a second Hydra network survive.
This is not a stock Hydra migration, actual authorization-code issuance or a
deployable database service. A real issuer still needs a reviewed migration,
a private authenticated PostgreSQL service, a trusted scope-to-session binding,
Hydra transaction and release admission wiring, and tests of concurrent mint
versus cleanup. The registration owner state is not itself a Hydra fence.

For a stronger local check against stock Hydra v26.2.0 and its PostgreSQL
migrations, set `HYDRA_SOURCE` to a Git checkout containing the release tag
and run:

```sh
HYDRA_SOURCE=/absolute/path/to/hydra \
PG_TEST_MODULE=/absolute/path/to/pg/lib/index.js \
  experiments/hydra-phase0/registration-hydra-postgres.test.sh
```

The harness verifies the tag against commit
`0b84568fffccf151dc5e6c7955fdfb738555bf4b`, builds a native binary from its
archive, starts a disposable loopback database, runs the stock migrations and
creates two real S256 authorization-code grants with access and refresh tokens.
It loses the first registration acknowledgement, restarts the workerd owner,
reconciles the exact PostgreSQL intent, closes it, and verifies the affected
code/access/refresh rows are gone. It confirms the first refresh fails and the
neighboring grant can still refresh. The Hydra network ID is read from its
actual code row; the test never emits token or credential values.

This native-Hydra fixture uses an injected registration service and exercises
the unmodified Hydra token endpoint directly. It does not integrate Kratos,
prove the Worker runtime's admission boundary, or prove a concurrent mint is
fenced during cleanup. The standalone Postgres adapter must not be presented
as a deployed issuer or as completion of #142.

The adapter's `create` transaction locks the Hydra code row before the
registration row, while `cleanup` locks the registration row before deleting
the code row. Concurrent calls can therefore deadlock and must not be treated
as a qualified production lock order. A deployed integration needs a consistent
lock order and a test that exercises registration, mint and cleanup concurrently.

The experimental `SPIKE_KRATOS_RELEASE=true` mode adds a post-commit check to
this Phase 0 Worker's existing refresh-response hook. It accepts only a
`kratos_` fence key and requires a private `KRATOS_GRANT_BINDINGS.lookup`
result matching the exact session and grant, including a trusted binding for
`KRATOS_AUTHORITY.authenticate`. A confirmed inactive result requests
`closeGrant(session, grant)` on that private resolver; an unavailable or
missing binding denies the response without requesting cleanup. The existing
fence must still release the same attempt and epoch after the live check. The
opt-in mode denies all other token grant types, including initial authorization
codes. With the flag absent, existing Phase 0 behavior is retained.

No production grant resolver is implemented here. Its durable, authenticated
lookup and exact-grant cleanup contract must be composed with the registration
owner and actual issuer before enabling this mode. The current experiment does
not make initial authorization codes safe, establish automatic revocation
propagation, or prove a revoke racing after the live check. Run
`node experiments/hydra-phase0/kratos-release-boundary.test.mjs` for the local
workerd test using the actual SQLite-backed Kratos SessionAuthority and a
synthetic WhoAmI response and resolver. That test exercises the release
function, not a complete Hydra token exchange or real Kratos origin.

The local held-refresh composition can be reproduced after building the Phase 0
Wasm and obtaining the pinned stock Kratos v26.2.0 binary identified below:

```sh
HYDRA_SOURCE=/absolute/path/to/hydra \
MAPI_HYDRA_BUILD=/absolute/path/to/phase0-build \
MAPI_KRATOS_BINARY=/absolute/path/to/kratos \
PG_TEST_MODULE=/absolute/path/to/pg/lib/index.js \
  experiments/hydra-phase0/kratos-real-refresh.test.sh
```

The disposable fixture builds stock Hydra from commit
`0b84568fffccf151dc5e6c7955fdfb738555bf4b`, uses stock PostgreSQL migrations,
and checks the stock Kratos binary SHA-256
`d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4`.
It creates synthetic local identities and real grants, supplies a private
fixture-only grant mapping, and holds a refresh after the Hydra commit. After
stock Kratos revokes the session, the workerd token endpoint consults its real
WhoAmI through the SQLite-backed SessionAuthority, denies the buffered tokens,
and invokes the exact grant cleanup hook. A neighboring grant still refreshes.
The test explicitly verifies that the hook does not remove persisted Hydra rows:
its resolver is only a fixture, not the missing durable cleanup integration.
The test does not prove a concurrent revoke after the authority read, real
browser composition, initial code admission, or hosted behavior. The caller
must separately establish that the supplied Phase 0 Wasm was built from the
reviewed source; this script does not verify its provenance.
