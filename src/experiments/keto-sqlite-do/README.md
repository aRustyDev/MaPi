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

The local scoped runner compares the graph file for each synthetic check to a
separate local namespace reference. It requires a sync receipt for each access
record and graph row. With cached prerequisites and loopback-only networking,
run `node src/experiments/keto-sqlite-do/test-scoped-controls-local.mjs` from
the repository root. Each of the 13 child runs must exit 1 with its expected
reason. The parent exits 0 only if every reason matches. See the
[original binding report](../../../docs/src/reports/keto-p18-binding-local.md)
and [settlement follow-up](../../../docs/src/reports/keto-p18-settlement-local.md)
for the limits of this local observation.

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

### Local cancellation

Run `just -f src/experiments/keto-sqlite-do/.justfile verify-cancellation` to
check safe effects, cooperative SQL cancellation and suppression of stale
decisions. Run `node src/experiments/keto-sqlite-do/test-cancellation-local.mjs --native`
separately. It exits nonzero if any incoming disconnect is missed, even if
the authoritative receipt survives. After the mixed fixture build below,
use `node src/experiments/keto-sqlite-do/verify-mixed-product-local.mjs cancellation`
for private Admin list, grant, revoke, lost reply and audit checks. A fresh
delegate read must deny before reconciliation. The foreign-scope checks
retain the trusted routing decision and count protected admissions.

Run `node src/experiments/keto-sqlite-do/test-cancellation-local.mjs --interrupt`
separately for strict queued interruption. A withheld late result alone
fails this check. Run `node src/experiments/keto-sqlite-do/compare-cancellation-local.mjs`
to compare three pairs of fresh synchronous and cooperative runtimes.
The latter arm is limited to the local fixture.
The [K19 report](../../../docs/src/reports/keto-k19-cancellation-local.md)
covers the loopback-only configuration, failure matrix and remaining limits.

Use the same driver with `--suspend` to test the isolated graph with a
suspending Wasm import. Use `--guarded` to measure deadline fallback alongside
the raw disconnect signal. Keep the original strict outcomes separate.

### Local mixed product fixture

With Node dependencies installed and pinned artifacts built, run the normal
local mixed workload and its controlled-stop case from the repository root.

```sh
npm ci
npm run build
npm run baseline
just -f src/experiments/keto-sqlite-do/.justfile reactor
just -f src/experiments/keto-sqlite-do/.justfile verify-mixed-scheduler
just -f src/experiments/keto-sqlite-do/.justfile verify-mixed-product-local
just -f src/experiments/keto-sqlite-do/.justfile verify-mixed-product-local partial
```

The recipe builds both Admin owner variants. It provisions the fixtures on
the native owner and switches to the split owner over the same temporary
SQLite storage. Both relays bind to loopback and use local service bindings.
The [D1 handoff](../../../docs/src/reports/keto-d1-c73b75d.md) has the fixture
manifest, measured counters, evidence paths, and hosted telemetry sources.

For split-owner assignment limits, held writes and cursor restarts, see the
[local snapshot projection results](../../../docs/src/reports/keto-snapshot-projection-f5e788c.md).

### Local indexed read-cap fixture

After building the reactor, use the isolated workerd recipe for the fixed
indexed reader cap and independent cold control. The second invocation stops
at the baseline and preserves the partial evidence.

```sh
just -f src/experiments/keto-sqlite-do/.justfile verify-bounded-read-local
just -f src/experiments/keto-sqlite-do/.justfile verify-bounded-read-local baseline-only
```

The [D2 handoff](../../../docs/src/reports/keto-d2-ca2b4b1.md) records the exact
fixture case, accepted responses, row comparisons, and evidence paths.

After both D1 and both D2 runs, use Node 24 or later from the repository root
to reconcile their revision, owner builds, policy, cold-control results and
mutation counts. Supply the independently verified clean source commit.

```sh
node src/experiments/keto-sqlite-do/review-capacity-local.mjs "$TESTED_REVISION"
```

The summary omits fixture identifiers. It keeps interrupted runs separate
and grants no D3 capacity or hosted approval.
