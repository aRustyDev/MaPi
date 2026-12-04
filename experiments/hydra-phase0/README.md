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

The adapter now takes matching code-row-before-registration locks for `create`
and `cleanup`. This narrows the previously observed opposing order; the full
Hydra mint and cleanup lock graph and concurrent behavior remain unqualified.

The experimental `SPIKE_KRATOS_RELEASE=true` mode adds a post-commit check to
this Phase 0 Worker's existing refresh-response hook. It accepts only a
`kratos_` fence key and requires a private `KRATOS_GRANT_BINDINGS.lookup`
result matching the exact session and grant, including a trusted binding for
`KRATOS_AUTHORITY.authenticate`. A confirmed inactive result requests
`closeGrant(session, grant)` on that private resolver; an unavailable or
missing binding denies the response without requesting cleanup. The existing
fence must still release the same attempt and epoch after the live check. The
opt-in mode denies authorization routes and all other token grant types,
including initial authorization codes. With the flag absent, existing Phase 0 behavior is retained.

No production grant resolver is implemented here. Its durable, authenticated
lookup and exact-grant cleanup contract must be composed with the registration
owner and actual issuer before enabling this mode. The current experiment does
not make initial authorization codes safe, establish automatic revocation
propagation, or prove a revoke racing after the live check. Run
`node experiments/hydra-phase0/kratos-release-boundary.test.mjs` for the local
workerd test using the actual SQLite-backed Kratos SessionAuthority and a
synthetic WhoAmI response and resolver. That test exercises the release
function, not a complete Hydra token exchange or real Kratos origin.

The local held-refresh composition can be reproduced using the pinned stock
Kratos v26.2.0 binary identified below:

