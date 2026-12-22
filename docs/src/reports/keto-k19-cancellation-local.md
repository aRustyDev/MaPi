# Keto K19 incoming cancellation on local workerd

## Decision and plan

Keep native disconnect and active Wasm interruption open. Rebuild the K19
assembly, isolate ingress from the application, then check cancellation at
graph commit, SQL reads, the private evaluator return and response release.
Verify the surviving authority state independently of the HTTP result.
Repeat D1 and D2 from a clean commit before handing the change to review.

This 2026-12-22 experiment extends MaPi
`020ce91a2bd862d516f3bc5ec86d539d8efd871c` on
`codex/wave1i-keto-cancellation`. It uses synthetic loopback requests on
macOS arm64, Node 26.14.0, Go 1.26.9, Wrangler 4.165.0, Miniflare
5.20261118.0-beta and workerd 1.20261118.1 with compatibility date
2026-11-18. D1 and D2 are the local mixed and bounded-read experiments.
They provide no hosted placement, throughput, headroom or D3 launch evidence.

## Findings

The previous transport check printed an unobserved incoming abort and still
exited successfully after verifying a committed graph. That result is valid
for settlement. The strict command below also requires native signal delivery.

| Loopback arm | Normal | Explicit controller | Local timeout | Fetch abort | HTTP close | TCP reset |
| --- | --- | --- | --- | --- | --- | --- |
| Wrangler | Live | Joined only | Joined only | Miss | Miss | Miss |
| Direct socket | Live | Joined only | Joined only | Miss | Miss | Both |
| Direct with signal passthrough | Live | Joined only | Joined only | Miss | Miss | Both |

The probe consumes the body, arms both listeners, then lets the caller
disconnect. It reads back both events and final states after one second.
“Both” means the incoming request signal and its joined signal aborted.
The post-commit Wrangler hold also missed the incoming abort. It preserved
the graph, returned 204 for identical intent and 409 for changed intent.
The native command exits 1 on these misses.

The unchanged Kratos probe also saw direct close stay live and reset abort
in both configurations. The minimal probe omits Keto, SQLite and Wasm.
This localizes the shared symptom to transport or runtime ingress. It cannot
identify a common underlying defect or establish hosted behavior. Enabling
passthrough alone did not fix close. Requiring the client to issue a reset
would exclude ordinary callers and still missed on Wrangler.

| Boundary | Controlled observation | Limit |
| --- | --- | --- |
| Routing | A malformed selector returned 400 and a pre-cancelled check returned 503, both with zero graph lookups. A fresh request reached its graph. | Selector syntax applies to the synthetic fixture only. |
| Authority | Explicit RPC cancellation before write had zero effects. Throwing after staging three tuples and a receipt rolled back all four rows. A fresh operation with the same key succeeded. | A disconnect that never reaches the Worker cannot be used to infer rollback. |
| Graph check | A three-link allow took eight SQL queries. Synchronous abort after query one stopped further SQL. Remaining host callbacks saw empty pages and the sticky failure returned 503. A concurrent neighbor and the recovery check succeeded. | The callback injects an already observable signal. No native CPU preemption was demonstrated. |
| Queued abort | A timer armed at the first callback ran after all eight queries and the synchronous Wasm return. The fixture waited for it and withheld the result. | This deliberately held return tests suppression. It cannot prove interruption or that a future unobserved abort will be caught. |
| Freshness | A held graph allow failed closed after revoke alone, revoke and restore, explicit cancellation or expiry. The first post-revoke check denied. Repeating the delete after a lost reply returned 204 and conflicting intent returned 409. | A local generation changes on novel commits and object replacement. Its readback observes freshness at that boundary only. |
| Private Admin | The authenticated owner saw an empty 503 for expiry before private dispatch and cancellation after a positive private Wasm response. Both had zero assignment, audit and receipt count deltas. Fresh list, create and delete returned 200, 201 and 204. A withheld delete reply reconciled with 204 and zero extra rows. The delegate was denied and audit readback confirmed one grant and one revoke. | An explicit RPC control fires after evaluator completion. This does not prove that a downstream Worker aborted while computing. |

