# W-008 stage memory

**Starting evidence** Open. Depends on accepted recovery and the wider MaPi release gates.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-008-A](prompts/goal-a-rehearse-cutover-and-rollback.md) | [W-007-B](../../phase/0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md) | Rehearsal timeline, protected authority/rollback evidence and unresolved gap list. | Isolated release rehearsal |
| [W-008-B](prompts/goal-b-record-release-go-or-hold.md) | [W-008-A](../../phase/0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md) | Release go/hold memo, redacted approval record and MaPi handoff. | Decision and explicitly authorized publication |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
