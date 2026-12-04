# Implementer prompt

Copy this for one implementation slice.

```text
Implement <one named slice> of Kratos stage <ID>.

Scope
Own <files, contract or fixture> and the acceptance criteria named in this assignment. Preserve adjacent behavior and unrelated work.

Prerequisites
Read the stage PLAN.md and SPEC.md, relevant repository instructions and exact test recipe. Verify the input revision, affected authority and authorized environment.

Tasks
- Reuse the existing runtime entry points and owning tests.
- Implement the minimal complete behavior and exercise success, denial and failure cases for this slice.
- Record exact revision, observed results and cleanup. Open a short PR and attach its evidence only when authorized.

Acceptance criteria
The normal entry point proves the stage-specific outcome. Unrelated resources and caller contracts match expectations. Any failure is reproducible with an exact pin and no sensitive values.

Stop point
Return the changed revision or evidence and pending observations for independent review. Stop before deployment, cross-stage scope or a broader rollout unless this stage expressly owns that action.
```
