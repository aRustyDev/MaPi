# Private Kratos operator read prototype

`KratosOperator` is a named service entrypoint with no public route. Its injected `ROUTES` and `AUTH` private service bindings must be authoritative: `resolve(projectId)` returns the current scope and `authorize(operator, scope, action)` returns the boolean decision. `OperatorRoutes` provides the former by reading the existing project binding and verifying the active project registry route. The caller's project is only a selector; the origin and organization come from trusted stored routing. No authorization implementation is included: the caller's operator credential must be interpreted by a separately bound authorization service, not by this adapter.

The configured `DATABASE_ID` must name the same organization database as the cache-disabled `KRATOS_POSTGRES` Hyperdrive binding. Hyperdrive cache configuration cannot be established or verified from a binding in Worker code and must be verified during deployment. The read opens a fresh client and holds shared project and database ownership locks through the transaction. It returns only ID, state, schema ID, and timestamps, and validates an exact scope-bound keyset cursor against an owned boundary row. The route and authorization are rechecked before release, but the external authorities are not atomically fenced with the SQL transaction. Sibling projects mapped to an organization share its identities. Pagination is not a snapshot; deletion of the boundary invalidates a cursor.

Install the pinned driver with `npm ci --prefix src/workers/kratos/operator`. With Docker and a checksum-verified Kratos v26.2.0 binary, run:

```sh
src/workers/kratos/operator/test-local.sh /path/to/kratos /path/to/wrangler
```

The harness uses disposable stock-migrated PostgreSQL and local workerd, synthetic identities, and synthetic route and authorization bindings. It checks the named operator service binding, tied microsecond timestamps and two-row pages, zero-session identities, unknown foreign detail, operator denial, wrong database routing and projection. It does not prove deployed authorization, cache-disabled Hyperdrive configuration, authoritative route transitions, or hosted isolation; W-008 remains open. `test.wrangler.jsonc`, `engine.wrangler.jsonc`, and the HTTP fixture exist solely for this local test and are not deployment configurations.
