# Talos W-006 local preflight and commitment review

**Disposition · December 8, 2026.** The prior W-005-D check authenticated the held successor's protected bytes and archived deployment pin. The independent readback confirmed GitHub metadata and OWNER commitment line formats. The current candidate and its serving inventory still need qualification. W-006-A local rehearsal and offline W-006-C checks passed. Hosted W-006-B and live W-006-C remain held for the exact deployment check, run-window approval and operational preflight. W-006-D has no candidate-specific hosted run to decide. [W-005-D contract](../../../.agents/plans/talos/phase/0005-hosted-admission/spec.md#w-005-d--authorize-and-verify-the-owner-commitment) · [W-006 plan](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/plan.md)

## W-005-D commitment

- GitHub returned canonical #198 closed as completed, with a unique original OWNER line. The pinned repository verifier authenticated the selected OWNER successor line over the whole qualification file and checked its raw historical qualification and load-provenance bindings. The latest published successor line found in #198 matched the protected selector for comment `7452152431`. The archived independent inventory independently matched its recorded digest and the qualification across seven Worker allocations, seven SQLite namespaces and two ordered synthetic projects. That inventory was captured at **2026-12-06 05:14:26 UTC**. [Canonical #198](https://github.com/aRustyDev/MaPi/issues/198) · [Selected OWNER commitment](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7452152431) · [Pinned verifier](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/machine-held-app/load-qualification.mjs)
- The earlier prepared-Keto/timing successor's protected bytes also matched its selected OWNER comment, `7427344216`. Its Worker allocations differ from the newer successor. Both commitments cover the recorded held-application profiles. A deployment with the proposed split Talos graph needs its own frozen inventory, applicable W-005 cases and exact commitment. [Historical OWNER commitment](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7427344216) · [Timing-build record](https://github.com/aRustyDev/MaPi/pull/552) · [Composition stages](../../../.agents/plans/talos/delivery/index.md)
- A fresh active pin needs the approved scoped Cloudflare inventory credential and serving deployment readback. This run had no such credential in its environment. The archived inventory establishes the deployment at its capture time. The tracing-disabled audit documented for an earlier profile also needs exact-match verification before reuse. GitHub #199 was open when checked. [Inventory and evidence permissions](../../../.agents/plans/talos/AUTH.md) · [Capacity issue #199](https://github.com/aRustyDev/MaPi/issues/199)

## Local checks

MaPi working tree based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. Ran Node 26.14.0 on the local host. The runner, verifier and collector checks used files from `f382595459cedc4b289d1512dd964b4c812aaeb4` in a disposable directory. Suites used synthetic inputs, local doubles and temporary outputs. GitHub issue and comment reads were used only for the commitment check. No relays, hosted Worker requests, Cloudflare mutations, hosted capture or public writes occurred.

| Lane | Result | Evidence exercised |
| --- | --- | --- |
| W-006-A load and preflight | 59 passed | Deployment collection, pin and continuity, qualification verifier, scheduler, load fixture and reconciliation suites. Covered strict gate failures, timing and capacity misses, attempt and completion accounting, held-probe result checks, postflight and torn-journal recovery. |
| Offline W-006-C telemetry | 12 passed | Sampler, reactor attribution and hosted analytics parser suites on synthetic input. Covered bounded redaction output, exact script and version attribution, time ranges and unresolved or incomplete observations. No live tail or analytics collector was invoked. |
| Local ADR cohort and monitor | 11 passed | Virtual 180,000-slot accounting and project concentration. Separate missing-producer heartbeat and archive outage cases with fresh-probe clearing. Rates, timings and memory from the fixture are simulated. |

