# Keto SQLite Prototype qualification

MaPi runs Keto's pinned Go/OPL evaluator in a WASI reactor with a bounded SQL reader on the owning SQLite Durable Object. Native Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3` provides the comparison oracle. [Storage decision](../decisions/keto-private-staging.md) · [Native oracle and PoC](keto-sqlite-do-poc.md)

## Runtime and supported surface

The private component Worker uses the `KetoGraph` SQLite class, migration `v1`, compatibility date `2026-11-18`, and no named Wrangler environment. Its private service binding supports `POST /relation-tuples/check/openapi` and `PATCH /admin/relation-tuples`. The fixed graph and strict synthetic selectors belong to this test service. The shared scoped adapter takes the tenant and project from trusted input, maps the verified principal and resource, and rejects unsupported actions before evaluator dispatch. [Private staging runbook](https://github.com/aRustyDev/MaPi/blob/main/src/experiments/keto-sqlite-do/STAGING.md) · [MaPi permission adapter](../reference/permission-adapter.md)

The pinned example policy SHA-256 is `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`. The source archive SHA-256 is `f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c`. The fixture exercises direct relationships, nested subject sets, the tested union and intersection clauses, and bounded traversal. Each check uses a fresh reactor. An unmapped resource, malformed policy, exhausted read budget or unavailable storage yields unavailable. The indexed reader limits queries to 100 rows and each check to 1,000 rows and 512 reads. Broader OPL compatibility, Expand, native gRPC, public raw tuple mutations, pagination and dynamic policy management require separate qualification. [Scoped policy results](keto-scoped-local.md) · [Hosted width limit](keto-private-staging.md#hosted-indexed-component-qualification)

## Private indexed deployment

The reproducible indexed candidate was deployed from MaPi `701131c8d4c322df93ef98e710e1f4164ae4aac6` to Woven Worker `mapi-keto-sqlite-do-private-staging` on December 4, 2026 UTC. The runtime, build and configuration files matched the reviewed head `b193072f4d0ec3863116cbf552d92376a88529de`. The deploy kept the existing `KetoGraph` namespace and `v1` migration. Wrangler reported no deployed targets. [Reviewed reactor build](https://github.com/aRustyDev/MaPi/pull/338) · [Reviewed receipt smoke](https://github.com/aRustyDev/MaPi/pull/339)

| Evidence | Value |
| --- | --- |
| Worker version | `9d32b060-53b8-43e4-acb6-cbd617977517` |
| WASI reactor SHA-256 | `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4` |
| Native oracle SHA-256 used for the local run | `7874041b6e57c6da9ce58dd4983860b2567a02753fdfc15a50e19f34a96ce47c` |
| Build and runtime | Darwin arm64, Go 1.26.9, Node 26.14.0, Wrangler 4.165.0 |
| Package and startup | 52,943.10 KiB uncompressed, 10,972.77 KiB gzip, 146 ms Wrangler startup |

Clean checkouts and source exports produced byte-identical reactors with the same pinned inputs. The hosted `staging-smoke.mjs receipts` run `80dd4571-a6e6-403f-ab9b-39eb0ab96e04` passed 14 steps using two synthetic tenant and project graphs. The candidate acknowledged the revoke with 204 and returned HTTP 200 with `allowed: false` on the immediate next check. The older exact grant replay returned 204 and the next check still denied. A changed replay returned 409 in the first graph. The other graph accepted a different body with the same key and continued to deny. Both cleanup mutations returned 204. The fixture tuples were removed and the three receipt rows were retained. The hosted smoke exercises the normal private service binding with synthetic selectors and without injected faults.

## Completed checks

| Check | Observed evidence |
| --- | --- |
| Native and candidate decisions | Direct, inherited, union, outsider and cycle cases matched pinned Keto. Unknown namespace returned native HTTP 200 with `allowed: false`. An unmapped candidate resource returned HTTP 503. [Scoped differential](https://github.com/aRustyDev/MaPi/pull/284) · [Policy and cancellation tests](https://github.com/aRustyDev/MaPi/pull/319) |
| Policy change on retained data | With the same graphs and tuples, intersection allowed Alice and denied Bob. Union allowed both after bundle replacement and restart. A missing mapped namespace and malformed policy produced unavailable. [Policy activation results](keto-scoped-local.md#policy-bundle-replacement-on-a-retained-graph) |
| Atomic tuples and receipts | Failure after both statements in a mixed insert and delete left both edges unchanged. Exact replay after workerd restart resolved simulated reply loss after commit. Changed replay conflicted and another graph could use the same key. [Tuple receipt fixture](https://github.com/aRustyDev/MaPi/pull/313) |
| Cancellation and unavailable authority | A pre-dispatch abort left the graph and marker unchanged. A pending allow from a test double was discarded after cancellation. Simulated lost response after dispatch was resolved from the durable marker. Storage failure and exhausted budgets yielded unavailable. A 250 ms deadline suppressed a held allow. A real loopback caller disconnected after SQLite acknowledged the transaction. The graph already allowed before retry, exact replay returned 204, and a changed body returned 409. Workerd did not observe an incoming abort signal during that test. [Deadline and reconnect fixture](https://github.com/aRustyDev/MaPi/pull/344) · [Transport follow-up](https://github.com/aRustyDev/MaPi/issues/346) [Cancellation evidence](keto-scoped-local.md#private-handler-cancellation-boundary) |
| Fresh authoritative check | Local workerd denied immediately after the revoke acknowledgment, before the native oracle request. The hosted soak recorded 372 first-attempt post-revoke denials while control scopes authorized. [PoC comparison](keto-sqlite-do-poc.md#checks-and-results) · [Hosted indexed results](keto-private-staging.md#hosted-indexed-component-qualification) |
| Verified private machine caller | Local workerd used real Talos-issued credentials, the MaPi registry and project owner, and pinned Keto for the scoped project-status read. It rejected foreign scope and mixed credentials and denied new and held reads after credential revocation. [Machine scope and limits](talos-machine-route.md) |

## Reproduction

Use Node 26.14.0, Go 1.26.9, and Wrangler 4.165.0 from the lockfile. These commands build the pinned source archive and use disposable SQLite storage.

```sh
just -f src/experiments/keto-sqlite-do/.justfile verify
just -f src/experiments/keto-sqlite-do/.justfile verify-contract
node src/experiments/keto-sqlite-do/compare-opl.mjs
node src/experiments/keto-sqlite-do/compare-scoped-opl.mjs
node src/experiments/keto-sqlite-do/test-scoped-local.mjs
node src/experiments/keto-sqlite-do/compare-policy-activation.mjs
node src/experiments/keto-sqlite-do/test-cancellation-local.mjs
```

Use `node src/experiments/keto-sqlite-do/staging-smoke.mjs receipts` through the authorized loopback binding for the hosted receipt check.

The real Admin session, CSRF and owner fence passed in private staging with the native Nextgen resolver. The hosted Admin path using pinned Keto, the held real write race and product receipt evidence remain tracked separately. [Hosted native Admin evidence](native-admin-owner-local.md) · [Product Admin #148](https://github.com/aRustyDev/MaPi/issues/148)

## Hosted scoped oracle comparison

On December 4, 2026 UTC, the private qualification profile in [#348](https://github.com/aRustyDev/MaPi/pull/348) ran a hosted candidate against native Keto Community v26.2.0 on local disposable SQLite. The hosted Worker was built from review head `372543da7fd9d22bed0518e70f23b52b2f05bfb3` with `src/experiments/keto-sqlite-do/qualification/wrangler.jsonc`, the new private SQLite `KetoGraph` migration `v1`, and no named Wrangler environment. Exact deployment identity is retained in the protected staging evidence. The native binary SHA-256 was `98789ea2d99dbc65d96a86fe5928a46cfe8b533824608c805df843f1d3674c75`. The reactor and OPL digests match the pinned inputs above. Wrangler reported 52,949.66 KiB uncompressed, 10,974.08 KiB gzip and 243 ms startup validation.

The native oracle and hosted binding both allowed the nested relationship. Identical resource and subject selectors in the empty foreign project and tenant graphs denied. A conflicting selector denied and the same-project control still allowed. The scoped adapter returned unavailable on the unsupported resource mapping and injected storage failure. The qualification Worker held a separate fixed synthetic graph with public routes disabled. This run exercised a fixed synthetic principal selector. The real MaPi credential and scoped resource boundary have separate evidence from the two-project machine profile. [Machine profile evidence](talos-machine-staging-preparation.md#hosted-two-project-machine-smoke)

Build with `just -f src/experiments/keto-sqlite-do/.justfile reactor`. Follow the private profile runbook to start the gated loopback relay using the absolute path to its protected environment file. Run `node src/experiments/keto-sqlite-do/qualification/compare-native.mjs` with that relay and the private gate configured. [Qualification commands and scope](https://github.com/aRustyDev/MaPi/blob/main/src/experiments/keto-sqlite-do/qualification/README.md#native-comparison-through-a-remote-binding)

The subsequent hosted run used the same private Worker, SQLite namespace and OPL artifact with [#355](https://github.com/aRustyDev/MaPi/pull/355) at review head `a9d68465232cc90716f48cf7eeeb7ac665c6528a`. The same cyclic graph denied in native SQLite and the hosted candidate. On the hosted adapter, 100 matching parent rows returned a normal denial and 101 returned unavailable. The normal denial returned after the fixed fixture edges were reset. These checks use the same comparison command. Wrangler reported 52,950.50 KiB uncompressed, 10,974.29 KiB gzip and 185 ms startup validation. Both exact deployment identities are in protected staging evidence.
