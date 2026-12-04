# 0013.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0013 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0013-courier-delivery/PLAN.md and the current authoritative evidence.

Scope
PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling.
Current run boundary · Ready locally · Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0003,0004 · 0006 for hosted sender. 0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.

Tasks
- Specify job state, canonical message ID, authoritative owner and lease generation. Verify the Queue and fallback both claim only eligible jobs.
- Exercise lost wakeup, restart, duplicate dispatch, expired job, provider reply loss, revoked sender credentials and dead-letter handoff.
- For an approved sender, run the same stages through its actual boundary with synthetic addresses and reconcile ambiguous provider outcomes according to the reviewed policy.

Acceptance criteria
- Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.

Stop point
Hand off local proof immediately. For an adopted invitation or reset journey lacking authorized delivery, mark the hosted row blocked. Only an explicit product scope decision can exclude an adopted row from a pilot.
```
