# 0013 · Conditional durable courier delivery

Prove durable owed-message delivery and bounded retries for email journeys approved for the selected pilot projects.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| MVP | W-006 | Local relay and lease passed. Fenced completion and actual delivery remain open. |

Required stage inputs · [0003](../0003-identity-ownership/PLAN.md), [0004](../0004-browser-contract/PLAN.md) · [0006](../0006-private-staging/PLAN.md) for hosted sender. Confirm the prerequisite evidence against the candidate to be used. Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

**Run status** Ready locally · Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#221](https://github.com/aRustyDev/MaPi/issues/221) · [#147](https://github.com/aRustyDev/MaPi/issues/147)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
