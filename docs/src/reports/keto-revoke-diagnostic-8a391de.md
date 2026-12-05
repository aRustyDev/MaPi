# Keto four-project revoke diagnostic on 8a391de

The private Woven rerun used the clean #582 merge
`8a391deb1b7c03af179b230b7e0241754baed07a`. The generated split owner
test passed on that clean checkout. The owner Wasm SHA-256 was
`14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`.
The diagnostic used four synthetic projects in two tenant scopes,
four indexed graphs of 25,000 tuples each, and the original D1
scheduler and product adapters. The offer profile was 15 point checks/s,
two hot Admin lists/s, one serialized grant mutation/s and one
independent cold check/s, capped at 16 outstanding.
[Diagnostic PR #582](https://github.com/aRustyDev/MaPi/pull/582) · [Earlier D3 evidence #580](https://github.com/aRustyDev/MaPi/pull/580)

The initial attempt verified the owner tail and timed out during
graph seeding after 350 acknowledged batches. It sent no timed
revokes. The first restoration request failed in the Cloudflare
client. The operator recovered ordinary versions under the same lock,
verified all 40 ordinary checks and released the slot. The retry used
fresh synthetic scopes and a 90-second timeout for graph setup
patches. The measured profile used its original 30-second request
timeout.

| Worker | Retry version at 100% |
| --- | --- |
| Integrated Admin owner with diagnostics | `c7e92c52-6ab6-4292-a854-9fcde1a04c35` |
| Integrated evaluator wrapper | `e2785e55-534c-4e83-bfff-f40e81a323c0` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Ordinary audit control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Indexed graph | `9d32b060-53b8-43e4-acb6-cbd617977517` |


## Result

The measured window began at `2026-12-05T22:30:53.826Z` after all 100,000
workload tuples were acknowledged. The runner stopped offering work
after **7m 28.098s** of the scheduled 10 minutes and drained its in-flight
requests. Revoke 99 returned HTTP 503 at `22:38:21.925Z`, about 96 ms
after its DELETE started. The exact grant audit returned HTTP 200 with
one create and zero revokes on the diagnostic owner and again after
ordinary owner restoration. **Revoke 99 did not commit.** The other
98 revokes returned HTTP 204 and each had one create and one revoke in
the grant audit. The first product read after an acknowledged revoke
was denied. All six synthetic sessions logged out.

| Lane | Offered | Attempted | Succeeded | Skipped | Errors | Successes/s | Successful p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Hot point check | 6,722 | 3,365 | 3,365 | 3,357 | 0 | 7.510 | 2,733.27 ms |
| Hot Admin list | 897 | 417 | 302 | 480 | 115 | 0.674 | 307.19 ms |
| Serialized mutation | 449 | 198 | 197 | 251 | 1 | 0.440 | 456.44 ms |
| Independent cold check | 449 | 179 | 179 | 270 | 0 | 0.399 | 466.04 ms |

The Admin-list errors were 113 HTTP 404s and two HTTP 503s. The separate
post-revoke read accounts for one additional expected 404 in the raw
Admin-list status totals. Acknowledged writes alone had a p95 of 454.84 ms
across 197 acknowledgments. Peak outstanding requests reached 16.
These counters describe the interrupted diagnostic interval.

## Owner tail and attribution

A canary in a separate synthetic project returned an empty 503 and
produced the expected redacted owner marker
`list / evaluator_binding / http_status` before workload seeding. The
collector accepted both new `owner_preliminary` reasons from #582.
Across 1,146 envelopes the canary was the sole phase marker. The tail
captured no DELETE marker for revoke 99. Its failure phase remains
unresolved.

Cloudflare analytics for the exact scored versions corroborated three
Admin owner 503 responses at `22:38:21Z`. The last observed evaluator
wrapper and pinned evaluator invocations were at `22:38:19Z`. Each
showed 25 HTTP 200 responses and zero HTTP 503 responses in the queried
window. These status aggregates cannot link a specific DELETE to a
subrequest. The retained request-level Workers Observability query
returned HTTP 403 for the available credentials.

## Read-only retained-log follow-up

The signed-in Woven dashboard could read historical Workers Logs. A
query for any Worker script name returned 183 events from 17:38 to
17:39 EST. The owner script name and exact owner version returned zero
events or invocations from 17:28 to 17:41 EST, a window that contained
the canary, the scored revoke and the ordinary smoke. The query was
run without saving it or changing account permissions.
[Cloudflare Query Builder](https://developers.cloudflare.com/workers/observability/query-builder/)

The deployed fixture config did not opt into persisted observability.
Read-only Cloudflare metadata calls verified the exact owner, wrapper and
pinned evaluator versions. Their script settings returned no observability
configuration, Logpush was off, and no tail consumers were reported.
The live owner tail retained the canary and the redacted checkpoint
counters. No matching request-level record was recovered.
[Worker script settings](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/settings/methods/get/)

The loopback relay forwards Admin requests to the remote owner binding
and returns its response directly. It recorded two list 503s and the
revoke 503 within the same second. The exact owner version reported
three HTTP 503 responses with a successful runtime outcome in that
second, while neither evaluator reported a 503. This places the
response at the Admin owner boundary. The evidence cannot distinguish
which internal owner path returned the revoke 503.

## Restoration and verdict

The ordinary owner was restored before rechecking the failed grant audit.
The ordinary native and split recovery smoke passed **40/40** at
`22:39:34.433Z`. The final deployment checks confirmed these versions
at 100% before the lock was released at `22:39:40.096Z`.

| Worker | Restored version |
| --- | --- |
| Ordinary split Admin owner | `062407ad-6349-4f7c-972b-cad1b0311bfa` |
| Ordinary race wrapper | `8278a6ea-39da-482d-aaea-a39664aea0dc` |
| Pinned evaluator | `168fc83d-7646-48b3-a73a-5a784151593d` |
| Ordinary audit control | `b4ed5144-2f22-4e61-a422-c33b1850f147` |
| Indexed graph | `9d32b060-53b8-43e4-acb6-cbd617977517` |

**D3 stays on hold and capacity sign-off stays open.** The repeated 503
reproduced the failure and resolved the commit outcome. Request-level
attribution remains open.

The isolated run evidence is under `.mapi/diagnostic-retry/` in the
run worktree. The redacted checkpoint files are
`diagnostic-summary.json`, `diagnostic-window.jsonl`,
`owner-tail-redacted.json`, `restored-owner-audit.json`,
`revoke-status-timeline.json`, `revoke-telemetry.json` and
`ordinary-smoke.json`.
