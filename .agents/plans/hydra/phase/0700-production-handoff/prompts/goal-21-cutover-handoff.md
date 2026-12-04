# H21 · Rehearse single-writer transitions and hand off

**Scope:** Isolated rehearsal and production decision packet. **Tracking:** F-003–F-005, C-001, C-004, C-005, W-004 · #128, #135, #170, #189, #193. **Dispatch:** Blocked. Both H19 and H20 receipts and a scoped single-writer rehearsal are required for the application-owner handoff.

## Goal

Prove cutover and rollback preserve issuer identity, single writer and credential/revocation continuity. Deliver the bounded issuer decision to the MaPi owner.

## Non-goals

Executing a live authority movement, production rollback, or reopen.

## Context and prerequisites

- [H19](goal-19-emergency-key-retirement.md) supplies emergency rotation and verifier-window receipt.
- [H20](goal-20-independent-recovery.md) supplies independent recovery rehearsal and custody/acknowledgment ledger.
- Handoff inputs: Issuer recovery/rollout contract and MaPi dependency register, staged rehearsal approval and operator ownership
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Production milestone](../../../../mapi/hydra/milestone/03-production.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Credential and operation boundaries](../../../AUTH.md) · [Ownership and trust boundaries](../../../refs/boundaries.md)

[Production handoff](https://github.com/aRustyDev/MaPi/issues/193)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Rehearse freeze, reconcile admitted operations, transition owner generation once, verify old/new credentials and verifier caches, and re-fence before reversal. Assemble reviewed version, routing, custody, compatibility, RPO/RTO and abort evidence for W-004 and #189.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the issuer-only release handoff and separate live authorization checklist from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Both transition directions have a single-writer proof, reversible decision gates and signed-off conditions. Production movement/reopen remains an explicit application-owner decision.

## Failure criteria

Stale writer can release, rollback interprets state unsafely, prior credentials or closed epochs unaccounted for, or unclear operator ownership. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A rollback packet with a missing write or stale revocation checkpoint fails even if a test URL still returns JWKS.

## Stop point

Stop after recording the issuer-only release handoff and separate live authorization checklist and its disposition, or after documenting the missing prerequisite that prevents that handoff. A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H21 — Rehearse single-writer transitions and hand off — from .agents/plans/hydra/phase/0700-production-handoff/prompts/goal-21-cutover-handoff.md.
Dispatch: Blocked. Both H19 and H20 receipts and a scoped single-writer rehearsal are required for the application-owner handoff.
Scope: Isolated rehearsal and production decision packet. Prove cutover and rollback preserve issuer identity, single writer and credential/revocation continuity. Deliver the bounded issuer decision to the MaPi owner.
Out of scope: Executing a live authority movement, production rollback, or reopen.
Prerequisites: H19, H20. Handoff inputs: Issuer recovery/rollout contract and MaPi dependency register, staged rehearsal approval and operator ownership
Tasks: Rehearse freeze, reconcile admitted operations, transition owner generation once, verify old/new credentials and verifier caches, and re-fence before reversal. Assemble reviewed version, routing, custody, compatibility, RPO/RTO and abort evidence for W-004 and #189.
Accept only if: Both transition directions have a single-writer proof, reversible decision gates and signed-off conditions. Production movement/reopen remains an explicit application-owner decision.
Fail or block if: Stale writer can release, rollback interprets state unsafely, prior credentials or closed epochs unaccounted for, or unclear operator ownership. State any missing prerequisite or permission explicitly.
Stop after recording the issuer-only release handoff and separate live authorization checklist and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
