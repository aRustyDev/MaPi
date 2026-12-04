# H04 · Bind browser login and consent to the issuer

**Scope:** Local implementation. **Tracking:** F-001, F-004, C-002 · #132, #133. **Dispatch:** Evidenced locally. The retained browser pair exercised login, consent and managed logout. The SDK-style logout route was invoked directly.

## Goal

Connect real Nextgen login and consent to private challenge operations and managed session semantics.

## Non-goals

Hosted browser qualification, broad Hydra admin or general SDK parity.

## Context and prerequisites

- [H03](goal-03-authority-contract.md) supplies verifier contract and local integration evidence.
- Browser inputs: `worker/hydra-ingress.js`, `scripts/test-hydra-public-e2e.mjs`, `scripts/test-hydra-browser.mjs`
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[SQLite implementation plan](../../../../mapi/hydra/phase/02-mvp/sqlite-issuer.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Real browser workerd evidence](../../../../../../docs/src/reports/hydra-browser-candidate-local.md) · [Operator client provisioning evidence](../../../../../../docs/src/reports/hydra-client-provisioning-local.md)

[Local browser](../../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) · [Logout scope](../../../../../../docs/src/reports/hydra-logout-release-local.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Verify the registered issuer/redirect, challenge purpose, form origin, exactly one CSRF value and authoritative session identity. Exercise real browser and private binding success plus wrong project, stale identity, CSRF and malformed continuation cases.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the browser challenge and logout contract case report from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

The bound session alone can release the authorized redirect; foreign or malformed flows are denied without grant creation. Report form and actual SDK/UI versus direct SDK-style route separately.

## Failure criteria

Any bypass of session/redirect checks or dependence on test-only identity injection for the positive browser path. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Repeat a consenting user's identifiers under a second project and verify the wrong-project challenge never releases a code.

## Stop point

Stop after recording the browser challenge and logout contract case report and its disposition, or after documenting the missing prerequisite that prevents that handoff. The next consumers are [H08](../../0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md). A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H04 — Bind browser login and consent to the issuer — from .agents/plans/hydra/phase/0200-nextgen-authority/prompts/goal-04-nextgen-login-consent.md.
Dispatch: Evidenced locally. The retained browser pair exercised login, consent and managed logout. The SDK-style logout route was invoked directly.
Scope: Local implementation. Connect real Nextgen login and consent to private challenge operations and managed session semantics.
Out of scope: Hosted browser qualification, broad Hydra admin or general SDK parity.
Prerequisites: H03. Browser inputs: worker/hydra-ingress.js, scripts/test-hydra-public-e2e.mjs, scripts/test-hydra-browser.mjs
Tasks: Verify the registered issuer/redirect, challenge purpose, form origin, exactly one CSRF value and authoritative session identity. Exercise real browser and private binding success plus wrong project, stale identity, CSRF and malformed continuation cases.
Accept only if: The bound session alone can release the authorized redirect; foreign or malformed flows are denied without grant creation. Report form and actual SDK/UI versus direct SDK-style route separately.
Fail or block if: Any bypass of session/redirect checks or dependence on test-only identity injection for the positive browser path. State any missing prerequisite or permission explicitly.
Stop after recording the browser challenge and logout contract case report and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
