# Talos Jobs · MVP SPEC

**MVP placement.** Jobs remains outside the three-Worker deployment. Its first deployed role is Production for scopes with audit export enabled. Authority’s current-primary audit supplies MVP evidence.

[PoC](../../00-poc/workers/jobs.md) → [Prototype](../../01-prototype/workers/jobs.md) → **MVP** → [Production](../../../../../../docs/src/talos/workers/jobs.md)

## Stage contract

An isolated consumer fixture can test `AuditEventV1`. Use the producer’s fixed field allowlist, canonical bytes and digest. Try exact duplicates, reordered events, a repeated scoped ID with different bytes and a mixed batch. A valid sibling can settle independently. A conflicting object must keep its original bytes and produce an integrity disposition. Distinguish the producer’s broker-send result from the consumer’s durable sink result.

## Callers, bindings and state

The MVP serving graph has no Jobs RPC, Queue consumer, DLQ, audit bucket grant or callback from the audit sink. An authorized observer reads Authority audit with tracing disabled. Account Logpush to diagnostic R2 applies to the deployed Workers and serves a separate purpose from the future audit R2 sink. A disposable broker/sink fixture is optional and owns only its synthetic resources. [Audit event example](../../../../../../docs/src/talos/workers/authority.md#audit-event-v1)

## Qualification for Production

**Exit MVP.** W-006 requires redacted, trace-independent evidence for the scoped lifecycle actions. Record export as deferred in the release manifest. **Admit Production Jobs.** Bind Authority’s activated outbox to `AUDIT_EXPORT`, Jobs to its consumer and `AUDIT_R2`, and the broker to `AUDIT_DLQ`. Prove per-message settlement on confirmed create or exact duplicate, lost-write retry and authorized redrive. Expire a broker message and demonstrate an independent audit operator can compare outbox to sink, requeue the original bytes and sign sink confirmation before retention clearance. Exercise JOB-1–JOB-3, TEL-1/TEL-2 and compatible old/new consumer handoff. A sink outage must leave credential operations available. [Production consumer contract](../../../../../../docs/src/talos/workers/jobs.md#service-binding-api-and-expected-callers)

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#audit-delivery-and-observability) · [Owning task](../../../delivery/implementation-tasks.md#task-audit-jobs) · [Stage gate](../../../delivery/implementation-tasks.md#gate-mvp)
