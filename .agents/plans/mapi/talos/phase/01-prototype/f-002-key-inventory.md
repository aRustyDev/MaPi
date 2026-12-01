# F-002 List and inspect issued key metadata

[Talos · Prototype](../../milestone/01-prototype.md) · [Inventory](../../FEATURES.md#f-002)

## Delivery

Prove the lifecycle and storage boundary for the list and inspect issued key metadata surface.

## Builds on

[Talos · PoC](../../phase/00-poc/f-002-key-inventory.md)

Prerequisite work uses stable project identity and lifecycle rows.

## Implementation

1. Freeze pagination on the mounted list API and comparison client. Check network, actor and status filters, stable ordering, same-scope cursors and detail projection. Reject filter changes on a cursor as an explicit MaPi extension.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Fixtures compare the exact paged ordered IDs, including unused and revoked keys when in scope, and the successful empty page independently of detail and foreign-key access. Every non-mint read lacks the secret.
  - **Traverse keyset pages**. Only expected IDs appear once in descending key ID order. MaPi rejects changed filter or project tokens. Status without actor returns the pinned validation error
  - **Read unused key and empty project**. Own unused key appears with no fabricated usage. Empty list succeeds without a next token. Only authorized detail returns a record and neither projection contains the secret

[Fixture details](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003) Verify Talos tenant-scoped list and detail contracts. Plan dependency [W-001](../../docs/github-issues.md#w-001). Existing issue gates [#145](https://github.com/aRustyDev/MaPi/issues/145).

Remaining question concerns filter and cursor interoperability.

## Other milestones

[Talos · PoC](../../phase/00-poc/f-002-key-inventory.md)
