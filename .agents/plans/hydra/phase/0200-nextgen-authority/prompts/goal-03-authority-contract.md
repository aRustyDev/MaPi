# H03 · Bound the Nextgen session verifier

**Scope:** Local implementation. **Tracking:** C-002 · #132, #133. **Dispatch:** Evidenced locally. Two-project private RPC passed locally. On the hosted disabled app, the current real session returned unavailable and the stale generation returned inactive.

## Goal

Define and verify the private session authority contract against project ownership, route generation and live session state.

## Non-goals

Public session introspection, cross-project credentials or changing Nextgen ownership.

## Context and prerequisites

- [H00](../../0000-feasibility/prompts/goal-00-adoption-evidence.md) supplies adoption evidence map.
- Ownership inputs: `worker/registry.js`, `worker/hydra-session-authority.js`, `scripts/test-hydra-authority.mjs`
- Use real Nextgen sessions for two registry-bound projects, two sessions for one user, a stale route generation and an unavailable authority. Preserve the hosted disabled-app probe as a separate control.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[SQLite implementation plan](../../../../mapi/hydra/phase/02-mvp/sqlite-issuer.md) · [Real Nextgen authority evidence](../../../../../../docs/src/reports/hydra-live-authority-local.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Ownership and trust boundaries](../../../refs/boundaries.md)

[Two-project private RPC](../../../../../../docs/src/reports/hydra-mvp-nextgen.md#multi-worker-private-binding-check) · [Hosted live-session probe](../../../../../../docs/src/reports/hydra-staging-review-local.md#hosted-live-session-authority)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Trace public routing, project registry, and private verifier. Test active, revoked/expired, foreign subject/project, stale generation and unavailable/timeouts with real Nextgen state where available.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the verifier contract and local integration evidence from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

A valid, enabled local lookup returns active, stale or foreign identities return inactive, and missing or unavailable authority fails closed. Reject caller-supplied identity headers. The hosted disabled bootstrap returned unavailable for a real active session and inactive for a stale generation. An enabled hosted result requires H12/H13.

## Failure criteria

An ambiguous look-up treated as active; a fixture accepted as a substitute for the actual private service boundary. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A valid cookie for a neighboring project cannot authorize a request on the current issuer even with matching user IDs.

## Stop point

Stop with the scoped local verifier cases and separately identified hosted control. Reserve claims about issuer-to-authority RPC during a hosted mint for H13. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H03 — Bound the Nextgen session verifier — from .agents/plans/hydra/phase/0200-nextgen-authority/prompts/goal-03-authority-contract.md.
Dispatch: Evidenced locally. Two-project private RPC passed locally. On the hosted disabled app, the current real session returned unavailable and the stale generation returned inactive.
Scope: Local implementation. Define and verify the private session authority contract against project ownership, route generation and live session state.
Out of scope: Public session introspection, cross-project credentials or changing Nextgen ownership.
Prerequisites: H00. Ownership inputs: worker/registry.js, worker/hydra-session-authority.js, scripts/test-hydra-authority.mjs. Use real Nextgen sessions for two registry-bound projects, two sessions for one user, a stale route generation and an unavailable authority. Preserve the hosted disabled-app probe as a separate control.
Tasks: Trace public routing, project registry, and private verifier. Test active, revoked/expired, foreign subject/project, stale generation and unavailable/timeouts with real Nextgen state where available.
Accept only if: A valid, enabled local lookup returns active, stale or foreign identities return inactive, and missing or unavailable authority fails closed. Reject caller-supplied identity headers. The hosted disabled bootstrap returned unavailable for a real active session and inactive for a stale generation. An enabled hosted result requires H12/H13.
Fail or block if: An ambiguous look-up treated as active; a fixture accepted as a substitute for the actual private service boundary. State any missing prerequisite or permission explicitly.
Stop with the scoped local verifier cases and separately identified hosted control. Reserve claims about issuer-to-authority RPC during a hosted mint for H13.
```
