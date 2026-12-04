# W-003 workstream plan · Project-scoped inventory and cursors

**Milestone** Prototype · [#196](https://github.com/aRustyDev/MaPi/issues/196)

## Goal

A secret-free list/detail contract plus scoped, ordered pagination evidence.

## Context and entry

Combined prototype evidence exists. #196 remained open in the issue snapshot.

External prerequisites [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-003-A · Verify scoped list/detail projections](prompts/goal-a-verify-list-detail-projection.md) | [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Local synthetic | Fixture inputs and redacted list/detail matrix. |
| [W-003-B · Verify ordering, filters and cursor scope](prompts/goal-b-verify-filter-and-cursor.md) | [W-003-A](../../phase/0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md) | Local synthetic | Pagination matrix, negative case results and W-003 report. |

## Non-goals

- Cross-tenant reporting, arbitrary projections and permission to read plaintext key material
- Changing key ordering or promising snapshot enumeration
- Exposing cursor payload in versioned evidence

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Metadata projection matrix and cursor traverse/negative evidence.

**Downstream** [W-004-A](../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md), [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
