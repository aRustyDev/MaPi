# H12 · Deploy and fingerprint the isolated staging pair

**Scope:** Hosted synthetic write within reviewed runbook. **Tracking:** C-001, C-002, C-003, W-001 · #164, #190. **Dispatch:** Blocked. H12 needs H09 local receipts, H10 migration disposition, H11 namespace decision and an independently reviewed, authorized change window.

## Goal

Create or explicitly qualify the issuer namespace, then bind the verified pair to the already selected isolated staging origin.

## Non-goals

Production routing, unrelated Workers, blanket account changes, or hosted OAuth journeys.

## Context and prerequisites

- [H11](goal-11-staging-preflight.md) supplies staging decision, read-only snapshots and rollback/hold instructions.
- [H09](../../0400-pair-and-lifecycle/prompts/goal-09-schema-restart.md) supplies lifecycle matrix with before/after state, hashes and restart receipts.
- [H10](../../0400-pair-and-lifecycle/prompts/goal-10-prior-release-disposition.md) supplies the reviewer-recorded prior-release outcome before issuer creation.
- Deployment evidence inputs: `scripts/check-hydra-live-deployments.mjs`, `scripts/check-hydra-version-modules.mjs`, `scripts/check-hydra-version-bindings.mjs`, `scripts/check-hydra-served-asset.mjs`
- Require H09 local lifecycle evidence, the H10 prior-release result or owner disposition, and the H11 namespace decision. Before issuer creation, the independent reviewer and operator must record the target, date, change window, exclusive writers, permitted load/fault scope, abort response and secret upload order. Match the existing app bootstrap and namespaces. Provision issuer secrets with the approved sequence to avoid creating an unintended earlier version.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Staging candidate manifest](../../../../../../docs/src/reports/hydra-staging-review-candidate.json) · [No-bundle dry-run receipt](../../../../../../docs/src/reports/hydra-staging-prebuilt-review.json) · [Credential and operation boundaries](../../../AUTH.md) · [Cloudflare platform references](../../../refs/cloudflare.md)

[App deployment receipt](../../../../../../docs/src/reports/hydra-staging-review-local.md#hosted-app-bootstrap) · [Settlement barrier](../../../../../../docs/src/reports/hydra-mvp-settlement.md#durable-version-barrier) · [Hosted sequence under review](../../../../../../docs/src/reports/hydra-staging-review-local.md#proposed-hosted-qualification-sequence-for-review)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Immediately revalidate target/receipt and current deployment. Use only the reviewed staged sequence. Capture migration and version IDs; compare provider bytes, effective bindings/namespace IDs, asset and active traffic. Keep app closed until the permitted issuer decision and evidence match; stop on ambiguous deployment and reconcile read-only before retry.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the redacted deployment, binding and route receipts for both Workers from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

Use the retained bootstrap's current active version as the app baseline. First establish the private issuer and namespace under the exact H11 decision. Capture provider receipts before any app binding write. Deploy the final app to the same app namespaces and compare both Workers' active version, configuration, binding and storage identities with the authorized packet, then sample the approved public route and asset. On a lost or ambiguous response, inspect remote state before any retry. On a proven mismatch, follow the reviewed hold rather than restoring an arbitrary older version.

## Acceptance criteria

Verify permitted creation or drain before trusting the fresh flag. Before binding the final app, verify private issuer version, module set, SQLite class/namespace ID, migration and event-exclusivity decision. Then verify both single active versions at 100%, complete binding sets, all three namespace identities, routes and sampled asset. Record before/after provider receipts.

## Failure criteria

Unexpected deployment/namespace, prior unsafe writer, unverified fresh assertion, mismatch or ambiguous writes. Apply only the documented hold or rollback within authorized scope. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A provider-reported 100% deployment and exact API module match still require separate asset and route evidence.

## Stop point

On missing proof, stop before the next write. After any uncertain write, establish which version is serving and reconcile it with the original operation before taking further action. After a verified final app, stop at pair identity. Reapplying bootstrap would remove the issuer binding. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H12 — Deploy and fingerprint the isolated staging pair — from .agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-12-stage-pair-deploy.md.
Dispatch: Blocked. H12 needs H09 local receipts, H10 migration disposition, H11 namespace decision and an independently reviewed, authorized change window.
Scope: Hosted synthetic write within reviewed runbook. Create or explicitly qualify the issuer namespace, then bind the verified pair to the already selected isolated staging origin.
Out of scope: Production routing, unrelated Workers, blanket account changes, or hosted OAuth journeys.
Prerequisites: H11, H09, H10. Deployment evidence inputs: scripts/check-hydra-live-deployments.mjs, scripts/check-hydra-version-modules.mjs, scripts/check-hydra-version-bindings.mjs, scripts/check-hydra-served-asset.mjs. Require H09 local lifecycle evidence, the H10 prior-release result or owner disposition, and the H11 namespace decision. Before issuer creation, the independent reviewer and operator must record the target, date, change window, exclusive writers, permitted load/fault scope, abort response and secret upload order. Match the existing app bootstrap and namespaces. Provision issuer secrets with the approved sequence to avoid creating an unintended earlier version.
Tasks: Immediately revalidate target/receipt and current deployment. Use only the reviewed staged sequence. Capture migration and version IDs; compare provider bytes, effective bindings/namespace IDs, asset and active traffic. Keep app closed until the permitted issuer decision and evidence match; stop on ambiguous deployment and reconcile read-only before retry.
Accept only if: Verify permitted creation or drain before trusting the fresh flag. Before binding the final app, verify private issuer version, module set, SQLite class/namespace ID, migration and event-exclusivity decision. Then verify both single active versions at 100%, complete binding sets, all three namespace identities, routes and sampled asset. Record before/after provider receipts.
Fail or block if: Unexpected deployment/namespace, prior unsafe writer, unverified fresh assertion, mismatch or ambiguous writes. Apply only the documented hold or rollback within authorized scope. State any missing prerequisite or permission explicitly.
On missing proof, stop before the next write. After any uncertain write, establish which version is serving and reconcile it with the original operation before taking further action. After a verified final app, stop at pair identity. Reapplying bootstrap would remove the issuer binding.
```
