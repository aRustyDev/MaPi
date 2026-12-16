# Kratos Prototype tasks

- [Engine](../../delivery/tasks/prototype.md#task-prototype-engine). Implement owner and schema checks, scoped mutation and provision receipts.
- [Password Verifier](../../delivery/tasks/prototype.md#task-prototype-password-verifier). Bind Engine to the bounded private verifier with typed overload and cancellation behavior.
- [Edge](../../delivery/tasks/prototype.md#task-prototype-edge). Exercise private ingress admission for retained frontend routes across two origins.
- [Browser Session](../../delivery/tasks/prototype.md#task-prototype-browser-session). Build scoped Browser and Session DO state, nonce and CSRF validation, one-use exchange, stock WhoAmI, inventory and final release fence.
- [Control](../../delivery/tasks/prototype.md#task-prototype-control). Resolve trusted scope and generation, provision through Engine receipts, and test an isolated ordered outbox/journal fixture.
- [Courier](../../delivery/tasks/prototype.md#task-prototype-courier). Build the local sweep, opaque Queue wakeup, lease and synthetic provider settlement fixture.
- [Live Session Reader](../../delivery/tasks/prototype.md#task-prototype-live-session-reader). If investigated, prepare an optional B23 execute-only primary query via B24 and caller-side B29 cookie digest capability for a measured read constraint; keep keys in the separate verifier.
- [Retire Prototype temporary work](../../delivery/tasks/prototype.md#task-prototype-retirement). Retire test seeders, fake WhoAmI, local Admin hooks and temporary project fixtures after local contract proof.
- [Qualify Prototype operating controls](../../delivery/tasks/prototype.md#task-prototype-operations). Enable Worker observability and versioned contracts, document scoped configuration and rollback, and propagate redacted traces, logs and metrics.

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery/tasks/prototype.md) · [Shared delivery tasks](../../delivery/implementation-tasks.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For Prototype, verify the active Worker and binding paths on an isolated deployment before exit. Keep non-serving fixtures explicitly scoped. Apply this to each selected role before sign-off. See [Kratos OBS-v1](../../observability.md#task-observe).
