# W-006 workstream plan · Hosted capacity, freshness, and redaction

**Milestone** MVP · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goal

An exact-pinned full capacity and failure run with reviewed telemetry, audit and cleanup, or an explicitly approved measured cohort disposition.

## Context and entry

The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

Prerequisites by activity in the table below include [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md), [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

W-006-A and offline W-006-C may start now. A W-005-D hold applies to live capture and load.

Consult the [current dispatch table](../INDEX.md) for work that can start in parallel.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-006-A · Prepare load tools and exact evidence plan](prompts/goal-a-prepare-capacity-evidence.md) | [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Local and read-only preparation | Reviewed run manifest, preflight and observation checklist. |
| [W-006-B · Run full load and held-revocation probes](prompts/goal-b-run-exact-full-profile.md) | [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md), [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) | Private synthetic staging | Protected schedule and protocol results, journals, continuity record and held-revocation evidence. |
| [W-006-C · Collect redaction, audit and runtime evidence](prompts/goal-c-collect-redaction-and-runtime.md) | Offline now. Live capture after [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Finalize after W-006-B returns its window and cleanup | Offline preparation, gated capture and pre-load audit if needed | Sanitized metrics/audit dataset and protected raw capture index. |
| [W-006-D · Decide the capacity and MVP gate](prompts/goal-d-decide-mvp-capacity-gate.md) | [W-006-B](../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) (outcomes, including FAIL or HOLD) | Evidence review and scoped owner disposition | Decision memo, report links, and explicit release bounds or remediation list. |

## Non-goals

- Starting hosted relays or load during preparation
- Changing the success threshold to fit a diagnostic
- Benchmarking an unsigned successor or mixing versions
- Counting an interrupted or small diagnostic as the full gate
- Publishing raw traces or protected identifiers
- Estimating single-object memory by dividing an isolate percentile
- Implicit cohort downgrades or treating merged code as hosted capacity
- Production handoff before the MVP gate passes

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Approved run manifest, protected schedule, fault evidence, telemetry and MVP disposition.

**Downstream** [W-007-A](../../phase/0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)

## Wave 1I · 2026-12-22

[Registry continuity evaluation and preflight](../../../../../docs/src/reports/talos-registry-continuity.md) on `codex/wave1i-talos-continuity` measured `71dab94a560565e89da6911baadf4585515a6c22`. Both owner readbacks and post-drain recovery passed all six local windows. The strict lifetime check passed two and complete traffic passed four. Keep all earlier losses and review obligations. The virtual schedule covered all 180,000 positions. Hold W-006 for W-005-D readback, private authorization and the full profile. No hosted run or release was authorized.
