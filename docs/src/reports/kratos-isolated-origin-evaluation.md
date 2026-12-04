# Kratos stage 0010 isolated PostgreSQL origin evaluation

The owner authorized evaluating a separate synthetic origin after the existing Neon origin failed reader isolation. The evaluation used disposable local databases and the stock Kratos v26.2.0 build at `9d7085948039ffb8960160d4979f71527b5cf4d5`. The pinned ZITADEL 0.7.0 asset and cookie-verifier Wasm were retained. The managed role fixtures used the pinned PostgreSQL 18 image `sha256:32ca0af8e77bfb8c6610c488e4691f83f972a3e9e64d3b02facf3ab111ad5500`. [Neon isolation evidence](kratos-private-staging.md#stage-0010-origin-readback) · [Hosted cookie-verifier evidence](kratos-private-staging.md#private-cookie-verifier-deployment)

## Local results

| Check | Observation |
| --- | --- |
| Reader and existing login isolation | The exact reader gate rejected the default foreign `PUBLIC CONNECT` grants. In the self-managed fixture, explicitly granting the existing fixture logins access and removing `PUBLIC CONNECT` let both logins reconnect. The reader failed to connect to `postgres`, `template1` and the synthetic neighbor database. The migration login then ran the catalog gate without `USAGE` on the reader schema. |
| Stock browser parity | Real Chromium and local Workerd exercised the retained login component. Higher assurance took stock fallback, the wrong routine failed closed, and the target's first reader response after Admin 204 was 401 while the other session returned 200. |
| Stock rollback and cleanup | In a second isolated PostgreSQL 18 run, both sessions survived switching the same browser Worker to stock WhoAmI. Admin revoke returned 204 with a first target 401 and a neighbor 200. The 338-entry migration ledger was unchanged and independent SQL found zero identities, sessions and ownership rows before disposal. |
| TLS and packaging prerequisites | The separate disposable PostgreSQL 17 TLS probe accepted the pinned hostname and rejected a different hostname. Offline package tests verified artifact drift checks and the route-free bindings. The three managed-role PostgreSQL 18 regression fixtures also passed. |

From the repository root, after installing the locked dependencies and Chromium and building the login asset, use the checksum-pinned Kratos binary and source as `MAPI_KRATOS_BINARY` and `MAPI_KRATOS_SOURCE`.

```sh
node src/workers/kratos/browser-session-postgres.test.mjs --isolated-postgres-18
node src/workers/kratos/browser-session-postgres.test.mjs --isolated-postgres-18 --rollback
node src/workers/kratos/outage-postgres-tls.test.mjs
node --test src/workers/kratos/prepare-fault-engine.test.mjs src/workers/kratos/prepare-scoped-reader-stage.test.mjs
```

## Private hosted topology to qualify

Use a dedicated self-managed PostgreSQL 18 cluster under Woven authority, with two freshly migrated synthetic databases and separate login roles. Keep each lane's engine, identity owner and operator on its own database. The primary scoped reader uses that same authoritative primary database through a distinct Hyperdrive configuration. Pin the non-login function owner, the reader and the migration and provisioning roles. Explicitly grant each approved login access to its own database and verify the reader has neither a connection grant nor effective foreign data-object privileges. The existing Neon databases and their user grants are outside this topology.

Place the cluster on a private host with a dedicated Cloudflare Tunnel and a PostgreSQL Workers VPC Service. Pin the hostname and private CA and use `verify_full` on the VPC Service. Add separate cache-disabled Hyperdrive configurations for the required roles after isolation passes. Wrangler 4.165.0 exposes the hostname, PostgreSQL protocol, tunnel, custom CA and verification flags. The qualification collector verifies the direct Hyperdrive origin TLS fields or the pinned Hyperdrive-to-VPC binding. For VPC, it checks the Service's resolver, tunnel, hostname, verification mode and CA. Mock Cloudflare responses verified that these checks fail on drift. [Cloudflare private database configuration](https://developers.cloudflare.com/hyperdrive/configuration/connect-to-private-database-vpc/) · [Hyperdrive configuration API](https://developers.cloudflare.com/api/resources/hyperdrive/subresources/configs/)

Before opening a hosted window, authorize the exact host, account and private resources and approve a route-free candidate and stock rollback for this new scope. Re-establish the 0006 and 0008 evidence on the new pins. Confirm stock verifier parameters, both migration ledgers, lifecycle, isolation, cleanup and end-to-end route and TLS readbacks. Keep the origin and candidate pins through the same-candidate 0011 handoff if the hosted 0010 preflight passes. This evaluation created no hosted resources and measured no hosted capacity.
