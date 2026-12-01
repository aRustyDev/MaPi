# C-004 HTTP fixtures and scoped cursor validation in Keto MVP

[C-004 inventory](../../CAPABILITIES.md#c-004) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Verify scoped Admin list completeness, empties, and continuation.

## Builds on

Build on the [PoC plan](../../phase/00-poc/c-004-wire-and-pagination.md). Prerequisite evidence includes generated client and candidate-specific mounts.

## Implementation

1. Add list-specific cases to the hosted Admin harness. Derive actual MaPi route mounts from the candidate and run its normal client. Use stable page boundaries and opaque continuation via the adapter. Include fixtures with no children, duplicate identities across projects and a grant revoked between page requests.

## Acceptance evidence

- [W-006](../../docs/github-issues.md#w-006) Verify exact visible administrator IDs and bounds across pages, an empty success for an authorized empty project, and point denial for a separate known principal without a grant. Policy or grant revision mismatch forces a restart of the listing when a cursor cannot be honored safely.
  - **Walk all administrator pages**. Exact scoped administrators appear once. Cross-scope or filter replay fails without data. Graph revision mismatch returns a typed restart signal if no immutable snapshot exists
  - **List a project with no administrators**. Own empty project yields a successful empty list without continuation. Foreign access returns scoped denial. The point check denies the ungranted principal

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-006](../../docs/github-issues.md#w-006). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#72](../../docs/existing-work.md#issue-72) · [#146](../../docs/existing-work.md#issue-146) · [#148](../../docs/existing-work.md#issue-148).

Open question. Pinned SDK casing and Admin continuation format. Hold the milestone gate for unknown or overbroad wire compatibility. Estimated size M.

## Other milestones for this item

[PoC](../../phase/00-poc/c-004-wire-and-pagination.md)
