# Talos MVP plan

After W-002 through W-004, verify the private machine route and operator credential boundary on two hosted projects. Record the deployment commitment before running the W-006 load and redaction checks on the same candidate.

## Exit criteria

Two isolated hosted projects pass the machine-route credential and delegated permission matrix. Rejected operations cause zero handler starts and zero durable mutations. A staged load and failure run meets the proposed bounds or records the approved cohort limit with evidence.

[Feature allocations](features.md) · [Worker contracts](spec.md) · [Implementation tasks](tasks.md) · [Milestone and issue ownership](../../milestone/02-mvp.md) · [Workstream roadmap](../../ROADMAP.md) · [Delivery sequence](../../delivery/index.md)

## Architecture decisions

- [ADR 0001 · Pinned OSS runtime and project-owned SQLite](../../../../../docs/src/adrs/talos/0001-private-runtime-and-project-storage.md)
- [ADR 0002 · Private Worker responsibilities by phase](../../adrs/0002-private-worker-responsibilities.md)
- [ADR 0003 · Scoped Admin grants and replay-safe key lifecycle](../../adrs/0003-authorized-lifecycle-and-replay.md)
- [ADR 0005 · Synchronous expiry and fenced maintenance](../../adrs/0005-synchronous-expiry-and-maintenance.md)
- [ADR 0006 · Machine admission at the protected resource owner](../../adrs/0006-machine-admission-and-final-fence.md)
- [ADR 0007 · Transactional lifecycle audit and asynchronous export](../../adrs/0007-transactional-audit-and-export.md)
- [ADR 0008 · Qualification tied to the serving deployment](../../../../../docs/src/adrs/talos/0008-exact-candidate-qualification.md)
