# Private Kratos staging package

This package reuses the optimized and memory-packed v26.2.0 Worker build described in the [PoC](../../experiments/kratos-workers-poc/README.md). Its private ingress serves the password fixture UI and binds only the engine's public entry point. The engine's separately bound `KratosAdmin` entry point permits only session revocation. No fixture entry point is bound and `KRATOS_FIXTURE` is false. These Workers have no workers.dev, preview URL, or route.

Set `CLOUDFLARE_ACCOUNT_ID` to the authorized staging account. Prepare configs in a private directory using an existing durable PostgreSQL Hyperdrive configuration with caching disabled.

```sh
node src/workers/kratos/prepare.mjs <optimized-poc-build> <private-output-dir> <hyperdrive-id>
```

The generator copies the pinned runtime and verifier artifacts, and emits `verifier.json`, `engine.json`, and `ingress.json`. Supply `KRATOS_SECRET` as an existing stable Worker secret separately; never put it or a database URL in generated configuration. Deploy verifier, engine, then ingress using their explicit config paths. The service origin is fixed at `http://127.0.0.1:8788` for the local-only remote service-binding smoke proxy. Use this browser endpoint for private staging. The Hyperdrive ID alone does not prove the origin is durable or caching disabled; verify those properties separately before use.

Start the local proxies in separate terminals, explicitly binding Wrangler to loopback:

```sh
npx wrangler dev --config src/workers/kratos/wrangler.browser-local.jsonc --ip 127.0.0.1 --port 8788
npx wrangler dev --config src/workers/kratos/wrangler.admin-local.jsonc --ip 127.0.0.1 --port 8789
```

The admin proxy forwards only session revocation. It cannot provision identities; use a separate temporary stock Kratos admin server on loopback against the staging database for synthetic identity setup and cleanup. The generator fails if the pinned Worker adapter differs from the expected source. It removes raw runtime error messages from Worker logs and adds the `KRATOS_ENABLED` deployment variable: setting it to `false` and redeploying the private engine disables both browser and admin requests. This switch requires a deployment and does not revoke existing database sessions.

Keep the generated `staging-manifest.json` and the packed-memory manifest with deployment evidence. To use an uploaded verifier image, set `KRATOS_VERIFIER_IMAGE` to its digest-pinned URI in the staging account registry. Run Wrangler dry runs for all three configs from the same generated package. Record the engine’s complete uncompressed upload and enforce the 55 MiB gate. Persisted Worker and Container logs are disabled in this staging lane.

## Browser adapter compatibility fixture

Run `node src/workers/kratos/browser-compatibility.test.mjs` for the local
synthetic adapter matrix. The adapter reads upstream redirects manually and
uses only their flow ID; it does not forward the upstream Location. This
prototype rejects client `return_to` parameters and fields on flow creation,
submission, and exchange. Its retained login
component follows its fixed `/app` completion path.

A missing upstream CSRF node fails flow initialization with 502. A missing
flow cookie, missing or foreign Origin on a submission, expired flow, foreign
flow ID, or supplied return target is rejected with 403. Unknown, native,
admin, and trailing-slash paths return 404; an unsupported method on a known
alias returns 405 with `Allow`. The matrix checks that these rejected requests
do not dispatch to the backend or issue a handoff. It uses a synthetic backend;
the separate `browser-component-kratos.test.mjs` checks the retained component
against stock Kratos and a local workerd session authority. The matrix does not
establish hosted behavior or complete issue #216.

## Private retained-component candidate

`private-browser.mjs` is a service-binding-only candidate. Its caller must
forward the original verified HTTPS request unchanged. It resolves the
ProjectRegistry and scope bindings again and selects a serialized browser
object by project. `KRATOS_DATABASE` must exactly match the database selected by
the scope; the one private Kratos service binding must point to that database's
engine ingress. The adapter talks to the engine's fixed loopback URL through
the binding; the outer HTTPS origin is independent. The candidate serves the
pinned component and provides a fresh WhoAmI-backed `/app/session` check and authenticated `/app` landing page. The complete scope is revalidated after WhoAmI before an active result is released, and again at adapter dispatch against the scope selected by the entry point.

