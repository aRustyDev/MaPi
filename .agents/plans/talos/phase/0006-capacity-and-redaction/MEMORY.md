# W-006 stage memory

**Starting evidence** The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-006-A](prompts/goal-a-prepare-capacity-evidence.md) | [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Reviewed run manifest, preflight and observation checklist. | Local and read-only preparation |
| [W-006-B](prompts/goal-b-run-exact-full-profile.md) | [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md), [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) | Protected schedule and protocol results, journals, continuity record and held-revocation evidence. | Private synthetic staging |
| [W-006-C](prompts/goal-c-collect-redaction-and-runtime.md) | Offline now. Live capture after [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Finalize after W-006-B returns its window and cleanup | Sanitized metrics/audit dataset and protected raw capture index. | Offline preparation, gated capture and pre-load audit if needed |
| [W-006-D](prompts/goal-d-decide-mvp-capacity-gate.md) | [W-006-B](../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) | Decision memo, report links, and explicit release bounds or remediation list. | Evidence review and scoped owner disposition |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
