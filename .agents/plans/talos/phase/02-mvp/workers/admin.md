# Talos Admin · MVP SPEC

**First deployed as a dedicated private serving Worker at MVP.** Protected MaPi operator intake is its sole caller. Its response represents a terminal outcome on the current primary, settled by MaPi Owner.

[PoC](../../00-poc/workers/admin.md) → [Prototype](../../01-prototype/workers/admin.md) → **MVP** → [Production](../../../../../../docs/src/talos/workers/admin.md)

## Stage contract

Expose `TALOS_ADMIN` → `TalosAdmin.execute(call, input)` for the canonical bounded request and ephemeral operator context. Use `authorizeRead` for list/detail. Use `prepare` for issue, rotate, revoke and rotation receipt lookup. Carry method, observed origin, project, principal, action, digest, route generation, nonce and deadline through the appropriate grants. A signed read grant cannot invoke a prepared command. Return 201 and one fresh secret only after settlement, metadata and Location on identical issue replay, 204 on fresh revoke, and 503 while the outcome is unknown. Apply no-store at protected intake.

## Callers, bindings and state

Bind `MAPI_ADMIN_OWNER` for authorization, prepare, scoped inspect/cancel and settlement, and `TALOS_MANAGEMENT` for execute, inventory, resolve and cancel. Owner checks session, CSRF and current Keto projection. Authority journals the local disposition. Admin, Owner and Authority pin the same-primary receipt profile in the release record. Owner verifies project, nonce, argument/result digests, status, writer generation and terminal disposition before clearing the barrier. Production readers require a Control-sealed proof for access-affecting changes. A missing nonce cannot release the barrier. Admin owns no DO, secret, Queue or Workflow and has no public route. Pin the actual private script/version and binding identities. [Shared collaborator contracts](../../../../../../docs/src/talos/service-contracts.md#collaborator-contracts)

## Qualification for Production

**Exit MVP.** On the exact candidate and two projects, drop the Authority reply and then, separately, the owner settle reply. Resolve one result per nonce. Check unauthorized receipt absence, zero effects on policy/dependency failure, sanitized inventory and redacted Logpush delivery. Exercise ADM-1, ADM-2, TEL-1 and TEL-2 through firing and clearing. Record matched W-005/W-006 evidence. **Admit Production.** Demonstrate that the owner settles access-affecting results only with the signed, independently sealed disposition, including cancellation after restore. Rehearse rollback with outstanding intents and mixed-version receipt readers. [Admin alerts and release](../../../../../../docs/src/talos/workers/admin.md#observability-and-operational-qualification)

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#lifecycle-intent-and-inventory) · [Owning task](../../../delivery/implementation-tasks.md#task-admission) · [Stage gate](../../../delivery/implementation-tasks.md#gate-mvp)
