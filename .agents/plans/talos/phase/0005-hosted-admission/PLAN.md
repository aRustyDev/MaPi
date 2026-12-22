# W-005 workstream plan · Integrated admission and exact deployment proof

**Milestone** MVP · [#198](https://github.com/aRustyDev/MaPi/issues/198)

## Goal

Exact two-project hosted admission evidence and an authenticated handoff for the #199 driver.

## Context and entry

The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

External prerequisites [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md). Verify the exact evidence and authorizations applicable to each stage. Keep accepted historical runs and new runs attributable.

Consult the [current dispatch table](../INDEX.md) for work that can start in parallel.

## Fenced stages

| Stage | Must follow | Execution scope | Handoff |
| --- | --- | --- | --- |
| [W-005-A · Verify the machine admission boundary locally](prompts/goal-a-verify-machine-admission-boundary.md) | [W-002-C](../../phase/0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](../../phase/0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md) | Local synthetic | Local matrix with independent observation points and reviewed #205 evidence. |
| [W-005-B · Freeze the exact private deployment](prompts/goal-b-freeze-private-deployment.md) | [W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Read-only inventory and separately approved deployment | Private provenance, pre-run inventory and exact replay readiness record. |
| [W-005-C · Run the integrated private hosted matrix](prompts/goal-c-run-integrated-hosted-matrix.md) | [W-005-B](../../phase/0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md) | Private synthetic staging | Private case/effect matrix, reconciled journals and before/after exact inventory. |
| [W-005-D · Authorize and verify the OWNER commitment](prompts/goal-d-authorize-owner-commitment.md) | [W-005-C](../../phase/0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md) | Read-only commitment review, publication only with explicit approval | Private qualified handoff plus the canonical approved public commitment location. |

## Non-goals

- A public Talos entrypoint, Oathkeeper enablement and broad mutation endpoints
- Changing ownership of protected project/tenant context or Keto policy
- Blind redeploys and public preview activation
- Sharing private identities or snapshots in an issue or PR
- A #199 load schedule and publication of raw qualification artifacts
- Extending the approved webhook to other providers or effects
- Publication of raw qualification, project/account identifiers, Worker version IDs, protected URLs or credentials
- Changing the verifier admission contract

## Acceptance and failure

The workstream passes when each required stage has a reviewed pass for the same applicable scope and its evidence has been handed off. Missing evidence or permission yields HOLD. A failed invariant yields FAIL with affected scope and remediation. Repeat only the stages invalidated by a source, deployment, policy, scope, fault-model or evidence change.

**Handoff** Local boundary matrix, reviewed deployment pin, hosted evidence, separately authorized OWNER commitment.

**Downstream** [W-006-A](../../phase/0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-006-B](../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md).

[Workstream specification](SPEC.md) · [Orchestrator prompt](PROMPT.md) · [Run notes](NOTES.md)

## Wave 1I · 2026-12-22

[Registry continuity evaluation and preflight](../../../../../docs/src/reports/talos-registry-continuity.md) on `codex/wave1i-talos-continuity` measured `71dab94a560565e89da6911baadf4585515a6c22`. Both owner readbacks and post-drain recovery passed all six local windows. The strict lifetime check passed two and complete traffic passed four. Keep all earlier losses and review obligations. Hold W-005-D for independent protected archive pagination and both live owners on the exact deployment, including the successor commitment. No hosted run or release was authorized.
