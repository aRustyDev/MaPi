# Talos Registry continuity · Wave 1I

**Local evaluation, 2026-12-22.** The Registry may reconstruct. Both project owners must stay live and the evidence must prove uninterrupted authorization, the exact candidate and a complete schedule. Timing and boot identity alone do not prove a permission decision. Keep the strict exit, authorization observations and traffic verdict separately.

## Decision and scope

The signed Wave 1E decision at `7b3ed0f212e70b5774e7a097ee1bf921bf36b881` already accepted [ADR 0018](../adrs/talos/0018-registry-continuity.md). Its full-index binary diff hashes to `72077d844c8b4b6b7b48d057ca1b670e63e5f7c2d897ffd7b5cda76a710925a2`. The six Talos and book paths at `1bf6cd64770126e02d9a6920d49409cfd20611ef` match those signed blobs. Kratos changes are excluded. [ADR 0008](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/docs/src/adrs/talos/0008-exact-candidate-qualification.md) still binds both gates to one serving deployment. [#596](https://github.com/aRustyDev/MaPi/pull/596) adds a separate Rust experiment. Three-way merge its book entry, retaining both additions. This control uses the existing Go/Wasm artifacts. It grants no Rust or serving-runtime credit.

## What reconstructed

In the [Talos-only arm](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/src/experiments/talos-machine-composition/capacity-noop.mjs), a trusted fixture host selects the project. Each request invokes verification and checks its generation on Talos. It bypasses MaPi route lookup, the application owner status handler and Keto permission evaluation. Both projects read the same named Registry at the two boundaries. There is no timed polling. A new constructor marker and changed Registry boot from both observations identify reconstruction. The owners have separate boot IDs and counters. Requiring both IDs to survive is stricter than requiring durable routes alone.

[The pinned workerd actor implementation](https://github.com/cloudflare/workerd/blob/5a7d0ad7303965e9598b9e65c441e814eef6f37d/src/workerd/server/server/actor.rs#L76-L86) sets a ten-second idle shutdown delay. [Its activity hooks](https://github.com/cloudflare/workerd/blob/5a7d0ad7303965e9598b9e65c441e814eef6f37d/src/workerd/server/server/actor.rs#L1475-L1524) cancel the timer on activity and arm it when the last request finishes. The container can survive the actor. [Cloudflare's lifecycle documentation](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/) describes hibernation eligibility, reconstruction and billing. The observed boundary is consistent with idle shutdown. The fixture has no runtime eviction-reason hook. It cannot attribute every individual shutdown or explain every difference in owner residency. There is no ten-second availability guarantee and no evidence that the whole host process restarted during the timed interval.

| Criterion | Correctness and reliability | Cost and portability |
| --- | --- | --- |
| Strict lifetime | Detects a changed Registry boot. Retain as an independent regression signal. An unchanged boot cannot rule out stale authorization. | Cheap to sample. Coupling availability to residence rejects normal idle behavior. Keepalives would contaminate the control and add requests and possible duration charges. |
| Verified reconstruction | Requires live owners, signed scope, complete readback, no unauthorized effects and full traffic. Rejects unexplained changes and missing evidence. | Adds archive reads, storage, independent review and cold latency. Durable invariants transfer across runtimes. The local Miniflare v3 reader is version-specific. Requalify any changed reader or serving profile. |

## Local test matrix

Reproduction and fixture limits in `src/experiments/talos-machine-composition/README.md` · [Original comparison](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/src/experiments/talos-machine-composition/continuity-review.mjs) · Supplemental reduction in `src/experiments/talos-machine-composition/local-qualification.mjs`

Both series used Darwin arm64, Node 26.14.0, Wrangler 4.165.0 and workerd 1.20261118.1. Six sequential, isolated windows used 7,000 and 3,000 synthetic keys, 100 offers/s in repeating 7/3 order, maximum 128 outstanding. Timed requests were Talos-only. Every startup exercised the joined matrix including fresh and held revocation and injected dependency failures. All full-route post-drain decisions followed the strict snapshot. A deliberate restart followed those decisions only on the candidate. No scheduled slot was retried.

| Series | Seconds | Strict exit | Lifetime | Authorization | Served / scheduled | Late | At capacity | Post-drain | Restart |
| --- | ---: | ---: | --- | --- | ---: | ---: | ---: | ---: | --- |
| Baseline | 5 | 0 | same-instance | untested | 500 / 500 | 0 | 0 | 10 | untested |
| Baseline | 9 | 0 | same-instance | untested | 900 / 900 | 0 | 0 | 10 | untested |
| Baseline | 10 | 1 | reconstructed | untested | 890 / 1000 | 26 | 84 | 10 | untested |
| Baseline | 11 | 1 | reconstructed | untested | 1100 / 1100 | 0 | 0 | 10 | untested |
| Baseline | 15 | 1 | reconstructed | untested | 1500 / 1500 | 0 | 0 | 10 | untested |
| Baseline | 15 repeat | 1 | reconstructed | untested | 1500 / 1500 | 0 | 0 | 10 | untested |
| Candidate | 5 | 0 | same-instance | pass | 500 / 500 | 0 | 0 | 10 | pass |
| Candidate | 9 | 1 | same-instance | pass | 897 / 900 | 3 | 0 | 10 | pass |
| Candidate | 10 | 1 | reconstructed | pass | 1000 / 1000 | 0 | 0 | 10 | pass |
| Candidate | 11 | 1 | reconstructed | pass | 1100 / 1100 | 0 | 0 | 10 | pass |
| Candidate | 15 | 1 | reconstructed | pass | 1499 / 1500 | 1 | 0 | 10 | pass |
| Candidate | 15 repeat | 1 | reconstructed | pass | 1500 / 1500 | 0 | 0 | 10 | pass |

The baseline served 6,390/6,500 with 26 late and 84 capacity misses. Its original diagnostic passed five windows. Supplemental controls were absent. The candidate served 6,496/6,500 with four late slots. It passed two lifetime checks, one successful strict process exit, all six local authorization and restart checks, and four complete traffic windows. Neither series passed as a whole. Both retained zero response errors, retries, serialized and stopped skips. Holding the same Registry at nine seconds did not prevent loss. Reconstructing at ten seconds did not prevent full service. No cause for scheduler lateness is established.

The offline and fixture suite passed 230 tests. Controls included inconsistent reconstruction, owner replacement, stale permission, audit gaps, skipped or repeated pages, extra effects, changed commitments, signed but stale paired anchors, withdrawn OWNER authority and a virtual clock schedule. All seven deployment histories and credentials in those tests use doubles. The local CLI synthesizes separate ephemeral Worker configuration files in a private directory and runs Wrangler in local mode on loopback. No serving environment is selected.

The revisited baseline is `020ce91a2bd862d516f3bc5ec86d539d8efd871c`. The measured candidate is `71dab94a560565e89da6911baadf4585515a6c22`. The later keeper tests and handoff are offline only. Wave 1H replay retained 6,500/6,500 and 60 decisions, with two strict passes and six original diagnostics. Preserve Run 65's 14 misses, Wave 1G's 164 and 4 late offers, and all prior losses. A repeat never repairs a missed slot.

The candidate reads each scoped local SQLite file through an independent connection in a read transaction. It joins routes to active owner fences, checks both Talos identities, exact absent alarms and schema, follows 256-row lifecycle pages through exhaustion, and compares issue receipts, actual key status and generation at both boundaries. A [connection change count](https://www.sqlite.org/c3ref/total_changes.html) cannot prove absence of intervening writes across boots. Separate per-store snapshots cannot establish a distributed atomic snapshot, detect all transient reversals or stand in for independent hosted custody.

The post-drain fixture suppresses an acknowledgment at the client, retries the same nonce, revokes, restarts workerd against the same local state and tests stale denial and neighbor access. Jobs uses a simulated missing notification and a direct audit rescan. It does not run an export relay. The local keeper is a synthetic read-only evidence custodian with an independently supplied public key and a scoped grant. Its signed quiet-window contract is a negative-control fixture. It neither establishes the identity of a hosted reader nor changes the deployed signature protocol.

## W-005-D · Protected evidence still required

1. Confirm [#195](https://github.com/aRustyDev/MaPi/issues/195), [#205](https://github.com/aRustyDev/MaPi/issues/205) and [the W-005 matrix](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/.agents/plans/talos/phase/0005-hosted-admission/SPEC.md) for the actual build. With Oathkeeper off, require 2 allows, 12 ordinary denials, 8 fresh and 2 held denials, four correlated dependency faults and zero rejected starts, mutations and audit effects. Reconcile both Admin lanes, OAuth isolation and exactly one approved deduplicated Ping receipt separately. Permit only the documented bad-client rate accounting.
2. Use the [protected successor procedure](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/src/workers/machine-held-app/LOAD.md) with private 0700 directories and 0600 regular files. Authenticate the canonical completed [#198](https://github.com/aRustyDev/MaPi/issues/198), every comment page, unique original OWNER commitment and selected numeric successor OWNER comment. Hash exact historical, successor and provenance bytes including newlines. Require the exact successor line and both digest links. Recheck raw files and authority at postflight. A closed issue, earlier commitment or local signature is insufficient. Any new public commitment needs separate permission.
3. Independently verify source, build, configuration, policy, both ordered projects and their active owners, all seven role allocations, ETags, bindings, namespaces and protected scope. Bracket provisioning through verified retirement with full pre/post inventory and seven inclusive deployment history checks. Require a separate scoped reader and denied out-of-scope reads. Preserve independent signed or equivalently authenticated anchors, both boot histories, route and generation, schema, exact alarms and all ordered owner audit pages. Reconcile issue, rotate and revoke with tracing disabled. Explain each intended write and retire the two isolated probes. Block on gaps, duplicate entries, owner restart or drift. The offline keeper's quiet interval excludes these intentional writes.

## W-006 · Authorization preflight on hold

The [W-006 specification](https://github.com/aRustyDev/MaPi/blob/020ce91a2bd862d516f3bc5ec86d539d8efd871c/.agents/plans/talos/phase/0006-capacity-and-redaction/SPEC.md) and [#199](https://github.com/aRustyDev/MaPi/issues/199) require a separately authorized private workload and telemetry window. Record operator, independent observer, region, UTC start and cutoff, cost ceiling, stop authority, recovery custodian, immutable fixture revision, approved evidence destinations and limits. Verify all relay identities and scoped grants before enabling any traffic. The successor uses localhost app/evidence 8788, Talos 8795, Keto 8796 and hold 8794. No relay was started for this assessment.

| Population | A | B | Total |
| --- | ---: | ---: | ---: |
| Scheduled keys | 7,000 | 3,000 | 10,000 |
| Slots per second | 70 | 30 | 100 |
| Slots over 1,800 seconds | 126,000 | 54,000 | 180,000 |
| Uses per scheduled key | 18 | 18 | 18 |
| Additional held probes | 1 | 1 | 2 |

- Use 10 ms slots, 128 in flight and the runner's 10 s request timeout. Retain aggregate and indexed slot files, exclusive synced recovery journal and separate probe receipts. Require exactly one attempt or classified miss per index, one outcome per attempt through drain, no false allows, unauthorized effects, errors or missed slots. Check 200 and the exact ready response. Never count an erroneous completed call as a success. A virtual-clock scheduler pass proves indexing only.
- At about 450 seconds, hold each separate probe at the final fence. Establish overlapping ordinary traffic, revoke acknowledgment, fresh 401 while held, stale 401 on release and coordinator completion. Verify independent effects, postflight and per-owner readback. Preserve the raw strict failure on reconstruction. Review separate evidence before applying ADR 0018.
- Require 100 successful verifications/s, warm regional p95 ≤150 ms and ≥25% memory headroom. Report p99, cold startup, CPU, isolate memory versus reactor buffers, SQL calls and rows, storage, deployment bytes, the proposed 55 MiB uncompressed target and cost. Query logs, traces and metrics by version and window. Verify canary redaction, owner audit with tracing off, healthy heartbeat during readiness loss, TEL-1/TEL-2 delivery, clearing, retention and sampling approval.
- Stop on an unsafe decision, failed probe, lost evidence, drift, cutoff or budget breach. Drain, preserve the partial schedule, reconcile uncertain issue and hold records with the exact profile, retire keys and probes, remove both grants and verify journal, relays and custody independently. No smaller cohort or hosted release is approved here.
