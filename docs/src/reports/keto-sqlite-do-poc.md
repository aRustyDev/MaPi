# Keto SQLite Durable Object PoC

## Question and scope

Can Keto's pinned Go/OPL evaluator execute a nested permission check inside a
SQLite-backed Durable Object, and does the first fresh check observe an
acknowledged revoke? The experiment compares two HTTP routes and one synthetic
graph against native Keto's SQLite server, then restarts local workerd with the
same Durable Object storage.

## Revision and environment

The upstream source is Keto Community v26.2.0 at
`e4393662cd2e744deeb79de77669e07b6ccf51f3`. The source archive SHA-256 is
`f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c`.
The shared policy is upstream `contrib/rewrites-example/namespaces.keto.ts`,
SHA-256 `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`.

The test ran on darwin/arm64 with Go 1.26.9, Node v26.9.0, Wrangler 4.165.0,
workerd 2026-11-18 and Worker compatibility date 2026-11-18. The native binary
SHA-256 was `504615d68b8f933ec84d7fe05c4290797bb7141f9ee10e6c526f75d6bc9b19d8`.
The reactor SHA-256 was
`d0e1e74a7ef20319ba0a65d1bf7dca1c5e25bf4e90b2fca4f06fe9be0ac96ea3`.
The workspace baseline was `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`
with the experiment present as uncommitted work.

## Checks and results

`just -f src/experiments/keto-sqlite-do/.justfile verify` passed. It builds
the pristine native SQLite oracle and the WASI reactor, parses the upstream OPL
policy and invokes Keto's Go check engine, then drives the native REST server
and local Worker with the same fixture. Both use read depth 16, read width 100
and experimental strict mode disabled.

The fixture creates a file with a parent folder, a folder viewer group and a
direct owner. Both implementations denied Alice before the group membership
grant, allowed Bob, and denied an outsider. Both returned 204 for Alice's grant
and then allowed her through the nested file, folder and group path. Both
returned 400 for a mixed batch with an invalid action and preserved Alice's
grant. Both returned 204 for the revoke. The next candidate HTTP check, made
without a sleep or retry after the acknowledged revoke, returned 200 with
`allowed: false`. Bob remained allowed. After restarting native Keto and
workerd with their respective persistent databases, the first Alice check again
returned false on both. A regrant returned 204 and restored Alice's permission.

The harness also confirmed that the same named graph in a second object did not
inherit Bob's access, a locally injected failure after the first write rolled
back its mutation batch, and an injected snapshot-read failure returned 503.
These fault tests apply to the candidate. The standard suite compares status
codes, decision booleans and empty successful PATCH bodies.

A Wrangler deployment dry run succeeded with the SQLite Durable Object binding.
The bundled Worker measured 52,931.01 KiB uncompressed and 10,969.69 KiB gzip
in that dry run. No hosted deployment or hosted performance test was performed.

## Architecture and remaining gaps

The Worker routes each fixed test graph to one SQLite-backed Durable Object.
The object applies insert-then-delete batches in `transactionSync`, waits for
storage synchronization, and then acknowledges. Each check synchronously reads
the complete tuple set from the object, constructs a fresh Go/WASI reactor,
maps tuple identifiers through Keto's UUIDv5 mapper, and calls the pinned
`check.Engine.CheckIsMember` with the parsed OPL policy. Storage-read or
reactor failures produce 503. The graph is capped at 100 tuples so the snapshot
adapter can return a complete page.

The candidate uses a compact JSON tuple table and an in-memory implementation
of the evaluator's traversal and tuple-manager interfaces over that SQLite
snapshot. It does not run Keto's original SQL traversal queries or its database
migration schema. Consequently, this result establishes parity for the tested
fixture and does not establish broad OPL, pagination, SQL compatibility, or
large-graph parity. The two graph selectors and fault-injection headers are
test interfaces. Authentication, hosted limits and latency, production graph
boundaries, full REST and gRPC coverage, recovery, and the separate PostgreSQL
qualification gates remain open.

