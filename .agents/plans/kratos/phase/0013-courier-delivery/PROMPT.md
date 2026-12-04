# 0013 · Stage goal prompt

Review the [standalone stage plan](PLAN.md) and confirm the scope before pasting the block into a goal session.

```text
/goal Complete Kratos stage 0013 — Conditional durable courier delivery.

Read PLAN.md, SPEC.md, PRD.md, MEMORY.md and NOTES.md under .agents/plans/kratos/phase/0013-courier-delivery/. Replay earlier evidence only when needed to verify this stage.

Scope
PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling.
Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

Run status at the reviewed snapshot
Ready locally · Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.
Execute only the work marked ready. Recheck the missing input before advancing to a hosted or blocked step.

Prerequisites
Stage inputs 0003,0004 · 0006 for hosted sender. 0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.
Read the tracked issues and verify decisions, exact candidate identity, and current evidence. Use an isolated worktree for edits under existing authorization.

Acceptance criteria
- Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.

Failure criterion
Lost eligible work, double confirmation, unapproved external send, stale-worker action, or unknown debug data blocks the selected courier journey.

Stop point
Hand off local proof immediately. For an adopted invitation or reset journey lacking authorized delivery, mark the hosted row blocked. Only an explicit product scope decision can exclude an adopted row from a pilot.
Return the exact revision and environment, checks and outcomes, redacted proof, cleanup result, and remaining dependencies. Leave unproved criteria open.
```
