# F-003 Scoped administrator list and continuation in Keto MVP

[F-003 inventory](../../FEATURES.md#f-003) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Verify scoped Admin list completeness, empties, and continuation · Measure hosted Keto isolation, contention, and telemetry.

## Builds on

Build on the [PoC plan](../../phase/00-poc/f-003-administrator-list.md). Prerequisite evidence includes verified list scope and hosted admin integration.

## Implementation

1. Add list-specific cases to the hosted Admin harness. Derive actual MaPi route mounts from the candidate and run its normal client. Use stable page boundaries and opaque continuation via the adapter. Include fixtures with no children, duplicate identities across projects and a grant revoked between page requests.
2. Run a Keto-only staged soak with synthetic controls, restart, revocation under load, one overloaded/expensive graph, and one unaffected project. Bind admission, query, transaction and audit telemetry together. Publish usage, bundle, CPU, memory, and latency with candidate identifiers and the selected capacity budget.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006) Verify exact visible administrator IDs and bounds across pages, an empty success for an authorized empty project, and point denial for a separate known principal without a grant. Policy or grant revision mismatch forces a restart of the listing when a cursor cannot be honored safely.
  - **Walk all administrator pages**. Exact scoped administrators appear once. Cross-scope or filter replay fails without data. Graph revision mismatch returns a typed restart signal if no immutable snapshot exists
  - **List a project with no administrators**. Own empty project yields a successful empty list without continuation. Foreign access returns scoped denial. The point check denies the ungranted principal
- [W-007](../../docs/github-issues.md#w-007) Store per-operation p50/p95/p99, errors, retries, SQL work, connection use, overhead and redaction evidence for the declared fixture. The proposed fixture has two tenants, four projects and 25,000 tuples per project. Run the hot project for 30 minutes at 15 checks/s, two lists/s and one grant mutation/s. Record same-region results against proposed check p95 ≤125 ms, write p95 ≤400 ms and at least 25% isolate memory headroom. Identify fail-closed overload behavior and obtain disposition for misses. No stale allow or data leak is acceptable.

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Local candidate

A [private Keto-authorized cursor candidate](../../../../../../docs/src/reports/admin-list-cursor-local.md) has local route evidence including graph and policy revisions and a typed restart. Capacity, recovery, relocation and hosted qualification remain open.

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#72](../../docs/existing-work.md#issue-72) · [#146](../../docs/existing-work.md#issue-146) · [#148](../../docs/existing-work.md#issue-148).
- [W-007](../../docs/github-issues.md#w-007). After [W-005](../../docs/github-issues.md#w-005) · [W-006](../../docs/github-issues.md#w-006). Existing references [#130](../../docs/existing-work.md#issue-130) · [#140](../../docs/existing-work.md#issue-140) · [#148](../../docs/existing-work.md#issue-148).

Open question. Target Admin mount, continuation and order. Hold the milestone gate for cursor scope, empty behavior or acl gap. Estimated size L.

## Other milestones for this item

[PoC](../../phase/00-poc/f-003-administrator-list.md)
