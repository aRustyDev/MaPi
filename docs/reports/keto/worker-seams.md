# Keto Worker split design review

## Question and scope

Which MaPi Keto operations should deploy separately when using Cloudflare Workers, Durable Objects, Queues and Workflows? The review follows the product Admin and point-check paths, including writes, failure and recovery. The upstream raw API and the synthetic machine/tuple Workers establish comparison contracts. Session issuance and application data changes belong to their existing owners.

[Recommended Worker bindings](../../diagrams/keto-cloudflare/worker-seams/deployment.html) · [Full Mermaid chart](../../diagrams/keto-cloudflare/worker-seams/full-flow.md) · [Per-flow charts and step data](../../diagrams/keto-cloudflare/worker-seams/flows.md) · [Data and seam inventory](../../diagrams/keto-cloudflare/worker-seams/index.md)

## Revision and environment

Design review dated December 8, 2026. The workspace is at `d30e245df8808ab5fa4b42cc21c4bd267ed46fab` and contains an earlier one-Worker analysis. The newer Admin code, config and recorded evidence were read from the locally available `origin/main` snapshot at `f382595459cedc4b289d1512dd964b4c812aaeb4`. The service layout is a production proposal. The reports below describe specific private Woven and disposable local fixtures.

| Evidence | What it establishes |
| --- | --- |
| [Prior service-seam inventory](../../diagrams/keto-cloudflare/production/index.md) and [pinned Keto Community v26.2.0](https://github.com/ory/keto/tree/e4393662cd2e744deeb79de77669e07b6ccf51f3) | Native read, write, syntax and metrics surfaces share one registry, database and active policy in the daemon. Separate listeners give routing and access boundaries. |
| [Split owner config](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/workers/keto-admin/wrangler.split-staging.jsonc), [evaluator](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs), [owner commit check](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs) | Admin owner stages capture, evaluate and revalidate on a private service binding. The owner still authorizes and commits against local SQLite. |
| [Integrated private Admin results at ae4ac16](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-integrated-admin-ae4ac16.md#observed-matrix) | The December 5 assembled fixture held a permitted create across an acknowledged revoke and observed no effects from the held write. It also verified authorized-empty lists, scope/cursor failures, lost reply replay and owner SQL rollback across its declared scopes. The report records exact builds, policy digests, SQLite schema target 2 and migrations v1/v2. |
| [Owner cursor implementation](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/upstream/overlay/apps/api/internal/api/mapi_admin_list_cursor_wasip1.go) and [churn fix evidence](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/docs/src/reports/keto-snapshot-projection-f5e788c.md) | Record advancement across grant-and-revert matters even with equal active rows. A retained-history row cap caused a previous scoped 503. The local fix passed 100 grant/revoke cycles and continued to fail closed on unsupported expiring grants. |
| [SQLite DO proof](sqlite-do-poc.md) and [machine-permission fixture](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/machine-staging/README.md) | An independent synthetic graph can evaluate locally and expose a private typed point check. The machine lane accepts a named project.read action and has separate fixture-only controls. It does not establish product machine-policy adoption. |
| [Keto source specification](../../../.agents/plans/keto/docs/source-spec.md) and [recovery](../../../.agents/plans/keto/docs/recovery.md) | Source plan defines the loss and freshness objectives, legacy wire differences, receipt lifecycle and authority-switch requirements. |
| [D3 hold criteria](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md) | Capacity approval remained open in the reviewed snapshot. The proposal makes no claim about serving that workload. |

## Review result

The existing split identifies a practical compute boundary. Keep the Keto evaluator stateless and let the MaPi project owner recheck every decision at the relevant read or commit point. Moving grant writes or enforcing list authorization through an asynchronous replica would undermine the same-owner freshness requirement. Separating privileged control and post-commit delivery does not require a second graph writer.

The ownership inventory and flow charts distinguish durable data from request-local data, map private bindings, and identify when an allow can go stale, a receipt is eligible for replay, and an operation needs to stop. The audit Queue, outbox, policy Workflow, recovery Workflow, audit archive and registry fencing handshake are projected additions. Existing Admin evidence does not qualify them.

## Remaining design and verification gaps

- Graph closure and all relevant revision writers must be proven across team, catalog, lifecycle and expiry changes. Bounded projection and independently released Wasm require capacity and latency measurements under the D3 workload.
- A primary-loss scenario needs a validated source of accepted history beyond the backup checkpoint. The design places authority state outside the recovered graph and requires a no-old-writer proof, but the durable redo mechanism or higher-durability primary remains a production decision.
- Queue relay, sink deduplication, Workflow retries, policy rollout and hosted recovery need end-to-end acceptance. The flow charts express the intended behavior. No product runtime, deployment or staging test was run as part of this review.
