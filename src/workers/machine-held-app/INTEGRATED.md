# Integrated private #198 qualification

Use the protected staging account, existing audited Talos machine service, held app bootstrap and reviewed two-project scope. Follow the [held app](README.md), [support](../machine-held-support/README.md), and [outage](../machine-held-outage/README.md) runbooks in that order. Build the pinned OIDC Wasm and official login assets before deploying `wrangler.oidc.jsonc`. This config combines the existing held app identity and migrations, timed Talos and Keto wrappers, real Nextgen login and OIDC, and a GitHub Ping receipt Durable Object. No public routes, previews or workers.dev hostname are enabled.

Create an exclusive mode-0600 `app-integrated.json` from `app-scoped.json` with an independent 32-byte random hex `MAPI_GITHUB_PING_SECRET` and protected canonical decimal `MAPI_GITHUB_PING_HOOK_ID` for synthetic project A. Preserve the master key and existing scope. Use the matching `wrangler.oauth-loopback.jsonc` on 127.0.0.1:8788 with the protected `relay.env`; it includes the existing app and evidence paths. Start the existing hold, Talos, Keto, and outage relays on ports 8794 to 8797. Never deploy the loopback relays.

Verify all seven active versions, reviewed scope, private bindings and SQLite namespaces before running these commands from the repository root. Run them sequentially so the machines share no observation window with another fixture.

```sh
node src/workers/machine-held-app/run-admission.mjs --private-held-outage
node src/workers/machine-held-app/webhook-hosted.mjs --private-integrated-staging
node src/workers/machine-held-app/run-credential-lanes.mjs --private-integrated-staging
```

The GitHub Ping fixture uses a locally signed payload, accepts the configured hook only in project A, and verifies one durable receipt plus zero changes on invalid and duplicate cases. Keep the signing key private. When the exact-deployment load run has finished, retire the signing authority through the staged profile's secret rotation workflow. User and client fixture records are synthetic and persistent. All disposable Talos keys and permission grants are retired by the runners. Refer to the journal if a cleanup was interrupted.

The OAuth matrix exercises the native authorization-code protocol and proves that invalid client credentials do not consume the valid code. Native invalid attempts may spend the OAuth rate budget. Rejected machine and mixed credential paths use independent owner and registry evidence. Once all three commands pass, verify matching active allocations and retain the redacted results and exact deployment commitment for #199.

For W-006 on a successor with the audit control enabled, verify the exact Talos authority and held control trace settings, then run the private audit check before load. It records only aggregate lifecycle counts. Use the existing held Talos relay and retire all audit keys before starting the schedule. [Audit control and recovery](../talos/staging-keys/README.md#tracing-disabled-machine-audit)
