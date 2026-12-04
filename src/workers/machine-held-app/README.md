# Private held-qualification MaPi app

This separate synthetic-only app uses the actual `worker/app.js` handler and Durable Objects. Its Worker name and SQLite namespaces are distinct from `mapi-machine-private-staging`; the existing app remains unchanged. There are no routes, workers.dev hostname or preview URLs. The app binds the held Talos entrypoint and dedicated held tenant and Keto service names. Those services must be separately created, scoped and reviewed: they are not supplied or deployed by this profile. The existing machine-stage tenant and Keto scopes do not automatically cover this app's newly provisioned synthetic project IDs. Scope Talos, held-gate, tenant resolver and Keto independently to the same two new synthetic IDs before qualification.

`MachineEvidence` is a named private service-binding RPC with only `read(projectId)`. Give this capability only to a trusted qualification caller; there is no HTTP diagnostics endpoint. Supply `MAPI_MACHINE_EVIDENCE_SCOPE` as a protected JSON array, in fixed origin order, with exactly two distinct entries of the form `{ "projectId": "proj_...", "origin": "https://a.machine-stage.invalid", "objectName": "application" }` and `{ "projectId": "proj_...", "origin": "https://b.machine-stage.invalid", "objectName": "project:<uuid>" }`. Record the actual owner names from trusted provisioning records and review them against the registry. Missing or invalid scope and unlisted projects fail closed. At lookup, an inactive route or a registry mismatch denies the observation. It checks the current registry using the read-only `resolveMachine`, then samples the registry and matching owner; the owner independently checks ID and origin. Samples are sequential. A route move after lookup can leave a sample from the previous owner. Compare boot IDs and counters during a fixture window with fixed owner routing. Existing object construction or platform lifecycle can still occur; the evidence RPC does not request application mutations.

Before any hosted use, verify the account, Worker identities, separate namespaces, private binding targets, project mappings, secrets and version scope with the staging owner. Provision and reconcile the two synthetic projects through a separately reviewed private bootstrap process; this configuration alone does not implement that process or establish a runnable hosted qualification. Store scope and credentials outside Git and logs. Do not deploy or run the hosted test until its dependencies and #195 and #205 are satisfied. This preparation does not complete #198 or #199.

From the repository root, after the normal build and dependencies, run:

```sh
node --test src/workers/machine-held-app/test.mjs
XDG_CONFIG_HOME=/tmp/mapi-held-wrangler npx wrangler deploy --config src/workers/machine-held-app/wrangler.jsonc --dry-run
```

The tests use RPC doubles and synthetic identifiers. The dry run packages the app without deployment; neither verifies hosted bindings, real storage, revocation or qualification results.