`wrangler.private-browser.example.jsonc` is a route-free template, not a
ready deployment: its external registry, scope binding, and owner scripts and
database identifier are placeholders. The `IdentityOwner` private service binding accepts the verified scope and
identifier and returns only the authoritative identity ID or null. The
[local owner proof](../../../docs/src/reports/kratos-owner-binding-local.md)
describes its database role, ASCII-only restriction and remaining hosted gates.
Build the component asset with `npm run build:login-assets` before a dry run.
Do not bind a public route or deploy this template until the dependencies and
caller are provisioned and authorized. This slice does not implement logout,
recovery, invitation, Hydra release fencing, or the complete #143 matrix.

The local `scoped-browser-test.mjs` exercises the candidate browser object with
fixture bindings and a synthetic Kratos backend, including immediate denial
on the first authorization after simulated revocation. The existing
`browser-component-kratos.test.mjs` independently exercises the same adapter
and session authority with real Chromium and disposable native Kratos; it does
not exercise this candidate's private entry point or prove hosted behavior.

The disposable native exact-entry proof is `private-browser-native.test.mjs`.
It requires the checksum-verified SQLite-enabled binary documented in the
[browser report](../../../docs/src/reports/kratos-prototype-browser-sessions.md)
and Playwright Chromium. It seeds local scope and owner fixtures for the run.

### Scoped PostgreSQL session read

The private browser can use `kratos-v26.2.0-password-aal1-v1` or
`kratos-v26.2.0-password-highest-available-v1` for `GET /app` and
`GET /app/session`.
Omitting `KRATOS_SESSION_READ_PROFILE` or setting it to `off` uses stock
WhoAmI. The profile requires the exact eight-field `KRATOS_SESSION_SCOPE`,
the named `KRATOS_COOKIE_DIGEST` service, and the named
`KRATOS_LIVE_SESSION_READER` service. The reader template has no HTTP routes.
Use a distinct cache-disabled Hyperdrive configuration with hostname-verified
TLS and the dedicated PostgreSQL role that can execute only the read routine.
Each profile selects its own named reader method and SQL routine. The reader's
`KRATOS_SESSION_REQUIRED_AAL` must agree with that method. Keep the profile
off until independent readback confirms that the engine's effective WhoAmI
policy, schema registry, reader installation, bindings and versions match.
The common staging build uses the stock `highest_available` policy. Both
hosted browser configurations currently omit the profile and use stock WhoAmI.

The private browser compares current PostgreSQL state with the digest of the
stored stock cookie, then rechecks the local session handle and current project
binding before releasing a status. The database call receives only the digest
and stored session and identity IDs. An incompatible proof uses stock WhoAmI.
An explicit database denial or a failed binding releases no active status.
Timing boundary 15 records the proof call, and boundary 16 records a stock
WhoAmI call only when the opt-in browser proof explicitly returns `fallback`.
With the existing `KRATOS_TIMINGS` flag enabled, a proof-only active path has
15 observed and 16 unobserved; an explicit proof denial increments 15's
`rejected`; an unavailable proof increments 15's `failed`. A fallback has 16
observed, with 16's `rejected` or `failed` reflecting the stock read outcome.
These records do not by themselves establish the final browser response: the
local release fence and scope recheck still apply. The ordinary stock path does
not emit boundary 16. Run `node src/workers/kratos/browser-proof-timing.test.mjs`
for the synthetic workerd classification and redaction check.

