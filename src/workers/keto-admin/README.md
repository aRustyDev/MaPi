# MaPi Admin private staging

This lane uses the production-tagged Nextgen owner in a dedicated SQLite namespace with a separate project registry. The private Phase 1 control Worker binds only to this owner. Both deployed configs disable workers.dev and previews and declare no routes. The local caller reaches them through authenticated remote service bindings.

Use a reviewed candidate that mounts `createGrant`, `deleteGrant`, and `listProjectAdmins` and reports a ready owner fence. The private config explicitly enables the Admin intake and owner. Provision synthetic projects and users here. This lane uses the native Nextgen resolver. Integration of the pinned Keto evaluator with the real owner remains part of [#148](https://github.com/aRustyDev/MaPi/issues/148).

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
