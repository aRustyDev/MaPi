# Keto MaPi Ingress Worker specification

[Phase specifications and implementation roadmap](../../../../.agents/plans/keto/delivery/worker-specs.md)

**Status** · Proposed. **Visibility** · Public HTTPS. **Name** · `mapi-keto-public-ingress-<commit_hash>`.

[Seam inventory](../../../diagrams/keto-cloudflare/worker-seams/index.md#svc-ingress) · [Admission flow](../../../diagrams/keto-cloudflare/worker-seams/flows.md#op-admission)

[Service and event contracts](../service-contracts.md) · [Release and custody](../stateful-release.md) · [Observability](../observability.md)

## Worker flow

```mermaid
flowchart TD
 A[Product request] --> B{Host method path and size allowed?}
 B -->|Yes| C[Authenticate and validate origin and CSRF]
 C --> D{Scope verified?}
 D -->|Yes| E[Select eligible cohort or approved baseline]
 E --> F{Compatible same-environment authority ready?}
 F -->|Yes| G[Call Project Authority with verified context]
 G --> H[Return scoped result]
 B -->|No| X[Reject]
 D -->|No| X
 F -->|No| Y[Return unavailable]
```

## Service binding API and callers

~~~ts
interface Ingress { fetch(request: Request): Promise<Response> }
~~~

Browsers, product API clients and approved synthetic probes call HTTPS. Ingress calls the existing identity owner and the named Product binding. Admit the selected build's method, route, content type, size and origin. The native Admin mounts are `POST /grants`, `DELETE /grants/{grant_id}` and `GET /projects/{project_id}/admins`, with only the prefix aliases enabled by that build. Validate the project query on grant routes and path project on list against authenticated scope. Reject missing credentials, enforce cookie CSRF for writes and strip inbound internal headers. Pass only the native evidence required for the selected operation. A caller-supplied actor cannot establish authority. A named internal check remains private.

Forward the generated 201 Grant body, empty create 202, empty revoke 204, list page and typed restart through their original route mappings. A client timeout after dispatch leaves an unknown result. Resolve a keyed mutation by authorized original-key replay. Preserve native 400/401/403/concealed 404/409, known native storage rollback 500 and dependency 503 semantics. Pin bare and prefixed positive and wrong-method negative fixtures against the selected build. [Product response matrix](../service-contracts.md#product-adapter-and-decision-proof) · [Owner mounts](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/upstream/overlay/apps/api/internal/api/generated/mapi_admin_owner_wasip1.go)

## Wasm qualification

Keep request parsing, session/CSRF checks, trusted scope derivation, dispatch and native error mapping in the host (I01–I04, I08). For the selected release, measure client elapsed time at Ingress and attribute admission and routing waits separately from confirmed split evaluator calls. Exercise the K33 workload through the normal product routes with the production acknowledgment path active. Accept the routing configuration when allowed, denied, foreign-scope and unavailable outcomes match the enrolled contract, the neighboring project stays healthy, and route/reader attribution identifies which calls reached Evaluation.

[Stage assessment](../wasm-assessment/index.md#ingress) · [Production roadmap](../../../../.agents/plans/keto/delivery/implementation-roadmap.md#wasm-production)

## Expected dependencies

| Capability | Requirement |
| --- | --- |
| Workers | Existing identity/session owner and `KETO_PRODUCT` to Project Authority. |
| Workflows | None. |
| Enqueue / dequeue | None. |
| Durable Objects | None directly. |
| K2 Streams | None. |
| Secrets Store | None required by this role. |
| Basin Pipelines, Streams or Sinks | None. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. |
| Other | `FLAGS` Flagship binding and account-level Logpush to diagnostic R2. |

## Secrets, vars, config, domains and routes

Set `REPO`, full `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, `DEFAULT_RELEASE_ID` and `ROUTE_PROFILE`. Use the approved canonical MaPi production origin, a protected synthetic Staging origin and an isolated protected Dev/Test slot origin. Disable `workers_dev` and `preview_urls`. Configure only approved custom routes. Append `-staging` or `-dev-<slot>` to the function field for isolated targets in a shared account.

After authorizing tester eligibility, evaluate `keto.release` once using a stable opaque key. Resolve it through the approved same-environment binding registry. Select an approved compatible baseline on flag failure or return unavailable. The receiving Authority still validates scope and current fence. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)

## Stateful release, rollback and cleanup

Qualify the assembled public ingress and session authority for each enabled credential mode and route alias. The private password-session relay supplies comparison cases for create, delete and list. Record the client-visible results through the chosen public composition before enabling its cohort. [Admin #148](https://github.com/aRustyDev/MaPi/issues/148) · [Ingress #61](https://github.com/aRustyDev/MaPi/issues/61)

Deploy and probe an approved same-environment Authority composition before enabling its Flagship cohort. Record the actual baseline and fallback. Revert the flag only to a compatible composition. Drain in-flight requests and retain release bindings needed for rollback before removing a preview route. [Shared release, rollback and slot cleanup procedure](../stateful-release.md#promotion-rollback-and-cleanup)

## Observability and operational qualification

Trace admission, identity, flag selection and downstream latency. Healthy means local probes progress. Ready requires identity and a compatible same-environment Authority. An authenticated caller outside an eligible canary uses the approved baseline. Use the [signal schema and diagnostic queries](../observability.md#sig-diagnostics). The [archive and missing-data alerts](../observability.md#sig-archive) also apply to this script.

| Owner | Alert and proposed threshold | Diagnostic query | Runbook action | Staging test |
| --- | --- | --- | --- | --- |
| Ingress on-call | Dependency failures >1% over 5 min with ≥100 eligible calls, or 3 consecutive failed probes | Q2 `product_attempt` / `dependency_failed` and Q3 `probe_failures` | Inspect downstream spans, select a verified baseline or hold affected traffic | Remove Authority from the isolated slot and verify the eligible denominator and probe trigger. |
| Ingress on-call | Any unapproved composition actually served | Q1 `unapproved_served` from the independent served-version probe | Detach the route and hold the affected cohort | Attempt a cross-environment selection, verify rejection, then replay a synthetic served-version mismatch into the detector. |

## Recovery, custody and data lifecycle

Ingress owns no durable grant outcome. Reauthenticate and recompute decisions. For an unknown keyed create/delete outcome, send the authorized retry to the original logical dataset. Stop protected admission while that scope is held. [Acknowledgment barriers, custodians and retention](../stateful-release.md#acknowledgment-barriers) · [Restore age and held scopes](../stateful-release.md#maximum-restore-age-and-reopening)
