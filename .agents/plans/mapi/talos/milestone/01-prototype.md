# Talos · Prototype

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/11)

## Prove the lifecycle and storage boundary

Use the existing #145 deliverable to exercise issuance, metadata, rotation, revocation and restart safely from two scoped project fixtures.

## Exit gate

The approved artifact passes the lifecycle cases, including lost replies and concurrent rotations. Identical issue retries reveal metadata only. Rotation and revoke establish the intended deny boundary, and namespace, pagination and no-history fixtures pass.

## Sequence and dependencies

Existing delivery authority and evidence come from [#145](https://github.com/aRustyDev/MaPi/issues/145).

- [W-002](../docs/github-issues.md#w-002) Prove safe Talos issuance and rotation after ambiguous replies · after [W-001](../docs/github-issues.md#w-001) · [#195](https://github.com/aRustyDev/MaPi/issues/195). Production ingress and recovery remain open. [Local issuance ownership evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-local-poc.md#private-issuance-ownership-increment) · [Local rotation response-loss evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-local-poc.md#private-rotation-receipt-and-response-loss)

- [W-003](../docs/github-issues.md#w-003) Verify Talos tenant-scoped list and detail contracts · after [W-001](../docs/github-issues.md#w-001) · [#196](https://github.com/aRustyDev/MaPi/issues/196)

- [W-004](../docs/github-issues.md#w-004) Prove Talos expiry and last-used maintenance stay outside authorization · after [W-002](../docs/github-issues.md#w-002), [W-003](../docs/github-issues.md#w-003) · [#197](https://github.com/aRustyDev/MaPi/issues/197)

Lifecycle and listing evidence can proceed in parallel once their shared contract is frozen.

The combined candidate passed the documented local fixtures for W-001 through W-004 across two projects. The report records the source and artifact pins, generated SDK comparison, transport-loss and replay cases, inventory checks, and the delayed maintenance fence. Hosted MaPi authorization and load qualification proceed through the MVP milestone. [Combined prototype evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md)

## Phase plans

- [F-001 Issue, rotate and revoke machine keys](../phase/01-prototype/f-001-issued-key-lifecycle.md)
- [F-002 List and inspect issued key metadata](../phase/01-prototype/f-002-key-inventory.md)
- [F-003 Authenticate machine routes and enforce scope](../phase/01-prototype/f-003-machine-request.md)
- [F-004 Expiry, last-used and operator controls](../phase/01-prototype/f-004-operations.md)
- [C-001 Pinned release, client and route conformance](../phase/01-prototype/c-001-wire-provenance.md)
- [C-002 Project-scoped durable key and policy authority](../phase/01-prototype/c-002-project-authority.md)
