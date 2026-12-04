# 0008 · Private operator reads

Qualify private operator identity list and detail behavior with exact tenant projection, stable pagination and no credential exposure.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| MVP | W-008 | Hosted private operator reads accepted (#223 closed) |

Required stage inputs · [0003](../0003-identity-ownership/PLAN.md), [0005](../0005-live-session-contract/PLAN.md), [0006](../0006-private-staging/PLAN.md). Confirm the prerequisite evidence against the candidate to be used. Read-only reconciliation by default. Use a separately scoped private staging replay to refresh evidence after candidate changes.

**Run status** Carry forward · Reuse the published operator evidence. Read-only binding reconciliation can run with local work. Reserve a window for any reseed or load-producing replay.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#223](https://github.com/aRustyDev/MaPi/issues/223) · [#228](https://github.com/aRustyDev/MaPi/issues/228)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
