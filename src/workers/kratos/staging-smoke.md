# Private staging database and persistence smoke

Use only a dedicated synthetic database. The database operator provisions two distinct login roles: a migration role owning the database and `public` schema, and a runtime role with no ownership or administrative privileges. The migration role must be able to grant database CONNECT. The direct origin hostname must match its certificate. Configure the runtime Hyperdrive connection with its own runtime-role credentials and TLS verification; do not put credentials in repository files or logs. Obtain a stock Kratos v26.2.0 executable and a matching migration config and schema (the experiment's `kratos.yml` and `identity.schema.json` can be adapted to local paths). The migration script uses `DSN` and verifies the binary version. Set `KRATOS_BINARY`, `KRATOS_MIGRATION_CONFIG`, `KRATOS_MIGRATION_DSN`, `KRATOS_MIGRATION_ROLE`, `KRATOS_RUNTIME_ROLE`, `KRATOS_DB_ORIGIN` (direct hostname and port), and `KRATOS_DB_NAME` (dedicated staging database), then run:

```sh
node src/workers/kratos/stage-db.mjs
```

Each DSN must match the explicitly selected `KRATOS_DB_ORIGIN`, `KRATOS_DB_NAME`, and its corresponding migration, runtime, or readback role. Only the `sslmode=verify-full` and absolute-path `sslrootcert` query parameters are accepted; duplicate or other query parameters are rejected. Set these expected values independently from the DSNs after verifying the private staging origin. Migration and grants are repeatable with the same migration owner. The runtime grants cover existing and future tables and sequences in `public`; the runtime role cannot migrate. Validate database provider settings and roles independently; this script does not create databases, roles, passwords, or network resources. A previously provisioned role may carry additional grants, which this script does not revoke.

For identity provisioning, start the stock v26.2.0 server in a separate terminal from the repository root. `KRATOS_STOCK_DSN` is a direct origin connection using the runtime role and `sslmode=verify-full` plus `sslrootcert`. The launcher creates a private temporary config with loopback public port 8791, admin port 8790, the experiment's identity schema, and fresh transient cookie and cipher secrets. It removes the config when stopped. Keep this server private and stop it after the smoke. Do not run another stock server against production data.

```sh
export KRATOS_BINARY=/absolute/path/to/kratos-v26.2.0
# Set KRATOS_STOCK_DSN privately before running this command.
node src/workers/kratos/stage-db-stock.mjs
```

Run separate private loopback proxies to browser ingress at `http://127.0.0.1:8788` and the engine's revoke-only `KratosAdmin` entrypoint at `http://127.0.0.1:8789`. Do not expose them publicly. In the smoke terminal set:

```sh
export KRATOS_PROVISION_URL=http://127.0.0.1:8790
export KRATOS_ADMIN_URL=http://127.0.0.1:8789
export KRATOS_WRANGLER="$PWD/node_modules/.bin/wrangler"
export KRATOS_ENGINE_CONFIG=/absolute/private/build/engine.json
# Set KRATOS_READBACK_DSN and KRATOS_READBACK_ROLE privately: SELECT on sessions.
# Set the same verified KRATOS_DB_ORIGIN and KRATOS_DB_NAME used during migration.
# Set KRATOS_REDEPLOY_COMMAND and KRATOS_ROLLBACK_COMMAND to JSON arrays of
# executable and arguments; each must wait until its operation completes.
node src/workers/kratos/staging-smoke.mjs
```

The smoke independently observes the engine's active deployment with the exact command `"$KRATOS_WRANGLER" deployments list --config "$KRATOS_ENGINE_CONFIG" --name mapi-kratos-staging-engine --json`. It requires one live version at 100%, a distinct version after redeploy, and the exact initially observed version after rollback. The deployment commands must use the same account and engine config. Set `CLOUDFLARE_ACCOUNT_ID` and Wrangler authentication consistently for all three commands. For example, use JSON arrays equivalent to `wrangler deploy --config /absolute/private/build/engine.json` and `wrangler rollback INITIAL_VERSION_ID --config /absolute/private/build/engine.json`; obtain `INITIAL_VERSION_ID` from the list command before starting. The hooks and independent observation must target that same private engine.

Install npm dependencies and Playwright Chromium first. Select the reviewed private staging engine for both commands and confirm the rollback version is compatible with the current schema. For independent readback, use a clean environment with explicit `PGHOST`, `PGPORT`, `PGDATABASE` (the plain database name), `PGUSER`, `PGPASSWORD`, `PGSSLMODE=verify-full`, and `PGSSLROOTCERT` (absolute CA path), then run `psql -X -w -v ON_ERROR_STOP=1` in a private terminal and exit with `\q`. Supply the password privately and never in command arguments. Do not log SQL parameters or query output containing session identifiers.

The driver provisions a random synthetic identity through stock admin, signs in from two independent browser contexts, checks both sessions in PostgreSQL, and repeats the checks after redeployment and rollback. It then revokes one session through the engine admin proxy and checks the target is inactive while its neighbor remains active, both through WhoAmI and SQL. It deletes the synthetic identity on exit; failed cleanup requires operator follow-up. Timing lines are observed end-to-end login durations and do not claim whether an isolate was cold or warm. Keep command output, environment, browser artifacts, proxy logs and database logs private. Do not enable tracing or record credentials, cookies, session IDs or SQL parameters in reports. This is a smoke check, not a load or migration rollback test.

## Four-way password sign-in baseline

Use the same loopback proxies and stock identity provisioning server. Independently confirm the dedicated staging database's stock migration ledger and that synthetic identity and session counts are zero before and after the run. Set `KRATOS_WRANGLER`, `KRATOS_ENGINE_CONFIG`, `KRATOS_INGRESS_CONFIG`, `KRATOS_ENGINE_VERSION`, and `KRATOS_INGRESS_VERSION` for the selected versions. The driver checks that exactly those versions are active at 100 percent before and after the run without running deployment commands.

```sh
node src/workers/kratos/staging-signin-baseline.mjs
```

If another service owns port 8788, run the browser proxy on a free loopback port and set `KRATOS_BROWSER_PROXY_PORT` to that port. The driver's Chromium process remaps the socket while preserving the configured browser origin. Keep the Admin and stock provisioning endpoints on ports 8789 and 8790. The driver provisions four synthetic identities, checks immediate revocation and three neighboring sessions in the first batch, then measures 20 logins across five batches of four fresh Chromium contexts. It reports redacted durations and attempts deletion for each identity ID returned by provisioning. If provisioning fails or the final count differs, reconcile the `baseline-…@example.invalid` identities privately in the dedicated synthetic database before rerunning. Read these timings as a baseline for a single project and the staging password fixture.

## Secondary stage and two-project qualification

Use `KRATOS_STAGING_LANE=secondary` with `prepare.mjs` and the baseline above. It selects `mapi-kratos-staging-secondary-engine` and `mapi-kratos-staging-secondary-ingress`. Pass the separately verified secondary Hyperdrive ID to the package builder. Each staging database has a dedicated role and secret reference. Keep the password fixture proxy on loopback and point it at the chosen ingress and engine. Read the deployed version IDs from Wrangler for the selected lane. Use the identity schema whose checksum is in the staged manifest for both the engine and stock synthetic preparation.

The sustained workload driver is separate from the smoke.

```sh
node src/workers/kratos/qualification-load.mjs /absolute/private/fixture.mjs /absolute/private/reviewed-pin.json /absolute/new/evidence.json
```

Use a reviewed JSON record containing `deployment` and `stockArgon2`. The deployment record includes the account, build revision, upstream Kratos pin, browser asset and configuration digests, ordered project binding, database, and Hyperdrive configuration ID digests, migration ledger and identity schema digests, and Worker names, versions, deployments, traffic shares, upload sizes and startup measurements. Export a private fixture object with the operations below. Setup and outage operations must honor the supplied abort signal, await all child work, and use a recoverable synthetic data scope. A run with unconfirmed quiescence keeps cleanup unverified. Reconcile the private synthetic scope before repeating an interrupted run.

| Fixture operation | Required observation |
| --- | --- |
| `observe` | Read back the same complete deployment and schema record before and after the run. |
| `prepare` | Independently count exactly 10,000 synthetic identities per project, verify isolation, and read the deployed Argon2 parameters for comparison with the stock control. |
| `warm`, `session`, `password`, `browser`, `management` | Verify both project warm-ups, return typed live outcomes, and verify warm password sign-in and concurrent private operator calls. Password and browser results include `signInStartedAtMs` on the runner's Node monotonic clock, finite nonnegative `signInMs` through the active session check, and `cleanupComplete: true` only after temporary cleanup finishes. The runner validates the interval within callback wall time and uses it for sign-in p95 and management overlap. |
| `originUnavailable` | Observe a typed closed session read and password attempt, no issued session, an active neighboring project, and restored origin health. |
| `metrics`, `characterize` | Report observations for the exact version IDs and healthy test window, with sample counts, CPU, memory, overloads, verification queue, DB and component timings. Include the pinned Hyperdrive analytics for both project lanes. Separately measure cold behavior, controlled saturation and pool disposal. |
| `cleanup` | Verify synthetic rows and temporary fault state were removed. |

The driver schedules the hot project at 20 session reads and two password attempts per second for 30 minutes. The secondary project adds one read per second as an isolation check. Browser batches run 20 journeys per project at concurrency four, then repeat with concurrent operator traffic. The driver reports missed arrivals without sending catch-up bursts and requires a concurrent management observation for each mixed-mode browser journey. It creates the evidence file before contacting the fixture. Passing its gates produces evidence for review. Pilot qualification also requires inspecting the live binding topology and measurement provenance and running the separate hosted browser and Hydra lifecycle scenarios.

### Hyperdrive metrics

For a healthy load window, gather the GraphQL analytics from the same two dedicated Hyperdrive configurations. Use a Cloudflare credential authorized to read analytics for the Woven account. Supply it as `CLOUDFLARE_API_TOKEN` through the existing secret workflow.

```sh
node src/workers/kratos/qualification-hyperdrive.mjs /absolute/private/window.json /absolute/new/hyperdrive-evidence.json
```

The input uses `account`, the runner's exact ISO UTC `startedAt` and `finishedAt`, and the two ordered `configurations` IDs. A fixture can call `collectHyperdrive` directly and include the result as `metrics.hyperdrive`. The runner requires the configuration digests to match the reviewed pin and fails the cache gate if any sampled query was a cache hit. Report the query and error counts as Cloudflare analytics estimates. The latency values describe query execution and new origin connections as observed by Hyperdrive. Peak waiting clients measures pool contention. The evidence still needs Worker timing, overloads, phase-specific failures and pool disposal. [Hyperdrive metrics and analytics](https://developers.cloudflare.com/hyperdrive/observability/metrics/)

### Live Cloudflare deployment and routing checks

Run the readback before fixture creation and after the load and outage checks. It observes the active deployment, named service and Durable Object bindings, Hyperdrive binding IDs, workers.dev and preview settings, and custom domains. It also verifies the expected PostgreSQL hostname, port, database, role, disabled cache and verified TLS CA for each reviewed Hyperdrive configuration.

```sh
node src/workers/kratos/qualification-cloudflare.mjs /absolute/private/cloudflare-pin.json /absolute/new/cloudflare-readback.json
```

Use the authorized read credential as `CLOUDFLARE_API_TOKEN`. The pin contains the `account`, a `workers` list, and a `hyperdrive` list. Each Worker entry uses the reviewed `name`, `role`, `version`, `deployment`, exact version-bound `uploadBytes` and `startupMs` from its deployment evidence, and its expected routing `bindings`. Binding records use the Cloudflare field names for the binding type, name, service and optional entry point, Hyperdrive ID, or Durable Object namespace and class. Review the configured zone routes before deployment.

For a native transport add its reviewed `vpc_service` bindings with `service_id`. To verify a Worker's nonsecret variables, include its complete reviewed `vars` dictionary. Strings match `plain_text` and other JSON values match `json`. The fixture can call `verifyQualificationWorkerVersion` with the same version fields and the version API result while the uploaded version is still inactive. Repeat the serving readback after changing traffic. [Cloudflare Worker version API](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/versions/methods/get/)

The Hyperdrive entries must cover exactly the configuration IDs referenced by the reviewed Workers. Each entry uses `id`, `host`, numeric `port`, `database`, runtime `user`, and `ca`. For a PostgreSQL origin reached through a hostname-based Workers VPC Service, the entry also includes `vpc` with the reviewed service UUID (`service`), tunnel UUID (`tunnel`), and ordered explicit resolver IP list (`resolverIps`). Use an empty list when the service has no explicit resolver list. The collector checks `verify_full` and the CA on the Service. Independently verify where the resolver sends the reviewed hostname. The output records Worker version and deployment IDs, the reviewed size and startup evidence, and scoped binding and origin digests. Use the topology digests in the reviewed deployment configuration. The exact PostgreSQL migration and identity schema readbacks remain separate observations. [Cloudflare deployment readback](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/deployments/methods/list/)

## Stock WhoAmI restoration readiness

The following are historical hosted observations, not a current deployment inventory. The December 4 common-build receipt recorded primary engine version `e4ba7a70-58b0-4608-a187-b22c40438345` at 100% in deployment `989b7f88-4ca3-4edc-a253-50be36015236` and secondary version `ac8cffd4-a045-4a08-a06b-68b21eafd22b` at 100% in deployment `d31fb1c0-86b2-4fe2-8764-65f95a180eff`. After the failed streamed primary experiment, primary was restored to the same common version at 100% in deployment `2c95bf32-1371-4add-adb8-61cf8002bd78`. A deployment ID can change when the same version is restored. The earlier `f6f474f3-799b-4cde-8b94-65460549254d` engine and its deployment IDs are previous smoke history, not the later common-build rollback target. See the [hosted receipts](../../../docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison).

Before selecting a restore target, the A3 readback must independently establish, for **each lane**: current engine and browser deployment IDs, active version IDs and exact traffic percentages; the browser's actual session authority path and `highest_available` policy; the engine's version-bound Hyperdrive ID, origin/database and role, cache-disabled setting and verified TLS/CA; and compatibility of the intended stock package and identity schema with the live database. Read every involved service binding and routing configuration and compare the complete reviewed component inventory, including verifier and ingress, before and after any authorized operation. Record deployment IDs as observations, not immutable version identities. A changed pin, unknown traffic split or unverified schema stops the operation.

After an authorized restoration, independently observe the selected stock version at 100% and test two synthetic browser sessions per lane: Admin revocation returns 204, the target's first live WhoAmI returns 401, and the neighbor returns 200. Independently query each dedicated database for the complete stock migration ledger (historically 338 entries through `20260114175904000000`) and absence of that lane's synthetic identities, sessions and ownership rows after teardown. Compare counts to the recorded pre-run scope and reconcile any unexpected rows privately; do not infer database cleanup from successful HTTP responses. Preserve redacted evidence and separate local rehearsal results from hosted readbacks. These checks do not authorize a hosted mutation or establish a capacity pass.

For a local restoration rehearsal, install the locked dependencies and Chromium and provide the checksum-pinned stock Kratos binary and source used by the fixture. Run twice sequentially for two independent disposable PostgreSQL databases and dynamic loopback ports:

```sh
TMPDIR=/absolute/private/receipt-directory MAPI_KRATOS_BINARY=/absolute/path/to/kratos MAPI_KRATOS_SOURCE=/absolute/path/to/kratos-source node src/workers/kratos/browser-session-postgres.test.mjs --rollback
```

The opt-in fixture starts with the scoped reader, switches the same browser Worker and persisted Durable Objects to stock WhoAmI, verifies both sessions survive the switch and checks the first target denial and neighbor after Admin revocation. An independent SQL client compares the entire ordered migration ledger before and after and verifies zero identities, sessions and ownership rows after deletion. Each run destroys its disposable container. This local Worker reconfiguration does not exercise Cloudflare deployment rollback, establish live hosted pins, or qualify throughput.
