# 0010 · Resume record

## Evidence at the source snapshot

Both hosted preflights failed. Scoped browser reader has local evidence. · MaPi revision `1f65ad4b72d16a84fdf4b51db54b3fdf2472e866` · December 4, 2026.

The 45-second common and streamed builds completed 1/900 and 5/900 primary reads, 0/90 primary password attempts each, and 45/45 and 34/45 neighbor reads. Each failed all 80 browser journeys. Version-filtered tails observed 15 and 44 exceededMemory events. Neither run yielded a warm sign-in p95. Primary was restored to the common build.

- [Hosted capacity preflight and memory failure](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#hosted-capacity-preflight)
- [Two-project capacity runbook and fixture interface](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md#secondary-stage-and-two-project-qualification)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)
- [Local assurance-policy differential and hosted prerequisites](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#local-scoped-session-reader)

## Resume from

**Run status** Ready locally · Start packaging the parity-tested candidate and preparing measurement now, separately from 0007 and 0009. Coordinate owners if they edit the same browser paths. The hosted preflight needs an exclusive two-lane window.

Verify [0006](../0006-private-staging/PLAN.md), [0008](../0008-operator-reads/PLAN.md). Open [the stage plan](PLAN.md) and compare the current authority, evidence and expected outputs against the snapshot. Keep failed or superseded observations attached to their original candidate.

## Run log

| Checkpoint | Evidence to record |
| --- | --- |
| Before work | Reviewed scope, exact revision, environment, candidate pins, dependency disposition |
| During work | Check or test executed, observed outcome, evidence location and active job handle when applicable |
| Handoff | Completed and open criteria, verified rollback or cleanup, reviewer, next dependency |

## December 4 execution checkpoint

The read-only readiness check pinned GitHub `main` at `c49ebe31891b5550dd2c16eaaea7436367e1c6b1`. The orchestration and assignment worktrees started clean at that revision. Sol owns dispatch, review and the staging queue. A1, B1 and C1 started in separate worktrees and fixtures. B1 reused the merged implementation and released its slot to D1 while the browser evidence was replayed.

- Stage 0006 carries forward the hosted stock baseline under [#138](https://github.com/aRustyDev/MaPi/issues/138). Stage 0008 carries forward private operator reads under [#223](https://github.com/aRustyDev/MaPi/issues/223). Live serving pins and permissions still need readback.
- [#488](https://github.com/aRustyDev/MaPi/pull/488) and [#496](https://github.com/aRustyDev/MaPi/pull/496) supply local parity and private package preparation. [#512](https://github.com/aRustyDev/MaPi/pull/512) supplies the hosted cookie verifier receipt. [#505](https://github.com/aRustyDev/MaPi/pull/505) and [#514](https://github.com/aRustyDev/MaPi/pull/514) supply the role rehearsal and its isolation failure. The last rehearsal removed both temporary roles and stopped before creating Hyperdrive.
- Open [#458](https://github.com/aRustyDev/MaPi/pull/458) is a separate tuple prototype. Draft [#459](https://github.com/aRustyDev/MaPi/pull/459) is the streamed memory comparison that failed the hosted preflight. Neither supplies a passing 0010 candidate.
- A3 is first in the Kratos staging queue. The readiness check found no active reservation for the Kratos lanes in the reviewed issue, PR and chat index. Confirm exclusive ownership immediately before any hosted action. The private-staging decision covers the named synthetic environment. Provider authority for any isolation remediation outside the selected database is unresolved.
- The hosted gate is open under [#227](https://github.com/aRustyDev/MaPi/issues/227). Candidate selection and the hosted reader manifest remain open. Stage 0011 remains blocked.

### Reviewed local handoffs

| Assignment | Independently reviewed head | Published revision | Check |
| --- | --- | --- | --- |
| A1 | `8e3bc29c2900c11f4a5a7c66b52cc2b6e4af49f1` | `1adeddc557089b68f190a9562186538c6d1099bb` in [#532](https://github.com/aRustyDev/MaPi/pull/532) | Managed PostgreSQL 18 strict, trusted-control and parallel-edge fixtures passed. Hosted foreign object isolation remains open. |
| B1 | `c49ebe31891b5550dd2c16eaaea7436367e1c6b1` | Existing [#488](https://github.com/aRustyDev/MaPi/pull/488), [#496](https://github.com/aRustyDev/MaPi/pull/496) and [#512](https://github.com/aRustyDev/MaPi/pull/512) | Independent local stock Chromium replay and package dry runs passed. Hosted scoped reader parity remains open. |
| C1 | `ed1c89000745e640e62aab90a52aea5fc8a2b140` | `5f2b2e5c1db4421450d374842a08d1fde0b7c981` in [#535](https://github.com/aRustyDev/MaPi/pull/535) | The real local harness passed all scheduled counts and 20/20 mixed overlap in each lane after the 50 ms cadence repair. Twelve runner tests passed. |
| D1 | `f75bb3b6f02b2d101aeddeb31696ba61883172b1` | `d7b1b84042e6da913b704b058ce44ba4267b470e` in [#531](https://github.com/aRustyDev/MaPi/pull/531) | Two disposable local stock rollback rehearsals passed with independent ledger and teardown checks. Hosted restore pins require current readback. |

All three changes merged after their exact reviewed heads passed GitHub checks. Synthetic fixture processes and containers were removed. The [local evidence report](../../../../../docs/src/reports/kratos-capacity-traffic-local.md#stage-0010-local-readiness-and-rollback) records both C1 outcomes, timings, package inputs and coverage limits.

### Hosted pins to recheck

The published common-engine build is MaPi `692a4e0b747f531fbb90f8514ca0851404bb90f1` with stock Kratos v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5`. Its Wasm and identity schema SHA-256 values were `1059334fd7f44721bdef08e4e4c68d6a241ffaf1a57b0816783e682138638e11` and `7b46df83b26688388afe1563bc5ec647e690dd3e539563871798855d6cb86081`.

| Historical observation | Worker version | Deployment | Traffic |
| --- | --- | --- | ---: |
| Primary common engine after streamed rollback | `e4ba7a70-58b0-4608-a187-b22c40438345` | `2c95bf32-1371-4add-adb8-61cf8002bd78` | 100% |
| Secondary common engine | `ac8cffd4-a045-4a08-a06b-68b21eafd22b` | `d31fb1c0-86b2-4fe2-8764-65f95a180eff` | 100% |
| Primary stock browser during last smoke | `8848e850-8473-4855-848c-bcceb9658beb` | `f4034c97-dc80-4775-b3e8-860d25843bc0` | 100% |
| Primary private cookie verifier | `eb24cf83-8ca1-46ed-a513-ca5cb84c4c90` | `70ad8032-0ece-4f25-ac25-e0f4c727f75d` | |

A3 needs a fresh two-lane serving inventory before selecting a candidate or restore target. The Woven database owner owns the unresolved isolation proof and the approved origin decision. Sol owns A3 admission and the exclusive window once the proof is available. Stage 0010 remains incomplete. Stage 0011 stays blocked pending a passing preflight tied to the same candidate. [Stage stop point](NOTES.md#december-4-stop-point)

### December 4 current origin readback

The database owner selected verification of the existing Woven Neon origin. At 5:58 p.m. EST the read-only probe matched two approved endpoint references, verified the client TLS hostname and certificate against the stored CA, and confirmed the login owns the intended PostgreSQL 18 database. The reader schema was absent. The catalog showed three other connectable databases with a `PUBLIC CONNECT` grant. This fails the A1 prebinding condition before a new reader or Hyperdrive is created. Object-level permissions in those databases remain unverified at the current revision. The database owner owns any further authorized access changes. A3 retains first queue position and an exclusive two-lane window remains unclaimed. [Current isolation receipt](../../../../../docs/src/reports/kratos-private-staging.md#stage-0010-origin-readback)

### December 4 current serving baseline

At 6:03 p.m. EST, the read-only Cloudflare check matched all 13 checked Worker versions and deployment IDs at 100%, including both stock rollback engine and browser pins. It also matched the reviewed engine, browser, identity-owner and operator-engine binding fields. Neither browser had a scoped-reader service binding. The four engine and operator Hyperdrive configurations matched the recorded lane origin digests and had caching disabled and `verify-full` configured with a CA certificate ID. Treat these as point-in-time observations and recheck them at window admission. [Serving baseline receipt](../../../../../docs/src/reports/kratos-private-staging.md#stage-0010-serving-baseline-readback)

### December 4 Neon remediation authority check

The owner approved a scoped ACL change preserving current access. At 6:40 p.m. EST the TLS-verified catalog readback found that two of the three affected databases were Neon's `postgres` and `template1`. Neither approved login held the owner role or `CONNECT` grant option on either. The third database was administrable through the provisioning login, but changing its ACL alone could not satisfy the reader gate. All grants and existing access were preserved. Sol keeps A3 first with no two-lane window claimed. A different origin or provider-supported isolation needs separate authority. [Remediation authority receipt](../../../../../docs/src/reports/kratos-private-staging.md#stage-0010-neon-acl-remediation-authority)

### December 5 dedicated synthetic A3 window

The owner approved the current Docker host, a dedicated Woven tunnel and route-free Workers. Sol admitted A3 on the isolated primary and neighbor lanes from `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21`. The existing Neon lanes were untouched. The exact PostgreSQL 18 reader gate passed before credential handoff. Live PostgreSQL independently observed TLS from the pinned connector after the cache-disabled Hyperdrive binding. The updated [hosted origin and reader receipt](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-origin-and-reader) records the foreign ACL audit and stock ledgers.

Fresh hosted stock and scoped lifecycle probes passed on the dedicated pins. The primary scoped browser ran at `1b97ad59-1bc6-4193-9952-cbc9d162b6b6`. Its stock rollback target was `546924ac-872d-4c75-8f74-1c5ea6f6e88b`. Both operator lanes passed list, detail and denial with the other lane's credential. [Lifecycle and candidate pins](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-stock-and-scoped-lifecycle)

The 45-second profile stopped after 9.076 seconds. The runner accounted for 165 completed calls, 23 errors and 847 misses out of 1,035 scheduled calls. Browser batches did not start. The pinned primary engine logged one `exceededMemory` on stock WhoAmI around the stop. The two 24-identity fixtures matched stock Argon2 parameters. Independent SQL verified zero fixture rows in both lanes and unchanged ledgers. Sol's independent stop-point review agreed that stage 0010 failed and 0011 stays blocked. Keep A3 first for the next reviewed candidate. [Hosted readiness result](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-readiness-result)

The primary browser was restored to the stock version at 100% in deployment `60826e3d-0f32-456a-9a45-51da16106403`. Both post-restore lifecycle probes and independent ledger checks passed. The dedicated Cloudflare and Docker resources were removed and Sol released the window. [Restore and teardown](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#stock-restore)

### December 5 native candidate comparison

The local initialization probe reproduced the exact A3 Wasm artifact's 36,503,552 initial bytes per guest and 35,169,401 retained image bytes. Three initialized guests plus that image total 144,680,057 bytes. Stock sign-in admission still calls WhoAmI and requires a change in its runtime path to avoid the per-request guest allocation. The long-lived private stock comparison completed all 1,035 scheduled calls and 80 browser journeys with both operator-overlap checks, independent PostgreSQL inventory and stock Argon2 verification, two-lane lifecycle, and clean ledgers. The owner separately authorized the two disposable native Docker services and private Woven browser and revoke bindings for the next A3 window. Stage 0011 still requires a passing hosted preflight. [Local memory and runtime evidence](../../../../../docs/src/reports/kratos-workers-poc.md#december-5-initialization-memory-comparison)

### December 5 hosted native retry stop point

Sol ran the separately authorized isolated native retry with reviewed source `abbde066115d4b56aa0735a8fb89dc33db99aced`, with no changes to Neon. The exact primary engine version `97718571-5e8d-4c0f-a21b-2f57c29521f9` and scoped browser `ee89bfaa-4911-4890-8238-9beec0271282` passed role isolation, TLS, stock and scoped lifecycle, and private operator smoke. Readiness stopped after 22.076 seconds with 477 completed calls, 21 errors and 537 misses. The 7.48-second password p95 and the misses block stage 0011. Available version-filtered traces showed no resource-limit outcome and both native OOM counters were zero. Both lanes passed post-rollback probes and zero-row, unchanged-ledger checks. [Native retry, exact pins and restore](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-native-retry)

The stock version was restored at 100% in deployment `3a0db7b4-f9a6-4c82-867d-bc0114ccb313`. Independent inventory confirmed the dedicated Woven and Docker resources were removed and Sol released the window. Keep the failed native deployment and the earlier Wasm result as separate evidence.

### December 5 local browser concurrency handoff

Branch `codex/kratos-0010-flow-concurrency` in `/private/tmp/mapi-kratos-0010-flow-concurrency` has reviewed browser code at signed local commit `f93ce5f4979fb2a0f767d5c0e3db5e3aa1a01571` on main `93c9050b4a4f98513e21e79d60cf0ca61bde3601`. The separate native engine and hosted stop commits are in `/private/tmp/mapi-kratos-0010-native-entry`. The browser patch and native engine were tested together in disposable PostgreSQL 18 and local Workerd and Chromium. The 45-second profile completed all 1,035 scheduled operations. All 80 browser journeys passed and operator traffic overlapped 40 of 40 mixed-mode journeys. Both database ledgers and fixture cleanup passed. The original native hosted failure remains the last hosted result. [Candidate, checks and receipt totals](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-local-browser-flow-concurrency)

The pinned Linux binary repeated the full local workload in 1 GiB, two-CPU containers. Peak cgroup memory was 708.4 MiB and 675.5 MiB with zero memory-cap or OOM events. The sanitized receipt is `/private/tmp/mapi-kratos-0010-capped-private-bc2wmvpc/native-preflight-receipt.json`. Both PostgreSQL ledgers and zero remaining fixture rows were checked independently before Docker teardown. Authorization for a fresh hosted window is pending. Read back current staging authority and establish the exact pins before opening it.

The read-only GitHub check confirmed main at `93c9050b4a4f98513e21e79d60cf0ca61bde3601` and [#227](https://github.com/aRustyDev/MaPi/issues/227) open and unassigned. The combined candidate passed 20 route-free Wrangler dry-runs with placeholder bindings. Its package receipt is `/private/tmp/mapi-kratos-a3-dry-xrg8sdyk/dry-receipt.json`. The exact browser code and native engine passed the two-lane local stock restore with preserved sessions and a separate SQL cleanup check. Its receipt is `/private/tmp/mapi-kratos-a3-rollback-0rpix00j/native-lifecycle-receipt.json`. [Package and stock restore evidence](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#local-package-and-two-lane-stock-restore)

### December 5 hosted two-flow stop

The database owner approved a fresh dedicated window. Live reader isolation preceded Hyperdrive binding. The exact browser head `ada77150cc1b456294a189cef4f21bdbe8487e1a` merged as `2e8d94754174bcbc40e0f71fc81910e61668a838` in [#571](https://github.com/aRustyDev/MaPi/pull/571). The trial also used native engine source `abbde066115d4b56aa0735a8fb89dc33db99aced`. The reviewed native PR head `35e7b5e365b20c6cc036cbfff9621711efb6953c` merged as `8f2826e4a89e20bb9074695b9d50634b65ddb2cf` in [#569](https://github.com/aRustyDev/MaPi/pull/569). Stock and scoped smoke, exact live serving pins and sampled Tail warm-up passed. The hosted 45-second workload stopped after 13.078 seconds. It accounted for 265 completed, 753 missed, and 17 errors out of 1,035. Password p95 was 4,982.5 ms and the browser batches did not start. Both stock versions and lifecycle were verified after restore. The dedicated resources were removed and the window released. Stage 0010 remains incomplete and 0011 stays blocked. Redacted receipts and exact run readbacks are retained under `/private/tmp/mapi-kratos-0010-live-osejhelx/redacted-evidence`. [Hosted preflight and restore](../../../../../docs/src/reports/kratos-isolated-origin-evaluation.md#december-5-hosted-two-flow-preflight)

### December 22 local handoff

The dedicated worktree `/private/tmp/wave1i-kratos.CchbdsZJ/mapi` on `codex/wave1i-kratos-cancellation` uses base `020ce91a2bd862d516f3bc5ec86d539d8efd871c` and tested implementation `913644d41c6cd86841e4ac8469ab5d30183ed8a0`. The [Wave 1I report](../../../../../docs/src/reports/kratos-workers-poc.md#wave-1i-browser-cancellation) covers the local HTTP/2 and storage arms. The handoff adds documentation and a stream isolation control. Retain the local branch for independent reproduction. No hosted or two-lane work ran. Require independent review before credit and an explicit serving decision before adopting either opt-in path.
