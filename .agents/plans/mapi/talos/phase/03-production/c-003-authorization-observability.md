# C-003 Private authorization and redacted operational evidence

[Talos · Production](../../milestone/03-production.md) · [Inventory](../../CAPABILITIES.md#c-003)

## Delivery

Prove recovery and hand off the Talos lane for the private authorization and redacted operational evidence surface.

## Builds on

[Talos · MVP](../../phase/02-mvp/c-003-authorization-observability.md)

Prerequisite work uses permission-adapter sign-off and synthetic telemetry fixtures.

## Implementation

1. Document one writer per project, the exact Talos and MaPi artifacts, approved cohort and owners. Rehearse a scoped handoff, canary hold, re-keying, and rollback after a known mutation.

## Acceptance evidence

- [W-008](../../docs/github-issues.md#w-008) Recorded rehearsal shows that resumed requests see the highest acknowledged lifecycle generation and earlier state cannot reauthorize a revoked key. The Talos go or hold memo links evidence for the combined MaPi release.
  - **Fence and resume after a rollback attempt**. Queued calls do not run automatically. Admitted mutations resolve once. Old keys remain denied and authorized metadata/history remain available after reopen

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-008](../../docs/github-issues.md#w-008) Rehearse Talos authority handoff and publish its release gate. Plan dependency [W-007](../../docs/github-issues.md#w-007). Existing issue gates [#131](https://github.com/aRustyDev/MaPi/issues/131) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#189](https://github.com/aRustyDev/MaPi/issues/189).

Remaining question concerns hosted latency under failure and audit sink ownership.

## Other milestones

[Talos · MVP](../../phase/02-mvp/c-003-authorization-observability.md)
