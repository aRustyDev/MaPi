# 0011 · Full hosted capacity and latency

Run the complete two-project, 30-minute workload and browser batches on the exact ready deployment and account for every arrival and outcome.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| MVP | W-009 | Full 30-minute workload has no passing candidate preflight. |

Required stage inputs · [0006](../0006-private-staging/PLAN.md), [0008](../0008-operator-reads/PLAN.md), [0010](../0010-capacity-readiness/PLAN.md). Confirm the prerequisite evidence against the candidate to be used. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

**Run status** Blocked · Hold hosted execution for 0010. Run alone on both pilot lanes, including their verifier, operator and telemetry. No browser smoke, cleanup, deployment or fault exercise may share this measurement window.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
