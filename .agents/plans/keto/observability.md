# Keto · Worker observability

[Roadmap](delivery/implementation-roadmap.md) · [Work and dependencies](delivery/worker-specs.md) · [Signals and flows](docs/telemetry.md) · [Operating boundaries](delivery-roadmap/issue-tasks.md) · [Decisions](adrs/README.md) · [Worker scope](ROADMAP.md)

<a id="dec-obs-v1"></a>
## Decision and scope

Keep proposed diagnostic retention decisions open. Recheck the effective configuration for every script, including the private Admin path. Earlier narrow tails cannot attest to native traces. Preserve owner audit when diagnostic collection stops. Compare immediate post-revoke behavior with a neighboring graph.

OBS-v1 governs development acceptance. Existing authorization, audit, telemetry custody, rollback and release decisions still apply. Each matrix cell is a task for the owner of the linked work. Assign any open owner before dispatch. It inherits the operation test below, its source task dependencies, the stage checks and the cleanup rules. No cell records a completed test.

<a id="task-observe"></a>
## Worker and stage tasks

Read across a row for the dependent work. After the named operation works, run its check before refinement and attach the result to the stage exit. The linked work identifies the scope to exercise, including when the source task also owns the exit. The observation precedes sign-off and never waits on that sign-off.

**L** local Worker eligible for a local proof. **H** hosted Worker proof required. **E** embedded in the serving host, with a distinct operation and host evidence. **F** synthetic or oracle fixture only. **X** external companion with boundary evidence. **D** deferred, verify absence of the capability and grants. **C** conditional, verify disabled state or apply the full active checks. Use the source task to decide activation. Earlier hosted use always requires hosted proof, including fixtures deployed as Workers. An external or fixture designation never excuses an active serving Worker.

