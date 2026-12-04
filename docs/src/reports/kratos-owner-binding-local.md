# Private Kratos password owner binding: local proof

This report covers the private owner lookup at the revision containing
`identity-owner-service.mjs`. It used macOS arm64, Node 26.14.0, workerd,
a disposable PostgreSQL 17 container and stock Kratos v26.2.0 at
`9d7085948039ffb8960160d4979f71527b5cf4d5`. The native binary SHA-256 was
`d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4`.

The test migrates stock Kratos, creates a synthetic password identity, and
sets up the existing MaPi owner and project binding tables. It runs the
Wrangler dry-run bundle as a private workerd service with a local Hyperdrive
binding. A restricted database role can read the columns required for the
lookup, but cannot read the password credential configuration. Shared locks
require narrowly scoped UPDATE privileges on the binding and database-owner
rows; a SELECT-only role is insufficient for PostgreSQL row locks. No hosted
roles or schema were modified.

The service returned only the owned identity ID for a matching ASCII password
identifier, including ASCII case and surrounding whitespace normalization.
Wrong organization, database, project, generation, schema, network, identifier,
inactive identity, missing owner and changed credential association returned
no identity. A revoked database privilege made the service unavailable. A held project-binding row lock caused a bounded unavailable result; a subsequent lookup succeeded after the lock was released. The transaction applies server-side lock, statement and idle-in-transaction timeouts.
The scoped-browser fixture separately passed its owner, route and session
fences with the private RPC interface. Run from the repository root after
`npm ci`, with Docker and the checksum-verified SQLite-enabled binary:

```sh
MAPI_KRATOS_BINARY=/path/to/kratos node src/workers/kratos/identity-owner-native.test.mjs
node src/workers/kratos/scoped-browser-test.mjs
```

The password lookup deliberately rejects non-ASCII identifiers. Kratos uses
Go Unicode lowercasing and whitespace handling, so this is a fail-closed local
slice, not complete identifier parity or an approved pilot restriction. [Exact Unicode normalization #392](https://github.com/aRustyDev/MaPi/issues/392), the deployed control-plane provisioning and per-database mapping,
cache-disabled Hyperdrive, restricted role setup, hosted binding and outage
qualification remain open before hosted acceptance. The private worker accepts
scope from a trusted caller; the browser's registry and scope resolver must
continue to validate the original HTTPS request before invoking it. No public
route is configured. The example configuration contains placeholders and is not
a deployment instruction.
