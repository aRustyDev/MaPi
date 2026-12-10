# Keto Evaluation Worker specification

[Phase specifications and implementation roadmap](../../../../.agents/plans/keto/delivery/worker-specs.md)

**Status** · Proposed production design. **Visibility** · Private service binding or event trigger. **Name** · `mapi-keto-private-evaluation-<commit_hash>`.

[Service inventory](../../../diagrams/keto-cloudflare/worker-seams/index.md#svc-evaluation) · [Per-operation flows](../../../diagrams/keto-cloudflare/worker-seams/flows.md) · [Evidence](../../../reports/keto/worker-seams.md)

[Service and event contracts](../service-contracts.md) · [Release and custody](../stateful-release.md) · [Observability](../observability.md)

## Worker flow

~~~mermaid
flowchart TD
 A[Bounded envelope] --> B{Caller scope policy and version valid?}
 B -->|Yes| C[Load pinned policy and reactor]
 C --> D[Evaluate within budgets]
 D --> E{Valid decision?}
 E -->|Yes| F[Return bound allow or deny]
 E -->|No| G[Return unavailable]
 B -->|No| G
~~~

## Service binding API and callers

~~~ts
interface Evaluation {
  evaluate(c: RequestV1<{ format: 1; bytes: Uint8Array }>):
    Promise<Result<{ requestDigest: string; policyDigest: string; allowed: boolean }>>
}
~~~

Only Project Authority invokes Evaluation. Reject a mismatch between the outer operation/deadline and the embedded proof fields. Bound input before parsing and invocation. Denials are valid boolean results. Unknown policy, lost graph coverage, malformed response, expired view, reactor traps, timeouts and exceeded bounds propagate as unavailable, including inside negation. Return the exact-byte digest and policy digest. Authority checks both and revalidates the current protected view before release. Retain no snapshots or results. The proposed RPC succeeds the staged private HTTP `/check`. For Control's policy readiness request, Authority runs a synthetic allow and deny through this same binding. [Decision proof format](../service-contracts.md#product-adapter-and-decision-proof) · [Staged evaluator](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/src/experiments/keto-sqlite-do/owner-snapshot/evaluator-worker.mjs)

## Wasm qualification

E02–E03 run the pinned OPL policy in Wasm. Carry forward the private MVP record identifying the selected reactor lifetime, artifacts, policy digests and measured limits. Keep envelope and deadline checks, result binding and trap handling in the host (E01, E04–E05). At K23/K36, verify active and candidate digests across the actual serving and rollback pair, including isolation, failure under negation and post-revoke denial. At K33, after K19, K23, K24 and the selected durability barrier, repeat D3 on the exact production configuration. Compare with the private baseline and attribute CPU, memory, SQL, binding and barrier wait. Require passing correctness and capacity before crediting the release. Any change to policy preparation, lifetime or binding invalidates carry-forward of the prior comparative result until that configuration qualifies.

[Stage assessment](../wasm-assessment/index.md#evaluation) · [Production roadmap](../../../../.agents/plans/keto/delivery/implementation-roadmap.md#wasm-production) · [Fresh versus prepared decision](../wasm-assessment/split-admin-benchmark.md#gate-admin-capacity) · [Capacity #208](https://github.com/aRustyDev/MaPi/issues/208) · [Latency #291](https://github.com/aRustyDev/MaPi/issues/291)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | Project Authority is the caller. No outgoing Worker calls. |
| Workflows | None. |
| Enqueue / dequeue | None. |
| Durable Objects | None. |
| K2 Streams | None. |
| Secrets Store | None required. |
| Basin Pipelines, Streams or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | Pinned Wasm and immutable supported policy in deployment. Account-level Logpush to diagnostic R2. |

## Secrets, vars, config, domains and routes

Each environment records REPO=github.com/aRustyDev/mapi, COMMIT as the full source SHA, BRANCH, MAPI_ENV and RELEASE_ID. CI verifies artifact digest and actual bindings. The full SHA is used in the Worker name. Add `-staging` or `-dev-<slot>` within the function field for isolated targets in a shared account. Set workers_dev and preview_urls false.

Private in production, Staging and isolated Dev/Test with zero domains and routes. Configure supported policy digests, reactor version, byte, row, depth and width bounds and deadline. No Flagship binding or mutable graph store.

## Stateful release, rollback and cleanup

Before the first RPC rollout, test the private HTTP caller against the compatible evaluator, then test the v1 caller through the actual candidate binding. Exercise ordinary denial, outage and mismatched proof on both, and read back the rollback target before withdrawing HTTP support. [Private staged contract](../../../../.agents/plans/keto/phase/02-mvp/workers/evaluation-mvp.md)

Deploy a reactor supporting both active and candidate policy digests. Exercise allow, deny, cap and error-under-negation fixtures through Authority and compare exact-byte digests across versions. Roll back the binding only while the prior reactor supports every active digest and proof format. Remove a Dev/Test artifact only after all compositions and retained rollback manifests release it. [Shared release, rollback and slot cleanup procedure](../stateful-release.md#promotion-rollback-and-cleanup)

## Observability and operational qualification

Trace policy lookup, Wasm load, invocation latency, cap exhaustion and traps separately. Healthy means reactor probes progress. Ready requires both allow and deny sentinels under the requested policy. Use the [signal schema and diagnostic queries](../observability.md#sig-diagnostics). The [archive and missing-data alerts](../observability.md#sig-archive) also apply to this script.

| Owner | Alert and proposed threshold | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| Evaluation on-call | Any active-policy mismatch or reactor failure, or 3 consecutive failed sentinels | Q1 `evaluator_fault` and Q3 `probe_failures` | Inspect policy digest and host/ABI release, hold or rebind to compatible evaluator | Invoke an unsupported active-policy fixture and exercise a safe Wasm trap, then restore sentinels. |
| Evaluation on-call | Budget failures >1% over 5 min with ≥100 eligible evaluations | Q2 `evaluation_attempt` / `budget_exceeded` | Inspect bounded cap reason and latency, reduce admission or select qualified evaluator | Send a mix of bounded and over-cap synthetic graphs across the threshold and verify unavailable. |

## Recovery, custody and data lifecycle

The projection, nonce, result and digest live for one invocation. Discard an interrupted or overtaken evaluation. After restart the owner captures a fresh view, uses the active immutable policy/ABI and reauthorizes the requested operation. A cached allow, diagnostic trace or prior proof cannot reopen a scope. [Acknowledgment barriers, custodians and retention](../stateful-release.md#acknowledgment-barriers) · [Restore age and held scopes](../stateful-release.md#maximum-restore-age-and-reopening)
