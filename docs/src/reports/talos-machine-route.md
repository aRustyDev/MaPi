# Talos machine project status candidate

At MaPi base `2742b801f`, this private, unmounted candidate selects one read-only MaPi operation for [#152](https://github.com/aRustyDev/MaPi/issues/152). No public or staging route is configured. The origin registry selects the existing project owner. A separate trusted tenant resolver supplies the tenant; it must not use request headers or query parameters. The candidate fails closed if any binding is missing.

| Caller | Route and credential | Trusted scope and operation | Owner |
| --- | --- | --- | --- |
| Machine with a Talos API key | GET `/_mapi/machine/project/status`, exactly one `Authorization: Bearer <key>`; no query, cookie, `x-api-key`, or proxy authorization | Registry project and tenant resolver tenant; Talos actor principal and `project:read` scope; permission `project.read` on `project` with the registry project ID | Registry-selected Nextgen application object; returns only `{ready: boolean}` |
| Admin | Existing Admin routes and operator/session authentication | Existing Admin authorization | Existing Admin owner |
| OAuth and webhook callers | Existing protocol routes and credentials | Existing protocol verification | Existing protocol owners |

Talos receives the key only over its private binding. The permission adapter sees only tenant, project, principal, action and resource. After policy allow, the owner checks the key generation and then applies its existing route and recovery fence before reading status. A denied or unavailable check does not read status. The registry generation concerns owner routing and is not the Talos credential generation. The cross-owner generation check is not atomic with the read: a revoke after the final check may race the read, and no atomic mutation or commit guarantee is claimed. Production adoption needs an approved authority design and the hosted Admin and policy dependencies.

The tenant binding provides `resolve(projectId)` returning `{tenantId, projectId}`. The policy binding provides `decide` in the [permission adapter contract](../reference/permission-adapter.md). Talos provides `verifyMachine({project, credential})` and `checkMachineGeneration({project, keyId, generation})`. Missing or malformed dependency outcomes return 503; invalid keys return 401, ambiguous credentials 400, and missing scope or denied permission 403. An unrecognized route returns 404.

## Local evidence and gaps

`node --test worker/machine-ingress.test.js worker/permission-adapter.test.js` passed seven tests on Node with synthetic binding doubles. These cover an allowed status projection, malformed or mixed credentials, route exclusion, permission denial and unavailability, verifier unavailability, and stale-generation denial at the mocked owner boundary. They do not exercise a real Talos or Keto service, the real Durable Object owner, hosted traffic, cross-project provisioning, telemetry, or revoke timing. The live composition and final race evidence remain open.
