# Held qualification support profiles

These private synthetic-only profiles supply the held app's `MAPI_MACHINE_TENANTS` and `MAPI_MACHINE_PERMISSION` bindings. They reuse the [machine-stage tenant resolver](../machine-stage/README.md) and [Keto machine policy and fixture control](../../experiments/keto-sqlite-do/machine-staging/README.md). The Worker names match the held app; the Keto `MachineGraph` SQLite namespace belongs to this new Worker and is independent of the existing private staging graph. Neither deployed Worker has routes, workers.dev or preview URLs. Both allowlists must contain the two new held app projects, not the existing machine-stage projects. Missing or invalid scope fails closed. Each binding is privileged; grant `FixtureControl` only to the trusted local fixture client, never to the app.

Before hosted qualification, satisfy #195 and #205 and coordinate the account, unused Worker names and namespaces, deployment, and scope with the staging owner. The held app has service bindings to the held tenant, Keto and hold Workers, so those names must exist before the app can be deployed. The existing `mapi-talos-staging` Worker and its `TalosMachine` entrypoint must also exist at the reviewed lifecycle-capable version. Build the pinned Keto reactor with `just -f src/experiments/keto-sqlite-do/.justfile reactor`, and run `just -f src/workers/machine-held-support/.justfile dry-run` and `npx wrangler deploy --config src/workers/machine-held-gate/wrangler.jsonc --dry-run` to check packaging. Dry runs do not deploy or establish hosted behavior.

After authorization and checking that all three held service names are unused, deploy them initially with no secrets file and no scope. The tenant resolver returns no match without `MAPI_MACHINE_TENANT_MAP`, Keto returns unavailable without `MAPI_KETO_FIXTURES`, and the hold Worker returns unavailable without `SYNTHETIC_PROJECTS`; none delegates a scoped machine request in this state. Their own distinct Worker names create separate tenant, Keto graph and hold coordinator identities. These commands are for a fresh, verified unused lane only; do not use them to reset an existing deployment:

```sh
npx wrangler deploy --config src/workers/machine-held-support/wrangler.tenant.jsonc
npx wrangler deploy --config src/workers/machine-held-support/wrangler.keto.jsonc
npx wrangler deploy --config src/workers/machine-held-gate/wrangler.jsonc
```

Deploy the separate held app initially using its protected owner secrets, then provision its synthetic projects through its reviewed private bootstrap procedure. Keep the ordered array of exactly two distinct `{projectId, tenantId, principalId}` records in a regular mode-0600 file. The same reviewed IDs and order must be configured independently for the held app, tenant resolver, Keto, Talos and hold gate. Do not reuse or modify `.mapi/machine-private` records. Never print or commit scope, keys or credentials. An interrupted bootstrap can leave persistent project records; reconcile them before retrying.

From the repository root, create a private directory (mode 0700) and generate separate secrets files, using protected paths in place of the placeholders below. These commands reject unprotected input and refuse to overwrite output. Review the resulting mapping and fixture scope securely before deployment:

```sh
node src/workers/machine-held-support/prepare-tenant.mjs <held-fixtures-0600.json> <held-tenant-secrets.json>
node src/experiments/keto-sqlite-do/machine-staging/prepare-secrets.mjs <held-fixtures-0600.json> <held-keto-secrets.json>
node src/workers/machine-held-support/prepare-hold.mjs secret <held-fixtures-0600.json> <held-gate-secrets.json>
node src/workers/machine-held-support/prepare-hold.mjs loopback <held-fixtures-0600.json> .mapi/machine-held-private/hold-loopback.env
```

After reviewing the new scope and protected files, redeploy all three services with the scoped files:

```sh
npx wrangler deploy --config src/workers/machine-held-support/wrangler.tenant.jsonc --secrets-file <held-tenant-secrets.json>
npx wrangler deploy --config src/workers/machine-held-support/wrangler.keto.jsonc --secrets-file <held-keto-secrets.json>
npx wrangler deploy --config src/workers/machine-held-gate/wrangler.jsonc --secrets-file <held-gate-secrets.json>
```

Deploy the held app with its reviewed evidence scope and the separately scoped Talos control before starting any private relay. The hold loopback env created above contains a fresh token and the ordered two-project mapping; start it on port 8794 following the [hold relay instructions](../machine-held-gate/README.md). Keep all relay env files private and stop the relays after the run.

For an authorized qualification only, use `wrangler dev --config src/workers/machine-held-support/wrangler.fixture-client.jsonc --env-file "$PWD/.mapi/machine-held-private/keto-loopback.env" --ip 127.0.0.1 --port 8796 --inspector-port 0`. Set a fresh random 32-byte hexadecimal `KETO_FIXTURE_GATE` in that protected env file. The existing fixture client accepts authenticated `POST /fixture/grant` with only `{ "index": 0, "grant": true }` or false, using `x-fixture-gate`; fixture indices follow the reviewed order. This remote binding mutates the held graph, so never deploy the client and stop it after use. See the [original fixture instructions](../../experiments/keto-sqlite-do/machine-staging/README.md) for details. A scope update does not delete prior graph state. Local packaging does not establish hosted revocation, #205 oracle qualification, or #198 acceptance.

The held Talos control has a distinct private Worker and scope, but binds the existing `mapi-talos-staging` `TalosProject` namespace. It must target a reviewed Talos version supporting the lifecycle RPCs. Prepare a protected JSON secrets file containing `TALOS_MACHINE_FIXTURES` as the JSON-encoded same reviewed fixture array, then deploy only after authorization with `npx wrangler deploy --config src/workers/talos/staging-keys/wrangler.held.jsonc --secrets-file <held-talos-secrets.json>`. For the local-only caller, use a fresh token in `.mapi/machine-held-private/talos-loopback.env` and run `npx wrangler dev --config src/workers/talos/staging-keys/wrangler.held-loopback.jsonc --env-file "$PWD/.mapi/machine-held-private/talos-loopback.env" --ip 127.0.0.1 --port 8795 --inspector-port 0`. Follow the [Talos control instructions](../talos/staging-keys/README.md) for the token name, API, and disposal. Never deploy the loopback caller; its remote binding mutates the scoped hosted Talos objects.
