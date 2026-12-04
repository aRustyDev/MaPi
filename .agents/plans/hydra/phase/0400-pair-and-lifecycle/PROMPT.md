# D · Composition and SQLite lifecycle · Goal and dispatch prompts

## Workstream goal

```text
/goal Run the actual service pair and prove persisted identity, migration and restart behavior before using it in staging. Use .agents/plans/hydra/phase/0400-pair-and-lifecycle/PLAN.md for the exact stage graph. Work on one explicitly selected H-stage at a time. Revalidate the preceding handoff and authorization before running a successor. Stop when this workstream's H10 exit is dispositioned. Return candidate evidence and unresolved blockers.
```

## Single-stage trigger

```text
Open .agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md or another explicitly selected stage in this workstream. Use its embedded Agent prompt. Execute only its stated scope and stop at its handoff.
```

- [H08](prompts/goal-08-exact-local-composition.md) · Qualify the exact local service pair
- [H09](prompts/goal-09-schema-restart.md) · Verify SQLite schema, rollback and restart
- [H10](prompts/goal-10-prior-release-disposition.md) · Resolve the real previous-release upgrade case
