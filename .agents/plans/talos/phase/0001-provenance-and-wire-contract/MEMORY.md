# W-001 stage memory

**Starting evidence** Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot.

These entries define what to retain after an actual stage turn. Accept a handoff only after checking its revision and evidence. Keep protected details in the authorized evidence store.

| Stage | Inputs to remember | Required retained evidence | Evidence boundary |
| --- | --- | --- | --- |
| [W-001-A](prompts/goal-a-pin-edition-and-build.md) | None | Pin manifest, edition disposition and exact oracle recipe. | Local evidence |
| [W-001-B](prompts/goal-b-compare-native-and-wasm.md) | [W-001-A](../../phase/0001-provenance-and-wire-contract/prompts/goal-a-pin-edition-and-build.md) | Contract matrix, build hashes and verification report. | Local synthetic |

For each execution add date, reviewed revision, artifact reference, PASS/FAIL/HOLD, exact scope, cleanup state, dependent gates and decision owner. Link to sanitized evidence and record a protected locator by role only.

[Workstream plan](PLAN.md)
