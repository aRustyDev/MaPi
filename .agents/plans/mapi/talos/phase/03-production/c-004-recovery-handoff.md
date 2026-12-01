# C-004 Lifecycle fencing, recovery and release ownership

[Talos · Production](../../milestone/03-production.md) · [Inventory](../../CAPABILITIES.md#c-004)

## Delivery

Prove recovery and hand off the Talos lane for the lifecycle fencing, recovery and release ownership surface.

## Builds on

[Talos · MVP](../../phase/02-mvp/c-004-recovery-handoff.md)

Prerequisite work uses approved durable recovery and project-control fence.

## Implementation

1. Test the selected durable recovery mechanism with an earlier backup, a later acknowledged revoke and scope change, independent observation and primary replacement. Keep authentication fenced until state and key epochs are verified.
2. Document one writer per project, the exact Talos and MaPi artifacts, approved cohort and owners. Rehearse a scoped handoff, canary hold, re-keying, and rollback after a known mutation.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Restore the exact lifecycle outcomes and policy generation against the independently retained receipts. The revoked key and superseded scope never dispatch after fencing and verified reopen. RPO is zero acknowledged access-affecting mutations and isolated RTO is at most 60 minutes.
  - **Restore a post-backup revoke and policy edit**. Restore exact acknowledged records within 60 minutes. The revoked key and old rotation key deny. The replacement allows only its retained scope. If continuity cannot be established the project stays fenced
- [W-008](../../docs/github-issues.md#w-008) Recorded rehearsal shows that resumed requests see the highest acknowledged lifecycle generation and earlier state cannot reauthorize a revoked key. The Talos go or hold memo links evidence for the combined MaPi release.
  - **Fence and resume after a rollback attempt**. Queued calls do not run automatically. Admitted mutations resolve once. Old keys remain denied and authorized metadata/history remain available after reopen

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) Prove an acknowledged Talos revoke survives primary loss. Plan dependency [W-006](../../docs/github-issues.md#w-006). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#188](https://github.com/aRustyDev/MaPi/issues/188).
- [W-008](../../docs/github-issues.md#w-008) Rehearse Talos authority handoff and publish its release gate. Plan dependency [W-007](../../docs/github-issues.md#w-007). Existing issue gates [#131](https://github.com/aRustyDev/MaPi/issues/131) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#189](https://github.com/aRustyDev/MaPi/issues/189).

Remaining question concerns replacement primary and rollback across generations.

## Other milestones

[Talos · MVP](../../phase/02-mvp/c-004-recovery-handoff.md)
