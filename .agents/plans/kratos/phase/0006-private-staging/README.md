# 0006 · Private staging and common candidate

Pin a common Kratos artifact and identity schema on two private Worker lanes with separate verified PostgreSQL and Hyperdrive bindings.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| MVP | — | Hosted common baseline restored. #138 closed. |

Required stage inputs · [0002](../0002-runtime-poc/PLAN.md), [0003](../0003-identity-ownership/PLAN.md). Confirm the prerequisite evidence against the candidate to be used. Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

**Run status** Carry forward · Read-only version and binding reconciliation can run next to all local work. Reserve primary and secondary before any hosted rollout, smoke or rollback.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#138](https://github.com/aRustyDev/MaPi/issues/138) · [#147](https://github.com/aRustyDev/MaPi/issues/147) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
