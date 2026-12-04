# W-005 product requirements · Integrated admission and exact deployment proof

## Problem and outcome

Exact two-project hosted admission evidence and an authenticated handoff for the #199 driver.

Current evidence posture. The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Prove exact route, pre-dispatch authorization, credential boundaries and fail-closed behavior in an isolated real composition.
- Collect source/artifact/config provenance and a pinned live inventory for the exact held deployment.
- Prove integrated admission and durable effects on the exact two-project profile before any benchmark.
- Prepare and, with explicit permission, authenticate the public digest commitment for the exact qualification.

## Non-goals

- A public Talos entrypoint, Oathkeeper enablement and broad mutation endpoints
- Changing ownership of protected project/tenant context or Keto policy
- Blind redeploys and public preview activation
- Sharing private identities or snapshots in an issue or PR
- A #199 load schedule and publication of raw qualification artifacts
- Extending the approved webhook to other providers or effects
- Publication of raw qualification, project/account identifiers, Worker version IDs, protected URLs or credentials
- Changing the verifier admission contract

## Evidence for acceptance

- W-005-A supplies local matrix with independent observation points and reviewed #205 evidence.
- W-005-B supplies private provenance, pre-run inventory and exact replay readiness record.
- W-005-C supplies private case/effect matrix, reconciled journals and before/after exact inventory.
- W-005-D supplies private qualified handoff plus the canonical approved public commitment location.

## Dependencies

[W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
