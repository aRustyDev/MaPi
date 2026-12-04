# W-005 stage memory

**Starting evidence** The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-005-A](prompts/goal-a-verify-machine-admission-boundary.md) | [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md) | Local matrix with independent observation points and reviewed #205 evidence. | Local synthetic |
| [W-005-B](prompts/goal-b-freeze-private-deployment.md) | [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Private provenance, pre-run inventory and exact replay readiness record. | Read-only inventory and separately approved deployment |
| [W-005-C](prompts/goal-c-run-integrated-hosted-matrix.md) | [W-005-B](../../phase/0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md) | Private case/effect matrix, reconciled journals and before/after exact inventory. | Private synthetic staging |
| [W-005-D](prompts/goal-d-authorize-owner-commitment.md) | [W-005-C](../../phase/0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md) | Private qualified handoff plus the canonical approved public commitment location. | Read-only commitment review, publication only with explicit approval |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