[Load rehearsal](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) · [Observer preparation](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) · [Local cohort and monitor](adr-contract-experiments.md#adr-0013-local-evidence)

<a id="launch-prerequisites"></a>
## Hosted handoff and launch prerequisites

| Item | Required for W-006-B and live W-006-C |
| --- | --- |
| Exact serving deployment | Qualification owner confirms which held successor or proposed split candidate is in scope. Recheck actual script versions, namespaces, bindings, privacy and ordered projects using approved read-only inventory. Match the selected OWNER record and raw qualification. Return to affected W-005 stages on drift. |
| Approval and roles | Record the approved UTC load and observation window, region, exact pinned runner and collector, single fixture writer, separate read-only observer and protected destinations. Confirm Stage telemetry access and retention approval and the run-owned relay scope. These remain open. |
| Audit and fixture state | Verify exact-candidate committed issue, rotate and revoke observations with tracing disabled, including key and grant retirement. Reconcile outstanding journals before reuse. If there is no matching audit, obtain separate approval for an audit slot. |
| Schedule and probes | Approved workload is 10,000 synthetic keys, 7,000 and 3,000 by project, routed 70/30 at 100 arrivals/s for 30 minutes. Account for all 180,000 slots, including late and capacity misses, and attempts through drain. Attribute held revocation probes separately in both projects and require zero false allows and rejected effects. |
| Observation and disposition | Send B's actual UTC bounds, exact continuity record, strict outcome and teardown to C. Match invocations to serving versions and periodic memory, SQL and billing to namespace and time. Record cold and warm latency, CPU, errors, cost and coverage. W-006-D reviews results against achieved 100/s, warm regional p95 ≤150 ms, ≥25% memory headroom and the proposed 55 MiB uncompressed bundle target. A reduced cohort requires separate measurements and named acceptance. W-007 remains behind accepted W-006-D. |

[Authorized workload](https://github.com/aRustyDev/MaPi/issues/145#issuecomment-7402681393) · [Pinned load runbook](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/machine-held-app/LOAD.md) · [W-006-D decision](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/spec.md#w-006-d--decide-the-capacity-and-mvp-gate)

<a id="december-8-ready-now-rerun"></a>
## December 8 ready-now rerun

### W-005-D · Read-only commitment review

The authenticated GitHub API read canonical #198 as closed/completed and #199 as open. The paginated #198 scan found one exact-format legacy OWNER line and four exact-format successor OWNER lines. Both historically reviewed comments, `7427344216` and `7452152431`, still contain one matching-format successor line each. Prior protected evidence records an archived pin for `7452152431` at **2026-12-06 05:14:26 UTC**. The current checkout lacked the documented protected qualification, provenance and successor selector files and the scoped Cloudflare inventory credential. A qualification owner still needs to select the candidate, authenticate its exact protected bytes against its OWNER commitment and verify a fresh authoritative serving pin. If the selected candidate requires a new commitment, record a separate approval before publication. The historical held-application readbacks apply to their recorded graphs. [#198](https://github.com/aRustyDev/MaPi/issues/198) · [Earlier successor](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7427344216) · [Archived successor](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7452152431) · [#199](https://github.com/aRustyDev/MaPi/issues/199) · [Evidence permissions](../../../.agents/plans/talos/AUTH.md)

### W-006-A · Local load preparation

**62 tests passed** on Node `v26.14.0`, using files extracted from `f382595459cedc4b289d1512dd964b4c812aaeb4` into a disposable directory. The suites covered deployment collection, pins and continuity, scheduler slot accounting and misses, strict failure and postflight, held probes, hold journals and interrupted-run reconciliation. The qualification tests exercised OWNER format and exact-byte checks against synthetic records. [Pinned source](https://github.com/aRustyDev/MaPi/tree/f382595459cedc4b289d1512dd964b4c812aaeb4)

```sh
node --test scripts/talos-deployment-collector.test.mjs scripts/talos-deployment-pin.test.mjs \
  scripts/talos-deployment-continuity.test.mjs scripts/talos-load-runner.test.mjs \
  src/workers/machine-held-app/load-fixture.test.mjs src/workers/machine-held-app/load-hold-journal.test.mjs \
  src/workers/machine-held-app/reconcile-load.test.mjs
```

<a id="draft-run-manifest"></a>
#### Draft run manifest

| Field | Draft value or evidence required before launch |
| --- | --- |
| Candidate and tools | Record the selected profile, repository commit, artifact digests, pinned runner and collector, exact serving versions, namespaces, binding graph, private exposure and two ordered synthetic project references. Match the protected qualification and provenance to the selected OWNER comment. Recheck the current pin before provisioning and after drain and use an approved change freeze or trusted deployment audit with serving-version telemetry for continuity. The reference tooling tested here is pinned above. Confirm applicability if the candidate uses a different graph. |
| Scheduled load | 10,000 synthetic keys, split 7,000 and 3,000 across the two ordered projects. Offer 100 arrivals/s for 1,800 seconds, with a 70/30 request mix and 180,000 scheduled slots (126,000 and 54,000). Reconcile attempts and misses to planned slots and successes and errors to attempts, including drain. |
| Runner bounds | Reference defaults are concurrency 128, request timeout 10 seconds, qualification timeout 10 seconds and lifecycle timeout 900 seconds. Confirm the effective values and any override in the reviewed launch manifest. Review slot evidence overhead before using it. |
| Probes and closeout | The pinned successor profile uses two extra disposable keys outside the scheduled load, one per project. Around one quarter into the offer window, record hold, revoke acknowledgment, first fresh `401` and released stale `401` separately. Keep exclusive protected journal and evidence files. Preserve failures and partial schedules, perform authenticated postflight, then verify key and grant retirement and resolve any remaining holds before reuse. |
| Acceptance | Achieved 100/s, warm regional p95 ≤150 ms, ≥25% memory headroom, zero false allows and zero denied effects. Record p99, cold starts, CPU, SQL/storage, cost and the proposed 55 MiB uncompressed bundle target. Missing hard-fence evidence keeps qualification held. A smaller pilot needs its own measured envelope and approval. |
| Hosted fields pending | Record approved Stage region, allowed relay scope and endpoints in the protected manifest, expected UTC load and observation windows, writer, independent observer, archive custodian, named on-call routes, access and retention approvals, and a matching tracing-disabled audit or separately approved audit slot. Record actual UTC load and operation boundaries during the run. |

[Load preparation spec](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/spec.md) · [Pinned runner defaults](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/scripts/talos-load-runner.mjs) · [Pinned load and recovery runbook](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/machine-held-app/LOAD.md)

### W-006-C · Offline observer preparation

**12 telemetry tests passed** on the same pinned source. They covered bounded redaction summaries, exact version and UTC attribution, reactor startup pairing and reporting of missing or mismatched coverage. **24 local ADR fixture tests passed** on the MaPi working tree based on `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. They covered signed RPC proof and receipt profiles, modeled slot and cohort behavior, and TEL-1/TEL-2 detection and clearing. The rerun used synthetic inputs and local doubles for these checks. [Local ADR fixtures](adr-contract-experiments.md) · [W-006-C observer prompt](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md)

```sh
node --test scripts/talos-telemetry-sampler.test.mjs scripts/talos-reactor-observations.test.mjs \
  scripts/talos-hosted-analytics.test.mjs
node --test src/experiments/talos-adr-contracts/rpc-proof.test.mjs \
  src/experiments/talos-adr-contracts/runtime-cohort.test.mjs \
  src/experiments/talos-adr-contracts/telemetry-monitor.test.mjs
```

<a id="offline-observer-plan"></a>
#### Offline observer plan

| Evidence | Source and scope | Coverage check |
| --- | --- | --- |
| Throughput, client latency and effects | W-006-B schedule and request timing, separate held-probe observations and independent Owner/Registry readback. Use actual UTC load start/end for metrics. Retain the broader UTC operation interval from before provisioning through verified cleanup for continuity. | Reconcile per-project slot and effect counts, label late and capacity misses and timeouts, report warm regional p95 and p99, and retain the strict outcome and partial-run status. Keep client round-trip and hosted durations separately labeled. |
| Runtime and cold starts | Pinned hosted analytics for invocation counts, duration and CPU. Match exact Worker script/version and DO namespace/owning Worker version. Pair eligible startup markers from the reactor observer if approved and present. | Record dropped or unmatched groups, the denominator and sampling limits. Report positive startup-CPU minute buckets as activity. Report a cold-start or reactor initialization count only where an independent source counts those events. |
| Memory, SQLite and cost | Periodic hosted memory, stored bytes, SQLite usage and billing observations by namespace and UTC window with continuity and region attached. Retain the pinned bundle's uncompressed size separately. | Record units, windows and covered roles, and report memory headroom with its denominator. Keep isolate memory and local reactor linear memory as distinct measurements. Identify missing accounting groups and label cost assumptions and billing lag. |
| Redaction, heartbeat and archive | Bounded version- and time-scoped logs, traces and Issues scans. Use approved disposable and invalid canaries. Check producer heartbeats, TEL-1/TEL-2 paging and clearing, and archive delivery and readback. | Record expected and observed roles, sampled and missing groups, results of synthetic probes and archive lag. Keep raw capture and identifiers in the protected evidence location. Retain sanitized results only under the approved policy. |
| Trace-independent lifecycle audit | Durable issue, rotation and revoke readback from Talos and the independent control with tracing disabled. Reuse only evidence matching the candidate pin and fixture scope, with retirement proof. | Request a separate approved audit slot if the evidence cannot be reused. Record lifecycle outcomes and reconciled cleanup. |

The observer hands W-006-D the sanitized metrics and audit findings, protected raw-capture index, actual UTC bounds, attribution and coverage gaps, continuity record, strict run result and cleanup evidence. W-006-D remains held until those hosted artifacts exist for the selected candidate. [Observer spec](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/spec.md#w-006-c--collect-redaction-audit-and-runtime-evidence) · [Telemetry gate evidence](adr-0014-0017-evidence/index.md#gate-0017-observation)
