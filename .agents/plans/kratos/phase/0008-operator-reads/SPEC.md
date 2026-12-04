# 0008 · Technical specification

## Contract

Qualify private operator identity list and detail behavior with exact tenant projection, stable pagination and no credential exposure. W-008 has hosted evidence and #223 completion on the reported pins. Reuse that proof only after checking the current operator bindings, projections and schema.

## Scope and preconditions

Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence.

0003/0005 contracts and 0006 for hosted runs, independently scoped operator authority, role verification and two synthetic tenants. Match the operator version, reader grants, tenant/schema and projections to the published hosted receipt. Provide the actual private list operation to the management workload.

## Observable behavior

- List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

## Denial and failure boundary

Broad route exposure, unstable cursor, unexpected fields, cross-tenant visibility, use of a credential-reading runtime profile or uncertain cleanup blocks even a read-only pass. Public Admin, writes, unrestricted filter/detail expansion, command console behavior and routine production access are excluded.

## Reference scenario

Two rows tied on timestamp page in stable order and a known identity without credential or session children remains visible.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Private operator read evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-operator-reads.md#hosted-evidence)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
