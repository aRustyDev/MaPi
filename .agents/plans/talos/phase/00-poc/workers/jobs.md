# Talos Jobs · PoC SPEC

**PoC placement.** Jobs is deferred. Its first deployed role is the Production audit consumer. In PoC the local harness collects redacted lifecycle observations.

**PoC** → [Prototype](../../01-prototype/workers/jobs.md) → [MVP](../../02-mvp/workers/jobs.md) → [Production](../../../../../../docs/src/talos/workers/jobs.md)

## Stage contract

The driver observes a completed issue, rotation or revocation and compares it with the primary’s visible state. Store synthetic outcomes such as status, count and whether a secret was present. An observation provides test evidence about the run. This stage promises no audit export or independent audit delivery.

## Callers, bindings and state

Only the harness reads the fixture results. There is no Jobs caller, Queue trigger, event contract, DLQ or audit bucket. Authority owns its transaction and local test state. The harness can remove temporary synthetic credentials after verification. [PoC report](../../../../../../docs/reports/talos/local-poc.md)

## Qualification for Prototype

For W-001, retain a redacted comparison that distinguishes a committed lifecycle change from an injected rollback. The absence of Jobs is an intentional PoC outcome. Prototype can introduce authoritative audit inside the Authority transaction once it has a stable operation identity and can prove audit and effect commit together.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#audit-delivery-and-observability) · [Owning task](../../../delivery/implementation-tasks.md#task-runtime) · [Stage gate](../../../delivery/implementation-tasks.md#gate-poc)
