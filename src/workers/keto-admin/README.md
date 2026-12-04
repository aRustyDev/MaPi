# MaPi Admin private staging

This lane uses the production-tagged Nextgen owner in a dedicated SQLite namespace with a separate project registry. The private Phase 1 control Worker binds only to this owner. Both deployed configs disable workers.dev and previews and declare no routes. The local caller reaches them through authenticated remote service bindings.

Use a reviewed candidate that mounts `createGrant`, `deleteGrant`, and `listProjectAdmins` and reports a ready owner fence. The private config explicitly enables the Admin intake and owner. Provision synthetic projects and users here. The baseline commands below deploy native Nextgen for synthetic project and session bootstrap. The [split procedure](#private-staging-split-evaluator) then enables Keto-backed grant writes on the same private owner.

Select the authorized staging account through Wrangler. Build the pinned source and a verified empty baseline with the repository scripts. Generate secrets once for a fresh namespace and retain them securely across redeployments. The control uses a distinct operator secret and a scoped shared owner control secret.

```sh
npm ci
npm run build
npm run baseline
MAPI_ADMIN_OWNER_ENABLED=1 npm run build:phase1-owner
node src/workers/keto-admin/prepare-secrets.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.staging.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --secrets-file .mapi/keto-admin-private/control.json
npx wrangler dev --config src/workers/keto-admin/wrangler.smoke.jsonc --ip 127.0.0.1 --port 8787
node src/workers/keto-admin/smoke.mjs http://127.0.0.1:8787
```

The caller maps two run-scoped paths to two fresh registry origins and `/control` to the control Worker. The runner uses the operator and fenced project credentials to provision initial grants, then uses password-issued Nextgen sessions to verify scope, CSRF, create, list, revoke, first-request denial, and logout. It reports response statuses and creates new synthetic projects and users on each run. The caller and the secret files are local-only. Synthetic project data persists in the new namespace.

Run the caller unit check with `node --test src/workers/keto-admin/test-smoke-proxy.mjs`.

## Private staging split evaluator

This procedure was verified on the private synthetic staging lane. The owner
and evaluator configs disable routes, workers.dev and previews. See the
[hosted Admin record](../../../docs/src/reports/keto-owner-snapshot-local.md#hosted-private-admin-split)
for exact versions and remaining qualification. Retain and reuse the same owner
and control secret files across both phases. Keep keys, session cookies and CSRF
tokens out of logs. Use a dedicated SQLite namespace and synthetic users.

Prepare the pinned reactor and baseline, and create the private secrets only
once for a fresh namespace, as above. `just -f src/experiments/keto-sqlite-do/.justfile reactor`
rebuilds the evaluator from the pinned source. Before any authorized hosted
run, confirm the account and run the separate package dry runs:

```sh
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc --dry-run
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --dry-run
```

For an authorized two-phase rehearsal, first deploy the evaluator and the
native owner using the same split owner config and existing owner secret file.
Deploy the existing private control config with its control secret file. These
commands target the private staging names declared in the configs:

```sh
npx wrangler deploy --config src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc
MAPI_ADMIN_OWNER_ENABLED=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
npx wrangler deploy --config src/workers/keto-admin/wrangler.control.jsonc --secrets-file .mapi/keto-admin-private/control.json
```

In another terminal start the existing loopback-only service-binding caller:

```sh
npx wrangler dev --config src/workers/keto-admin/wrangler.smoke.jsonc --ip 127.0.0.1 --port 8787
```

In an interactive terminal run `MAPI_KETO_SPLIT_PAUSE=1 node
src/workers/keto-admin/smoke.mjs http://127.0.0.1:8787`. The runner provisions
fresh synthetic projects, bootstraps their administrators through the native
project-credential path, and obtains user sessions. It pauses with cookies and
CSRF values in process memory. At that pause, in a separate terminal build and
upload the split owner to the **same** private owner config using the **same**
owner secrets:

```sh
MAPI_ADMIN_OWNER_ENABLED=1 MAPI_KETO_OWNER_SPLIT_EXPERIMENT=1 node scripts/build-phase1-owner.mjs
npx wrangler deploy --config src/workers/keto-admin/wrangler.split-staging.jsonc --secrets-file .mapi/keto-admin-private/owner.json
```

Check `wrangler deployments status --config src/workers/keto-admin/wrangler.split-staging.jsonc --json` and wait for the intended split version at 100%. Stop the bootstrap loopback caller and restart it on the same address before pressing Enter. For continuation qualification, require a signed first-page token before collecting revision results. A caller retained across the version switch can still return native pagination. [Hosted C3 comparison](../../../docs/src/reports/keto-c3-497b933.md#refreshed-relay-and-restoration)

The resumed runner checks the ordinary authenticated create/list/revoke and
CSRF cases. Split mode rejects project-secret bootstrap, so bootstrap must
finish before the switch. This smoke does not establish a hosted held-write
race or recovery behavior; record those results separately before considering
release. Stop the local caller afterward.

## Private held delegation race

Use the same private staging account, secrets and synthetic bootstrap as the split
procedure above. This is a separate opt-in test: the race evaluator has no HTTP
control route, and the local relay must bind to `127.0.0.1`. The 30-second hold
returns unavailable if it expires or the gate fails. Only the exact scoped
project, principal and create decision can be held. Synthetic records persist.

Build the native owner and deploy it with `wrangler.staging.jsonc`, retaining
the existing owner secrets and namespace. If the pinned evaluator is absent,
deploy it using its existing private config. Deploy `wrangler.race-evaluator.jsonc`
before starting the loopback relay. Its gate stays closed until configured.
Start `wrangler.race-loopback.jsonc` locally with a fresh 32-byte hex
`MAPI_ADMIN_RACE_TOKEN` in a protected local env file and supply the same
value in the runner environment. Start the runner with both
`MAPI_KETO_SPLIT_PAUSE=1` and `MAPI_ADMIN_HELD_RACE=1`. At the first pause,
build the split owner and deploy it with the ordinary split config and retained
secrets. Resume. At the second pause the runner prints four synthetic scope
values; retain them for this run only.

Deploy `wrangler.race-evaluator.jsonc` with `MAPI_ADMIN_RACE_PROJECT` and
`MAPI_ADMIN_RACE_PRINCIPAL` set to the printed project and delegate. Deploy
`wrangler.race-owner.jsonc` using the split build and existing owner secrets,
with `MAPI_ADMIN_RACE_ORIGIN` and `MAPI_ADMIN_RACE_TARGET` set to the printed
origin and target. Deploy `wrangler.control.jsonc` with the existing control
secrets and the same two scope variables (retain `MAPI_ADMIN_OWNER_ENABLED=1`).
Pass these variables explicitly with Wrangler `--var` flags. Resume the runner
immediately. It requires a held allow, a different administrator's revoke 204,
one grant and one revoke audit for the delegate, denial of the held create,
zero target assignment rows and target grant/revoke audits, and a valid delegate
session. It reports statuses without cookies, CSRF tokens or credentials.

Restore the ordinary split owner and control configs with their existing secrets
when finished, and stop the loopback caller. The hold Worker has no public route;
its scoped control is exposed only via the authenticated loopback relay. Do not
interpret a timeout, an unavailable response, or a failed evidence query as a
race pass.
