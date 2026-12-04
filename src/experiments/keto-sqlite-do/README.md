# Keto SQLite Durable Object experiment

This experiment runs Keto's pinned Go permission evaluator and OPL parser in a
WebAssembly reactor inside a SQLite-backed Durable Object. A local harness
compares nested permission checks and tuple mutations with the pinned native
Keto SQLite server.

Prerequisites are Node 24 or later, Go with toolchain downloads enabled, a C
compiler, curl, tar, just, and the repository's Node dependencies. Run from the
repository root:

```sh
just -f src/experiments/keto-sqlite-do/.justfile verify
```

The command builds the native oracle and reactor, runs the reactor smoke test,
starts both servers on loopback, and checks grant, revoke, rollback, isolation,
and restart behavior. It exits nonzero on a mismatch and cleans up its temporary
databases and processes. Source, private dependency copies, and build artifacts
are kept under `.mapi/keto-sqlite-do/`. `verify-oracle` runs only the native
fixture.

Each candidate check synchronously reads a complete graph snapshot from its
Durable Object SQLite database before starting the Go evaluator. Graphs are
limited to 100 tuples for this proof. Mutation batches commit through
`transactionSync` and acknowledge after storage synchronization. The fixture
selectors and fault-injection headers are local test interfaces.

See the [evidence report](../../../docs/src/reports/keto-sqlite-do-poc.md) for
the tested versions, results, and remaining qualification work.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-contract` for
the native SQLite HTTP contract and the shared permission adapter tests. See
the [MaPi permission adapter contract](../../../docs/src/reference/permission-adapter.md)
for semantics and limitations.

The local OPL truth table compares the upstream example policy in both native
SQLite Keto and the SQLite Durable Object candidate. After building the reactor
with `just -f src/experiments/keto-sqlite-do/.justfile reactor`, run
`node src/experiments/keto-sqlite-do/compare-opl.mjs`. It checks a pinned policy
digest, direct and nested subjects, union branches, a cycle, and denials. The
local test selector is not a trusted private binding. The example policy has no
intersection; PostgreSQL, project isolation, policy changes and fault cases
remain separate qualification work.
