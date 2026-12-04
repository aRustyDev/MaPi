# Talos · MVP

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/12)

## Qualify MaPi machine ingress

Qualify Talos through the existing #152 path, borrowing the permission-adapter contract and keeping Oathkeeper disabled.

## Exit gate

Two isolated hosted projects pass the machine-route credential and delegated permission matrix. Rejected operations cause zero handler starts and zero durable mutations. A staged load and failure run meets the proposed bounds or records the approved cohort limit with evidence.

## Sequence and dependencies

Existing delivery authority and evidence come from [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#152](https://github.com/aRustyDev/MaPi/issues/152).

- [W-005](../docs/github-issues.md#w-005) Verify the Talos machine-ingress and Admin credential boundary · after [W-002](../docs/github-issues.md#w-002), [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#198](https://github.com/aRustyDev/MaPi/issues/198)

- [W-006](../docs/github-issues.md#w-006) Measure Talos revocation freshness, runtime, and redaction under load · after [W-005](../docs/github-issues.md#w-005) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Current evidence

- W-001 through W-004 have pinned local and prototype evidence. Private synthetic staging adoption and its qualification bounds are recorded in #141 and #145. [Prototype results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md) · [Edition #139](https://github.com/aRustyDev/MaPi/issues/139) · [Adoption #141](https://github.com/aRustyDev/MaPi/issues/141)
- W-002 passed on the private two-project hosted profile with real Nextgen Admin sessions and the approved dedicated Keto lifecycle grant. It measured actual response loss for issue, concurrent rotation and revoke, redacted same-owner recovery, terminal retry and isolated cross-project reuse. Local workerd separately passed pending-intent cancellation and stale grant checks. [Hosted replay evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-private-staging.md#hosted-trusted-admin-replay) · [Replay #195](https://github.com/aRustyDev/MaPi/issues/195)
- W-005 passed on two private hosted projects with Oathkeeper disabled. The machine scope, held revoke and receipt-correlated service failures showed zero rejected handler starts, SQLite changes or audit entries. The same app passed the separate operator, browser, OAuth and synthetic signed Ping paths. The hosted runs used deployment-specific #198 commitments. The canonical OWNER commitment and protected selector for the prepared timing successor authenticated against its qualification record. A fresh read-only inventory matched all seven Worker versions and their SQLite bindings. Its W-006 run still requires the approved workload and telemetry window. [Hosted admission evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-integrated-admission) · [Local cold machine storage checks](../../../../../docs/src/reports/talos-local-poc.md#cold-private-machine-checks-and-local-storage) · [Admission #198](https://github.com/aRustyDev/MaPi/issues/198)
- W-006 remains open. The exact successor demonstrated held revocation during sustained traffic, bounded credential redaction and SQLite lifecycle audit with tracing disabled. The 10,000-key schedule completed 70.74 successful verifications/s at 3.11 s client p95 and recorded Talos memory-limit events. The separate 3/s diagnostic completed all 900 attempts at 299.6 ms client p95. Both fixtures were retired and there is no approved reduced cohort. [Successor load evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#hosted-successor-capacity-run) · [Admission and audit](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-staging-preparation.md#hosted-successor-admission-and-audit) · [Load #199](https://github.com/aRustyDev/MaPi/issues/199)

Local follow-up measured the initialized Talos memory floor and compared early GC and direct-verifier variants. The timing fixture validates redacted measurements at each admission stage. Cloudflare latency and memory remain unqualified. [Local runtime measurements](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-local-memory-profile.md#local-gc-tuning-and-initial-memory-attribution) · [Admission stage diagnostics](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-machine-route.md#local-per-hop-timing-preparation) · [Load result diagnostics](https://github.com/aRustyDev/MaPi/pull/443)

The separate loopback capacity fixture passed the held-revoke and dependency-outage matrix on both runs. At 10,000 issued keys and 100 scheduled reads/s, two-minute runs achieved 82.47 and 70.52 successful reads/s including drain. Local results leave W-006 open. [Two-project capacity evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#local-two-project-capacity)

The prepared Keto build completed 171,429 of 180,000 scheduled reads in a 30-minute loopback run at the 10,000-key population. Both in-load held-revocation probes passed and the owner and registry comparisons matched. The 95.24 successful reads/s and 1.18 s client p95 fell short of the workload bounds. [Sustained loopback evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#sustained-loopback-with-held-revocation)

Six shorter loopback trials showed similar process RSS growth at recycle intervals of 256, 1,024 and 4,096 checks. One no-replacement run still recorded a 913 ms p95. The 256-check default stays in place while hosted qualification remains open. [Recycle-interval evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#prepared-keto-recycle-interval-comparison) · [Follow-up #490](https://github.com/aRustyDev/MaPi/issues/490)

Matched loopback controls completed all 4,500 reads at about 3 ms p95 for HTTP no-op and 11 ms p95 for each isolated wrapped service. The integrated repeats had higher RSS growth and p95s of 135 ms and 2.02 s. Exact hosted qualification remains open. [Loopback attribution evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#loopback-component-attribution) · [Workerd RSS follow-up #518](https://github.com/aRustyDev/MaPi/issues/518)

Exact-name registry metadata lookup cut SQLite cursor reads from 43 to 16 on the ordinary schema. Four matched 4,500-read integrated runs passed the local state checks. Paired p95s differed by less than 1 ms, and RSS growth stayed near 21–23 MiB/s. [Paired registry evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#registry-catalog-cost-and-capacity) · [Registry change #523](https://github.com/aRustyDev/MaPi/pull/523)

Local Go linker attribution identified a 12.35 MiB function lookup table. A scratch runtime and linker pair lowered initialized Talos linear memory from 42.5 to 31 MiB per project and passed the pinned lifecycle suite. The supported build and hosted W-006 measurement remain open. [Function-table evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-local-memory-profile.md#go-function-table-attribution-and-scratch-comparison) · [Toolchain follow-up #525](https://github.com/aRustyDev/MaPi/issues/525)

Precomputing the pinned issued-key SQL reduced median local bridge batch time from 187 to 103 ms while preserving both fresh SQLite cursors and the lossless value codec. The integrated candidate completed 4,500 reads and passed both held-revoke probes. Hosted capacity remains open. [SQL bridge evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#issued-key-sql-preparation) · [SQL preparation #527](https://github.com/aRustyDev/MaPi/pull/527)

Reusing the admitted project ID in the same owner turn reduced the default-TTL machine path from two identity lookups to one. The removed lookup read 204 SQLite rows when measured separately on the synthetic schema. Both short candidate load runs completed 4,500 reads and passed both held-revoke probes. Hosted capacity remains open. [Owner read evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#owner-identity-read-reuse) · [Owner change #529](https://github.com/aRustyDev/MaPi/pull/529)

The 30-minute loopback repeat after the read-path changes completed 155,262 of 180,000 scheduled reads at 86.25/s, with a 2.30 s p95 for successful responses. Both live held-revoke probes passed. The strict owner check found 411 more starts than client successes, matching the timeout count. Peak summed process RSS was 11.82 GiB. The result leaves W-006 open and supplies no smaller rollout limit. [Sustained comparison](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-admission-runner.md#sustained-loopback-after-the-read-path-changes) · [Hosted load #199](https://github.com/aRustyDev/MaPi/issues/199)

## Phase plans

- [F-003 Authenticate machine routes and enforce scope](../phase/02-mvp/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/02-mvp/f-004-operations.md)
- [C-002 Project-scoped durable key and policy authority](../phase/02-mvp/c-002-project-authority.md)
- [C-003 Private authorization and redacted operational evidence](../phase/02-mvp/c-003-authorization-observability.md)
- [C-004 Lifecycle fencing, recovery and release ownership](../phase/02-mvp/c-004-recovery-handoff.md)