The graph reader allows at most 512 SQL calls and 1,000 accepted rows,
100 per read, with a 65,536-byte query limit. One lookahead row can detect
overflow. The private evaluator accepts a bounded 70 KiB request and at
most 200 projected tuples. These are work limits, with no guaranteed CPU
deadline. The local sample used 40,370,176 bytes of Wasm linear memory.
Elapsed wall-clock readings are local proxies. CPU, whole-isolate memory,
provider traces and tail latency remain unmeasured.

## Scope and reproduction

Only the dedicated local configuration enables RPC signals for the graph.
The Admin mode creates scratch entry points with async-local context and
explicit RPC signals. Normal D1 uses the original owner and private service.
The adapter checks the returned bytes before releasing them to the owner.
It preserves the existing digest, policy, owner replay and transaction
checks. The test exercises cancellation at these selected boundaries.
It does not add an atomic cross-service cancellation protocol. No HTTP
header can select a fault. No shared ingress, generator, Kratos, hosted
binding or D3 manifest changes are necessary.

From a clean checkout use the locked package tree and Nextgen
`b0b74cd4a198428ea9b82910c217259ffc62b65c`. Build with the verified
Keto archive for `e4393662cd2e744deeb79de77669e07b6ccf51f3`.
For byte comparison set `FROZEN` to the retained Wave 1H input. Check its
SHA-256 before copying. Regeneration changes seed clocks. Reject any other
difference using the repository verifier.

```sh
K=src/experiments/keto-sqlite-do
export WRANGLER_SEND_METRICS=false CLOUDFLARE_TELEMETRY_DISABLED=1
npm ci --offline --no-fund --no-audit --ignore-scripts
npm run build
npm run baseline
node --input-type=module -e 'import {verifyGeneratedClocks} from "./src/workers/keto-admin/baseline-clocks.mjs"; import {readFileSync as read} from "node:fs"; import assert from "node:assert/strict"; import {createHash} from "node:crypto"; const frozen=read(process.argv[1]); assert.equal(createHash("sha256").update(frozen).digest("hex"), "158aa6bf50fcd99f20199d0cfe9cafcaa072ec840dd7a311e58f989bbef7ccc3"); verifyGeneratedClocks(frozen,read("worker/generated/baseline.json"));' "$FROZEN" && cp "$FROZEN" worker/generated/baseline.json
just -f "$K/.justfile" reactor
node "$K/test-cancellation-local.mjs"
node "$K/owner-snapshot/test.mjs"
node "$K/verify-mixed-product-local.mjs" cancellation
just -f "$K/.justfile" verify-mixed-scheduler
just -f "$K/.justfile" verify-mixed-product-local ordinary
just -f "$K/.justfile" verify-mixed-product-local partial
just -f "$K/.justfile" verify-bounded-read-local bounded
just -f "$K/.justfile" verify-bounded-read-local baseline-only
node "$K/review-capacity-local.mjs" "$(git rev-parse HEAD)"
```

Run each strict diagnostic separately and preserve its exit code and every row.

```sh
node src/experiments/keto-sqlite-do/test-cancellation-local.mjs --native
```

```sh
node src/experiments/kratos-workers-poc/native-disconnect.mjs
```

| Input | SHA-256 |
| --- | --- |
| Keto archive | `f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c` |
| Graph Wasm | `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Graph policy module | `638c36bb7a8f8e107bbf8eaf7cdd61f2fd443a3e896b41f82e037d32b09255a0` |
| Native owner | `085c69cbc234c8dea28af1bff844d0e2b195698916ef0d6e9ed17f38fd28c578` |
| Split owner | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` |

The mixed fixture records ordered per-request spans using opaque references.
Inspect bounded metrics and outcomes without exporting headers, bodies,
cookies, selectors, fixture IDs or raw runtime logs. Preserve the first
denial, matching audit and receipt counts. Check logout, child shutdown and
temporary storage removal. Keep baseline and candidate reports separately.
A different reviewer must repeat the local checks before OBS-v1 acceptance.
Keep the hosted D3 hold, placement, capacity, resource custody and operator
approvals separate. Revisit native cancellation on a changed runtime and
measure actual interruption before accepting that gate.
