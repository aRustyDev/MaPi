# W-003 stage memory

**Starting evidence** Combined prototype evidence exists. #196 remained open in the issue snapshot.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-003-A](prompts/goal-a-verify-list-detail-projection.md) | [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Fixture inputs and redacted list/detail matrix. | Local synthetic |
| [W-003-B](prompts/goal-b-verify-filter-and-cursor.md) | [W-003-A](../../phase/0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md) | Pagination matrix, negative case results and W-003 report. | Local synthetic |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
