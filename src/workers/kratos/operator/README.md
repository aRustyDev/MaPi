# Private Kratos operator reads

`KratosOperator` is a named service entrypoint with no public route. Its injected `ROUTES` and `AUTH` private service bindings must be authoritative: `resolve(projectId)` returns the current scope and `authorize(operator, scope, action)` returns the boolean decision. `OperatorRoutes` provides the former by reading the existing project binding and verifying the active project registry route. The caller's project is only a selector; the origin and organization come from trusted stored routing. The staging package supplies `StageOperatorAuth` as the authorization service. It accepts a 32-byte random base64url credential through the private RPC call and compares its SHA-256 digest with the configured digest. The credential permits list and detail for one exact project, organization, database, origin, object name, generation, schema ID, and schema version. Acquire the credential through the approved secret workflow and pass it directly to the private caller.

The configured `DATABASE_ID` must name the same organization database as the cache-disabled `KRATOS_POSTGRES` Hyperdrive binding. Hyperdrive cache configuration cannot be established or verified from a binding in Worker code and must be verified during deployment. The read opens a fresh client and holds shared project and database ownership locks through the transaction. It returns only ID, state, schema ID, and timestamps, and validates a keyset cursor containing a fixed SHA-256 fingerprint of explicit UTF-8 scope fields and the owned boundary row. SQL validates the binding generation and schema version and reads only identities using the bound schema ID. Only the fingerprint and the keyset fields are encoded in the cursor. The connection, lock, statement, idle transaction, and authority calls have bounded deadlines. The route and authorization are rechecked before release, but the external authorities are not atomically fenced with the SQL transaction. Sibling projects mapped to an organization share its identities. Pagination is not a snapshot; deletion of the boundary invalidates a cursor.

Install the pinned driver with `npm ci --prefix src/workers/kratos/operator`. With Docker and a checksum-verified Kratos v26.2.0 binary, run:

```sh
src/workers/kratos/operator/test-local.sh /path/to/kratos /path/to/wrangler
```

The harness uses disposable stock-migrated PostgreSQL and local workerd. The synthetic route fixture calls the real staging authorization entry point for the main project. The checks cover tied microsecond timestamps, two-row pages, zero-session identities, foreign detail, wrong credentials, stale schemas, and the projected fields. The separate authority test verifies the routed scope and default HTTP response in workerd.

```sh
node --test src/workers/kratos/operator/stage-authority.test.mjs
```

The two Wrangler configs used by the local test and its HTTP fixture belong to the disposable test. The [operator evidence](../../../../docs/src/reports/kratos-operator-reads.md) records the environment and remaining hosted checks.

The lock queries require PostgreSQL `SELECT` on the projected tables and `UPDATE` on at least one column of each locked binding and database table. The local role grants `SELECT` only on projected identity columns and the join and binding columns. It also uses column-level `UPDATE (generation)` on `mapi_identity_binding` and `UPDATE (organization)` on `mapi_identity_database`; these are still real write privileges and require a dedicated role and an approved deployment grant policy. Do not treat this role as read-only. The synthetic fixture tests both the initial and post-read authority deadline; the latter executes while the transaction holds the shared locks. The fixture also terminates the PostgreSQL backend during a held authority check and confirms that the result is discarded and a subsequent read succeeds.

## Prepare a private staging package

Supply an absolute input path to a reviewed JSON file and an absolute output path to a new directory.

```sh
node src/workers/kratos/operator/prepare-stage.mjs /private/input/operator-stage.json /private/output/operator-stage
```

The input fields are `account`, `hyperdrive`, `lane` (`primary` or `secondary`), `registry` (the Worker that owns the active registry and bindings), `credentialSha256`, and `scope`. The scope object uses `projectId`, `orgId`, `database`, `origin` (canonical HTTPS origin), `objectName`, `generation`, `schemaId`, and `schemaVersion`. Configure the digest of a new independently generated secret for each exact scope. Store the raw credential only in the approved secret store.

The generator writes `authority.json` and `engine.json` with their public endpoints disabled. Use an approved private caller bound to the engine's named `KratosOperator` entry point. The authority resolves the scope from the named registry and independently verifies that it permits the operation. Give the engine a dedicated Hyperdrive connection and review its TLS, cache settings, origin and role grants before deploying. A successful dry run verifies packaging. Hosted evidence requires list and detail through the deployed named binding, against both actual tenant routes and their dedicated databases.

## Private two-tenant smoke

The read-only smoke runner uses a loopback-only gated Wrangler proxy bound to the named primary and secondary staging operator services. It reads a private fixture document from standard input and does not provision or delete identities. Provision an otherwise empty synthetic inventory in each tenant first, then provide three active bound-schema identities in ascending `(created_at,id)` order; the first two must have exactly equal creation timestamps. Give one of those identities no sessions. Also provision one owned identity with a different schema and select a nonexistent UUID. All ten UUIDs must be distinct across the two tenants. Independently verify the zero-session fixture and physical cleanup using the approved database workflow; the operator's redacted API cannot prove either.

Supply the approved scoped `CLOUDFLARE_API_TOKEN` through the environment. The proxy uses an isolated temporary Wrangler configuration, so it does not rely on the user's Wrangler login files. Keep the fixture file private; never put credentials in command arguments, logs, or checked-in files. The JSON shape is:

```json
{
  "account": "<32-lowercase-hex-account-id>",
  "tenants": [
    {"projectId":"<primary-project>","operator":"<43-character-base64url-credential>","schemaId":"<bound-schema>","identities":["<uuid-1>","<uuid-2>","<uuid-3>"],"zeroSessionId":"<uuid-1>","otherSchemaId":"<owned-other-schema-uuid>","missingId":"<absent-uuid>"},
    {"projectId":"<secondary-project>","operator":"<43-character-base64url-credential>","schemaId":"<bound-schema>","identities":["<uuid-4>","<uuid-5>","<uuid-6>"],"zeroSessionId":"<uuid-4>","otherSchemaId":"<owned-other-schema-uuid>","missingId":"<absent-uuid>"}
  ]
}
```

```sh
node src/workers/kratos/operator/smoke-remote.mjs before /absolute/path/to/wrangler < /private/path/fixture.json
# Run the separately authorized fixture cleanup and physical database audit.
node src/workers/kratos/operator/smoke-remote.mjs after /absolute/path/to/wrangler < /private/path/fixture.json
```

The `before` phase verifies the exact two-page inventories, tied timestamp, each exact detail and projection, cross-tenant and wrong-schema detail, nonexistent IDs, wrong credentials, wrong project and cross-scope cursors. The `after` phase verifies all six permitted IDs are absent and both visible inventories are empty. Failures are deliberately reported without fixture data. Before every request carrying a gate or credential, the runner sends an unauthenticated random challenge and verifies the listener’s HMAC using the per-run gate; a generic local HTTP response cannot pass readiness. It also checks that its Wrangler child remains alive. The proxy uses dynamically selected loopback ports, an ephemeral gate, and the fixed private service names generated by `prepare-stage.mjs`; it does not deploy a Worker. No physical deletion or hosted qualification is implied by a passing read-only check.

For the disposable local version, install the operator package dependencies and run `node src/workers/kratos/operator/smoke-local.test.mjs /path/to/stock-kratos /path/to/wrangler`. It creates and removes two local stock-migrated PostgreSQL databases and uses local workerd, synthetic route bindings, and the real private operator and staging authorization entrypoints. It is not hosted evidence and does not exercise the deployed registry resolver.
