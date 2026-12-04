# Private bounded dependency-failure fixture

This isolated synthetic-only Worker wraps the existing held Talos entrypoint and the existing held Keto permission entrypoint. It adds no application or public HTTP endpoint. Its separate, scoped `OutageControl` RPC arms one per-project, per-kind failure for at most ten seconds. While armed, the corresponding service-binding method throws a fixed error; all other scoped calls continue to the real backing service. The fault is an injected RPC failure, not an actual platform outage or a change to Talos or Keto. Missing scope or outage-state errors fail closed. The separate SQLite coordinator stores only project-selected state, kind, deadline, a random receipt and a durable hit counter. A matching injected RPC increments and syncs the counter before throwing; observation requires the same project and receipt. It cannot affect the underlying permission or credential stores. Clearing requires the matching receipt; expiry automatically ends the fault.

The app must privately bind `TALOS_MACHINE` to `mapi-machine-outage-private-staging#OutageTalos` and `MAPI_MACHINE_PERMISSION` to the same Worker's `OutagePermission`. `wrangler.app.jsonc` shows this change on the existing held app identity and migration history. It is an alternative config for that same Worker, not a new namespace: review and combine these bindings with any other active app variant (including OIDC) before deployment. Retain the existing protected scoped app secret file. The wrapper's backend names and entrypoints must match the reviewed deployed held services. Never bind `OutageControl` to the app; only the local relay may call it.

After #195 and #205 and owner review, generate both files from the ordered protected two-project held fixture array, using a private mode-0700 directory. They refuse unprotected input and overwrite:

```sh
node src/workers/machine-held-outage/prepare.mjs secret .mapi/machine-held-private/fixtures.json .mapi/machine-held-private/outage-secret.json
node src/workers/machine-held-outage/prepare.mjs loopback .mapi/machine-held-private/fixtures.json .mapi/machine-held-private/outage-loopback.env
```

Review the scopes against the held app and gate. Once explicitly authorized, deploy the scoped wrapper with `npx wrangler deploy --config src/workers/machine-held-outage/wrangler.jsonc --secrets-file .mapi/machine-held-private/outage-secret.json`, then deploy the reviewed app config using the existing `.mapi/machine-held-private/app-scoped.json`. Do not replace a different active app variant without merging its settings. After checking versions, bindings and synthetic scope, start the existing app, hold, Talos and Keto relays and the additional **local-only** outage relay:

```sh
npx wrangler dev --config src/workers/machine-held-outage/wrangler.loopback.jsonc --env-file "$PWD/.mapi/machine-held-private/outage-loopback.env" --ip 127.0.0.1 --port 8797 --inspector-port 0
node src/workers/machine-held-app/run-admission.mjs --private-held-outage
```

The runner arms and clears each fault over the authenticated relay using its protected token, probes both projects with real synthetic credentials, requires 503 with an empty body and exactly one hit for that receipt, clears the fault before sampling owner and registry evidence, and then requires a healthy allow with exactly one intended handler start. It then runs the usual held-revocation matrix and fixture cleanup. The local relay accepts only authenticated POST `/arm` with `{ "fixture": 0, "kind": "talos" }` or `"keto"`, and `/observe` or `/clear` with `{ "fixture": 0, "receipt": "..." }`; indexes select the reviewed scope. Do not log tokens, IDs, receipts or credentials. If the run is interrupted, clear an active fault with its receipt where available; otherwise wait at least ten seconds before reuse, then reconcile the key/grant recovery journal. Stop the relay after use.

Local checks: `node --test src/workers/machine-held-outage/prepare.test.mjs`, `node src/workers/machine-held-outage/test.mjs`, and `node src/experiments/talos-machine-composition/test-local.mjs`. The last uses isolated workerd state and the actual MaPi, Talos and Keto composition. Wrangler dry runs use `wrangler.jsonc`, `wrangler.loopback.jsonc`, and `wrangler.app.jsonc` here. These checks do not establish hosted behavior, prove an underlying service became unavailable, or qualify unrelated authority-store outages.

`OutageState` creates the SQLite fault table on the first explicit arm. Healthy
checks on a new coordinator leave its schema and rows untouched. When the table
exists, healthy checks read the current state and skip the SQL write callback.
An active matching fault still increments the counter and syncs before rejecting
the caller. The local test checks cold, armed, cleared, and expired state and
reopens an armed coordinator after eviction to verify its durable hit count.
The additional composed fixture passes real Talos and Keto outage injection and
held revocation. [workerd SQLite write callback](https://github.com/cloudflare/workerd/blob/v1.20261118.1/src/workerd/util/sqlite.c%2B%2B#L1585)

A local timing probe ran the pre-change and read-only wrappers against the same
synthetic allow stubs with initialized, empty fault tables. Each request made
three sequential RPCs through the real wrapper in a 70/30 two-project split.
Across four batches of 800 requests at width 32, the former p95 range was
23.72–31.87 ms and the read-only range was 18.97–55.94 ms. These samples show
variable local timing. Integrated #199 throughput still needs measurement.
