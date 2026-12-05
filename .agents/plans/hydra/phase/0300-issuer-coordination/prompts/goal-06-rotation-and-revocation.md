# H06 · Qualify strict rotation and scoped revocation

**Scope:** Local implementation. **Tracking:** F-002, F-004, C-003 · #133. **Dispatch:** Evidenced locally. Local tests cover both strict-reuse orderings and exact revocation among 128 grants. The #133 owner approved one durable winner with zero or one HTTP releases under the two ordered schedules. H16 repeated those schedules and the 128-grant case on the exact signed pair in local workerd.

## Goal

Prove zero-grace refresh reuse, authentic client revocation, managed logout and grant isolation over more than 100 grants.

## Non-goals

Guaranteeing exactly one response under every race unless the profile owner adopts that contract.

## Context and prerequisites

- [H05](goal-05-atomic-mint-release.md) supplies transaction and receipt invariant report.
- Concurrency inputs: `scripts/test-hydra-revocation.mjs`, `scripts/test-hydra-live-races.mjs`; recipes `test-cleanup`, `test-real-cleanup`
- Use independent grants in the same Nextgen session, a neighboring session and an uncontested refresh control. Collect both the HTTP result and durable attempt/receipt outcome.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Replacement candidate fence evidence](../../../../../../docs/src/reports/hydra-fence-fix-local.md) · [128-grant and refresh race evidence](../../../../../../docs/src/reports/hydra-refresh-replay-local.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Mint settlement and barrier design](../../../../../../docs/src/reports/hydra-mvp-settlement.md)

[Replay orderings](../../../../../../docs/src/reports/hydra-refresh-replay-local.md) · [128-grant result](../../../../../../docs/src/reports/hydra-staging-review-local.md#local-behavior) · [Winning rotation requirement](https://github.com/aRustyDev/MaPi/issues/133)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Use the local issuer, pinned fixtures and available real-authority harness for both deterministic refresh orderings and the eight-way race. Check explicit revocation, managed logout, adjacent grants and bounded cleanup across at least 128 grants. Rerun the relevant cases on the joined pair in H08.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the refresh/revocation matrix with bounded cleanup results from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Uncontested refresh succeeds. In the healthy eight-way race exactly one mutation commits, zero or one response releases, durable release receipts agree with the wire count, and reuse closes the chain. Order replay before and after release. Among 128 grants, only the target closes, the other 127 survive and a neighbor refreshes.

## Failure criteria

Duplicate release, unbounded query parameters, sibling cleanup, wrong-client revocation, or actual storage failures reported as successful revocation. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Two grants can share client and subject. Revoke A, then rotate B and verify a separate session retains access.

## Stop point

Stop with both ordered schedules, receipt counts and the 128-grant result. Record zero releases as an availability observation for the #133 owner. A duplicate mutation, duplicate release or affected neighbor fails the local safety case. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H06 — Qualify strict rotation and scoped revocation — from .agents/plans/hydra/phase/0300-issuer-coordination/prompts/goal-06-rotation-and-revocation.md.
Dispatch: Evidenced locally. Local tests cover both strict-reuse orderings and exact revocation among 128 grants. The #133 owner approved one durable winner with zero or one HTTP releases under the two ordered schedules. H16 repeated those schedules and the 128-grant case on the exact signed pair in local workerd.
Scope: Local implementation. Prove zero-grace refresh reuse, authentic client revocation, managed logout and grant isolation over more than 100 grants.
Out of scope: Guaranteeing exactly one response under every race unless the profile owner adopts that contract.
Prerequisites: H05. Concurrency inputs: scripts/test-hydra-revocation.mjs, scripts/test-hydra-live-races.mjs; recipes test-cleanup, test-real-cleanup. Use independent grants in the same Nextgen session, a neighboring session and an uncontested refresh control. Collect both the HTTP result and durable attempt/receipt outcome.
Tasks: Use the local issuer, pinned fixtures and available real-authority harness for both deterministic refresh orderings and the eight-way race. Check explicit revocation, managed logout, adjacent grants and bounded cleanup across at least 128 grants. Rerun the relevant cases on the joined pair in H08.
Accept only if: Uncontested refresh succeeds. In the healthy eight-way race exactly one mutation commits, zero or one response releases, durable release receipts agree with the wire count, and reuse closes the chain. Order replay before and after release. Among 128 grants, only the target closes, the other 127 survive and a neighbor refreshes.
Fail or block if: Duplicate release, unbounded query parameters, sibling cleanup, wrong-client revocation, or actual storage failures reported as successful revocation. State any missing prerequisite or permission explicitly.
Stop with both ordered schedules, receipt counts and the 128-grant result. Record zero releases as an availability observation for the #133 owner. A duplicate mutation, duplicate release or affected neighbor fails the local safety case.
```
