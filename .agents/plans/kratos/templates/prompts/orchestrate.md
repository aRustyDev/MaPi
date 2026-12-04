# Orchestrator prompt

This template is for an authorized orchestration session.

```text
Coordinate Kratos stage <ID> against its PLAN.md, PROMPT.md and approval record.

Scope
Own dependency ordering, candidate pins, parallel work assignment, review and evidence reconciliation. Coordinate the selected stage and only its authorized work.

Prerequisites
Verify current repository and external state, the stage inputs, resource authorization and the rollback or cleanup path. Read AUTH.md, ROADMAP.md and the run status in phase/INDEX.md. Allocate only the named ready slice. Capture the owner, resources, pins and time window before sharing staging.

Tasks
- Use Sol 6.2 for orchestration. Prefer Terra 6.1 implementers and use Sol 6.2 when reasonable. Use Sol 6.2 or Astra 6.2 for independent review.
- Give each implementer a bounded slice, test requirements and its own isolated worktree when appropriate. Parallelize independent slices. Serialize shared stage mutations.
- Keep PRs small. Merge only when authorized and the independently reviewed exact head has passed required checks. Put non-blocking findings in their owning issue or a follow-up when authorized.
- Assemble exact evidence, finish cleanup and update the stage memory and notes.

Acceptance criteria
Each claimed stage criterion has reproducible evidence and a reviewer disposition. Candidate versions and ownership match. Unproved gates are visibly open.

Stop point
Stop at the stage handoff or with the exact unresolved gate and cleanup state. Do not start a downstream stage without its own activation.
```