```sh
HYDRA_SOURCE=/absolute/path/to/hydra \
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
and schedules exact-grant cleanup through the SQLite registration owner. The
fixture simulates an unavailable cleanup, restarts workerd, and verifies retry
removes the affected PostgreSQL code/access/refresh rows and the stored handle.
A neighboring grant still refreshes. The companion PostgreSQL fixture checks a
second network and rejects foreign or changed bindings.

The trusted binding bootstrap and PostgreSQL RPC bridge are test fixtures, not
a deployable authenticated service. The experiment stores a synthetic session
handle in PostgreSQL until cleanup; a real deployment needs a reviewed secret
custody and migration design. It does not prove a concurrent revoke after the
authority read, safe initial code admission, concurrent mint versus cleanup,
real browser composition, or hosted behavior. The harness builds the Phase 0
Wasm from the current experiment source and verified Hydra pin before testing.

## Scoped post-commit barrier prerequisite

The opt-in `SPIKE_BARRIER_SCOPED=true` mode restricts test barriers to the `after_commit` checkpoint for one privately configured `SPIKE_BARRIER_SESSION` and `SPIKE_BARRIER_GRANT`. The grant comes from the server-selected Hydra refresh request, not a client-supplied scope. Other grants in the same session and all other barrier phases pass without a hold. Missing or invalid scoped configuration fails the checkpoint closed. Default-off legacy fixture behavior is unchanged. Run `node experiments/hydra-phase0/barrier-scope.test.mjs` for the selection matrix; the held-refresh fixture above enables this mode for its synthetic grant.

The [local report](../../docs/src/reports/hydra-grant-scoped-barrier-local.md) records the tested revision and limits. This is a local prerequisite, not a deployable hosted relay. A later private package must authenticate and restrict barrier controls, establish the grant-to-Kratos binding from trusted durable state, pin the exact deployment and scope, restrict access and lifecycle of the control channel, and provide a bounded recovery/cleanup plan. It must not expose `HydraPhase0.fixture` as a public route or rely on scope values from OAuth or test callers. The mode does not isolate concurrent refresh attempts for the same grant, make the authority observation atomic with revocation, or close #142.

## Private hold control

The named `HydraPhase0.holdControl(action, credential)` RPC is available only in the explicit private-hold configuration with scoped barriers. Its private `HOLD_AUTH.authorize(credential, action)` binding must authenticate and authorize the caller; `KRATOS_GRANT_BINDINGS.lookup` must return the configured exact Kratos session and grant. The caller cannot choose scope, phase, or duration. The one-shot SQLite hold expires to rollback, including after restart. In this mode the broad `fixture` RPC is disabled. Never expose the entrypoint or fence namespace to public traffic. The deployment must provide reviewed authorization, private binding and trusted scope provisioning; this repository fixture does not supply them.

Run `node experiments/hydra-phase0/private-hold.test.mjs` for local synthetic workerd controls and restart/expiry checks. See the [report](../../docs/src/reports/hydra-grant-scoped-barrier-local.md#private-hold-control-seam) for scope and limitations.

## Fixed-case controller prototype

`race-controller.mjs` sequences injected fixed-case private adapters through reviewed deployment/case pins, arm, held refresh, revoke, live denial, release, token-free denial, observed pending and completed cleanup, and an adjacent control. It returns only `ok` or `unavailable`; it accepts no raw token, caller-selected grant, session or URL. It rechecks pins before each mutation and afterward. An unreleased hold is left to its existing expiry-to-rollback behavior after failure. Run `node experiments/hydra-phase0/race-controller.test.mjs` for synthetic sequencing and failure checks.

This is an orchestration contract, not a hosted runner. No authenticated adapters, real receipt binding, private deployment configuration, dependency-outage restoration, or cleanup readback are supplied. The injected refresh adapter must privately validate the actual response before returning its token-free assertion. Deadlines stop waiting but do not cancel in-flight adapter work; rechecks are not atomic with mutations. These gaps must be addressed before any hosted use. No completeness, hosted race, or #142 qualification is claimed.

## Stock code grant derivation proof

`stock-code-grant.mjs` is a local proof of the PostgreSQL lookup after a stock handler has independently authenticated an authorization-code signature: it reads the active, unexpired stock code row within a fixed network, client and subject and returns its request ID to a private caller. The signature lookup does **not** verify the complete signed code, authenticate its presenter, or connect the Hydra consent challenge to a live Kratos session. A same-subject, same-client neighboring code resolves to its own grant. Therefore this is not an admission or cleanup authority and must not be exposed or used to select a hosted grant without a reviewed, authenticated stock handler and trusted session-bound consent receipt.

The existing `registration-hydra-postgres.test.sh` uses real pinned stock Hydra and PostgreSQL to check both issued codes, wrong scope, unknown signature, and the exchanged code's inactive state, before its exact-grant cleanup and surviving-neighbor checks. No hosted behavior is claimed.

For the pinned Hydra source, `fosite/handler/oauth2/flow_authorize_code_token.go` obtains the signature and loads the request before `ValidateAuthorizeCode`, then checks client and redirect and assigns the request ID to the token request; `persistence/sql/persister_oauth2.go` persists and retrieves that authorization request by signature. A future seam must use the authenticated handler's request ID after its validation, bind the trusted Kratos receipt to the exact consent/issuance transaction, and address atomicity and lost acknowledgements. A signature extracted from an untrusted caller's code is insufficient.

## Fixed grant readback prerequisite

`fixed-grant-readback.mjs` provides a private, server-configured readback over one registration, session, Hydra network and grant, with expected subject and client. A single PostgreSQL snapshot returns only `linked`, `cleaned`, or `unavailable`; it checks all code/access/refresh rows for mismatched subject or client. `linked` requires both access and refresh records. `cleaned` requires the committed cleanup marker and no rows for that exact network/grant; after deletion the Hydra rows no longer independently attest subject or client. No token or session data is returned. The configuration and initial registration-to-Kratos session admission must come from a separately trusted authority; this readback does not establish that provenance, authorize cleanup, provide a hosted binding, or serialize against later changes.

The existing `registration-hydra-postgres.test.sh` exercises this readback using two stock Hydra grants for the same synthetic subject and client, rejection of mismatched scope and records, exact cleanup, and a surviving neighboring refresh. See the shell script for pinned source and local prerequisites. This remains local evidence, not a hosted race proof.
