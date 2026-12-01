# F-003 Scoped administrator list and continuation in Keto PoC

[F-003 inventory](../../FEATURES.md#f-003) · [Milestone hub](../../milestone/00-poc.md)

## Delivery

Capture the pinned Keto REST contract oracle.

## Builds on

Start from [E-04](../../docs/assessment.md#e-04) · [E-08](../../docs/assessment.md#e-08). Prerequisite evidence includes verified list scope and hosted admin integration.

## Implementation

1. Create a synthetic pinned Keto/Postgres fixture that drives the actual generated Go HTTP client and tests explicit method and path variants with redirects disabled. Capture canonical request and response shapes, booleans versus status errors, tuple writes, pagination, invalid inputs and bounds.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) Record deterministic normalized goldens for the advertised contract. Include GET and POST status variants, an atomic patch fixture, no-matching tuples, cursor behavior and a reproducible invocation.
  - **Call all four Check routes**. Allow yields 200 with allowed true. Deny yields 403 with allowed false on the status-mirroring route and 200 with allowed false on the OpenAPI route
  - **Test path variants without redirects**. Record exact native statuses and redirects. The target private adapter accepts only declared routes and never redirects a write or exposes these paths at the public frontend
  - **Canonical tuple mutation round trip**. PUT yields 201 plus a scoped locator and expected tuple. PATCH and DELETE return 204 after durable success. The final read shows exactly the committed changes
  - **Check the upstream no-child listing**. Tuple list yields only matches and a continuation when appropriate. The no-child list has no rows and no next page. The separate check returns deny

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-002](../../docs/github-issues.md#w-002). Existing references [#146](../../docs/existing-work.md#issue-146) · [#149](../../docs/existing-work.md#issue-149).

Open question. Target Admin mount, continuation and order. Hold the milestone gate for cursor scope, empty behavior or acl gap. Estimated size L.

## Other milestones for this item

[MVP](../../phase/02-mvp/f-003-administrator-list.md)
