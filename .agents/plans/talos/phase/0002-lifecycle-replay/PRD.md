# W-002 product requirements · Lifecycle and trusted Admin replay

## Problem and outcome

A single project-scoped lifecycle writer with durable sanitized receipts and proven ambiguous-response recovery.

Current evidence posture. Local lifecycle evidence exists and #195 closed completed after the trusted hosted Admin replay.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Qualify issue idempotency, single-winner rotation, terminal revoke and restart on disposable storage.
- Bind authenticated Admin identity, project ownership and the specific issue, rotate, revoke and receipt-recovery actions.
- Verify response loss for issue, rotation and revoke with the exact hosted owners and verify retirement.

## Non-goals

- Hosted administration and public qualification
- Primary-loss recovery and automatic reissue of secrets
- Designing a new Admin product or sharing a global operator credential
- Keto ownership changes beyond the scoped integration
- Public deployment, ad hoc grant creation on another environment and primary-loss recovery

## Evidence for acceptance

- W-002-A supplies local lifecycle and race matrix with redacted receipt evidence.
- W-002-B supplies scoped authority map, grant matrix and reviewed hosted replay prerequisites.
- W-002-C supplies hosted replay record, private cleanup journal and sanitized disposition.

## Dependencies

[W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
