# F-004 · Tenant provisioning, origin routing and project isolation

[MVP milestone](../../milestone/02-mvp.md) · [Inventory entry](../../FEATURES.md#f-004)

## Objective

Prove operator provisioning and tenant separation on the hosted pilot.

## Implementation and prior evidence

Build on the [Prototype plan](../01-prototype/f-004-project-isolation.md) for this item and the [source contract](../../docs/source-spec.md).

Provision two isolated origins and publish one login configuration per project. Use independently registered clients.

## Acceptance evidence

Show correct origins, project rows, keys, issuer and sessions throughout both hosted workflows and denied cross-project access.

## Tracked work and blockers

The milestone gate applies to the exact candidate. This item's prerequisites are **Single authority, frozen generation, exact project and origin identity**. Follow the linked issues for current prerequisites and open evidence.

Existing evidence and dependencies [#37](../../docs/existing-work.md#issue-37), [#38](../../docs/existing-work.md#issue-38), [#44](../../docs/existing-work.md#issue-44), [#49](../../docs/existing-work.md#issue-49), [#50](../../docs/existing-work.md#issue-50).

Other plans for this item [PoC](../00-poc/f-004-project-isolation.md) · [Prototype](../01-prototype/f-004-project-isolation.md) · [Compatibility and Ory adoption](../03-parity/f-004-project-isolation.md) · [Production](../04-production/f-004-project-isolation.md).
