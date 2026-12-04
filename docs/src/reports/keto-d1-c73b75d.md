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
