# C-002 Project-scoped durable key and policy authority

[Talos · Production](../../milestone/03-production.md) · [Inventory](../../CAPABILITIES.md#c-002)

## Delivery

Prove recovery and hand off the Talos lane for the project-scoped durable key and policy authority surface.

## Builds on

[Talos · MVP](../../phase/02-mvp/c-002-project-authority.md)

Prerequisite work uses qualified storage and one owner per project.

## Implementation

1. Test the selected durable recovery mechanism with an earlier backup, a later acknowledged revoke and scope change, independent observation and primary replacement. Keep authentication fenced until state and key epochs are verified.

## Acceptance evidence

- [W-007](../../docs/github-issues.md#w-007) Restore the exact lifecycle outcomes and policy generation against the independently retained receipts. The revoked key and superseded scope never dispatch after fencing and verified reopen. RPO is zero acknowledged access-affecting mutations and isolated RTO is at most 60 minutes.
  - **Restore a post-backup revoke and policy edit**. Restore exact acknowledged records within 60 minutes. The revoked key and old rotation key deny. The replacement allows only its retained scope. If continuity cannot be established the project stays fenced

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-007](../../docs/github-issues.md#w-007) Prove an acknowledged Talos revoke survives primary loss. Plan dependency [W-006](../../docs/github-issues.md#w-006). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#188](https://github.com/aRustyDev/MaPi/issues/188).

Remaining question concerns hosted transaction bridge, scope freshness and restore proof.

## Other milestones

[Talos · PoC](../../phase/00-poc/c-002-project-authority.md) · [Talos · Prototype](../../phase/01-prototype/c-002-project-authority.md) · [Talos · MVP](../../phase/02-mvp/c-002-project-authority.md)
