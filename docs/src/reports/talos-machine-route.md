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

The local composition experiment in `src/experiments/talos-machine-composition/README.md` subsequently exercised the real MaPi registry and application owner, Talos named entrypoint and Keto OPL evaluator in local workerd. Two synthetic project keys allowed; wrong-project, missing scope, missing grant, mixed credentials and use on Admin denied. After an acknowledged Talos revoke, a new request and a request held immediately before the owner generation check denied without another allowed owner read. The project, user and event row counts on both application owners remained unchanged throughout the request matrix. This is a limited state observation and does not prove absence of changes in every table. The fixture uses synthetic policy and unauthenticated local controls; no hosted behavior or atomic cross-owner revoke/read ordering is established.

An opt-in private RPC also measures handler starts at the real owner, scoped
to the expected project and origin. The local workerd composition showed one
additional start per permitted project status read. Missing, ambiguous and
denied credentials, an unavailable tenant mapping, and the first fresh and
held requests after revoke produced zero starts, SQLite row changes and audit
events in both owners, with unchanged owner and registry schema digests and an
unchanged registry change counter. The before and after snapshots shared each
object's boot ID. These results cover the MaPi owner and registry for that
local window. Hosted measurement and separate effects in Talos and Keto stay
open. The observation RPC has no HTTP route in the application.

At base `b590679`, the normal app entry now handles the exact machine status path before generic project reservation when `MAPI_MACHINE_ENABLED=1`. The flag is absent from existing configurations and intended for a separately secured staging composition. The local composition tests the disabled default and enabled denied requests against an initially unregistered configured origin, then verifies no project route was reserved. A valid-shaped credential on a cold origin can still instantiate the registry and create its schema before the read; the check does not establish zero registry writes. A read-only registry lookup seam remains follow-up work. The local-only Worker and bindings remain synthetic; no hosted deployment or Admin qualification is implied.

The machine registry lookup reads persisted routing and recovery state without
creating tables or applying epoch changes. Cold local tests cover empty, legacy,
active, moving and recovering states, including an epoch mismatch after
eviction. A simulated moved owner rechecks that read-only route before the
final Talos RPC, then checks its own fence synchronously. Moving or freezing
that fence while the Talos call waits returns 503 without a successful
status read. Revocation tests still deny both the fresh and held requests.
The broader recovery checkpoint harness currently has a baseline failure.
[Recovery fixture follow-up](https://github.com/aRustyDev/MaPi/issues/320)

## Local per-hop timing preparation

At MaPi `eadc91d5e84228530a3ae9dffaea482e5bf0e5d8` plus this change,
the private machine status path resolves the origin in the registry, resolves
its project in the independently configured tenant service, verifies the key
through Talos, checks the fresh resource decision through the permission
adapter, then calls the project owner. The owner checks the registry again for
an active moved fence, calls Talos for the final key generation, and rechecks
the local owner fence before the status read. In the held profile the Talos and
permission bindings traverse the outage wrapper, whose scoped check calls an
outage Durable Object. The registry does not own the separately configured
tenant mapping. Combining those authorities or starting verification before a
failed tenant resolution would change the existing trust or rejection behavior;
no such change is proposed here.

`MAPI_MACHINE_TIMING=1` enables one ingress log with fixed stage names, an
allow/deny/unavailable outcome and integer millisecond durations, and one
owner log for the final generation RPC. It is absent by default. Events contain
no credentials, project, tenant, actor, key, generation, URL or error text;
they have no request correlation identifier. Sink errors do not alter the
admission result. The ingress owner interval includes the owner RPC and its
work, while the generation interval is logged separately; they must not be
summed. Cloudflare's clock may advance only across I/O, so durations are
wall-time diagnostics, not CPU measurements. Samples are not individually
correlated and zero durations do not prove zero CPU. Log volume grows with
requests; use a bounded diagnostic window and review the platform's log
retention and redaction settings before enabling it.

On local macOS/arm64, `node --test worker/machine-ingress.test.js
worker/permission-adapter.test.js` passed ten synthetic tests, including
success, denied and unavailable admission, stale generation, scope isolation,
default-off timing, bounded redacted fields and logging failure. These tests
use binding doubles and do not measure workerd or hosted latency. No hosted
calls, deployment or credential access occurred. A future exact candidate
requires the complete #198 qualification and separate approved #199 evidence;
this diagnostic does not establish a latency improvement or close the gate.

The optional `--timing-sample` run of `test-local.mjs` enabled the flag only
in the scoped loopback fixture. The real local Talos, Keto, outage and owner
composition passed the denial, outage and held-revocation checks with timing
enabled. All 60 status reads in a separate 3/s sample returned `200` with
`{"ready":true}` (42 in one project and 18 in the other). The harness checked 60
allow and 60 generation events for the fixed schema, bounded durations and
absence of the synthetic key, identity and operator values. It also observed a
denied and an unavailable request at the owner stage during the regression
matrix. These values validate the instrumentation. Local bindings and their
costs differ from staging, in particular the generic Keto fixture, its tenant
control Durable Object and its extra owner RPC.

## Local owner catalog read cost

The owner fence now checks its five table names through `pragma_table_list`
using name-specific lookups in the main schema. Both checks around the final
Talos call still read the current catalog. The fence row, registry and recovery
checks use their existing authority and ordering. [workerd SQL allowlist](https://github.com/cloudflare/workerd/blob/v1.20261118.1/src/workerd/util/sqlite.c%2B%2B#L1206)

In local workerd `1.20261118.1`, the old fence catalog scan read 266 rows
and the name-specific query read 4 via `cursor.rowsRead`. The synthetic schema
had 260 unrelated tables, two requested tables, a requested name occupied by a
view, a differently cased table, and one requested name absent. Both queries
returned the same two exact names. The local composition command below passed
fresh and held revocation, denied requests, outage, and owner move/freeze cases.
The app owner harness passed stale and frozen route rejection. The recovery
checkpoint harness reproduced the same `Invalid recovery scope checkpoint`
failure on the unchanged `f04b9b7` baseline and on this change. The metered-row
comparison covers a single query in local workerd. Hosted request and latency
effects remain unmeasured. [Recovery fixture follow-up #320](https://github.com/aRustyDev/MaPi/issues/320)

```sh
node src/experiments/talos-machine-composition/test-local.mjs
node scripts/test-app-owner-fence.mjs
```
