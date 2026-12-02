# F-012 · Optional Oathkeeper route policy

[Compatibility and Ory adoption milestone](../../milestone/03-parity.md) · [Inventory entry](../../FEATURES.md#f-012)

## Objective

Decide whether to enable Oathkeeper for selected protected routes.

## Implementation and prior evidence

Build on the [pinned evidence](../../docs/assessment.md) and [source specification](../../docs/source-spec.md).

Compare equivalent policy with and without the edge gate using the approved route scope. The [Oathkeeper Workers assessment](../../../../../docs/src/reports/oathkeeper-cloudflare-feasibility.md) records the proposed boundaries and qualification steps.

## Acceptance evidence

Allow/deny agree, unavailable authorization stops protected dispatch, and protocol-specific OAuth and webhook paths keep their existing verification.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Scoped availability/comparison and explicit go/no-go**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#153](../../docs/existing-work.md#issue-153).
