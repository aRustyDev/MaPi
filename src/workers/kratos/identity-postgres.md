# Native PostgreSQL identity experiment

The local harness exercises Kratos v26.2.0 with a trusted caller that selects one preconfigured Kratos database per organization. A singleton ownership record and a project binding are checked inside the transaction. Sibling projects in one organization share the ownership mapping.

`registry.Persister().Transaction` supplies the transaction context to `registry.IdentityManager().Create`. The owner mapping and request receipt use the same Pop connection. Kratos validation, identity insertion, owner mapping and receipt therefore commit or roll back together. A database-scoped advisory transaction lock serializes prototype writes. The receipt binds project, generation, actor, operation and request key to a SHA-256 digest of the request. The request accepts traits. The fixture schema writes a password identifier with empty configuration and yields no usable password. A replay returns the original identity. A changed request or a fresh create for an existing external ID conflicts.

The harness requires a local Docker daemon, Go 1.26.9, Kratos tag `v26.2.0` at `9d7085948039ffb8960160d4979f71527b5cf4d5`, and a checksum-verified stock binary of the same release.

```sh
src/workers/kratos/identity-postgres-test.sh /path/to/kratos-checkout /path/to/kratos
```

The harness archives the pinned source into a temporary directory, starts a disposable PostgreSQL 17 container on a loopback port, migrates two organization databases with the stock binary and cleans up on exit. The fixtures exercise independent organizations, a shared sibling mapping, idempotent replay, changed-body conflicts, actual Kratos schema validation, retry after a canceled request and forced receipt failure after identity creation. SQL assertions check Kratos identities and MaPi rows directly.

The reserved password-owner lookup calls the stock Kratos password identifier lookup, then verifies the selected database binding and the active identity and MaPi owner mapping in a transaction. Kratos concurrently hydrates identity associations, so that lookup runs outside the transaction; the final check revalidates the normalized password identifier and its network-scoped credential association. The returned value is only the identity UUID, and no HTTP endpoint is exposed.

Open work includes verification of the MaPi origin and project at dispatch, trusted database selection, mutation permissions, safe schema rollout, PostgreSQL roles, and integration with workerd and the browser flows. [Identity ownership and schema tracking](https://github.com/aRustyDev/MaPi/issues/214)

## Private identity read foundation

The native PostgreSQL prototype provides internal list and exact-ID detail functions. They require an already authenticated and authorized caller to supply trusted scope and the organization-selected registry. Each read checks and holds shared locks on the persisted project binding and organization record until its transaction completes, so a concurrent rotation waits. It includes only identities in the MaPi ownership mapping. Sibling projects in one organization share this mapping. The projection contains ID, state, schema ID, and creation and update timestamps; traits, credentials, metadata, and sessions are excluded. List uses an ascending `(created_at, id)` keyset, with a scope-bound cursor validated against an owned boundary row. Cursors are invalid after that row is removed or its creation timestamp changes. Concurrent changes are not a snapshot.

The disposable PostgreSQL test exercises tied timestamps, a two-row page, zero-session identities, foreign detail and cursor rejection, stale generation, concurrent rotation lock contention, and projection redaction. This is a database-level foundation only: no HTTP or service endpoint exposes these functions. Operator authentication and authorization, trusted database selection, workerd integration, and an approved identity schema remain required for W-008.
