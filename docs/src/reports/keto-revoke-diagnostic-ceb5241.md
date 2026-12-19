# Keto snapshot projection under four-project load on ceb5241

**The revoke boundary passed. The authorized-list contract failed. D3 remains on hold.**

This private Woven diagnostic tested whether the #586 snapshot projection survives revoke 99 and the following revoke while the original four-project D1 workload runs. It also checked the hot authorized-list contract and exercised the D3 collectors. The user authorized a diagnostic-only exception for this merge. Five checks passed on PR head `7f8e251ab1c9aa5c86d1a4150e9f86159420d3a6`. GitHub recorded zero submitted reviews. The clean diagnostic checkout used merge `ceb52412873947287c7b277c17b144544fbc0b8e`, tree `fb1a90e057046ce09216c987efe2e8aed827b4c4`. [Fix PR](https://github.com/aRustyDev/MaPi/pull/586) · [Previous diagnostic on #584](keto-revoke-diagnostic-451799f.md)

## Deployment and canary

| Role | Diagnostic version at 100% | Ordinary version |
| --- | --- | --- |
| Admin owner | `40302b1e-d8ce-444b-b937-be2f2c18b3ca` | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Evaluator wrapper | `adb94890-6ff1-4324-987a-ff1dcf08144d` | `8278a6ea-39da-482d-aaea-a39664aea0dc` |
| Retained diagnostics Tail Worker | `c09e1997-6ece-49ff-9204-513db1756ab2` | Same version, detached |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` | Same version |
| Audit control | `b4ed5144-2f22-4e61-a422-c33b1850f147` | Same version |
| Indexed graph | `9d32b060-53b8-43e4-acb6-cbd617977517` | Same version |

The private Worker configs disabled workers.dev and preview URLs. The version API confirmed the owner’s application and registry bindings, evaluator wrapper and ordinary evaluator service bindings, and schema target 2. It confirmed the graph binding to KetoGraph. The controller used private relays, the ordinary audit control and the retained owner and graph namespaces. The configured owner migrations are v1 and v2 with schema target 2. The graph uses migration v1. The applied migration revision in each underlying SQLite database was unavailable through the product observer.

| Local build input | SHA-256 |
| --- | --- |
| Split owner Wasm | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` |
| Evaluator Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Built-in mutation policy | `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d` |
| Built-in list policy | `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2` |

On December 6 UTC the exclusive lock opened at 05:09:47.225. The separate canary returned HTTP 503 with zero bytes at 05:11:04.154. Woven Workers Observability Events returned exactly one retained marker for the candidate owner in the fixed 05:11–05:12 UTC interval and zero for the ordinary owner with the other filters held constant. The projected marker's source time was 05:11:03.605 UTC and its operation, phase and reason were `list / evaluator_binding / http_status`. The live tail matched. The sink retained custom events with head sampling 1 and automatic invocation logs off. Raw owner persistence was off. The controller verified both versions again before allowing the workload to proceed.

## Revoke boundary

The local split owner completed 100 create/revoke cycles. Cycles 99 and 100 each returned create 201 and revoke 204, recorded exactly one grant and one revoke in the grant audit, and denied the immediately following delegated list with 404. The checks ran before hosted changes. [Local regression](keto-snapshot-projection-f5e788c.md)

The hosted workload ran from 05:16:15.505 UTC to 05:26:15.505 UTC and finished draining at 05:26:15.864 UTC. Two synthetic tenants with two projects each held 25,000 indexed tuples per project. The graph acknowledged all 100,000 seed rows before timing. The runner offered 15 hot graph checks, two authorized lists, one serialized mutation and one rotating cold control per second.

| Hosted revoke | DELETE | Exact audit before restoration | Exact audit after restoration |
| --- | --- | --- | --- |
| 99 | 204 at 05:23:06.059 UTC | 1 create, 1 revoke | 1 create, 1 revoke |
| 100 | 204 at 05:23:09.774 UTC | 1 create, 1 revoke | 1 create, 1 revoke |

The owner acknowledged 144 creates and 143 revokes. Each acknowledged revoke had exactly one create and one revoke in its grant audit. The scheduler recorded 266 successful independent cold checks and 0 cold errors. The hosted runner verified the first fresh delegated read once. The local churn fixture checked the fresh denial after each revoke. All workload lanes recorded zero 503s. The separate pre-load canary supplied the only unavailable marker. All synthetic sessions logged out.

## Authorized lists

| HTTP | Scored authorized actor | Separate fresh delegate read | All raw list responses |
| --- | --- | --- | --- |
| 200 | 412 | 0 | 412 |
| 404 | 206 | 1 | 207 |

The 412 successful authorized lists matched the expected roster with no continuation. During a concurrent write the checker accepted either valid roster. All 206 scored errors belonged to the authorized actor on the hot project. The delegate's fresh 404 was the expected denial and was excluded from the scored lane. The client recorded zero retries.

The live tail provides a timing comparison for sampled owner ingress requests. For HTTP 404, 177 of 187 sampled list intervals overlapped a sampled, acknowledged create or revoke. For HTTP 200, 44 of 320 sampled list intervals overlapped a sampled, acknowledged create or revoke. The sampled 404 cohort can include the single expected delegate denial. This timing supports investigating concurrency in the list path. The redacted phase markers cover 503 responses. The branch that produced each 404 remains unknown. Authorized 404s fail the list contract.

