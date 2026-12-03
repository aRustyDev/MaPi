# Keto PostgreSQL Check oracle

This local fixture tests the pinned Keto v26.2.0 generated Go client and native
canonical Check routes against a disposable PostgreSQL database. It inserts one
synthetic direct relation and compares allow and deny for GET and POST on both
Check paths, without following redirects.

Prerequisites: Node 24+, Go 1.26.9 with C compiler, Docker with the local
`postgres:15.7-alpine` image, just, and access to the pinned Keto source archive
and Go modules if they are not cached. From the repository root:

```sh
just -f src/experiments/keto-postgres-oracle/.justfile verify
```

The fixture permits only a local Unix-socket Docker endpoint on macOS or Linux.
It starts a fresh container bound to loopback, applies Keto's native
migrations, starts local read and write listeners and removes the container and
temporary state on exit. It writes a generated-client probe under the ignored
`.mapi/keto-sqlite-do/source` checkout. It does not target a hosted service.
[Evidence and limitations](../../../docs/src/reports/keto-postgres-check-oracle.md).
