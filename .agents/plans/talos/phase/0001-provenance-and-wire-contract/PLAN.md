# W-001 workstream plan · Provenance and wire contract

**Milestone** PoC · [#194](https://github.com/aRustyDev/MaPi/issues/194)

## Goal

One reviewable source and build manifest and a native-to-Worker contract comparison for the issued-key profile.

## Context and entry

Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot.

External prerequisites None. Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-001-A · Pin edition and build inputs](prompts/goal-a-pin-edition-and-build.md) | None | Local evidence | Pin manifest, edition disposition and exact oracle recipe. |
| [W-001-B · Compare native and Worker contracts](prompts/goal-b-compare-native-and-wasm.md) | [W-001-A](../../phase/0001-provenance-and-wire-contract/prompts/goal-a-pin-edition-and-build.md) | Local synthetic | Contract matrix, build hashes and verification report. |

## Non-goals

- Commercial PostgreSQL purchase or rollout
- Hosted activation and a broader API compatibility promise
- Imported keys, general metadata edits, public JWKS and full Talos parity
- Production credentials and live traffic

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Pinned source and artifacts, native oracle, route and response matrix, edition disposition.

**Downstream** [W-002-A](../../phase/0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md), [W-003-A](../../phase/0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
