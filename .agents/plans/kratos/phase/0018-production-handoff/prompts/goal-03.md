# 0018.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0018 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0018-production-handoff/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Blocked · Defer signed release handoff until 0015–0017 complete. Evidence indexing can proceed read-only without consuming a staging lane.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0015,0016,0017. Read Goal 02 evidence, current issue state and the stop point. A verified Kratos-only production handoff for MaPi release and recovery decision-makers.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Missing reviewer, unverified compatibility/recovery, owner mismatch, obsolete pin, undocumented dependency or implied production authorization prevents component closure.

Acceptance criteria
- Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
