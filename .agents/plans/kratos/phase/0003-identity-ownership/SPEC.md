# 0003 · Technical specification

## Contract

Prove that project, organization, database, network, schema and generation select one authoritative identity scope and one mutation receipt. Kratos owns identity and credential storage. MaPi owns scoped routing and its policy mapping. An email or client-provided ID alone confers no authority.

## Scope and preconditions

Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures.

The 0001 reference contract, 0002 transaction semantics and two isolated project or organization fixtures with a stable ownership fixture. Record the stock and owner-map revisions, schema digest and network assignments. Include both sibling projects and a different organization using the same synthetic identifier.

## Observable behavior

- Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

## Denial and failure boundary

Ambiguous identity ownership, leakage across organization or network, or acknowledging a mutation without durable ownership and receipt semantics blocks the stage. Admin Console rollout, hosted read projection, legacy identity import and production migration are excluded.

## Reference scenario

The same external identifier can correspond to different stock UUIDs under separate organizations. Replay under a different owner has an independent result.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Local Prototype evidence and requirements](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/01-prototype.md)
- [Native PostgreSQL identity ownership harness](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/identity-postgres.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
