# F-001 Scoped permission checks and OPL in Keto PoC

[F-001 inventory](../../FEATURES.md#f-001) · [Milestone hub](../../milestone/00-poc.md)

## Delivery

Capture the pinned Keto REST contract oracle.

## Builds on

Start from [E-02](../../docs/assessment.md#e-02) · [E-05](../../docs/assessment.md#e-05). Prerequisite evidence includes pinned artifact and verified caller context.

## Implementation

1. Create a synthetic pinned Keto/Postgres fixture that drives the actual generated Go HTTP client and tests explicit method and path variants with redirects disabled. Capture canonical request and response shapes, booleans versus status errors, tuple writes, pagination, invalid inputs and bounds.

## Acceptance evidence

The local scoped adapter report records synthetic workerd evidence and its limits. Hosted and product policy validation remain open. [Local scoped adapter report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-scoped-local.md)

- [W-002](../../docs/github-issues.md#w-002) Record deterministic normalized goldens for the advertised contract. Include GET and POST status variants, an atomic patch fixture, no-matching tuples, cursor behavior and a reproducible invocation.
  - **Call all four Check routes**. Allow yields 200 with allowed true. Deny yields 403 with allowed false on the status-mirroring route and 200 with allowed false on the OpenAPI route
  - **Test path variants without redirects**. Record exact native statuses and redirects. The target private adapter accepts only declared routes and never redirects a write or exposes these paths at the public frontend
  - **Canonical tuple mutation round trip**. PUT yields 201 plus a scoped locator and expected tuple. PATCH and DELETE return 204 after durable success. The final read shows exactly the committed changes
  - **Check the upstream no-child listing**. Tuple list yields only matches and a continuation when appropriate. The no-child list has no rows and no next page. The separate check returns deny

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-002](../../docs/github-issues.md#w-002). Existing references [#146](../../docs/existing-work.md#issue-146) · [#149](../../docs/existing-work.md#issue-149).

Open question. Supported OPL flags, cancellation and graph breadth. Hold the milestone gate for unsafe or unclassified decision differences. Estimated size L.

## Other milestones for this item

[Prototype](../../phase/01-prototype/f-001-permission-check.md) · [MVP](../../phase/02-mvp/f-001-permission-check.md)
