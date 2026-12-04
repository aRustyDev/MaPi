# 0012 · Hosted outage and runtime characterization

Prove typed fail-closed behavior during an isolated PostgreSQL origin outage and characterize cold start, saturation and pool disposal.

| Milestone | Work item | Evidence at snapshot |
| --- | --- | --- |
| MVP | W-009 | Isolated package and local fault controls exist. Hosted fault topology and drill are outstanding. |

Required stage inputs · [0006](../0006-private-staging/PLAN.md) for design · [0010](../0010-capacity-readiness/PLAN.md) matching candidate for combined #227 acceptance. Confirm the prerequisite evidence against the candidate to be used. Private synthetic staging only. Verify the exact resources and actions before any hosted mutation.

**Run status** Ready to prepare · Check the disposable topology, adapters and teardown locally while 0010 proceeds. A hosted fault window requires its own approved database, tunnel, Hyperdrive, Worker and healthy control. Serialize with 0011 if any measured dependency or observer is shared.

## Files

- [Standalone plan with copy-ready prompt](PLAN.md)
- [Product requirements](PRD.md) and [technical contract](SPEC.md)
- [Copy-ready stage goal](PROMPT.md)
- [Evidence snapshot and resume record](MEMORY.md) and [execution notes](NOTES.md)
- [Goal 01 · verify inputs](prompts/goal-01.md), [Goal 02 · execute](prompts/goal-02.md) and [Goal 03 · review](prompts/goal-03.md)

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
