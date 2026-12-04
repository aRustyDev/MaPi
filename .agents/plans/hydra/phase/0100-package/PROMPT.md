# A · Build and candidate provenance · Goal and dispatch prompts

## Workstream goal

```text
/goal Produce reproducible release bytes and a retained, measured pair that downstream stages can identify. Use .agents/plans/hydra/phase/0100-package/PLAN.md for the exact stage graph. Work on one explicitly selected H-stage at a time. Revalidate the preceding handoff and authorization before running a successor. Stop when this workstream's H02 exit is dispositioned. Return candidate evidence and unresolved blockers.
```

## Single-stage trigger

```text
Open .agents/plans/hydra/phase/0100-package/prompts/goal-01-issuer-build.md or another explicitly selected stage in this workstream. Use its embedded Agent prompt. Execute only its stated scope and stop at its handoff.
```

- [H01](prompts/goal-01-issuer-build.md) · Reproduce the fixture-free issuer build
- [H02](prompts/goal-02-service-pair-package.md) · Package and retain the service pair
