# W-006-C · Collect redaction, audit and runtime evidence

W-006 / W-006-C · MVP · [#199](https://github.com/aRustyDev/MaPi/issues/199)

**Execution scope** Offline preparation, then gated read-only capture and separately approved audit if needed

**Evidence at the planning snapshot** The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

**Dispatch** READY IN PARALLEL · offline observer preparation only. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Prepare the observer offline. Capture alongside the authorized W-006-B run and analyze its recorded UTC interval afterward. Reuse exact tracing-disabled audit evidence or complete a separate pre-load audit.

[Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [talos-hosted-analytics.mjs](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/scripts/talos-hosted-analytics.mjs) · [talos-telemetry-sampler.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/scripts/talos-telemetry-sampler.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/talos/staging-keys/README.md) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goals

- Capture the exact window’s CPU, memory, cold starts, deployment size, SQL calls/rows, runtime errors and cost drivers. Verify redacted telemetry and durable audit with tracing disabled.

## Non-goals

- Publishing raw traces or protected identifiers
- Estimating single-object memory by dividing an isolate percentile

## Prerequisites

- For live capture, accepted predecessor handoffs [W-006-A](../../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-005-D](../../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md).
- Offline parser and sampling review can start alongside W-006-A using existing sanitized samples. Live capture requires W-005-D, the W-006-A charter and approved window. Reuse the timing build’s tracing-disabled audit only after its pin, counts and cleanup match.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Offline, test collectors on synthetic inputs. Assign sources for client/hosted latency, restore slowdown, CPU, memory, SQLite rows and cost. Check if the qualified versions include the default-off reactor events. Label unsupported counts and capture gaps.
2. Before load, verify the existing same-pin audit and retirement, or use a separately approved audit slot. Enable new Worker diagnostic flags only on a separately qualified candidate.
3. During the approved window, collect version-matched tails and run the credential scan. After drain, use the actual UTC interval for versioned invocation metrics and namespace/time samples. Record units, coverage, missing groups and the strict run outcome.

## Acceptance criteria

- [ ] Pinned measurements reconcile to the load window with scope, units and known sampling limits. Raw telemetry and identifiers stay in the protected evidence.
- [ ] Durable scoped lifecycle evidence remains observable with tracing disabled, and no sampled credentials are disclosed.
- [ ] Attribute invocation rows to exact Worker/owning-Worker versions. Scope periodic memory, storage and billing by namespace and UTC window. Record missing or mismatched groups and capture coverage. Scan bounded tails with real disposable and invalid canaries. Verify durable issue/rotate/revoke readback with tracing off on Talos and its control.

## Failure criteria

- Redaction failure, missing durable lifecycle readback, uncertain measurement scope or unreconciled audit keys prevents stage acceptance.

## Example

Cloudflare reports memory per isolate, possibly shared by several objects. Compare that scope with local per-reactor linear memory explicitly.

## Reproduction entry points

Offline, from the reviewed checkout, run the synthetic parser tests.

```sh
node --test scripts/talos-telemetry-sampler.test.mjs scripts/talos-reactor-observations.test.mjs
```

Both commands below belong to the gated live portion. Run the audit command only if exact audit evidence is missing, under its approved pre-load window. Use the actual W-006-B start and end for analytics. Offline preparation can exercise the collector and parser tests with synthetic inputs.

```sh
node src/workers/machine-held-app/run-machine-audit.mjs --private-held-audit
node scripts/talos-hosted-analytics.mjs "$PINNED_INVENTORY" "$LOAD_STARTED_AT" "$LOAD_ENDED_AT" "$PRIVATE_METRICS_OUTPUT"
```

## Outputs and stop point

Deliver the offline observer plan first. After the authorized window, deliver the sanitized metrics and audit return with a protected capture index.

Stop offline work at the capture plan. If audit is missing, use a separately approved pre-load slot and retire the keys. Observe alongside W-006-B without shared fixture writes. Finalize only after receiving its actual window, continuity, strict outcome and cleanup, including failed outcomes.

Send the outcome, including FAIL or HOLD, to [W-006-D](../../../phase/0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md).

## Copyable agent prompt

```text
Run stage W-006-C for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Collect redaction, audit and runtime evidence. Lane: Offline preparation, then gated read-only capture and separately approved audit if needed.
Workstream: W-006 / GitHub #199. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: READY IN PARALLEL · offline observer preparation only.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Prepare the observer offline. Capture alongside the authorized W-006-B run and analyze its recorded UTC interval afterward. Reuse exact tracing-disabled audit evidence or complete a separate pre-load audit.

Goals:
- Capture the exact window’s CPU, memory, cold starts, deployment size, SQL calls/rows, runtime errors and cost drivers. Verify redacted telemetry and durable audit with tracing disabled.

Out of scope:
- Publishing raw traces or protected identifiers
- Estimating single-object memory by dividing an isolate percentile

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- For live capture, load accepted predecessor handoffs: W-006-A, W-005-D.
- Offline parser and sampling review can start alongside W-006-A using existing sanitized samples. Live capture requires W-005-D, the W-006-A charter and approved window. Reuse the timing build’s tracing-disabled audit only after its pin, counts and cleanup match.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Offline, test collectors on synthetic inputs. Assign sources for client/hosted latency, restore slowdown, CPU, memory, SQLite rows and cost. Check if the qualified versions include the default-off reactor events. Label unsupported counts and capture gaps.
2. Before load, verify the existing same-pin audit and retirement, or use a separately approved audit slot. Enable new Worker diagnostic flags only on a separately qualified candidate.
3. During the approved window, collect version-matched tails and run the credential scan. After drain, use the actual UTC interval for versioned invocation metrics and namespace/time samples. Record units, coverage, missing groups and the strict run outcome.

Acceptance:
- Pinned measurements reconcile to the load window with scope, units and known sampling limits. Raw telemetry and identifiers stay in the protected evidence.
- Durable scoped lifecycle evidence remains observable with tracing disabled, and no sampled credentials are disclosed.
- Attribute invocation rows to exact Worker/owning-Worker versions. Scope periodic memory, storage and billing by namespace and UTC window. Record missing or mismatched groups and capture coverage. Scan bounded tails with real disposable and invalid canaries. Verify durable issue/rotate/revoke readback with tracing off on Talos and its control.

Failure conditions:
- Redaction failure, missing durable lifecycle readback, uncertain measurement scope or unreconciled audit keys prevents stage acceptance.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Offline observer plan first, then the sanitized metrics and audit return with protected capture index after the authorized window.
Stop point: Stop offline work at the capture plan. If audit is missing, use a separately approved pre-load slot and retire the keys. Observe alongside W-006-B without shared fixture writes. Finalize only after receiving its actual window, continuity, strict outcome and cleanup, including failed outcomes.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
