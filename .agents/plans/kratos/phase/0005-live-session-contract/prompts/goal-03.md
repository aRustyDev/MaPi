# 0005.03 · Review evidence and disposition

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0005 · Review evidence and disposition.
Use .agents/plans/kratos/phase/0005-live-session-contract/PLAN.md and the current authoritative evidence.

Scope
Independently audit the exact reviewed revision or reported environment and the stage deliverable.
Current run boundary · Carry forward · Carry the stock WhoAmI and scope-fence baseline forward. Candidate-specific reader parity belongs in the 0010 repair fixture.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0004. Read Goal 02 evidence, current issue state and the stop point. A live session and logout contract for hosted browser and Hydra tests, plus local restart and inventory evidence.

Tasks
- Check each acceptance criterion against exact evidence and review cleanup or rollback.
- Apply the stage failure boundary. Treating cached, missing or unavailable state as active, using a bare session ID as tenant scope, or acknowledging logout without a durable intent blocks qualification.

Acceptance criteria
- The first live read after a direct revoke denies the target and preserves an unrelated session. Unavailable has a distinct closed response.
- Inventory has exact scoped membership and empty results. Replay/restart leaves one durable cleanup intent and no stale release.
- Record distinct unauthenticated and unavailable results and the active MaPi-observed inventory boundary. Broader stock inactive inventory and concurrency-sensitive pagination have separate coverage under #330.
- The proof states candidate identity, cleanup and remaining dependencies. Give approve, request changes or incomplete-evidence disposition.

Stop point
Stop after the exact-head verdict and handoff. Leave unproved criteria and dependent gates open.
```
