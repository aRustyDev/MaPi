# F-002 · Bearer OIDC and independent relying parties

[Production milestone](../../milestone/04-production.md) · [Inventory entry](../../FEATURES.md#f-002)

## Objective

Verify the approved bearer issuer on the assembled release.

## Implementation and prior evidence

Build on the [MVP plan](../02-mvp/f-002-bearer-issuer.md) for this item and the [source contract](../../docs/source-spec.md).

Run the retained protocol and recovery checks using the final issuer and authority versions.

## Acceptance evidence

Document exact claims, session revocation, rollback credential behavior and independent recovery before the rollout decision.

## Tracked work and blockers

Use the current component outcomes and the dependency order in the production issue index. Existing issues below remain the authority for their own gates.

Existing evidence and dependencies [#128](../../docs/existing-work.md#issue-128), [#134](../../docs/existing-work.md#issue-134), [#135](../../docs/existing-work.md#issue-135), [#164](../../docs/existing-work.md#issue-164), [#170](../../docs/existing-work.md#issue-170).

Integrated production work [W-001](../../docs/github-issues.md#w-001), [W-002](../../docs/github-issues.md#w-002), [W-003](../../docs/github-issues.md#w-003), [W-005](../../docs/github-issues.md#w-005).

Other plans for this item [PoC](../00-poc/f-002-bearer-issuer.md) · [MVP](../02-mvp/f-002-bearer-issuer.md).
