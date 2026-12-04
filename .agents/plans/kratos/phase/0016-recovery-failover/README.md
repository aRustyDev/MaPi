# 0016 · Production recovery rehearsal

Rehearse supported PostgreSQL primary loss and prove that acknowledged security mutations survive or that affected scope stays fenced.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| Production | W-010 | W-010 rehearsal awaits qualified W-009 and an isolated loss model. |

Required stage inputs · [0011](../0011-sustained-capacity/PLAN.md), [0012](../0012-origin-outage/PLAN.md) (W-009). Confirm the prerequisite evidence against the candidate to be used. Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

**Run status** Blocked · Defer the rehearsal until 0011 and 0012 establish W-009. Once qualified, it may use an independent recovery environment alongside 0015 dossier review. The production decision stays separate.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#229](https://github.com/aRustyDev/MaPi/issues/229) · [#188](https://github.com/aRustyDev/MaPi/issues/188)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
