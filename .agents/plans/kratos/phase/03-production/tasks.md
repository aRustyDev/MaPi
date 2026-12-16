# Kratos Production tasks

- [Engine](../../delivery/tasks/production.md#task-production-engine). Join SQL mutations and encrypted ordered outbox to B25/B26, then implement restoring Engine receipt replay via B12/B27.
- [Control](../../delivery/tasks/production.md#task-production-control). Qualify independent B25 append, B26 admission, Engine-only B27 scoped replay and B28 JournalState, checkpoints and custody.
- [Browser Session](../../delivery/tasks/production.md#task-production-browser-session). Fence session issuance, release and revocation through authority transfer and reversal.
- [Courier](../../delivery/tasks/production.md#task-production-courier). Integrate journal-covered enqueue and terminal dispositions and controlled DLQ redrive. This supplies evidence for full [journal qualification](../../delivery/implementation-tasks.md#task-journal); it does not wait for that qualification.
- [Password Verifier](../../delivery/tasks/production.md#task-production-password-verifier). Document and qualify image provenance, patch/rebuild, compatible rollback and verifier custody.
- [Edge](../../delivery/tasks/production.md#task-production-edge). Qualify public allowlists, Flagship version selection, route, asset and response parity and rollback.
- [Live Session Reader](../../delivery/tasks/production.md#task-production-live-session-reader). If retained, qualify Reader against restored authority generation and release compatibility.
- [Retire Production temporary work](../../delivery/tasks/production.md#task-production-retirement). Retire journal bootstrap and isolated old/new primary rehearsal resources after checkpoint, seal, authority and evidence verification. Drain or park in-flight work before removing bindings.
- [Qualify Production operating controls](../../delivery/tasks/production.md#task-production-operations). Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/tasks/production.md) · [Shared delivery tasks](../../delivery/implementation-tasks.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Production, verify service objectives, continuous monitoring, incident recovery, rollback and retention on the selected build. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