These boundaries are emitted, not automatically captured as qualification
evidence. A version-pinned Cloudflare Tail collector could extract only the
numeric 15 and 16 timing fields in memory, aggregate counts and discard raw
events and logs. Unobserved records must not be counted as calls; sampling,
missing invocations or duplicates prevent those counts proving full coverage.
The checked-in `qualification-trace.mjs` reducer intentionally discards logs
and does not calculate boundary counts. The separate opt-in
`qualification-browser-timing.mjs` reducer accepts one Tail event at a time,
checks the exact script, version and bounded timestamp, and retains only
numeric boundary 13–16 aggregates. It rejects truncated, malformed, foreign,
incomplete and interleaved proof records and fails if no proof was observed.
`proofOnly` counts successful proof calls without a stock fallback; it does not
assert a successful final browser response. `fallback`, `denied` and
`unavailable` count their respective proof paths. `proofEvents` includes
complete proof-shaped records where boundary 15 was unobserved; use
`boundaries[15].count` for measured proof calls. Ordinary stock-only and
no-timing events are counted separately and do not count as proof. The output
always says `coverageProven:false`; Tail sampling, missing events and duplicates
still prevent a coverage claim.

`qualification-browser-timing-cli.mjs` reads an owner-only absolute JSON pin
with `script`, `version`, `startMs` and `endMs`, then accepts one complete Tail
event per stdin line from a separately authorized private transport. That
transport must avoid printing or persisting raw events. The reducer emits
only the reduced JSON and discards raw logs; invalid input fails without
printing the input. It opens no provider connection and never enables Tail.
The checked-in `qualification-browser-timing.test.mjs` covers synthetic
redaction, pin validation, outcome classification and malformed inputs. A
hosted collection still requires a reviewed version-pinned Tail transport and
separate authorization. Reproduction and qualification scope are recorded
with the [local browser evidence](../../../docs/src/reports/kratos-private-staging.md#local-scoped-session-reader).

#### Primary Stage A package

From a clean reviewed revision, build the retained asset and generate the
primary candidate into a new private directory.

```sh
npm run build:login-assets
node src/workers/kratos/prepare-scoped-reader-stage.mjs /absolute/reviewed-pin.json /absolute/private-package
npx wrangler deploy --dry-run --config /absolute/private-package/reader.json --outdir /absolute/private-reader-artifact
npx wrangler deploy --dry-run --config /absolute/private-package/browser.json --outdir /absolute/private-browser-artifact
```

The pin contains the Worker account, source revision, four existing engine and
owner Hyperdrive IDs, distinct reader Hyperdrive ID, exact primary engine
version/deployment and Wasm/schema digests, and current browser
version/deployment and four namespace IDs. The input shape and offline
regression are in `prepare-scoped-reader-stage.test.mjs`. The generated
browser retains the existing name, ingress and owner services, Durable
Object classes and migrations. It adds only the scoped session-read variables
and named reader and cookie service bindings. The separate reader has one
explicit Hyperdrive and no public exposure. The package contains no key or
database credentials.

Before activation verify the previously active browser and engine pins,
cookie Worker scope and key order, exact routine owner and grants, and the
reader Hyperdrive's dedicated origin role, cache-disabled state, trusted CA
and hostname verification. The manifest hashes the generated configs and
retained asset. Record and compare the Worker module bytes from the reviewed
build because the configs reference source files in the checkout. Use a
version upload for the existing browser and
read its bindings back before routing traffic. Require the recorded browser,
sessions, registry and scope namespace IDs on the uploaded version and
confirm the engine and secondary lane pins independently. The manifest
records the exact prior browser version for restoring 100 percent traffic,
then verifying browser login, immediate revocation and cleanup. Local package
generation and dry runs do not perform those operations.

## Courier scan prerequisite

Run `node src/workers/kratos/courier-scan.test.mjs` for the synthetic disk-backed scan check. The [report](../../../docs/src/reports/kratos-courier-scan.md) describes the stock-table contract, PostgreSQL test and outstanding delivery gates. This scan is not wired to the staging Worker or a sender.

## Courier lease prerequisite

The local PostgreSQL fixture installs `courier-lease.sql` after stock migrations and tests the isolated lease primitive. Run `bash src/workers/kratos/courier-postgres-test.sh <stock-kratos-binary>` with Docker and a checksum-verified v26.2.0 binary. This creates and removes a synthetic local database. Installation into another database requires an explicit migration and integration review; neither the lease nor scan is wired to a sender. See the [report](../../../docs/src/reports/kratos-courier-scan.md#atomic-lease-prerequisite) for its limits.

## Private Hydra session check foundation

`release-authority.mjs` defines an internal client for an `authenticate(scope, handle)` private service binding backed by `SessionAuthority.authenticate`. Its caller supplies a trusted scope, opaque handle, expected Kratos session ID and identity ID from a durable mapping. It returns only `active`, `inactive`, or `unavailable`; no session or credential is returned. Unavailable, malformed, unknown and inactive observations do not authorize token release. An inactive result alone does not establish whether to schedule cleanup: the caller must first establish that the mapping is authoritative for the affected grant.

This module is not mounted or connected to Hydra. The experimental Hydra build installs its refresh release callback after the mint transaction and before `WriteAccessResponse`; the callback currently settles and checks the Hydra session fence. Integration must establish a durable trusted mapping, perform a fresh Kratos check at that boundary, and order any required durable grant-scoped cleanup and final fence release. A live check is an observation, not an atomic guarantee against out-of-band changes immediately after it. Hosted race and recovery qualification remain open in [#142](https://github.com/aRustyDev/MaPi/issues/142).

Run the synthetic contract test with `node src/workers/kratos/release-authority.test.mjs`. The loopback-only `session-test.wrangler.jsonc` fixture also exercises this client against the actual SQLite-backed SessionAuthority with synthetic WhoAmI responses; it does not exercise a deployed service binding or real Kratos.

The local courier PostgreSQL fixture also exercises the event-scoped `pg` transaction adapter. Install the pinned dependencies with `npm ci` in `src/workers/kratos/operator` before running it; that fixture tests the adapter in native Node.

The local-only scheduled Queue fixture uses `courier-relay.test.wrangler.jsonc` and a disposable stock PostgreSQL database. After installing operator dependencies, run `bash src/workers/kratos/operator/courier-relay.test.sh <stock-kratos-binary> <wrangler-binary>`. See the [report](../../../docs/src/reports/kratos-courier-scan.md#local-scheduled-queue-relay) for scope and outstanding delivery gates.
## Opt-in timing observations

Setting `KRATOS_TIMINGS` to `true` on the private ingress and engine enables request-local, numeric-only timing records. It is off by default. Records use the fixed event `mapi.kratos.timing.v1` with numeric boundary, supported, observed, count, failed, rejected, and cumulative duration in milliseconds. No request identifiers, route, credentials, SQL, database address, headers, or exception text enter these records. Failures count thrown operations or HTTP 5xx at ingress/engine; rejected counts HTTP 4xx there and password comparison 401 at the verifier boundary. Metrics represent wall time from `performance.now()`; deployment timer precision and overhead must be evaluated separately.

Boundary codes are 1 ingress, 2 engine dispatch, 3 Go/Wasm execution, 4 password comparison service, 5 password generation service, 6 database socket open, 7 socket read, 8 socket write, and 12 Wasm instantiation and memory restoration. Socket durations include transport and any upstream waiting; they are not SQL execution or Hyperdrive pool-wait measurements. Code 10 measures pinned pgx query and execution duration, including row consumption through close, with only counts, failure counts, and cumulative milliseconds. It includes network and client-side consumption time, and is not server-only execution latency. It is available for PostgreSQL only. Codes 9 (pool wait) and 11 (session fence), and code 10 for SQLite, explicitly have `supported: 0`; an uncalled supported boundary has `supported: 1, observed: 0`. SQLite-only requests do not exercise PostgreSQL socket boundaries. No CPU, memory, cold-start, distributed tracing, or hosted collection guarantee is provided; the separately enabled private verifier queue snapshot is described below. Staging configuration still disables persisted observability and does not enable this variable; approving export, retention, and hosted evidence is separate work.

Run `node src/workers/kratos/telemetry.test.mjs` for synthetic redaction and boundary checks. The stock/workerd local control harness supports `KRATOS_TIMINGS=true` for synthetic observations. This does not close the hosted capacity and observability gate [#227](https://github.com/aRustyDev/MaPi/issues/227).

The opt-in private-browser `SessionAuthority.authenticate` reports boundary 13 for the SQLite Durable Object binding lookup and 14 for the final `hasBinding` release check. Each is a separate request-local numeric record. Their durations include the corresponding Durable Object RPC; neither includes the live Kratos WhoAmI request. An unattempted release check has `observed: 0`; a missing binding increments `rejected`, and an RPC exception increments `failed`. The private browser reads `KRATOS_TIMINGS` from its own environment, with the default off. These observations do not measure route resolution, identity-state mutation, inventory release, the upstream Kratos check, or the separate Hydra session fence. They do not change the unsupported status of boundary 11 in the engine's records.

The private verifier supports a separate opt-in queue observation when `KRATOS_TIMINGS=true` is set on the verifier Worker before its container starts. The native process counts comparison requests waiting for the existing shared one-slot Argon2 semaphore; generation uses the slot but is excluded from the verification count. Its private `GET /telemetry` returns numeric `pendingVerification` and `pendingVerificationPeak`, the latter matching the qualification fixture's `metrics().pendingVerificationPeak` field. The peak is process-lifetime, not a resettable measurement window: using the maximum snapshot across the whole run is conservative for a reused process, and a restart can lose an earlier peak unless the collector retained it. A missing snapshot is unavailable, not zero. This endpoint is unavailable by default and is only exposed by the private service binding.

Completed comparisons also produce a numeric-only `mapi.kratos.verifier.queue.v1` record with queue wait in milliseconds and the process peak captured at admission. The native response's temporary numeric measurement headers are stripped by the verifier Worker; passwords, hashes, identifiers, request paths, and error text are not recorded. A canceled queued request may not produce its own completion record, but the live and process-peak snapshot still counts its time waiting. Container logs and hosted telemetry collection remain disabled by the staging package; no hosted measurement or qualification is claimed. Run `bash src/experiments/kratos-workers-poc/test-verifier-queue.sh <pinned-kratos-checkout>` with the repository's Node dependencies and Go 1.26.9 to test the native stock Argon2 verifier and private Worker locally.

`qualification-resources.mjs` separately reads Cloudflare adaptive invocation samples for one account, Worker script and bounded UTC interval. It retains status groups and CPU and memory quantiles; it does not produce an exact peak, claim complete error counts, bind samples to a Worker version, or replace the qualification gate. Verify deployments independently before and after collection. Missing, malformed, or truncated responses fail closed. Cloudflare documents [Worker analytics queries](https://developers.cloudflare.com/analytics/graphql-api/tutorials/querying-workers-metrics/) and [sampled isolate-memory quantiles](https://developers.cloudflare.com/changelog/post/2026-06-30-memory-usage-metrics/). Run `node --test src/workers/kratos/qualification-resources.test.mjs` for synthetic checks. No hosted collection is implied.

## Private race observer prerequisite

`race-observer.mjs` defines a route-free, named fixed-case session observer. It requires the private fixed-case `CASE_BINDING.match` service, an authenticated synthetic case record, the existing browser `SESSIONS` namespace and Kratos WhoAmI service; it is not wired to or deployed with staging. Run `node src/workers/kratos/race-observer.test.mjs` for the synthetic local workerd contract. The [qualification inventory](../../../docs/src/reports/hydra-grant-scoped-barrier-local.md#private-qualification-package-inventory-and-observer-prerequisite) records the missing trusted mapping, authentication and hosted gates.
`qualification-trace.mjs` reduces already-obtained Cloudflare Workers Trace Events in memory for one pinned script, version and bounded interval. It retains only numeric CPU and wall-time p95, outcome counts and an externally supplied expected invocation count. Raw events, logs, exceptions, request details and version metadata are discarded. An equal count does not prove coverage or absence of duplicates, so `coverageProven` is always false; no collection, sampling completeness or exact memory measurement is claimed. It does not alter qualification gates. Cloudflare documents [trace fields](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/) and the [ScriptVersion object](https://developers.cloudflare.com/workers/versions-and-deployments/gradual-deployments/#logpush). Run `node --test src/workers/kratos/qualification-trace.test.mjs` for synthetic redaction and pin checks.

For a dedicated live Tail capture, provide one JSON event per stdin line and a pin file with `script`, `version`, epoch milliseconds `startMs` and `endMs`, and the independent `expectedInvocations` count. Check that the producer and any JSON formatter completed successfully. The CLI emits a reduced receipt with CPU and memory limit outcomes, stream overload and recovery notices, and truncation counts. A control notice without attribution belongs to the dedicated capture stream. Keep it with the capture even if delivery resumed. [Tail event fields](https://developers.cloudflare.com/workers/runtime-apis/handlers/tail/) · [Real-time log sampling](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

```sh
node src/workers/kratos/qualification-trace.mjs "$TAIL_PIN_FILE" < "$PRIVATE_TAIL_NDJSON"
```

The capacity traffic fixture accepts an optional `trafficOptions.onDiagnostic` callback. On failed sign-in or session checks it receives only fixed `phase` and `status` labels; it never receives paths, request data, credentials, IDs, or exception text. The callback is off by default, and its exceptions are ignored. It does not alter qualification results, timeouts, or cleanup. Run `node --test src/workers/kratos/capacity-diagnostics.test.mjs` for a real loopback failure and redaction check.

The local fixed-case registration prerequisite is `race-case-register.mjs`. It uses a private authorized single-case receipt projection and stores only a handle digest; it is not wired into the browser or staging. Run `node src/workers/kratos/race-case-register.test.mjs` for the synthetic workerd check. The [report](../../../docs/src/reports/hydra-grant-scoped-barrier-local.md#fixed-synthetic-case-registration-prerequisite) describes trust and retry boundaries.

`race-package.mjs` composes the local-only fixed-case services as a route-free Worker. Its [template](race-package.wrangler.jsonc) uses placeholder private bindings and no credentials. A future isolated installation must supply distinct `CASE_REGISTER_TOKEN` and `CASE_MATCH_TOKEN` secrets and set `CASE_PROOF` to the match capability through the secret workflow. Run `node src/workers/kratos/race-package.test.mjs` for the synthetic workerd composition; the [report](../../../docs/src/reports/hydra-grant-scoped-barrier-local.md#route-free-synthetic-case-package) records the remaining private source and hosting gates.

`race-stage-input.mjs` provides a private short-lived Stage A synthetic input and scope binding for the fixed-case receipt projection. It requires authorized pinning, independently configured session and identity IDs, and the existing private Stage A registry, SessionStore and Kratos services. Its disabled [template](race-stage-input.wrangler.jsonc) contains only placeholders. Run `node src/workers/kratos/race-stage-input.test.mjs` for the local synthetic checks; the [report](../../../docs/src/reports/hydra-grant-scoped-barrier-local.md#private-stage-a-receipt-input) describes the in-memory handle and outstanding gates.

The local stock browser differential can also exercise the managed-role installer against disposable PostgreSQL 18:

```sh
node src/workers/kratos/browser-session-postgres.test.mjs --managed-postgres-18
```

It requires Docker, Chromium, the pinned stock Kratos v26.2 binary and source (see the test's `MAPI_KRATOS_BINARY` and `MAPI_KRATOS_SOURCE` settings), and a locally cached PostgreSQL 18 image with the pinned image ID used by `live-session-managed.test.mjs`. `MAPI_PG18_IMAGE` may specify another locally cached image by SHA-256 ID. The fixture migrates stock tables as a non-superuser database owner, installs the `highest_available` reader using the managed role topology, checks that the temporary migration membership causes fallback and that direct reader table access is denied, then removes that membership. Two real local Chromium logins exercise the private cookie and PostgreSQL readers against stock WhoAmI and Admin session revocation. The temporary container and data are removed at the end; no hosted services are involved.
