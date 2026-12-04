# H11 · Establish staging and namespace provenance

**Scope:** Read-only Cloudflare and local rehearsal. **Tracking:** C-001, C-003, W-001 · #163, #164, #190. **Dispatch:** Ready in parallel. Review issuer history and event exclusivity read-only. The bounded audit, hosted bootstrap and inert rehearsal leave the issuer decision open.

## Goal

Produce a reviewable staging decision for the private issuer, isolated namespace, exact app bootstrap and intended synthetic cohort.

## Non-goals

Creating a namespace, adding an app binding, setting issuer flags or declaring old events drained.

## Context and prerequisites

- [H08](../../0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md) supplies exact local service-pair receipts and matched case matrix.
- Provider inputs: `scripts/check-hydra-bootstrap-provenance.mjs`, `scripts/check-hydra-audit-history.mjs`, `scripts/check-hydra-namespace-inventory.mjs`; optionally `scripts/test-hydra-inert-bootstrap.mjs` for local review
- Use H08 local receipts, bootstrap version and route, current namespace inventory, bounded audit coverage and the settlement contract. The existing synthetic app and user can be referenced without provisioning or contacting them. The hosted private probe on a real session observed unavailable at the current generation and inactive at a stale generation while Hydra was disabled.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Cloudflare platform references](../../../refs/cloudflare.md) · [Credential and operation boundaries](../../../AUTH.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md)

[Namespace history](../../../../../../docs/src/reports/hydra-staging-review-local.md#namespace-and-deployment-provenance) · [Inert proposal](../../../../../../docs/src/reports/hydra-staging-review-local.md#inert-issuer-bootstrap-proposal) · [Hosted sequence under review](../../../../../../docs/src/reports/hydra-staging-review-local.md#proposed-hosted-qualification-sequence-for-review) · [Hosted live-session probe](../../../../../../docs/src/reports/hydra-staging-review-local.md#hosted-live-session-authority)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Verify deployed app bootstrap, selected origin, staging-only custody, provider Worker/version/route, namespace inventory and bounded audit. Compare a first create-only private rollout with any inert creation proposal. Fingerprint and rehearse the intended path and record abort conditions.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the staging decision, read-only snapshots and rollback/hold instructions from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

Compare the creation options against the same abort condition:

| Observed state | Plan output |
| --- | --- |
| Issuer absent and provider supports creating a new SQLite class without transfer | Document the exact create action, the checks before and after it, and the absence of an older handler with access to the resulting namespace. |
| An inert issuer bootstrap is proposed | The present settlement rule excludes any earlier handler, including inert code. Record the contract owner’s explicit exception or revision, exact inert hash, provider creation history and old-event conditions before authorizing that path. |
| Existing namespace, conflicting Worker, or ambiguous old writer | Keep issuer admission closed; identify the owner and provider-backed drain evidence required to proceed. |

## Acceptance criteria

Record a named reviewer’s decision and runbook for a new namespace with no previous handler, or an independently verified old-writer drain. An inert predecessor requires an explicit exception or revised contract, provider creation/no-transfer evidence, exact versions and old-event analysis. Distinguish facts available before creation from receipts required before promotion. A staged creation packet must specify which action can safely occur before the provider returns its namespace ID and how admission stays closed if evidence is missing.

## Failure criteria

An existing/changed target, unknown namespace transfers or writer, unapproved bootstrap, missing credential scope, or reliance on empty audit/object lists or elapsed time for freshness. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

The current exact full-module closed bootstrap can persist a pending barrier on private discovery. An inert candidate needs its own evaluated artifact and provenance.

## Stop point

Stop read-only. If the required creation and exclusivity facts cannot be established before the fresh assertion is used, mark H12 blocked. Public synthetic app access, missing Workers, audit silence and the local inert rehearsal cannot clear this gate. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H11 — Establish staging and namespace provenance — from .agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-11-staging-preflight.md.
Dispatch: Ready in parallel. Review issuer history and event exclusivity read-only. The bounded audit, hosted bootstrap and inert rehearsal leave the issuer decision open.
Scope: Read-only Cloudflare and local rehearsal. Produce a reviewable staging decision for the private issuer, isolated namespace, exact app bootstrap and intended synthetic cohort.
Out of scope: Creating a namespace, adding an app binding, setting issuer flags or declaring old events drained.
Prerequisites: H08. Provider inputs: scripts/check-hydra-bootstrap-provenance.mjs, scripts/check-hydra-audit-history.mjs, scripts/check-hydra-namespace-inventory.mjs; optionally scripts/test-hydra-inert-bootstrap.mjs for local review. Use H08 local receipts, bootstrap version and route, current namespace inventory, bounded audit coverage and the settlement contract. The existing synthetic app and user can be referenced without provisioning or contacting them. The hosted private probe on a real session observed unavailable at the current generation and inactive at a stale generation while Hydra was disabled.
Tasks: Verify deployed app bootstrap, selected origin, staging-only custody, provider Worker/version/route, namespace inventory and bounded audit. Compare a first create-only private rollout with any inert creation proposal. Fingerprint and rehearse the intended path and record abort conditions.
Accept only if: Record a named reviewer’s decision and runbook for a new namespace with no previous handler, or an independently verified old-writer drain. An inert predecessor requires an explicit exception or revised contract, provider creation/no-transfer evidence, exact versions and old-event analysis. Distinguish facts available before creation from receipts required before promotion. A staged creation packet must specify which action can safely occur before the provider returns its namespace ID and how admission stays closed if evidence is missing.
Fail or block if: An existing/changed target, unknown namespace transfers or writer, unapproved bootstrap, missing credential scope, or reliance on empty audit/object lists or elapsed time for freshness. State any missing prerequisite or permission explicitly.
Stop read-only. If the required creation and exclusivity facts cannot be established before the fresh assertion is used, mark H12 blocked. Public synthetic app access, missing Workers, audit silence and the local inert rehearsal cannot clear this gate.
```
