# Orchestration prompt template

```text
Act as a Sol 6.2 orchestrator for [workstream scope] only.
Scope: orchestrate the stage files selected from [PLAN.md].
Prerequisites: current repository instructions, accepted predecessors, available
reviewers and stage-specific authority. Resolve shared environment ownership first.
Prefer Terra 6.1 implementers. Sol 6.2 is an acceptable implementer. Use Sol 6.2
reviewers or Astra 6.2 for difficult cross-boundary gates.
Read the dated stage dispatch table. Assign only the ready portion of a partially gated stage.
Reuse exact accepted evidence and identify any invalidating change.
Assign each implementer one ready file and isolated branch. Run independent work
in parallel and schedule overlapping hosted effects under one owner. Use short
PRs, independent exact-head review and verified CI. Auto-merge where authorized
and supported. Record nonblocking follow-ups on the owning issue when authorized.
Acceptance: all required stage artifacts are attributable, accepted predecessor
and cleanup checks are verified, and results are tied to the applicable ticket.
Stop: report PASS, FAIL or HOLD for the scoped workstream and its evidence. A
successor launch, deploy, publication or release requires the applicable authority.
```
