# Talos execution roadmap

| Milestone | Workstreams | Exit evidence |
| --- | --- | --- |
| PoC | [W-001](phase/0001-provenance-and-wire-contract/PLAN.md) | Reproducible pin, native oracle and Worker contract |
| Prototype | [W-002](phase/0002-lifecycle-replay/PLAN.md), [W-003](phase/0003-scoped-inventory/PLAN.md), [W-004](phase/0004-expiry-and-maintenance/PLAN.md) | Scoped durable lifecycle and Admin replay, inventory compatibility, expiry and delayed-work behavior |
| MVP | [W-005](phase/0005-hosted-admission/PLAN.md), [W-006](phase/0006-capacity-and-redaction/PLAN.md) | Exact hosted functional acceptance and qualified same-build runtime, load, audit and privacy evidence |
| Production | [W-007](phase/0007-replacement-primary-recovery/PLAN.md), [W-008](phase/0008-handoff-and-release/PLAN.md) | Primary-loss proof, fenced cutover/rollback, and exact Talos go or hold for the combined release |

```mermaid
flowchart LR
  W1["W-001 Pin and parity"] --> W2["W-002 Lifecycle and Admin"]
  W1 --> W3["W-003 Inventory"]
  W2 --> W4["W-004 Expiry and maintenance"]
  W3 --> W4
  W2 --> W5["W-005 Integrated admission"]
  W3 --> W5
  W4 --> W5
  K["#205 Keto oracle evidence"] --> W5
  W5 --> W6["W-006 Hosted full profile"]
  W6 --> W7["W-007 Primary loss"]
  W7 --> W8["W-008 Handoff"]
```

## Current dispatch

W-005-D authenticated the exact OWNER commitment and verified a fresh read-only pin. W-006-A completed local load preparation and W-006-C completed offline observer preparation. Reuse matching local and hosted evidence for earlier stages. [Dispatch for every stage](phase/INDEX.md)

The prepared-Keto/timing candidate has a private admission and tracing-disabled audit pass and its own authenticated OWNER commitment. Live load still requires an approved workload and telemetry window, reviewed probe integration, and a launch-time check of the pin, fixture retirement and observer readiness. [OWNER commitment](https://github.com/aRustyDev/MaPi/issues/198#issuecomment-7427344216) W-006-B owns fixture changes. W-006-C captures the same window, then receives B’s strict outcome and cleanup. W-006-D decides whether the measured profile can advance. [Reviewed evidence](refs/mvp-evidence.md) · [Exact-deployment runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md)

The earlier compact build missed capacity, latency and memory targets. The timing build has no recorded full-load result at this review. Production recovery and release remain behind an accepted MVP capacity disposition. [#199 results](https://github.com/aRustyDev/MaPi/issues/199#issuecomment-7419748551)
