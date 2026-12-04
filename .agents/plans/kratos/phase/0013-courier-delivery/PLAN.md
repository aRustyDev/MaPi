# 0013 · Conditional durable courier delivery · Standalone stage plan

**Milestone** MVP · **Work item** W-006 · **Snapshot** Local relay and lease passed. Fenced completion and actual delivery remain open. · [#221](https://github.com/aRustyDev/MaPi/issues/221) · [#147](https://github.com/aRustyDev/MaPi/issues/147)

## Run status and parallel work

**Ready locally.** Develop fenced completion, provider ambiguity and dead-letter tests with a synthetic local sender in parallel with 0007, 0009 and 0010. Real sending needs a named authorized sender and recipient policy.

## Goal

Prove durable owed-message delivery and bounded retries for email journeys approved for the selected pilot projects.

## Scope

PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling. Local and synthetic by default. External delivery depends on per-project journey, sender and recipient approval.

## Non-goals

No real recipient data, unsupported routes, unapproved senders, raw identifiers in Queue payloads, or assumptions of provider exactly-once delivery.

## Prerequisites

- Stage inputs · [0003](../0003-identity-ownership/PLAN.md), [0004](../0004-browser-contract/PLAN.md) · [0006](../0006-private-staging/PLAN.md) for hosted sender.
- 0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.
- Verify scope, evidence freshness and resource authority before execution. Record any superseded deployment and the identity of the exact selected candidate.

## Context

The local scheduler and Queue consumer recover opaque wakeups via PostgreSQL and a durable sweep cursor. The consumer retries each claim. Fenced completion, coordination with stock courier, expiry/suspension at dispatch and provider outcome reconciliation still need proof.

## Example

A lost sender reply records an ambiguous dispatch under the same message ID. Retry follows the reviewed provider deduplication policy.

## Steps and tasks

1. Specify job state, canonical message ID, authoritative owner and lease generation. Verify the Queue and fallback both claim only eligible jobs.
2. Exercise lost wakeup, restart, duplicate dispatch, expired job, provider reply loss, revoked sender credentials and dead-letter handoff.
3. For an approved sender, run the same stages through its actual boundary with synthetic addresses and reconcile ambiguous provider outcomes according to the reviewed policy.
4. Record outcome and evidence under the owning issue or report. Check the stop point with an independent reviewer.

## Acceptance criteria

- [ ] Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- [ ] No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- [ ] Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.

## Failure criteria

Lost eligible work, double confirmation, unapproved external send, stale-worker action, or unknown debug data blocks the selected courier journey. Record the observed failure, exact affected pin, rollback or cleanup outcome, and evidence needed to resume.

## Handoff and stop point

**Deliverable** Report fenced completion and provider outcome for the approved scope, or identify the exact missing sender proof. Record any owner-approved scope exception for 0014.

Hand off local proof immediately. For an adopted invitation or reset journey lacking authorized delivery, mark the hosted row blocked. Only an explicit product scope decision can exclude an adopted row from a pilot.

## Agent prompt

Copy this prompt into an explicitly started implementation or goal session.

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

## References

- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)

[Authority and credential references](../../AUTH.md) · [Boundaries](../../refs/boundaries.md) · [Stage index](../INDEX.md) · [MVP evidence review](../../refs/mvp-review.md)