## Offered workload and client latency

| Lane | Offered | Attempted | Passed | Failed | Skipped | Retries | Passed/s | p50 ms | p95 ms | p99 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Hot point check | 9,000 | 4,875 | 4,875 | 0 | 4,125 | 0 | 8.125 | 1,435.07 | 2,337.80 | 2,588.64 |
| Authorized hot list | 1,200 | 618 | 412 | 206 | 582 | 0 | 0.687 | 298.99 | 534.55 | 638.46 |
| Serialized mutation | 600 | 287 | 287 | 0 | 313 | 0 | 0.478 | 308.32 | 541.88 | 660.74 |
| Independent cold check | 600 | 266 | 266 | 0 | 334 | 0 | 0.443 | 178.24 | 260.92 | 519.48 |

Client percentiles use nearest rank over all completed attempts, including validation and relay time. Throughput uses the offer window. Skipped offers did not produce HTTP requests. The scheduler capped outstanding requests at 16 and observed a peak of 16.

| Acknowledged writes | Samples | p50 ms | p95 ms | p99 ms |
| --- | --- | --- | --- | --- |
| create | 144 | 315.83 | 525.69 | 687.91 |
| revoke | 143 | 299.80 | 551.65 | 627.12 |
| all | 287 | 308.11 | 541.62 | 660.43 |

Write acknowledgment ends at the mutation response. The mutation-lane timer also covers the separate first fresh read when it runs.

## Hosted telemetry

Wrangler live tails on the owner and graph supplied the following product ingress samples. Each event carried the measured Worker version. The graph uses one product route for both point-check lanes. No sampling override was requested. Counts are received events, and CPU and wall times are per invocation.

| Operation | Samples | CPU p50 ms | CPU p95 ms | CPU p99 ms | Wall p95 ms | Observed HTTP | Ingress colo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| list | 507 | 1 | 1 | 5 | 519 | 200 × 320, 404 × 187 | IAD |
| create | 141 | 1 | 1 | 5 | 501 | 201 × 141 | IAD |
| delete | 132 | 1 | 1 | 1 | 527 | 204 × 132 | IAD |
| graph-check | 3,907 | 0 | 0 | 1 | 2,354 | 200 × 3907 | IAD |

The GraphQL interval was 2026-12-06T05:16:15.505Z through 2026-12-06T05:26:15.505Z (exclusive). Cloudflare GraphQL returned these version-filtered Worker aggregates. Request counts are adaptive estimates. The mean sampling interval applies to the memory query. The memory statistic is isolate p99.9 at invocation time. The repository uses 134,217,728 bytes for the documented 128 MB isolate budget. Headroom is (budget − p99.9) / budget. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/#memory) · [Memory metrics](https://developers.cloudflare.com/changelog/post/2026-06-30-memory-usage-metrics/)

| Worker | CPU requests | CPU p95 ms | Memory requests | Mean interval | Memory p99.9 bytes | Headroom |
| --- | --- | --- | --- | --- | --- | --- |
| owner | 903 | 1.62 | 903 | 1.00 | 17,586,124 | 86.9% |
| graph | 5,120 | 0.81 | 5,120 | 1.01 | 13,768,656 | 89.7% |
| wrapper | 901 | 1.60 | 902 | 1.00 | 16,168,960 | 88.0% |
| evaluator | 901 | 283.78 | 902 | 1.00 | 60,365,320 | 55.0% |

| DO namespace | Version-filtered requests | CPU p95 ms | Periodic records¹ | Rows read¹ | Rows written¹ | Isolate p99.9 bytes¹ | Headroom¹ |
| --- | --- | --- | --- | --- | --- | --- | --- |
| owner | 3,615 | 26.34 | 9 | 4,991,741 | 4,388 | 69,534,070 | 48.2% |
| graph | 5,139 | 163.89 | 41 | 25,641 | 6 | 62,124,036 | 53.7% |

¹ Periodic values cover the namespace and query window. DO invocation CPU is version-filtered. The collectors did not measure SQL statements or rows per product operation in either namespace. All captured HTTP ingress was IAD. The runner was a Darwin arm64 host using two loopback relays. Physical runner region and same-region latency remain unverified. [DO metrics](https://developers.cloudflare.com/durable-objects/observability/metrics-and-analytics/) · [SQLite cursor counters](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/)

The graph Durable Object invocations were observed at EWR (88 estimated requests), IAD (5,051 estimated requests).

The owner Durable Object invocations were observed at IAD (3,615 estimated requests).

## Restoration and decision

The controller restored the ordinary owner and wrapper, read both boundary grants, then ran the ordinary native-to-split smoke. All 40 checks passed at 05:27:29.522 UTC. The final readback confirmed all ordinary versions at 100%, an empty owner tail-consumer list and raw owner persistence off. The slot was released at 05:27:38.046 UTC.

**D3 stays on hold. Capacity sign-off stays open.** The snapshot regression passed at and beyond revoke 99. The hot authorized-list contract failed, and the collectors lack statement and row counts by product operation. The diagnostic hot point-check p95 of 2,337.80 ms and acknowledged-write p95 of 541.62 ms both exceeded the D3 targets of 125 and 400 ms. Independent review of the fix remains a D3 prerequisite under the diagnostic-only exception. The final same-assembly integrated and bounded gates remain outstanding.
