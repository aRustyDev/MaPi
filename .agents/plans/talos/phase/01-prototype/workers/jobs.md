# Talos Jobs · Prototype SPEC

**Prototype placement.** Jobs remains deferred. Authority now writes authoritative audit. The future producer and consumer can agree on an event fixture without deploying an export service.

[PoC](../../00-poc/workers/jobs.md) → **Prototype** → [MVP](../../02-mvp/workers/jobs.md) → [Production](../../../../../../docs/src/talos/workers/jobs.md)

## Stage contract

Unlike PoC harness observations, the audit row is part of each authorized lifecycle transaction. Retain the scoped operation identity, type, key generation and disposition needed for later observation. Derive a redacted export fixture with the v1 fields for version, opaque event ID, opaque project reference, operation, sequence and UTC timestamp. Raw keys, principals, grants and request bodies stay out of the projection.

## Callers, bindings and state

The candidate Authority writes the local audit and an authorized fixture reader inspects it. No message is enqueued, no consumer acknowledges a broker delivery, and Jobs needs no deployment, secrets or stores. Authority and the future Jobs owner can use the [canonical event example](../../../../../../docs/src/talos/workers/authority.md#audit-event-v1) when agreeing on bytes and digest.

## Qualification for MVP

Inject an audit write failure during a lifecycle change and verify that both effect and audit roll back. A committed change retains one scoped audit fact after restart. The Prototype gate relies on this local evidence. For MVP, the observer must be able to read it with tracing disabled, and the optional export fixture must use a stable event identity before anyone can claim duplicate handling.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#audit-delivery-and-observability) · [Owning task](../../../delivery/implementation-tasks.md#task-lifecycle) · [Stage gate](../../../delivery/implementation-tasks.md#gate-prototype)
