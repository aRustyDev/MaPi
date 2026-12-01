# C-001 Pinned Go/Wasm and OPL runtime in Keto PoC

[C-001 inventory](../../CAPABILITIES.md#c-001) · [Milestone hub](../../milestone/00-poc.md)

## Delivery

Record the active MaPi Keto implementation baseline · Capture the pinned Keto REST contract oracle.

## Builds on

Start from [E-01](../../docs/assessment.md#e-01) · [E-05](../../docs/assessment.md#e-05) · [E-06](../../docs/assessment.md#e-06). Prerequisite evidence includes selected community pin or verified existing fork.

## Implementation

1. Link the in-progress ref, supported edition, build SHA, OPL policy digest, migration head, host ABI, role mode, environment class and current test evidence. Map completed and unverified outcomes to existing delivery trackers. Capture the approval disposition recorded in #150 as a separate review state.
2. Create a synthetic pinned Keto/Postgres fixture that drives the actual generated Go HTTP client and tests explicit method and path variants with redirects disabled. Capture canonical request and response shapes, booleans versus status errors, tuple writes, pagination, invalid inputs and bounds.

## Acceptance evidence

- [W-001](../../docs/github-issues.md#w-001) A reviewer can locate or reproduce the exact candidate from a redacted record. Each criterion states its evidence level. Missing artifacts have a named owner and an actionable retrieval or verification step.
- [W-002](../../docs/github-issues.md#w-002) Record deterministic normalized goldens for the advertised contract. Include GET and POST status variants, an atomic patch fixture, no-matching tuples, cursor behavior and a reproducible invocation.
  - **Call all four Check routes**. Allow yields 200 with allowed true. Deny yields 403 with allowed false on the status-mirroring route and 200 with allowed false on the OpenAPI route
  - **Test path variants without redirects**. Record exact native statuses and redirects. The target private adapter accepts only declared routes and never redirects a write or exposes these paths at the public frontend
  - **Canonical tuple mutation round trip**. PUT yields 201 plus a scoped locator and expected tuple. PATCH and DELETE return 204 after durable success. The final read shows exactly the committed changes
  - **Check the upstream no-child listing**. Tuple list yields only matches and a continuation when appropriate. The no-child list has no rows and no next page. The separate check returns deny

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-001](../../docs/github-issues.md#w-001). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#149](../../docs/existing-work.md#issue-149) · [#150](../../docs/existing-work.md#issue-150).
- [W-002](../../docs/github-issues.md#w-002). Existing references [#146](../../docs/existing-work.md#issue-146) · [#149](../../docs/existing-work.md#issue-149).

Open question. Active branch, host bridge, policy compilation options. Hold the milestone gate for build and policy drift from approved artifacts. Estimated size L.

## Other milestones for this item

[Prototype](../../phase/01-prototype/c-001-runtime-and-policy.md) · [MVP](../../phase/02-mvp/c-001-runtime-and-policy.md)
