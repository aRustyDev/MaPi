# C · Issuer transaction and fences · Goal and dispatch prompts

## Workstream goal

```text
/goal Prove that mutation, durable receipts, strict rotation, scoped revocation and cleanup follow the issuer transaction and fence. Use .agents/plans/hydra/phase/0300-issuer-coordination/PLAN.md for the exact stage graph. Work on one explicitly selected H-stage at a time. Revalidate the preceding handoff and authorization before running a successor. Stop when this workstream's H07 exit is dispositioned. Return candidate evidence and unresolved blockers.
```

## Single-stage trigger

```text
Open .agents/plans/hydra/phase/0300-issuer-coordination/prompts/goal-05-atomic-mint-release.md or another explicitly selected stage in this workstream. Use its embedded Agent prompt. Execute only its stated scope and stop at its handoff.
```

- [H05](prompts/goal-05-atomic-mint-release.md) · Prove atomic mutation and release fencing
- [H06](prompts/goal-06-rotation-and-revocation.md) · Qualify strict rotation and scoped revocation
- [H07](prompts/goal-07-unknown-attempt-recovery.md) · Settle uncertain attempts and bound startup recovery
