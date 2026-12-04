# W-002 stage memory

**Starting evidence** Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-002-A](prompts/goal-a-prove-lifecycle-atomicity.md) | [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Local lifecycle and race matrix with redacted receipt evidence. | Local synthetic |
| [W-002-B](prompts/goal-b-review-admin-authorization.md) | [W-002-A](../../phase/0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md) | Scoped authority map, grant matrix and reviewed hosted replay prerequisites. | Local and read-only review |
| [W-002-C](prompts/goal-c-hosted-admin-replay.md) | [W-002-B](../../phase/0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md) | Hosted replay record, private cleanup journal and sanitized disposition. | Private synthetic staging |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
