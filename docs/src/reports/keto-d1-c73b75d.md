# Keto D1 local mixed runner handoff

## Checkpoint

- Worktree `/private/tmp/mapi-keto-d1-runner`, branch `codex/keto-d1-runner-telemetry`, clean starting revision `c73b75dd4400871181ee8138b49355cb026190a0`.
- Stage instructions at `e4661b7604a277b8fbdf302f48493eba7a6edf1a`. Scheduler source is PR #378 at `b7a3552207b364e14169fbf247b3d0cb60918fa5`.
- Fixture alias `keto-d1-local`. The owner, indexed graph, and their relays run in local workerd on loopback with freshly allocated SQLite state. All service bindings are local.
- The controlled-stop result will be saved at `.mapi/keto-d1-evidence/partial.json`. The ordinary case will be saved at `.mapi/keto-d1-evidence/ordinary.json`.
- Pending edits cover the scheduler, manifest, local harness, report, and their verification recipe. Next case is the scheduler unit recipe, followed by local adapter verification.

## Cases

The manifest in `src/experiments/keto-sqlite-do/mixed-product-manifest.mjs`
uses four independent project origins and four separate indexed graph objects,
with 24 seeded tuples per graph. The two tenant labels identify synthetic load
groups. The Admin registry verifies each origin and project independently.
The initial Admin list includes one seeded administrator per project. The hot
project also has an ungranted delegate whose grant is created and revoked during
the run. The cold checks rotate among the remaining three graph scopes.

| Adapter | Normal route and authority | Expected result |
| --- | --- | --- |
| `pointCheck` | `POST /relation-tuples/check/openapi` through the local indexed relay into the hot `KetoGraph` SQLite object | `200` and the expected nested allow |
| `adminList` | `GET /api/v1/projects/{project}/admins` with a real session through Admin ingress to the hot `NextgenApplication` SQLite owner | `200` and exactly the current fixture administrators |
| `mutation` | `POST /api/v1/grants` and `DELETE /api/v1/grants/{grant}` through the same owner with a session and CSRF | Acknowledged `201` create and `204` revoke, first delegated check denies, owner audit counts match |
| `coldControl` | Same indexed route into one of three separate `KetoGraph` objects. A cold Admin project is also read back through its own owner after the schedule. | Cold graph allows and cold Admin list contains only its own administrator |

The selected Admin loopback, bootstrap owner, split owner, and owner-control
configs are under `src/workers/keto-admin`. The graph relay, graph owner,
and split evaluator configs are under `src/experiments/keto-sqlite-do`.
The runner copies the exact configs, sets each service binding local, and
launches Wrangler with `--local --ip 127.0.0.1` and temporary SQLite storage.
Each request has a 30-second deadline. It records config paths and owner,
graph, policy, and baseline digests in both reports.

Run the two `verify-mixed-product-local` recipes in the experiment README.
The ordinary case runs on a four-second offer window. The partial case stops
offers after 1.25 seconds and records completions after outstanding requests
drain. The separate scheduler recipe verified all nine unit and fixture contract
cases, including a simulated retry and a controlled stop during an in-flight
request. The adapters make zero retries.

## Metric sources

| Metric | Source and denominator | Qualification gap |
| --- | --- | --- |
| Arrivals and outcomes | Scheduler counters per operation. Offered equals achieved plus failed plus skipped. Attempted equals achieved plus failed. Retries count extra attempts separately. Skips retain late, in-flight capacity, serial, or stopped reasons. Future arrivals after interrupt are outside the actual offer window. | Use the actual offer window for offered and achieved rates. The drain-inclusive rate uses total elapsed time. |
| Request timing | Monotonic client clock from dispatch through validation. Nearest-rank p50/p95/p99 are emitted for completed attempts and separately for successes. Create, revoke, and combined acknowledgment latency exclude the post-revoke verification. | Repeat in the intended hosted region. Record relay and network overhead separately from version-attributed Worker wall time. |
| CPU and runtime wall time | Use Workers Trace Events `CPUTimeMs`, `WallTimeMs`, `Outcome`, and `ScriptVersion` within the recorded UTC window. Group by approved operation and runtime, retaining aggregate counts instead of request payloads. | Hosted samples and exact Worker versions remain open. [Workers Trace Events](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/) |
| Isolate memory headroom | Use Workers and Durable Objects memory metrics or GraphQL `workersInvocationsAdaptive.quantiles.memoryUsageBytesP999` where available. Record the highest usable percentile, its count and scope, and compute remaining headroom against the applicable limit. | The local runner has no hosted isolate memory or sample attribution. [Cloudflare memory metrics](https://developers.cloudflare.com/changelog/post/2026-06-30-memory-usage-metrics/) |
| SQL work | Collect statement count and `SqlStorageCursor.rowsRead` and `rowsWritten` from the graph and Admin owner, after processing each cursor. Group by operation and keep arguments and row contents out of telemetry. | Exact hosted statement and row counters by route remain unmeasured. [SQLite-backed Durable Object Storage](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/) |

The workstream requires a reviewed D1 merge before D2. D1 does not measure
hosted capacity or execute the bounded failure case.


## Verified results

Both workerd recipes passed at clean implementation SHA
`4f0647dcc5f198af35ba3a466b1d45aea6b8b2a7` on Darwin arm64 with Node 26.14.0,
Go 1.26.9, and Wrangler 4.165.0. The ordinary and partial evidence files have
the same build and configuration identifiers.

| Operation | Ordinary offered / achieved | Controlled stop offered / achieved | Ordinary successful p95 |
| --- | ---: | ---: | ---: |
| Hot point check | 16 / 16 | 6 / 6 | 74.92 ms |
| Admin list | 8 / 8 | 3 / 3 | 113.01 ms |
| Grant create or revoke | 4 / 4 | 2 / 2 | 285.98 ms |
| Cold point check | 4 / 4 | 2 / 2 | 148.69 ms |

Both cases reported zero skipped, failed, or retried requests. The ordinary
case offered work for 4,000 ms. The partial report preserved
1,250.54 ms of offers and marked the schedule
interrupted. Its 13 attempts all resolved after 1,315.69
ms total, including drain. Both cases seeded 96 tuples, verified independent
cold membership and sampled product audits, and logged out every session.
The first delegated list after the acknowledged revoke denied in both cases,
with zero unexpected allows. The ordinary case acknowledged two creates and
two revokes. Its combined acknowledged-write p95 was
285.48 ms.

| Artifact | SHA-256 |
| --- | --- |
| Native owner Wasm | `6795bde34c60d796c0d72c51c7674b4fa7c228538179b041935c616a9bbe138d` |
| Split owner Wasm | `e5270fb37ff865b44e65395682535789e63ab95d96d6f43c727afb790bf5de3d` |
| Keto reactor Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Generated graph policy module | `638c36bb7a8f8e107bbf8eaf7cdd61f2fd443a3e896b41f82e037d32b09255a0` |
| Empty SQLite baseline | `a3fffb11f319c545b24bf937d1cdffe3ad1208bc62177aaa4ef7010bd68c7cc9` |

The local samples exercise the fixture and reporting. Hosted CPU, isolate
memory, per-operation SQL work, and sustained throughput remain open. The
nine-case scheduler recipe and mdBook link check passed. D1 is ready for
independent review.