The WASI build uses private copies of logrus and lib/pq and a candidate-only
Jaeger stub. The host provides a nonempty `argv` for the transitive pflag
initialization. Each check gets a fresh reactor and no decision cache.

## Native contract fixture extension

On 2026-12-03, the native-only contract fixture was run on darwin/arm64,
Node 26.14.0 against the above pinned binary and policy, using a freshly
migrated temporary SQLite database and loopback listeners. Its candidate is the
fixture changes based on repository commit `2bef044c19f7228dc9be78784c30372b52aae89a`.
No Worker configuration or hosted deployment was involved.

The four canonical GET and POST check routes returned `{"allowed":true}`
with 200 for the synthetic owner. For a non-owner the status-mirroring routes
returned 403 and `{"allowed":false}`; OpenAPI routes returned 200 and the
same body. An invalid mixed patch returned 400 and preserved the existing grant;
a successful delete returned 204 and the immediate check returned false. An
empty filtered list returned 200 with `relation_tuples: []` and an empty
`next_page_token`. A page size of two returned a continuation and the three
seeded entries were returned once across all pages. The shared [permission adapter tests](../reference/permission-adapter.md)
passed against the real adapter with a mocked decision backend. They are
separate from the native Keto wire observations.

A follow-up on 2026-12-03, based on MaPi `940b7e22af939c9bf74c6eda095ff59c4cdc4da9`, used the same pinned native binary and loopback SQLite setup. With redirects disabled, trailing slashes on the read check and OpenAPI POST and on the write tuple PUT returned 404; PUT on the canonical read check and GET on the canonical write tuple route returned 405. The write route on the read listener and check route on the write listener returned 404. None supplied a Location redirect. PUT of a separate tuple returned 201, the created tuple, and a relative read-listener Location; following it returned 200 and that tuple. A filtered DELETE returned 204, removed that tuple, and preserved the original grant.

The OpenAPI-generated Go client bundled at `internal/httpclient` in Keto commit `e4393662cd2e744deeb79de77669e07b6ccf51f3` exercised all four check methods. Its observed HTTP methods and paths matched the raw cases; allow returned a successful true result, OpenAPI deny a successful false result, and status-mirroring deny a 403 client error. This is the upstream in-tree generated client, not a separately versioned public client release; public-client release compatibility remains open. These observations cover only the listed native routes and do not establish target private ingress behavior.

Reproduce by running `just -f src/experiments/keto-sqlite-do/.justfile
verify-contract`; the native build verifies the pinned source archive digest.
These observations do not establish PostgreSQL parity, compatibility with separately released clients, hosted Admin qualification, or tenant/project enforcement by Keto.

## Scoped OPL and policy variants

The indexed Worker and native Keto SQLite agreed under the pinned upstream example policy through the local scoped adapter. The fixture reused subject and resource identifiers across tenant and project graphs. Only the seeded scope allowed. A conflicting selector denied, and an unsupported resource mapping or injected storage failure returned unavailable. [Scoped test and CI](https://github.com/aRustyDev/MaPi/pull/284)

The policy-variant tests build on MaPi `104cd6d834f593abf12b962e2f198ad7d764a8bc` and the same upstream Keto v26.2.0 pin. Each variant uses a freshly migrated native SQLite database and a new workerd process with the scoped fixture configuration. The comparison verifies the SHA-256 of each policy before giving the same bytes to both runtimes. The intersection variant (`7517ce5f1ff66d546640a219b4247bd33e3c7c7a39d502ddaeb562801115df15`) allowed a principal with both relationships and denied a viewer-only principal. The union variant (`86d5a0592a1ba93f24cba2bbea67e4a0639f08958fd599f3c90555c8d4c8ed44`) allowed both on a clean start. The fixture selects its policy through a local Wrangler alias.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-scoped-opl` and `just -f src/experiments/keto-sqlite-do/.justfile verify-policy-variants`. The comparisons use synthetic identities and loopback. Hosted PostgreSQL, product identity and policy activation with persistent state remain open. [Keto qualification #205](https://github.com/aRustyDev/MaPi/issues/205)
