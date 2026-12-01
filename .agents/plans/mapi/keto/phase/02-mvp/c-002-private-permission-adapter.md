# C-002 Private tenant and project permission adapter in Keto MVP

[C-002 inventory](../../CAPABILITIES.md#c-002) · [Milestone hub](../../milestone/02-mvp.md)

## Delivery

Resolve ambiguous delegated-grant writes with scoped receipts · Verify scoped Admin list completeness, empties, and continuation.

## Builds on

Build on the [Prototype plan](../../phase/01-prototype/c-002-private-permission-adapter.md). Prerequisite evidence includes verified caller, #146 contract and read/write gates.

## Implementation

1. Add or verify scoped mutation keys, terminal receipts and reconciliation for createGrant and deleteGrant. The authoritative project owner must fence each write at commit, and ambiguous retries must query or resume an existing operation. Protect product state and the audit effect across interruptions.
2. Add list-specific cases to the hosted Admin harness. Derive actual MaPi route mounts from the candidate and run its normal client. Use stable page boundaries and opaque continuation via the adapter. Include fixtures with no children, duplicate identities across projects and a grant revoked between page requests.

## Acceptance evidence

- [W-005](../../docs/github-issues.md#w-005) Lose an acknowledged reply, retry the same key, change the body, and reuse the key as an unrelated owner. Verify one terminal result, one grant or revoke and exactly one success audit when committed. Pause an admitted operation before the commit check and prove a later revoke prevents mutation and audit.
  - **Revoke during an admitted Admin write**. Absent CSRF rejects before mutation. The revoked operation has no committed product change and no success audit
  - **Lose and retry a MaPi grant reply**. Same-scope replay returns the original result and produces exactly one success audit. Changed payload conflicts. Other owner never receives the original result
- [W-006](../../docs/github-issues.md#w-006) Verify exact visible administrator IDs and bounds across pages, an empty success for an authorized empty project, and point denial for a separate known principal without a grant. Policy or grant revision mismatch forces a restart of the listing when a cursor cannot be honored safely.
  - **Walk all administrator pages**. Exact scoped administrators appear once. Cross-scope or filter replay fails without data. Graph revision mismatch returns a typed restart signal if no immutable snapshot exists
  - **List a project with no administrators**. Own empty project yields a successful empty list without continuation. Foreign access returns scoped denial. The point check denies the ungranted principal

See the [compatibility matrix](../../docs/source-spec.md#compatibility-and-acceptance-matrix) for setup and actions.

## Issues and blockers

- [W-005](../../docs/github-issues.md#w-005). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#67](../../docs/existing-work.md#issue-67) · [#72](../../docs/existing-work.md#issue-72) · [#129](../../docs/existing-work.md#issue-129) · [#148](../../docs/existing-work.md#issue-148).
- [W-006](../../docs/github-issues.md#w-006). After [W-003](../../docs/github-issues.md#w-003) · [W-004](../../docs/github-issues.md#w-004). Existing references [#72](../../docs/existing-work.md#issue-72) · [#146](../../docs/existing-work.md#issue-146) · [#148](../../docs/existing-work.md#issue-148).

Open question. Claim provenance and authoritative freshness. Hold the milestone gate for untrusted scope, stale decisions or private-route exposure. Estimated size XL.

## Other milestones for this item

[Prototype](../../phase/01-prototype/c-002-private-permission-adapter.md)
