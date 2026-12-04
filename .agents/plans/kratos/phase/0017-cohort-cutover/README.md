# 0017 · One-writer cohort migration and reversal

Rehearse scoped identity import and one-writer authority transfer, including a clean reversal preserving acknowledged writes and denials.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| Production | W-011 | One-writer rehearsal depends on 0016. |

Required stage inputs · [0016](../0016-recovery-failover/PLAN.md). Confirm the prerequisite evidence against the candidate to be used. Production-like rehearsal only. Live authority movement and production reopening require separate authorization.

**Run status** Blocked · Wait for the recovery receipt. Use an isolated rehearsal cohort, ledger and writer fence before any reversal exercise.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#231](https://github.com/aRustyDev/MaPi/issues/231) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
