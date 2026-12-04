# Keto on private Cloudflare staging

On December 3, 2026, Woven deployed the Keto Go/OPL proof of concept as a private Worker with a dedicated SQLite Durable Object. The first check after an acknowledged revoke denied the nested permission. The denial and the underlying graph persisted across a redeployment using the same namespace.

| Evidence | Value |
| --- | --- |
| Candidate | `a430978c3baa5a8c94e35634689558e3006e084a`, merged as `a2d96a66e465d5097af3deb9919c584eef703645` in [PR #246](https://github.com/aRustyDev/MaPi/pull/246) |
| Source | Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3` |
| Policy SHA-256 | `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26` |
| Reactor SHA-256 | `d0e1e74a7ef20319ba0a65d1bf7dca1c5e25bf4e90b2fca4f06fe9be0ac96ea3` |
| Runtime | `mapi-keto-sqlite-do-private-staging`, compatibility date 2026-11-18, SQLite class `KetoGraph`, migration `v1`. Go 1.26.9 and Wrangler 4.165.0. |
| Version IDs | Initial `9c0e5cc5-0495-455f-ac45-73561b32e9ea` and redeploy `7d0e9a32-a76e-4c17-9b9e-b790639b1d50` |
| Bundle | 52,930.82 KiB uncompressed. Wrangler reported 155 ms initial startup and 207 ms startup on redeploy. |

The configuration disables workers.dev and preview URLs and declares no routes. Wrangler reported no targets deployed. An HTTP request to the workers.dev hostname returned 404. The loopback smoke client invoked the hosted Worker through a remote service binding. [Staging commands](https://github.com/aRustyDev/MaPi/blob/a2d96a66e465d5097af3deb9919c584eef703645/src/experiments/keto-sqlite-do/STAGING.md)

| Phase | Result |
| --- | --- |
| Initial | Seed 204, initial deny, grant 204, nested allow, revoke 204, first fresh deny. |
| After redeploy | First check denied, regrant 204, nested allow through persisted graph structure, revoke 204, first fresh deny. |

Every check returned 200 and the expected boolean. The next request after each revoke was the check, with no sleep or retry. The hosted test observed redeployment persistence. The local comparison separately exercised workerd process restart. [Local results](keto-sqlite-do-poc.md) · [Staging CI](https://github.com/aRustyDev/MaPi/actions/runs/47226957539)

## In-place indexed upgrade

Woven selected SQLite Durable Objects for the private-staging MVP. The indexed build upgraded the same Worker and SQLite class with the `v1` migration and preserved the original graph. The reviewed candidate and squash commit have identical runtime, build, and staging configuration files. [Indexed implementation](https://github.com/aRustyDev/MaPi/pull/261) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47229665724)

| Evidence | Value |
| --- | --- |
| Candidate | `23af8f3c3a1334a10e898997f212a9d98cde2041`, merged as `1d33a6b576db8cd0d1b839cb957317de0c3c3b95` |
| Version | `3aa2d027-5ac6-44ae-888d-2dfcc9ef86ac` |
| Reactor SHA-256 | `3bebdcca4be0bf35b24fb30ce2cd4ebbc68cbc113cf899c7a4e65692d9183e3d` |
| Bundle | 52,941.67 KiB uncompressed and 10,971.98 KiB gzip. Wrangler reported 68 ms startup. |
| Original fixture after upgrade | First check denied the previous revoke, regrant returned 204, nested allow succeeded through the existing graph, revoke returned 204, and the next request denied. |
| Privacy | Wrangler reported no deployed targets. The workers.dev hostname returned 404. |

The pinned upstream source and policy digest stayed the same. The upgraded graph uses indexed evaluator reads with query and check budgets. CI exercised 25,000 unrelated rows, and the hosted upgrade used the existing small synthetic graph. MaPi product Admin and project-owner integration remain qualification work. Smoke client timings include the remote binding proxy. Service-only latency, CPU, isolate memory headroom, and Durable Object eviction were unmeasured. [Cleanup #244](https://github.com/aRustyDev/MaPi/issues/244) · [Adoption #150](https://github.com/aRustyDev/MaPi/issues/150) · [Hosted soak #208](https://github.com/aRustyDev/MaPi/issues/208)


## Hosted indexed component qualification

The component soak Worker version `05cf058d-8933-4a8b-85a9-2338f7bfc2c9` adds synthetic project selectors to the indexed staging entry point. It preserves the same `KetoGraph` SQLite namespace, reactor digest, and OPL policy digest. Wrangler 4.165.0 reported 52,942.03 KiB uncompressed, 10,972.12 KiB gzip, and 138 ms startup. No targets were deployed and workers.dev returned 404. [Reviewed fixture and runbook](https://github.com/aRustyDev/MaPi/pull/275) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47259205528)

On synthetic run `2ef02140f0fd43db97cdcad09e0bb065`, one graph had a file with 101 parent tuples. Its permission check hit the indexed read bound and returned an empty HTTP 503. A separate three-tuple graph on another Durable Object authorized the same subject, resource and action before, concurrently with, and after the over-budget check. Both fixture deletions returned 204. This exercises the fail-closed bound and separation of the two synthetic objects through the private service binding.

The timed run `5b3aeef37b344485af683ae7aa112ab3` seeded 25,000 tuples in each of four separate objects and completed 30 minutes with a target of 15 scheduled background checks per second. It completed 14,661 background checks (8.15/s) and skipped 12,337 scheduled checks (45.7%) when the in-flight limit was reached. There were 372 revoke/regrant cycles and 744 acknowledged mutations during the timed run. Every first single-attempt check of the revoked subject denied. The run recorded zero stale allows, errors, or retries. The separate project checks confirmed independence before load and continued throughout the timed run.

| Client operation | Completed | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: | ---: |
| Hot background check | 13,250 | 1,487.29 | 2,383.80 | 2,681.17 |
| Control background check | 1,411 | 186.11 | 447.12 | 936.91 |
| Revoke | 372 | 1,381.93 | 2,296.99 | 2,589.69 |
| First post-revoke check | 372 | 199.17 | 2,098.12 | 2,916.05 |
| Regrant | 372 | 1,751.61 | 2,510.23 | 2,710.49 |
| Post-regrant check | 372 | 195.41 | 2,115.87 | 2,802.09 |

Client timings include the loopback caller, remote service binding, and network. A 10% Wrangler tail subscription scoped to this version emitted 3,092 sampled events from 03:33:13 through 04:03:37 UTC on December 4, 2026, spanning seeding and load. All had outcome `ok`. The collector retained only method, status, outcome, timestamp, CPU and wall time. [Cloudflare real-time logs](https://developers.cloudflare.com/workers/observability/logs/real-time-logs/)

| Sample class | Events | CPU p50 / p95 / p99 ms | Wall p50 / p95 / p99 ms |
| --- | ---: | ---: | ---: |
| Check POST (HTTP 200) | 1,562 | 0 / 1 / 1 | 1,332 / 2,267 / 2,600 |
| Tuple PATCH (HTTP 204) | 94 | 0 / 1 / 2 | 1,502 / 2,310 / 2,700 |
| Events without an HTTP method | 1,436 | 116 / 170 / 208 | 815 / 1,819 / 2,293 |

The measured background rate was below the 15/s target. Hot-check and mutation latency also exceeded the proposed 125 ms and 400 ms p95 budgets in this test path. Same-region product latency, Admin lists under load, per-operation SQL work, and isolate memory headroom still need qualification. The synthetic run's four objects are retained. [Qualification #208](https://github.com/aRustyDev/MaPi/issues/208) · [Latency #291](https://github.com/aRustyDev/MaPi/issues/291) · [Fixture cleanup #290](https://github.com/aRustyDev/MaPi/issues/290)

## Hosted synthetic Admin

The separate `mapi-keto-private-admin-fixture` Worker uses the `PrivateAdminFixture` SQLite class, migration `v1`, and a fixed synthetic actor and nested Project-to-Team OPL policy. It runs the indexed Keto evaluator and `withOwnerFence` on the same SQLite storage used for grants, receipts, and audits. Its private service binding uses the loopback caller. Wrangler reported no deployed targets. The public workers.dev probe returned 404. [Fixture implementation](https://github.com/aRustyDev/MaPi/pull/279) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47260059535)

The first fixture candidate `63cde519cb81dc67ed08b9b48ac41616f0891d99` merged as `de47a2a1fd13868d9b4e33dc51b6b19a465446a0` and deployed as `e979ab3e-50ba-4927-864a-055608f7c8d4`. The same artifact redeployed as `3b868228-5fbf-4192-9049-606b06aed1ed`. Both uploads were 52,953.97 KiB uncompressed and 10,975.65 KiB gzip. The WASI reactor SHA-256 was `c063aaa35d63e8d2b7c0c8335985ca4756202b10c40537dc573135b89b9db0b2`, and the synthetic policy SHA-256 was `8b3304289c12106dfc479aa25a0b8c26fd784bbdf6734b3b18d00ec0caec9925`.

The initial run `2503fb13-aa51-4801-b2ae-3ed3e88ac11a` checked delegated grant creation, same-operation receipt replay and one audit, cross-scope denial, fixture list pagination, delegation revoke, and denial of a subsequent write. After redeployment, the same run remained denied and returned the same receipt with one grant and one audit. This fixture uses synthetic identities. Real MaPi Admin ingress, sessions, CSRF, and product audit are still tracked in [#148](https://github.com/aRustyDev/MaPi/issues/148).

Candidate `149a1a2b36f3d724007b155e010a6baef95b03e8`, merged as `e091fc1c06069ee8975f0095fc8d7b54d038dd78`, deployed as `d4e96e52-9000-4f8c-b719-8234a8242407` and redeployed as `646e8f07-5b87-446c-b62d-1835ab2e3842`. Its bundle was 52,955.94 KiB uncompressed and 10,976.02 KiB gzip. The policy and reactor digests were unchanged. [Target delete and list implementation](https://github.com/aRustyDev/MaPi/pull/286) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47260909511)

The V2 run `f9ffa96f-fa6c-4dea-9562-0b72993313a4` passed a denied delete after delegation revoke, an authorized delete after re-delegation, rejection of a receipt replay with a changed action, rejection of the pre-delete list cursor, and a fresh list that omitted the deleted grant. The two versions returned equal create receipts and equal delete receipts. The fixture verified three create audits, one delete audit, two remaining grants, and denial after redeployment.


Candidate `fb8a3e2e372b66584746548c6368461a50f316c3`, merged as `ec2573bbd1956bc63311759da73486950adcd74f`, deployed as `52fa8852-afec-4e13-aeab-2fe72ba9f5b2` and redeployed as `eff0c5a7-617e-4fec-af9c-cb6c6783d917`. Its bundle was 52,960.58 KiB uncompressed and 10,976.97 KiB gzip. The same reactor and policy were packaged. The final public probe returned 404. [Held-write implementation](https://github.com/aRustyDev/MaPi/pull/288) · [Exact-head CI](https://github.com/aRustyDev/MaPi/actions/runs/47261486645)

The held-race run `b68eeb19-321a-4ee9-9076-cd407975511a` admitted a synthetic Admin write, held it before the fenced transaction, and acknowledged a durable revoke through a separate Durable Object RPC. Resuming the write returned a denial with zero grants, audits, or receipts for that attempted write. The simulated revoke-failure path also aborted without effects. After redeployment the same create and delete receipts and the held-race proof survived, with the delegation still denied. Separate local workerd process-restart checks passed in CI. The product gate also requires the real MaPi target project owner and session path. [Owner fence integration #67](https://github.com/aRustyDev/MaPi/issues/67) · [Session authority #129](https://github.com/aRustyDev/MaPi/issues/129) · [Admin acceptance #148](https://github.com/aRustyDev/MaPi/issues/148)
