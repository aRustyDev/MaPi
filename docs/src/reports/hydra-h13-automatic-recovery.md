# Hydra H13 automatic cleanup recovery

On December 22, 2026, local workerd delivered the issuer's scheduled cleanup, retried a failed transaction and redelivered a completed job after the handler lost its acknowledgment. The fixture uses the pinned Hydra Wasm guest. Login and consent use a driver and Session decisions use a test double. H13 and H14 remain on hold.

## Reproduction

Use the Wave 1I checkout containing this report. Its base is `020ce91a2bd862d516f3bc5ec86d539d8efd871c`. The local run used Node 26.14.0, Wrangler 4.165.0, Miniflare 5.20261118.0-beta, workerd 1.20261118.1 and compatibility date 2026-11-18. The private root must match all 17 entries in `src/workers/hydra-issuer/h13-reference.json`. The guest SHA-256 is `eb027e757685928b278bfc786b9f14e126fb5ecc09f7b7807a2f224cbc9ae289`. Keep private files and raw logs outside Git.

From the repository root, set `MAPI_H13_WASM_REFERENCE` to that approved root in an isolated environment with no service credentials. Install the locked dependencies with `npm ci --offline --ignore-scripts --no-audit --no-fund`. Run the following commands individually.

```sh
just -f src/workers/hydra-issuer/.justfile test-h13-automatic
just -f src/workers/hydra-issuer/.justfile test-h13-backlog
```

The launcher copies the approved files into a disposable directory, verifies their digests, installs the candidate closure hooks and removes the empty fixture override. It instruments the original handler body in that copy. Only the runtime invokes the handler. SQLite records the first enqueue time, runtime metadata and per-attempt counts. Each target grant is a separate cleanup transaction. The test counts code, PKCE, OIDC, access and refresh rows and checks the exact neighboring access receipts. The private inputs, synthetic database and temporary Worker config are removed on exit.

## Local evidence and limitations

| Case | Observation |
| --- | --- |
| Unchanged reference and candidate | Reference returned 503/503 over three authority calls. Candidate returned 503/400 over two. Both denied the stale refresh after restart. Only the candidate exercised manual rollback, drain and duplicate. |
| Ordinary dispatch | One job completed. The runtime entered 6 ms after its alarm deadline in the recorded short run. |
| Failure before marking done | The SQL trigger aborted after deletes. All five counts, neighbors and the pending job were unchanged. The runtime retried after 2,083 ms at the same scheduled time with retry count one. Queue age at retry was 2,087 ms. First entry to recovery took 2,088 ms. |
| Lost acknowledgment | The handler threw after settlement. Redelivery after 2,490 ms found zero pending and changed nothing. |
| Concurrency and late allow | Seven overlapping closure calls converged on one completion. A separate held rotation and its concurrent reuse both returned 400. The persisted refresh attempt was denied. |
| Lost wakeup | A deliberate stop between durable closure and scheduling left one pending job. After restart, a read activated the constructor and the scheduled alarm drained the job. |
| Interrupted backlog | Of 130 distinct grants, quarantining one preserved the other 128 in its session plus the separate session. Four batches of 32 completed the session close. A final empty alarm did no work. The fixture delays the first continuation by eight seconds to allow the process restart. The readiness request does not access the DO. The persisted alarm drained the remaining 96 before the first DO read. A second restart retained the results and the other session rotated successfully. |
| Observation boundary | The driver rejected the wrong origin before DO dispatch. An unavailable Session produced 503. Restoring both checks produced 200 with a verified receipt. Local trace references, durations and counts cover these fixture boundaries only. |

Use the JSON event names `hydra.local.exchange` and `hydra.automatic` to join observations by their opaque trace within each operation. Compare the scheduled time, retry number, queue age, invocation interval and durable progress. No queue age applies to an already completed job. These are measurements on one development machine with injected delays. They do not establish a production latency or backlog target.

The [earlier availability failure](hydra-h13-local-reproduction-20261207.md) remains open. The independent injected transport control still returns seven unavailable responses against a limit of one. Both shared-refresh variants meet that limit in all seven orderings. Five of seven separate code-mint controls exceed it. A successful diagnostic command confirms the expected behavior of that control.

The [Jobs decision](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/docs/src/adrs/hydra/0010-cleanup-delivery-and-settlement.md) keeps the issuer authoritative. No Queue consumer, broker acknowledgment, DLQ, hosted alarm, real browser consent, serving authorization or independent revocation audit was qualified. Reproduce the fixture in a fresh checkout and compare both persisted and wire results before accepting the new evidence.

## Independent wake after a missed primary alarm

On December 23 the local fixture based on `e1b6239920dafd5141af5d9122bb900ac19e67e5`
armed a one-shot, issuer-scoped watch before committing quarantine. The issuer serializes
the arm with closure. A failed arm stops the operation before the injected commit.
The primary schedule is deliberately absent. On restart the watch makes one private
call to rediscover pending work. Only the issuer can settle its backlog. A constructor
may arm the issuer alarm during this internal call. A late wake on an empty backlog
schedules nothing.

Use the same approved reference and automatic settings as above. Append
`--missing-only` to the Node command for the isolated case. Add
`--unarmed-control` for the negative control. No inspection is permitted
between edge readiness and the end of the quiet window. Check the saved watch
deadline, alarm start, issuer completion and first read in order, the five empty
target tables, denied reuse, no extra settlement and both neighbors. The watch
and issuer finished before inspection in two runs. Without the watch the
first read found one pending job after twelve seconds. Settlement followed
inspection. This fixture changes no deployed namespace or broker contract.
