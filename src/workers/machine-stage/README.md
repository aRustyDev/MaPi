# Private MaPi machine staging preparation

This profile prepares one synthetic-only MaPi app using the normal `worker/app.js` entry point, a new application Durable Object namespace and a new project registry namespace. `MAPI_MACHINE_ENABLED=1` is set only in this profile. The app and tenant Workers have no public route, workers.dev hostname or preview URLs. The app binds privately to the existing `mapi-talos-staging` `TalosMachine` entrypoint, the separate `mapi-keto-machine-private-staging` `MachinePermission` entrypoint, and the private tenant resolver. It has no lifecycle-control binding. The permission Worker and Talos scoped control must be prepared separately. These configs do not qualify product Admin, resolve #150, or establish #198 acceptance.

The resolver uses only the protected `MAPI_MACHINE_TENANT_MAP` secret. It accepts exactly two distinct project IDs and maps them to tenant IDs; absent, invalid, unlisted or incomplete configuration fails closed. The loopback caller is local-only and must never be deployed: it forwards a short allowlist of machine and operator bootstrap routes to the two fixed synthetic origins `https://a.machine-stage.invalid` and `https://b.machine-stage.invalid`. Only the app's existing operator authentication can provision a project. No local fault, graph, lifecycle, or test-control endpoint is present in the deployed app.

## Build and validate locally

Use Node 24+, Go 1.26.9 and the repository's pinned dependencies. From the repository root:

```sh
npm ci
npm run build
npm run baseline
just -f src/workers/machine-stage/.justfile verify
just -f src/workers/machine-stage/.justfile dry-run
```

`verify` uses synthetic local inputs and ephemeral loopback listeners. `dry-run` packages the app, resolver, and local caller without deploying or verifying that remote services exist. Select the staging account through Wrangler for later deployment; do not reuse the Admin staging owner or its secrets.

## Coordinated bootstrap

Coordinate all network deployment and service names with the staging owner before proceeding. Verify the selected account and that both new Worker names and namespaces are unused; stop if an existing Worker or route already uses either name. Generate the owner secrets once with `node src/workers/machine-stage/prepare-secrets.mjs`; it creates `.mapi/machine-private/owner.json` with mode 0600 and refuses overwrite. Securely retain the master key and operator token across app redeployments. Initially deploy the tenant Worker with its mapping absent, and the app using `wrangler.app.jsonc` and the owner secrets file. The app's machine route fails closed until the tenant map and private service dependencies are ready. After coordination, the explicit commands for those two deployments are:

```sh
npx wrangler deploy --config src/workers/machine-stage/wrangler.tenant.jsonc
npx wrangler deploy --config src/workers/machine-stage/wrangler.app.jsonc --secrets-file .mapi/machine-private/owner.json
```

Deploying the profile creates distinct, persistent synthetic SQLite namespaces.

Start the local-only remote binding caller with `npx wrangler dev --config src/workers/machine-stage/wrangler.loopback.jsonc --ip 127.0.0.1 --port 8787`. In a second terminal, run `node src/workers/machine-stage/bootstrap.mjs http://127.0.0.1:8787`. It calls the existing operator paths and writes `.mapi/machine-private/fixtures.json` with two returned project IDs, `tenant-a`/`tenant-b`, and `synthetic-machine-a`/`synthetic-machine-b`. It refuses overwrite; a failed or interrupted bootstrap can leave persistent synthetic projects, so reconcile the existing registry before retrying. Keep this file protected and supply its entries to the separate Talos and Keto fixture controls.

Run `node src/workers/machine-stage/prepare-tenant-map.mjs .mapi/machine-private/fixtures.json` to create `.mapi/machine-private/tenant.json` (mode 0600, no overwrite). The file contains the two project/tenant pairs under `MAPI_MACHINE_TENANT_MAP`; the control owners configure the same project, tenant and principal entries independently. After review and coordination, deploy the mapped tenant Worker with `npx wrangler deploy --config src/workers/machine-stage/wrangler.tenant.jsonc --secrets-file .mapi/machine-private/tenant.json`. Never put secrets or project scope files in Git or logs. Changes to the scope require a newly reviewed protected file and coordinated service update; do not silently alter an active mapping.

Record the actual deployed versions, binding targets, synthetic scope and results separately before drawing a hosted conclusion. The app's project-status check is read-only, and the Talos final check and owner read are not atomic across Workers. The hosted Admin dependency and lifecycle/load/redaction evidence remain open.

## Bounded hosted smoke

Verify the exact private versions and scopes before starting the three local
relays. Use this app relay on port 8787, the Talos fixture relay on 8791 and the
Keto fixture relay on 8792. Keep the relay token files
`talos-loopback.env` and `keto-loopback.env` in `.mapi/machine-private`.
From the repository root run `node src/workers/machine-stage/smoke.mjs`.
It issues disposable keys, checks both synthetic projects and retires the
keys from acknowledged or reconciled responses. It replays an uncertain
issue request to learn the key ID. An uncertain rotation requires a separate
scoped receipt lookup before rerunning. A successful smoke leaves the two
intended synthetic policy grants configured.
[Hosted evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-two-project-machine-smoke)
