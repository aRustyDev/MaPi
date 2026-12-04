# Private synthetic browser composition

This local preparation targets #143. At the revision containing this report,
the candidate uses three private Workers: the existing
`mapi-kratos-staging-ingress`, `mapi-kratos-identity-owner-candidate`, and a
new synthetic scope registry `mapi-kratos-synthetic-scope-staging`. The
browser Worker has no routes, workers.dev or preview URL. The scope Worker
has no HTTP management API: its private `SyntheticBootstrap` RPC requires a
separately supplied token and can only create the fixed synthetic scope.
`ProjectRegistry` verifies the synthetic project owner's attestation before
activating the route. Scope initialization is idempotent and rejects conflicts.

The fixed scope is `https://localhost:18476`, project
`proj_mapi_synthetic_143`, organization `org-mapi-synthetic-143`, database ID
`kratos-staging-synthetic-143`, schema `default` version 1, generation 1.
The owner service must use the same organization and database ID, the actual
stock Kratos network UUID, and a dedicated, cache-disabled Hyperdrive bound to
the intended staging database. Its PostgreSQL project binding and synthetic
identity ownership rows must already match this scope. The owner service's
ASCII-only limitation and restricted database-role requirements remain in the
[owner report](kratos-owner-binding-local.md). Hosted provisioning, secrets,
identity lifecycle, remaining #143 journeys, and the #142 Hydra race have not
been qualified by this preparation.

From the repository root after `npm ci` and `npm run build:login-assets`, run
these local-only checks:

```sh
node src/workers/kratos/synthetic-scope-staging.test.mjs
node src/workers/kratos/synthetic-relay.test.mjs
node src/workers/kratos/synthetic-proxy.test.mjs
node src/workers/kratos/synthetic-bootstrap-client.test.mjs
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config src/workers/kratos/wrangler.synthetic-scope-staging.jsonc --dry-run
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config src/workers/kratos/wrangler.private-browser-staging.jsonc --dry-run
node src/workers/kratos/prepare-synthetic-owner.mjs /absolute/path/to/new-private-directory HYPERDRIVE_ID NETWORK_UUID
XDG_CONFIG_HOME=/tmp/mapi-wrangler npx wrangler deploy --config /absolute/path/to/new-private-directory/owner.json --dry-run
```

The owner generator creates the output directory exclusively and writes a
route-free config; it does not contact Cloudflare. Use synthetic placeholder
IDs for dry runs. A dry run checks packaging, not that the referenced services,
permissions, database or cache settings exist. The local workerd test checks
wrong-token denial, idempotent bootstrap, exact route, foreign-origin denial,
and a browser flow through separately bound synthetic services. The relay test
checks HTTPS loopback forwarding and rejects non-origin-form request targets.
Neither test contacts the hosted engine or proves hosted behavior.

After a separately approved provisioning plan, the operator can bind the
a cryptographically random bootstrap token using 32–512 base64url characters (letters, digits, `_`, or `-`) as the scope Worker's `SYNTHETIC_BOOTSTRAP_TOKEN` secret, run
`wrangler dev --config src/workers/kratos/wrangler.synthetic-bootstrap-local.jsonc --ip 127.0.0.1 --port 18789`, and pipe that token privately on stdin to
`node src/workers/kratos/synthetic-bootstrap-client.mjs`. For the browser,
run `wrangler dev --config src/workers/kratos/wrangler.synthetic-browser-local.jsonc --ip 127.0.0.1 --port 18788`, then run
`node src/workers/kratos/synthetic-https-relay.mjs KEY_FILE CERT_FILE` and open
`https://localhost:18476/login`. The two local Wrangler configs contain remote
bindings and therefore reach hosted Workers when run. They must not be deployed
or exposed beyond loopback. Provisioning and cleanup of synthetic database
rows and session revocation need their own approved procedure.
