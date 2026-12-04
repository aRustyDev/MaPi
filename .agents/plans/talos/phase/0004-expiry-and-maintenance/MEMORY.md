# W-004 stage memory

**Starting evidence** Combined local prototype evidence exists. #197 remained open in the issue snapshot.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-004-A](prompts/goal-a-verify-synchronous-expiry.md) | [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md) | Clock and terminal-state matrix with synthetic timestamps. | Local synthetic |
| [W-004-B](prompts/goal-b-delay-flush-across-restart.md) | [W-004-A](../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md) | Restart and delayed-work evidence with documented limits and W-004 disposition. | Local synthetic |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
