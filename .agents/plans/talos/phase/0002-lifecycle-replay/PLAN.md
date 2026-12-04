# W-002 workstream plan · Lifecycle and trusted Admin replay

**Milestone** Prototype · [#195](https://github.com/aRustyDev/MaPi/issues/195)

## Goal

A single project-scoped lifecycle writer with durable sanitized receipts and proven ambiguous-response recovery.

## Context and entry

Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

External prerequisites [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-002-A · Prove transactional lifecycle and replay](prompts/goal-a-prove-lifecycle-atomicity.md) | [W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Local synthetic | Local lifecycle and race matrix with redacted receipt evidence. |
| [W-002-B · Review the dedicated Admin grant and route](prompts/goal-b-review-admin-authorization.md) | [W-002-A](../../phase/0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md) | Local and read-only review | Scoped authority map, grant matrix and reviewed hosted replay prerequisites. |
| [W-002-C · Verify hosted trusted Admin response loss](prompts/goal-c-hosted-admin-replay.md) | [W-002-B](../../phase/0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md) | Private synthetic staging | Hosted replay record, private cleanup journal and sanitized disposition. |

## Non-goals

- Hosted administration and public qualification
- Primary-loss recovery and automatic reissue of secrets
- Designing a new Admin product or sharing a global operator credential
- Keto ownership changes beyond the scoped integration
- Public deployment, ad hoc grant creation on another environment and primary-loss recovery

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Lifecycle race matrix, dedicated grant review and hosted Admin replay evidence.

**Downstream** [W-004-A](../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md), [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)