| Role | PoC | Prototype | MVP | Production |
| --- | --- | --- | --- | --- |
| [MaPi Ingress](observability.md#sig-ingress) | <a id="obs-ingress-poc"></a>F · [MaPi Ingress](phase/00-poc/tasks.md) | <a id="obs-ingress-prototype"></a>E · [MaPi Ingress](phase/01-prototype/tasks.md) | <a id="obs-ingress-mvp"></a>E · [MaPi Ingress](phase/02-mvp/tasks.md) | <a id="obs-ingress-production"></a>H · [MaPi Ingress](phase/03-production/tasks.md) |
| [Project Authority](observability.md#sig-authority) | <a id="obs-authority-poc"></a>L · [Project Authority](phase/00-poc/tasks.md) | <a id="obs-authority-prototype"></a>H · [Project Authority](phase/01-prototype/tasks.md) | <a id="obs-authority-mvp"></a>H · [Project Authority](phase/02-mvp/tasks.md) | <a id="obs-authority-production"></a>H · [Project Authority](phase/03-production/tasks.md) |
| [Evaluation in owner or private evaluator](observability.md#sig-evaluation) | <a id="obs-evaluation-poc"></a>E · [Evaluation](phase/00-poc/tasks.md) | <a id="obs-evaluation-prototype"></a>E · [Evaluation](phase/01-prototype/tasks.md) | <a id="obs-evaluation-mvp"></a>H · [Evaluation](phase/02-mvp/tasks.md) | <a id="obs-evaluation-production"></a>H · [Evaluation](phase/03-production/tasks.md) |
| [Control via fixture or operator](observability.md#sig-control) | <a id="obs-control-poc"></a>F · [Control](phase/00-poc/tasks.md) | <a id="obs-control-prototype"></a>F · [Control](phase/01-prototype/tasks.md) | <a id="obs-control-mvp"></a>X · [Control](phase/02-mvp/tasks.md) | <a id="obs-control-production"></a>H · [Control](phase/03-production/tasks.md) |
| [Owner audit then Audit Delivery](observability.md#sig-audit) | <a id="obs-audit-poc"></a>E · [Audit Delivery](phase/00-poc/tasks.md) | <a id="obs-audit-prototype"></a>E · [Audit Delivery](phase/01-prototype/tasks.md) | <a id="obs-audit-mvp"></a>E · [Audit Delivery](phase/02-mvp/tasks.md) | <a id="obs-audit-production"></a>H · [Audit Delivery](phase/03-production/tasks.md) |

## Operation checks

For each active role, trace the normal path below to its owner-confirmed outcome. Inject the listed fault, remove it and repeat. Compare counters and timings for all three runs and explain every missing hop. For a disabled capability, use its source task to verify the activation prerequisite remains unmet, the route or trigger is closed and an attempted operation has no effect. For a fixture, record only the simulated scope.

| Role | Trace boundary | Fault and recovery check | Additional measurements |
| --- | --- | --- | --- |
| <a id="sig-ingress"></a>MaPi Ingress | trusted scope → binding decision | Supply a foreign project and observe denial before the graph read | foreign denials, decision time |
| <a id="sig-authority"></a>Project Authority | grant mutation → graph commit → audit | Interrupt revoke and verify the first post-commit check denies | post-revoke allows, transaction retries |
| <a id="sig-evaluation"></a>Evaluation in owner or private evaluator | check → rule evaluation → SQL bridge | Cancel a deep lookup and verify another graph remains available | depth, query count, timeout rate |
| <a id="sig-control"></a>Control via fixture or operator | generation check → hold or reopen | Lose the fence and verify readmission only on a verified generation | held graphs, reopen latency |
| <a id="sig-audit"></a>Owner audit then Audit Delivery | owner receipt → audit readback or export | Disable traces and verify one authoritative audit after replay | unsettled records, export lag |

KET-P-18 local ingress remains open. The [binding fixture](../../../docs/src/reports/keto-p18-binding-local.md)
and [deferred-read and settlement controls](../../../docs/src/reports/keto-p18-settlement-local.md)
need independent assessment of the final candidate before any evidence credit.

<a id="gate-observed"></a>
## OBS-v1 · Evidence before refinement

Apply **Working → Observed → Refined → Assured → Secured → Fine-tuned → Extended** to each feature increment, starting with the first functional Worker. Preserve minimum authorization and safe effects from the start. The operation owner can hand off partial work. Hold only the affected slice before refinement until an independent reviewer accepts its evidence. Continue unrelated work, containment, cleanup and repairs. A plan, configuration, CI pass or sampled trace alone earns no runtime credit.

### Acceptance by stage

| Stage | Required work and evidence, cumulative |
| --- | --- |
| PoC | Run a synthetic success, controlled failure and recovery through the real entrypoint or designated fixture. Inspect structured logs, the invocation trace and the role-specific counters or timings. Check redaction on both automatic and application capture. Record the local baseline, query procedure, runtime limits and gaps. |
| Prototype | Reproduce the operation across active boundaries, including retry, denial and duplicate handling where applicable. Verify the expected joins, durable effects and recovery. Require an isolated Cloudflare witness for every serving Worker, including hosts of embedded roles, before exit. Record queries, version, configuration, resource baseline, sampling, cost and missing spans. |
| MVP | Run the approved workload. Verify scoped dashboards, thresholds and alert delivery to the responsible operator, then recovery and clearing. Exercise telemetry loss and readiness pause with heartbeat still visible, restore the dependency and verify admission resumes. Approve retention, access, sampling and spend limits. |
| Production | Agree SLO population, numerator, denominator, window, missing-data treatment and error budget with the owner. Rehearse an incident, sink outage, canary stop and compatible rollback. Verify continuous collection, release comparisons, detection of missing signals, cost controls, retention and disposal. |

**First hosted use takes precedence.** Before the first deployed exercise, configure [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) and [Traces](https://developers.cloudflare.com/workers/observability/traces/) explicitly in the effective environment. During that exercise read both back and query [Workers Metrics](https://developers.cloudflare.com/workers/observability/metrics-and-analytics/) for the same script, version where available, environment and UTC interval. If a stage originally used local fixtures only, add a small authorized synthetic deployment after local correctness and before Prototype exit. Reuse the earliest safe bootstrap prerequisites without pulling forward pilot admission, live integrations or load tests. Missing authority or isolation leaves the hosted gate open.

### What to inspect

- **Logs.** Use allowlisted operation, role, environment, release, bounded outcome and reason, duration and a protected opaque correlation reference. Filter first by release and time, then by operation and outcome. Inspect a success and denial or fault and compare to the owning receipt. Scan automatic invocation records, exception fields, spans and exports with synthetic sentinels. Exclude credentials, raw identities, bearer material, URLs, query strings, bodies, private data and unfiltered errors. Disable unsafe capture before exercising the path.
- **Traces.** Start at ingress or the trigger. Inspect the binding, Durable Object, storage or provider call and terminal outcome. Record enqueue, receive, claim, durable commit, retry and acknowledgment separately where used. Link Queue and Workflow attempts by safe operation reference and attempt number across split traces. Verify both ends of shared paths against their own builds. Preserve ordering and duplicate suppression with independent receipts.
- **Metrics.** Report invocation and logical completion counts separately, errors by class, latency distribution in ms, CPU and memory scope, retries, dependency failures, heartbeat freshness, readiness reason and backlog age in seconds when relevant. Group by bounded role, operation and result, never raw IDs. Compare an idle baseline, injected fault and recovery. Missing data is unknown. Exact counts and product audit require durable records independent of sampled telemetry.
- **Local and Wasm.** Use [Local Explorer](https://developers.cloudflare.com/workers/local-development/local-explorer/) where supported, or capture equivalent local spans, structured events and test counters. Mark local CPU and memory proxies explicitly. For Rust/Wasm isolate module load, initialization, invocation, trap, host call and dependency time. Compare cold and warm requests. Record linear memory separately from whole-isolate evidence and state unavailable measurements. Keep existing runtime qualification gates.

### Access, exceptions and cleanup

1. **Before** the test, identify the candidate, scope, task, owner and independent reviewer. Inventory all bindings, telemetry readers, destinations, retention, sampling, cost ceiling, restoration steps and temporary resources. Prefer pinned OpenTofu/Terraform with scoped self-service CLI or dashboard steps. Use an environment-scoped reader distinct from the deployment identity. Demonstrate permitted lookup and denial outside scope. No dependency on Cloudflare Support or tickets.
2. **During** the test, use full trace sampling only for bounded, approved synthetic traffic where safe. Preserve stricter project restrictions and separately approved production rates. Stop on disclosure, scope drift, exceeded limits or uncertain effects. Quarantine and reconcile outstanding work before retrying. Keep the service safe when the sink is unavailable.
3. **After** the test, restore sampling and permissions, drain or fence remaining work, retire temporary resources, verify deletion or record approved retention with a custodian and deadline. Preserve only redacted evidence and reproducible query instructions. Recheck the baseline and revoked access.
4. **Restricted signals** require a security rationale, owner, independently approved substitute, positive and negative tests, linked result and review trigger. Use caller spans, safe counters or an independent probe when capture is prohibited. Never turn on a forbidden signal to satisfy this gate. Unavailable signals without approved substitutes remain open.
5. **Handoff** the tested commit, config identity, actual environment, window, role, operation, three signal verdicts, success, failure, recovery, correlation and redaction results, stage checks, gaps, cleanup and evidence links. Recheck changed code, bindings, runtime, instrumentation and affected callers or consumers. Carry forward unaffected evidence only with a linked review of impact and matching scope. No previous pass automatically qualifies another consumer or environment.
