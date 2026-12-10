# Talos Prototype plan

After W-001, qualify atomic lifecycle and scoped inventory. Exercise the Admin replay against the same requester and nonce, then test expiry across restart and a delayed maintenance alarm. Carry the accepted receipts forward with the exact profile.

## Exit criteria

The approved artifact passes the lifecycle cases, including lost replies and concurrent rotations. Identical issue retries reveal metadata only. Rotation and revoke establish the intended deny boundary, and namespace, pagination and no-history fixtures pass.

[Feature allocations](features.md) · [Worker contracts](spec.md) · [Implementation tasks](tasks.md) · [Milestone and issue ownership](../../milestone/01-prototype.md) · [Workstream roadmap](../../ROADMAP.md) · [Delivery sequence](../../delivery/index.md)

## Architecture decisions

- [ADR 0002 · Private Worker responsibilities by phase](../../adrs/0002-private-worker-responsibilities.md)
- [ADR 0003 · Scoped Admin grants and replay-safe key lifecycle](../../adrs/0003-authorized-lifecycle-and-replay.md)
- [ADR 0004 · Project-scoped inventory and signed pagination](../../adrs/0004-authoritative-inventory-and-cursors.md)
- [ADR 0005 · Synchronous expiry and fenced maintenance](../../adrs/0005-synchronous-expiry-and-maintenance.md)
- [ADR 0007 · Transactional lifecycle audit and asynchronous export](../../adrs/0007-transactional-audit-and-export.md)
