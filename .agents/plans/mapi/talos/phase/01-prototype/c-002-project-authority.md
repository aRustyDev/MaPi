# C-002 Project-scoped durable key and policy authority

[Talos · Prototype](../../milestone/01-prototype.md) · [Inventory](../../CAPABILITIES.md#c-002)

## Delivery

Prove the lifecycle and storage boundary for the project-scoped durable key and policy authority surface.

## Builds on

[Talos · PoC](../../phase/00-poc/c-002-project-authority.md)

Prerequisite work uses qualified storage and one owner per project.

## Implementation

1. Under the existing port, enforce scoped issuance replay and an atomic rotation. Implement the explicit MaPi duplicate-request rules and redacted recovery for a lost rotation response. Preserve one-time secret delivery.
2. Freeze pagination on the mounted list API and comparison client. Check network, actor and status filters, stable ordering, same-scope cursors and detail projection. Reject filter changes on a cursor as an explicit MaPi extension.
3. Keep expiry checks on the synchronous verify path. Bound last-used updates and expiry sweeps, scope maintenance to a project and generation, and prevent stale wake-ups from rewriting lifecycle status.

## Acceptance evidence

- [W-002](../../docs/github-issues.md#w-002) Concurrent and post-commit response-loss cases leave at most one successful successor per rotation. Receipt metadata never returns the secret on replay. Fresh checks deny the old key after success and repeated revoke yields the documented terminal conflict.
  - **Lost issue response and request-ID ownership**. Stable same-owner replay returns the same ID and Location with no secret. Changed body and different same-project owner conflict without disclosure. The other project receives only its own record
  - **Concurrent rotation and reply loss**. Exactly one successor is active, its secret is emitted once, and old key verification denies. A repeated rotation returns a terminal error. No automatic second rotation occurs
  - **Ambiguous revoke versus a fresh duplicate**. The initial success is 204 when observed. A repeated revoke reports the pinned conflict and retained detail is revoked. Future verify denies
- [W-003](../../docs/github-issues.md#w-003) Fixtures compare the exact paged ordered IDs, including unused and revoked keys when in scope, and the successful empty page independently of detail and foreign-key access. Every non-mint read lacks the secret.
  - **Traverse keyset pages**. Only expected IDs appear once in descending key ID order. MaPi rejects changed filter or project tokens. Status without actor returns the pinned validation error
  - **Read unused key and empty project**. Own unused key appears with no fabricated usage. Empty list succeeds without a next token. Only authorized detail returns a record and neither projection contains the secret
- [W-004](../../docs/github-issues.md#w-004) At the expiry boundary, verification denies before any sweep. A delayed last-used write after revoke and object restart leaves the key terminal and never creates a missing record.
  - **Verify across expiry and delayed flush**. Expiry denies independently of sweep. Revoked key stays terminal. Old work updates no status or foreign project

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-002](../../docs/github-issues.md#w-002) Prove safe Talos issuance and rotation after ambiguous replies. Plan dependency [W-001](../../docs/github-issues.md#w-001). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).
- [W-003](../../docs/github-issues.md#w-003) Verify Talos tenant-scoped list and detail contracts. Plan dependency [W-001](../../docs/github-issues.md#w-001). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).
- [W-004](../../docs/github-issues.md#w-004) Prove Talos expiry and last-used maintenance stay outside authorization. Plan dependency [W-002](../../docs/github-issues.md#w-002), [W-003](../../docs/github-issues.md#w-003). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).

Remaining question concerns hosted transaction bridge, scope freshness and restore proof.

## Other milestones

[Talos · PoC](../../phase/00-poc/c-002-project-authority.md) · [Talos · MVP](../../phase/02-mvp/c-002-project-authority.md) · [Talos · Production](../../phase/03-production/c-002-project-authority.md)
