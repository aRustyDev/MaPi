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

Each candidate check uses synchronous indexed SQLite reads from its Durable
Object during Go evaluation. The original `tuples(key, tuple)` table and its
rows remain unchanged; JSON expression indexes are created in place. Each
query returns at most 100 tuples, and a check may read at most 1,000 tuples
across 512 calls. Exceeding a limit or a storage failure returns 503. The
comparison adds 25,000 unrelated tuples before checking the grant and revoke
path. Mutation batches commit through `transactionSync` and acknowledge after
storage synchronization. The fixture selectors and fault-injection headers are
local test interfaces.

The candidate PATCH accepts an optional `Idempotency-Key` of 1–64 letters,
digits, underscores or hyphens. A keyed batch records its normalized body
digest in the same SQLite transaction as its tuple writes. Replaying the
same key and batch in the owning graph returns 204 without reapplying it.
Reusing the key with a different batch returns 409. Other graph objects
track their own keys. This private fixture behavior extends the native
oracle's tuple contract.

See the [evidence report](../../../docs/src/reports/keto-sqlite-do-poc.md) for
the tested versions, results, and remaining qualification work.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-scoped` to
exercise the shared permission adapter against the local SQLite Durable Object.
The separate test Worker uses fixed synthetic identity selectors and a temporary
storage directory; it is not an authenticated production ingress. See the
[scoped integration report](../../../docs/src/reports/keto-scoped-local.md).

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

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-scoped-opl` to
compare the same pinned example policy and synthetic graph with native Keto
SQLite and the scoped adapter's local Durable Object binding. The fixture
checks repeated identifiers across tenant and project graphs, a conflicting
selector, an unsupported resource type, and an injected storage failure. Its
identity headers represent trusted state only in this local test harness; this
does not qualify production authentication, PostgreSQL, or intersection.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-policy-variants`
to compare two immutable test policies against native Keto SQLite and the scoped
workerd fixture. The first requires both viewer and owner relationships; the
second accepts either. Alice has both and Bob only the viewer relationship.
The test restarts and rebuilds the local Worker bundle for each policy. It uses
an isolated generated Wrangler alias rather than changing the default policy
artifact. These synthetic test policies do not establish production policy
activation or PostgreSQL behavior.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-policy-activation`
to compare both pinned variants against native Keto with the same seeded graph
retained across local workerd restarts. It also checks that a policy missing the mapped namespace and a malformed
policy return unavailable. This exercises deployment-time bundle replacement,
not a dynamic policy API or production activation.

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-cancellation` for
the private staging handler with local workerd and temporary SQLite state. A
pre-dispatch cancelled request leaves the graph and marker untouched. A
separate simulated lost reply after a completed real transaction resolves via
the existing operation ID; a held test double checks suppression of an allow
after cancellation. This does not interrupt a dispatched Durable Object RPC.
### Mixed-load scheduler

`just -f src/experiments/keto-sqlite-do/.justfile verify-mixed-scheduler`
checks the local, network-free scheduler. An integration can run the aggregate
profile with `node src/experiments/keto-sqlite-do/mixed-load.mjs ADAPTER_MODULE
[SECONDS] [MAX_OUTSTANDING]` (defaults: 1800 seconds and 16 outstanding). The
ES module must export async `pointCheck`, `adminList`, `mutation`, and
`coldControl` functions. They must provision or reference their own explicitly
identified fixture, reject incorrect responses, and suppress sensitive output.
The cold control must use a separate unaffected project. The scheduler invokes
these at 15, 2, 1, and 1 per second respectively; mutation calls do not overlap.
It records offered, successful, skipped, and failed arrivals and nearest-rank
p50/p95/p99 for completed calls, including failures. Arrivals missed by a full
queue or a delayed event loop are skipped rather than replayed. It drains active
calls after the offer window, so adapters must impose their own timeouts. Any
skipped or failed arrival makes the command exit nonzero. The scheduler itself
never emits adapter errors or credentials.

This is scheduling infrastructure, not hosted qualification. No integrated
four-project Admin and graph fixture is supplied. Supply and validate one before
using this profile as component evidence; the existing hosted soak is a separate
fixture and does not establish Admin-list behavior.
