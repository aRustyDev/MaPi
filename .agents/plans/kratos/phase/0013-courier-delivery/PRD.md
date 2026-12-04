# 0013 · Product requirements

## Outcome

Prove durable owed-message delivery and bounded retries for email journeys approved for the selected pilot projects.

## In scope

PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling.

## Out of scope

No real recipient data, unsupported routes, unapproved senders, raw identifiers in Queue payloads, or assumptions of provider exactly-once delivery.

## Release criteria

- [ ] Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- [ ] No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- [ ] Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Report fenced completion and provider outcome for the approved scope, or identify the exact missing sender proof. Record any owner-approved scope exception for 0014.

## Disposition

Hand off local proof immediately. For an adopted invitation or reset journey lacking authorized delivery, mark the hosted row blocked. Only an explicit product scope decision can exclude an adopted row from a pilot.

[#221](https://github.com/aRustyDev/MaPi/issues/221) · [#147](https://github.com/aRustyDev/MaPi/issues/147)
