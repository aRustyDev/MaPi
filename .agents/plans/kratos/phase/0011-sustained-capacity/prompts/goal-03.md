# 0011.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0011 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0011-sustained-capacity/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0006,0008,0010. Read Goal 02 evidence, current issue state and the stop point. A redacted reproducible healthy-window report and exact manifest for the separate fault/characterization readout.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Failed or missed arrivals, exceededMemory, unsupported metric presented as fact, unverified zero errors, lost version attribution, partial browser runs or incomplete cleanup means no passing #227.

Acceptance criteria
- On the same pin the complete workload, browser overlap, per-Worker ≤55 MiB, platform startup ≤750 ms, warm sign-in p95 ≤3.5 s, unchanged Argon2 and zero CPU/memory/overload errors all pass.
- Every scheduled call is accounted for and all expected outcomes succeed. Report read p95, CPU, memory, verifier pending peak, pool/SQL/fence timings and DB failures with method and coverage.
- Over 1,800 seconds account for 36,000 hot reads, 3,600 hot password attempts and 1,800 neighbor reads. Reconcile scheduled = completed + failed + missed per operation with expected successes. Record all 80 browser journeys by lane and mode, warm p95 and sample counts, and actual per-journey management overlap in the mixed mode.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
