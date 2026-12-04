# 0013 · Technical specification

## Contract

Prove durable owed-message delivery and bounded retries for email journeys approved for the selected pilot projects. The local scheduler and Queue consumer recover opaque wakeups via PostgreSQL and a durable sweep cursor. The consumer retries each claim. Fenced completion, coordination with stock courier, expiry/suspension at dispatch and provider outcome reconciliation still need proof.

## Scope and preconditions

PostgreSQL courier record, leased claim, opaque Queue wakeup, bounded reconciliation, provider reference/acknowledgment, expiry, suspension, retry and dead-letter handling.

0003/0004 contracts. For sending, a recorded approved test sender, permitted synthetic destinations, role boundary, suspension gate and authorized staging scope. Use a disposable network and fixture where the stock courier cannot independently dispatch the same job. For external sending verify the selected project, sender, recipient, provider retry/dedup contract and authority first.

## Observable behavior

- Durable enqueue survives lost wakeup, restart and duplicates. Stale leases cannot complete, expired/suspended jobs do not send on resume, and provider ambiguity is recorded without a false success.
- No message body, recipient or raw code enters telemetry. For in-scope hosted delivery, evidence names the approved provider profile and outcome separately from enqueue.
- Kill the consumer after provider acceptance and before acknowledgment. Recover via durable job ID with exactly one canonical recorded outcome, exercise DLQ and show that stale leases, suspension and expiry cannot produce automatic sends or double confirmation.

## Denial and failure boundary

Lost eligible work, double confirmation, unapproved external send, stale-worker action, or unknown debug data blocks the selected courier journey. No real recipient data, unsupported routes, unapproved senders, raw identifiers in Queue payloads, or assumptions of provider exactly-once delivery.

## Reference scenario

A lost sender reply records an ambiguous dispatch under the same message ID. Retry follows the reviewed provider deduplication policy.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
