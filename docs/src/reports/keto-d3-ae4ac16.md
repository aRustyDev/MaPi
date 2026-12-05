# Keto D3 hosted soak on ae4ac16

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Integrated product functional acceptance | **Pass** | 46 checkpoints on the re-created assembly under one staging lock. |
| Product capacity qualification | **Failed** | The run stopped at 8 minutes 27.141 seconds after a revoke returned 503. All four lanes missed their rates. Hot-check and write p95 exceeded their budgets. |
| Ordinary private staging | **Pass** | The ordinary allocation was restored at 100%, the smoke passed 40/40, and the lock was released at 13:21:10 EST. |

## Re-created candidate

Source was the clean approved squash merge
`ae4ac16c20529141101d2f83daf95cf87d685dfe`. The exact approved PR head was
`5b948fb186a0c100f235b915c1dc05d00608f738`. The first integrated gate had
withdrawn its temporary fixture control during cleanup. Its removed version
was no longer available, so the operator rebuilt the assembly from the
approved source and repeated the full matrix on December 5, 2026.
[Fixture PR #576](https://github.com/aRustyDev/MaPi/pull/576) · [Original functional matrix](keto-integrated-admin-ae4ac16.md)

| Worker role | Version at 100% | Effective Wrangler config |
| --- | --- | --- |
| Integrated Admin owner | `b7a0d803-05b1-4c1c-9134-9265bddb490d` | `src/workers/keto-admin/wrangler.integrated-owner.jsonc` |
| Race and outage evaluator wrapper | `0f6de2f3-d4d8-4334-bd1c-a82e8d45d26c` | `src/workers/keto-admin/wrangler.integrated-evaluator.jsonc` |
| Re-created fixture control | `e0d3d57a-15a7-4b0f-a602-f3ace6507abf` | `src/workers/keto-admin/wrangler.integrated-control.jsonc` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` | `src/experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc` |
| Ordinary Admin control | `b4ed5144-2f22-4e61-a422-c33b1850f147` | `src/workers/keto-admin/wrangler.control.jsonc` |
| D1 indexed graph check | `9d32b060-53b8-43e4-acb6-cbd617977517` | `src/experiments/keto-sqlite-do/wrangler.staging.jsonc` |

| Build input | SHA-256 |
| --- | --- |
| Split owner Wasm | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` |
| Pinned evaluator Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| List policy | `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2` |
| Mutation policy | `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d` |

The pinned evaluator backed the wrapper and the ordinary evaluator binding.
The split owner reused the `NEXTGEN_APPLICATION` and `PROJECT_REGISTRY`
SQLite Durable Object bindings with migrations `v1` and `v2` and schema
target 2. The indexed graph used SQLite binding `GRAPH` at migration `v1`.
The independent D1 graph served point and cold checks. The private product
Admin owner served scoped lists and acknowledged grant create and revoke.
The load generator used two loopback relays into private Woven staging.
[Product runbook](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/src/workers/keto-admin/README.md#integrated-admin-functional-gate)

## Integrated prerequisite and bounded case

The lock was acquired at 13:08:07 EST. The integrated prerequisite passed at
13:10:40 EST. The 46 checks covered the A3 held create after acknowledged
revoke and cookie CSRF, B3 create/delete terminal receipts, owner restart and
rollback, and C3 exact pages, empty and concealed denial, restart after graph,
reverted-grant and policy changes, and isolated evaluator outage. The operator
also observed the isolated owner-storage failure for list and create with a
healthy adjacent project, and one matching evaluator failure event. D3
received the verified versions at 13:10:41 EST under the same lock.
[Expected and observed product matrix](keto-integrated-admin-ae4ac16.md#observed-matrix)

The hosted D2 response check seeded a 101-match indexed graph and an
independent three-edge cold graph. The bounded check returned 503 with an
empty body in 400.79 ms. The cold graph returned 200 and allowed before,
during and after the bounded call. The reviewed hosted graph route provides
no direct before/after tuple or receipt readback. The HTTP and isolation
criterion passed, and direct durable row-invariance evidence remains
unverified. [D2 local row and receipt proof](keto-d2-ca2b4b1.md#verified-local-result)

## Timed workload

Run ID `f20e845647c54747bff4294f0dfce7a3`. Four scoped product projects were
bootstrapped across two synthetic tenant aliases, and the separate indexed
graphs acknowledged 25,000 active tuples each, 100,000 total. The hot alias
was `t0p0`. At most one cold check was offered per second in aggregate.
The D1 runner rotated `t0p1`, `t1p0` and `t1p1` for cold checks. The D3
stage asks for one designated cold project, which was used in the separate
bounded proof.

The scheduler ran from 13:11:28.790 to 13:19:55.931 EST and reached its
16-outstanding cap. It stopped when a serialized revoke returned HTTP 503
instead of 204. This was the next revoke after 99 create and 98 revoke
acknowledgements. The first fresh product read after an acknowledged revoke
denied access, and the separate indexed graph revocation denied only the
revoked scope. The fixture observed zero post-revoke allows. The abort
canceled the final audit before the first sample could be verified.
Synthetic sessions logged out. The subsequent [owner audit](#revoke-503-follow-up)
verified that the failed revoke did not commit.

| Lane | Target/s | Offered | Attempted | Achieved | Failed | Skipped | Retried | Achieved/s |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hot point check | 15 | 7,608 | 3,365 | 3,362 | 3 | 4,243 | 0 | 6.629 |
| Hot Admin list | 2 | 1,015 | 426 | 316 | 110 | 589 | 0 | 0.623 |
| Hot grant mutation | 1 | 508 | 198 | 197 | 1 | 310 | 0 | 0.388 |
| Independent cold check | 1 | 508 | 185 | 184 | 1 | 323 | 0 | 0.363 |

Offered counts include scheduled arrivals skipped before dispatch. Achieved
rates use the 507.141-second offer window. All skips came from the
outstanding cap except three serialized mutation arrivals. The 110 Admin
list response errors reconcile to 108 concealed 404s and two 503s after
excluding the expected post-revoke denial. The failed revoke triggered the
abort. The scheduler also recorded three point-check and one cold-check
transport errors.

| Client-side measurement | Samples | p50 ms | p95 ms | p99 ms |
| --- | --- | --- | --- | --- |
| Hot point check successful | 3,362 | 1,775.13 | 3,856.17 | 4,863.80 |
| Hot Admin list successful | 316 | 250.43 | 301.80 | 353.51 |
| Hot grant mutation successful | 197 | 305.59 | 427.96 | 1,004.72 |
| Independent cold check successful | 184 | 181.13 | 406.45 | 661.61 |
| Create acknowledgement | 99 | 305.08 | 449.73 | 2,168.15 |
| Revoke acknowledgement | 98 | 298.57 | 419.31 | 435.71 |
| All write acknowledgements | 197 | 305.08 | 427.74 | 1,004.17 |

Scheduler latencies cover successful requests from dispatch through response
validation. The scheduler's mutation latency includes the first
post-revoke probe. Acknowledgement samples cover writes through the
acknowledged response and exclude that probe. Hot-check p95 was 3,856.17 ms
against 125 ms. Acknowledged-write p95 was 427.74 ms against 400 ms.

## Hosted telemetry

Cloudflare GraphQL was queried for the measured window. Worker and
Durable Object invocation aggregates used the exact script version.
Invocation counts and percentiles are adaptive estimates. The interval
column is the API's average sample interval, where 1 represents no
downsampling. Worker memory describes the isolate hosting a sampled
invocation. Durable Object memory comes from periodic namespace
observations. CPU quantiles are converted from microseconds.
[Workers metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) · [Durable Objects metrics](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/)

| Worker role | Invocations | Observed colos (invocations) | CPU p50 / p95 / p99 ms | Peak memory MiB | Sample interval |
| --- | --- | --- | --- | --- | --- |
| Admin owner Worker | 627 | IAD (627) | 1.55 / 3.26 / 5.40 | 15.23 | 1.015 |
| Evaluator wrapper Worker | 616 | EWR (616) | 0.66 / 1.96 / 3.17 | 8.54 | 1.000 |
| Pinned evaluator Worker | 616 | EWR (616) | 110.36 / 133.44 / 165.23 | 57.57 | 1.000 |
| Indexed graph Worker | 3,574 | IAD (3,574) | 0.53 / 0.98 / 1.37 | 12.63 | 1.015 |

| Durable Object namespace | Observed colos (invocations) | CPU p95 ms | Peak memory MiB | Observed headroom | SQL rows read / written | Sample interval |
| --- | --- | --- | --- | --- | --- | --- |
| Admin project owner | EWR (2,495) | 26.65 | 69.24 | 45.9% | 3,669,320 / 3,411 | 1.433 |
| Indexed graph | EWR (123), IAD (3,422) | 282.22 | 59.25 | 53.7% | 17,701 / 6 | 1.000 |

Observed memory headroom was at least 45.9% of the 128 MiB reference limit
during the partial window. The memory criterion still needs a completed
window. The SQL counters cover the namespace and time window, including
any other traffic in those namespaces. Per-route query counts, connection
use, and before/after bounded row invariance remain unmeasured. The
periodic namespace metrics reported zero CPU or memory limit errors.
Timed data observed IAD and EWR. The Workers and Durable Objects had no
single-colo pin. The two control Workers were verified for version and
allocation. Their performance was outside the timed load measurement.

## Restoration and disposition

The controller confirmed the policy pin, cleared the storage and receipt
faults and restart marker, restored the ordinary owner and evaluator,
and withdrew the temporary control. The standard 40-check smoke passed
on its first attempt at 13:21:06 EST. The following ordinary allocations
were checked at 100% before releasing the lock.

| Ordinary Worker | Version at 100% |
| --- | --- |
| Admin owner | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Admin control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Ordinary race evaluator | `8278a6ea-39da-482d-aaea-a39664aea0dc` |

The integrated functional pass stands for the re-created deployment.
Capacity sign-off remains open. The next soak is on hold until the failed revoke is understood. The
owner audit verified that the failed revoke did not commit. The cause of
the owner-side 503 and the nearby Admin list failures still need
attribution. A new qualifying run needs a fresh run ID, a continuous
30-minute window, one designated cold project and post-run audit evidence.
The separate bounded case still needs direct hosted row-invariance evidence.
[Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Check latency #291](https://github.com/aRustyDev/MaPi/issues/291) · [Integrated Admin #148](https://github.com/aRustyDev/MaPi/issues/148)

## Revoke 503 follow-up

The retained private relay log identified one DELETE 503 in the hot scope,
after 98 acknowledged DELETEs in the same scope. The relay recorded the
503 in 139 ms. At 14:03:57 EST, the operator used the existing ordinary
`/control` service binding with the read-only `grant-audit` action for
that exact grant and two acknowledged controls from the same project.
The ordinary owner and control versions in the restoration table were
at 100% before and after readback.

| Exact owner audit | Readback HTTP | Create events | Revoke events |
| --- | --- | --- | --- |
| Failed revoke target | 200 | 1 | 0 |
| First acknowledged revoke target | 200 | 1 | 1 |
| Last acknowledged revoke target | 200 | 1 | 1 |

**The failed revoke did not commit.** The fenced owner audit filters by
project and assignment. The owner SQLite transaction commits the revoke,
`authz.revoked` audit and terminal receipt together. No revoke was
replayed and no hosted configuration was changed for the readback.
[Owner audit query](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/scripts/build-management-test.mjs#L323-L327) · [Grant transaction](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/upstream/overlay/apps/api/internal/api/mapi_grant_receipts_wasip1.go#L162-L206)

Version-filtered Cloudflare Analytics recorded one HTTP 503 from the
integrated Admin owner at 13:19:54 EST and two at 13:19:55 EST. The runtime
classified all three invocations as successful executions. In the
18.5-second query window, the evaluator wrapper and pinned evaluator each
recorded 19 responses, all HTTP 200. The last evaluator invocations and
completed owner subrequests appeared at 13:19:53 EST, before the 503
buckets. These sampled aggregates narrow the investigation to the owner
ingress, snapshot or evaluator binding before a completed invocation.
Request-level correlation is unavailable through the operator credential,
which received 403 from the Workers Observability query API. The code maps
multiple owner and binding failures to the same 503. The deliberate C3
outage applies to an Alpha list request only, and the A3 hold applies
only to the scoped create. The exact 503 branch remains open.
[Admin ingress](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/worker/management-proxy.js#L44-L95) · [Split owner mapping](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/scripts/build-management-test.mjs#L255-L288) · [Cloudflare query reference](https://developers.cloudflare.com/api/resources/workers/subresources/observability/subresources/telemetry/methods/query/)

## Reproduction and evidence

The operator used Wrangler 4.165.0 in the isolated detached
`/private/tmp/mapi-keto-integrated.Bvn4Ta` worktree. The exact launch was
the following, using the retained operator-only orchestration and protected
private fixture configuration.

```sh
git switch --detach ae4ac16c20529141101d2f83daf95cf87d685dfe
node --check .mapi/d3-preflight/run-mixed.mjs
MAPI_ADMIN_HELD_RACE=0 python3 -u .mapi/d3-preflight/run-window.py ae4ac16c20529141101d2f83daf95cf87d685dfe
```

The controller took `/private/tmp/mapi-keto-private-staging.lock`, built
fresh run-scoped fixtures with the native owner, switched the owner,
evaluator wrapper and control to the integrated configs, and invoked
`node scripts/admin-c3-hosted.mjs <loopback-url> <private-state-dir> <owner-json> <control-json> --integrated`.
The env flag selected the ordinary smoke variant. The integrated runner
exercised the held-decision case independently. Wrangler uploaded the fresh scoped fixture versions and verified
each 100% allocation. The equivalent D3 runner invocation was
`node .mapi/d3-preflight/run-mixed.mjs <admin-loopback> <graph-loopback> <private-state-dir> <owner-json> <control-json>`.
The runner waited for the passing integrated verdict and version record
before the bounded case, seeding and timed window. Afterward, the
controller ran the two-phase `node src/workers/keto-admin/smoke.mjs <ordinary-loopback>`
with native bootstrap and ordinary split-owner checks. The controller and
private fixtures are retained in the operator worktree. The reviewed
scheduler and product adapters are in the repository.
[D1 runner](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/src/experiments/keto-sqlite-do/mixed-scheduler.mjs) · [D1 adapters](https://github.com/aRustyDev/MaPi/blob/ae4ac16c20529141101d2f83daf95cf87d685dfe/src/experiments/keto-sqlite-do/mixed-product-fixture.mjs)

The bounded case used two protected `PATCH /admin/relation-tuples` requests
for the hot and cold seed data. It ran `POST /relation-tuples/check/openapi`
in the cold scope before, concurrently with, and after the 101-match hot
check. The load runner used 30-second per-request timeouts, a serialized
mutation lane, and a 16-operation outstanding cap. The bounded case used a
five-second per-call timeout. The redacted local window, integrated case,
D3, 30-second partial counters, analytics and ordinary smoke journals support
the report.
