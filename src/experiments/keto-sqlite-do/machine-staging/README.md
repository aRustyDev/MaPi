# Private machine-permission staging candidate

This separate, synthetic-only Worker offers a named `MachinePermission` service entrypoint with `decide({ tenantId, projectId, principalId, action, resourceType, resourceId })`. It accepts only `project.read` on the resolved project and selects the graph by the deployment-owned tenant/project pair. The calling ingress must authenticate the credential and derive all three identities from trusted state; this service does not authenticate callers. Unlisted scopes and malformed input are unavailable. An ungranted principal in a listed scope is denied by Keto.

`FixtureControl` is a separate named entrypoint for the private staging test driver. Its `setGrant(index, grant)` selects a configured fixture by zero-based index and returns `ok` only after storage sync, or `unavailable`. It cannot accept a caller-selected subject or scope. Do not bind this entrypoint to MaPi ingress. Neither entrypoint is exposed over HTTP: the default handler returns 404 and the config disables workers.dev and preview URLs and defines no routes. Only a trusted service binding may invoke them.

Before a reviewed staging deployment, prepare a protected Wrangler secrets file from the exact MaPi synthetic fixture array. The source and output must be regular mode-0600 files; the preparation command refuses an invalid, empty, oversized or duplicate fixture array and refuses to overwrite the output. It preserves the array order and identifiers without printing them. For the shared private test workspace, use:

```sh
node src/experiments/keto-sqlite-do/machine-staging/prepare-secrets.mjs .mapi/machine-private/fixtures.json .mapi/machine-private/keto-secrets.json
```

The resulting JSON contains `MAPI_KETO_FIXTURES` as a secret value. Pass it only with `--secrets-file .mapi/machine-private/keto-secrets.json` on the separately authorized deployment command. Never put the fixture array in Wrangler vars, source, logs, or command-line arguments. The Worker fails closed when the secret is absent. Keep fixture ordering stable while a test uses indexes. To test denial, issue a separate synthetic credential whose verified actor is not granted in that listed scope. Do not include production identities. Bind the machine ingress to service `mapi-keto-machine-private-staging`, entrypoint `MachinePermission`, and bind only the local fixture proxy to `FixtureControl`. A configuration change can remove reachability to prior fixture graphs but does not delete their durable state. Each named binding is privileged: restrict deployment access to the intended trusted Workers.

The local-only `fixture-client.js` provides `POST /fixture/grant` with exactly `{ "index": 0, "grant": true }` or `{ "index": 0, "grant": false }`. The driver supplies a fresh random 32-byte hexadecimal `KETO_FIXTURE_GATE` through a protected temporary Wrangler env file and passes it in `x-fixture-gate`. Use `wrangler.fixture-client.jsonc` with `wrangler dev --ip 127.0.0.1 --port 8792 --env-file <protected-file>`; port 8792 is the convention and the driver must avoid collisions. The gate and file must not be logged or committed. This client has a remote service binding and may mutate the configured hosted synthetic graph: start it only for an authorized run, keep it on loopback, and never deploy it. It does not start automatically.

The Worker uses its own `MachineGraph` SQLite namespace and `v1` migration, preserving the existing Keto staging Worker and its graph identity. The OPL is the #299 synthetic `Project.read` policy, SHA-256 `4adaebb8fdd29267f20426cb71523334e19bc274689976defddde8231207e19e`; `policy.js` is verified byte-for-byte against `../machine-fixture/policy.keto.ts`. Build the pinned reactor with `just -f src/experiments/keto-sqlite-do/.justfile reactor`. Then, from the repository root:

```sh
node --test src/experiments/keto-sqlite-do/machine-staging/*.test.js
node src/experiments/keto-sqlite-do/machine-staging/test-local.mjs
npx wrangler deploy --config src/experiments/keto-sqlite-do/machine-staging/wrangler.jsonc --dry-run
```

The local harness uses a disposable workerd database and a separate local-only HTTP test proxy; never deploy `test-worker.js`. It checks named bindings, a write-free fresh deny, grant/allow, unauthorized actor and cross-scope denial, first denial after revoke, and persistence across restart. A dry run confirms packaging only. Deployment and hosted observations require separate authorization and recorded exact artifacts, account, fixture scope and versions. This is not an approved product authorization policy, #148 Admin integration, commit authority, #205 oracle qualification, or the broader #150 adoption decision.

For the local retained-reactor candidate and its limitations, see [warm evaluator preparation](../../../../docs/src/reports/keto-machine-warm-local.md). It has not been deployed.

## Reactor lifecycle diagnostics

`MAPI_KETO_LIFECYCLE_DIAGNOSTICS=1` enables best-effort JSON log events for
reactor preparation. It is absent by default. Each preparation emits a `start`
and, when the attempt completes, exactly one `ready` or `failed` event with
`event: "mapi.keto.reactor"` and `reason: "initial"`, `"quota"` (replacement
after 256 completed checks), or `"retry"` (after a preparation or evaluation
failure). Only `ready` includes the current `linearMemoryBytes`. After a check fails, the next preparation records a retry.
Events have no request, actor, tenant, project, tuple, error, time or correlation
fields. Diagnostics use the best-effort logging path. The memory number measures the
linear buffer. Process termination can leave a start without its outcome, and
log delivery can drop events. Report the observed counts.

The local workerd test checks opt-in and default-off behavior, quota replacement,
failed preparation, a SQLite read failure followed by retry, log fields,
unchanged storage during checks, grant/revoke and restart. It uses a temporary
local config and persistence. The invalid-policy alias and corrupt tuple controls
belong to that test Worker. Hosted validation requires an independently
reviewed private candidate.
