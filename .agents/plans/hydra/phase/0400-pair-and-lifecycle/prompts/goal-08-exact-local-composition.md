# H08 · Qualify the exact local service pair

**Scope:** Local workerd. **Tracking:** F-001, F-004, C-001, C-002, C-003 · #132, #133, #163. **Dispatch:** Evidenced locally. The retained pair exercised the browser journey and controlled races. Earlier two-project tests used different inputs.

## Goal

Join the reciprocal service bindings, real Nextgen browser, issuer engine and operator-scoped synthetic client provisioning on one matching candidate.

## Non-goals

Hosted test execution, project relocation or a fixture-only success claim.

## Context and prerequisites

- [H02](../../0100-package/prompts/goal-02-service-pair-package.md) supplies candidate manifest, protected retained pair and no-bundle size receipt.
- [H04](../../0200-nextgen-authority/prompts/goal-04-nextgen-login-consent.md) supplies browser challenge and logout contract case report.
- [H06](../../0300-issuer-coordination/prompts/goal-06-rotation-and-revocation.md) supplies refresh/revocation matrix with bounded cleanup results.
- [H07](../../0300-issuer-coordination/prompts/goal-07-unknown-attempt-recovery.md) supplies local fault/recovery receipts and event-order matrix.
- Composition inputs: Recipes `test-config-workerd`, `test-config-e2e`, `test-provision-e2e`; retained input modes in `scripts/test-hydra-browser.mjs` and `scripts/test-hydra-revocation.mjs`
- Match release and harness module hashes case by case. The real two-project provisioning run and the exact prebuilt browser run have separate manifests. Reuse results only for the inputs they exercised.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Isolated service-pair configuration](../../../../../../docs/src/reports/hydra-service-pair-local.md) · [Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Real browser workerd evidence](../../../../../../docs/src/reports/hydra-browser-candidate-local.md) · [Operator client provisioning evidence](../../../../../../docs/src/reports/hydra-client-provisioning-local.md)

[Retained pair journey](../../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) · [Two-project provisioning](../../../../../../docs/src/reports/hydra-client-provisioning-local.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Recheck staged configs, app bootstrap parity, public route allowlist, named entrypoints and login asset. Reconcile manifest with any B/C changes. Run exact-package browser flow, normal and wrong-verifier S256, ID-token checks, refresh/logout/revocation and fault-race matrices with their instrumentation disclosed.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the exact local service-pair receipts and matched case matrix from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

The enabled local pair uses the real named bindings, provisioned confidential client and registered origin. Record the real browser, S256 positive and negative, RS256 ID-token, refresh, logout and revocation. Show two-project ownership/isolation with its own fingerprints and label every loopback override or fault proxy.

## Failure criteria

Bootstrap retains an issuer binding, issuer has a public admin route, source changed under a manifest, or test-only handlers are part of release modules. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Use retained exact binaries with a local authority proxy for held schedules; separately prove uninstrumented browser success.

## Stop point

Stop at the local case matrix. Mark a case carried from another manifest separately and rerun it where exact-candidate credit is required. H11 can use the matching local evidence for read-only preparation. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H08 — Qualify the exact local service pair — from .agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md.
Dispatch: Evidenced locally. The retained pair exercised the browser journey and controlled races. Earlier two-project tests used different inputs.
Scope: Local workerd. Join the reciprocal service bindings, real Nextgen browser, issuer engine and operator-scoped synthetic client provisioning on one matching candidate.
Out of scope: Hosted test execution, project relocation or a fixture-only success claim.
Prerequisites: H02, H04, H06, H07. Composition inputs: Recipes test-config-workerd, test-config-e2e, test-provision-e2e; retained input modes in scripts/test-hydra-browser.mjs and scripts/test-hydra-revocation.mjs. Match release and harness module hashes case by case. The real two-project provisioning run and the exact prebuilt browser run have separate manifests. Reuse results only for the inputs they exercised.
Tasks: Recheck staged configs, app bootstrap parity, public route allowlist, named entrypoints and login asset. Reconcile manifest with any B/C changes. Run exact-package browser flow, normal and wrong-verifier S256, ID-token checks, refresh/logout/revocation and fault-race matrices with their instrumentation disclosed.
Accept only if: The enabled local pair uses the real named bindings, provisioned confidential client and registered origin. Record the real browser, S256 positive and negative, RS256 ID-token, refresh, logout and revocation. Show two-project ownership/isolation with its own fingerprints and label every loopback override or fault proxy.
Fail or block if: Bootstrap retains an issuer binding, issuer has a public admin route, source changed under a manifest, or test-only handlers are part of release modules. State any missing prerequisite or permission explicitly.
Stop at the local case matrix. Mark a case carried from another manifest separately and rerun it where exact-candidate credit is required. H11 can use the matching local evidence for read-only preparation.
```
