# Talos Admin Worker specification

**Visibility** · Private. **Status** · Proposed production design. **Production name** · `mapi-talos-private-admin-<full_commit_hash>`.

Admin validates the canonical operator request and coordinates the MaPi owner and Talos Authority. The existing prepared Admin candidate is evidence for its owner barrier. The facade and authorized inventory reads are proposed. [Admin admission](../../../diagrams/talos-cloudflare/flow-analysis/flows/admin-admission.md) · [Inventory](../../../diagrams/talos-cloudflare/flow-analysis/flows/inventory.md)

[Seam inventory](../../../diagrams/talos-cloudflare/flow-analysis/index.md#svc-admin) · [Architecture](../../../diagrams/talos-cloudflare/flow-analysis/deployment.html) · [Data and security](../../../diagrams/talos-cloudflare/flow-analysis/data-and-security.md)

## Worker flow

```mermaid
flowchart TD
  A["Protected operator intake"] --> B["Check canonical route, method and bounded input"]
  B --> C{"MaPi Owner rechecks session, policy and current route"}
  C -->|denied or uncertain| X["Return denial or unavailable"]
  C -->|list or detail| E["Pass scoped read grant to Authority"]
  E --> L["Check current fence and return approved metadata"]
  C -->|issue, rotate, revoke or rotation receipt| F["Persist prepared intent and owner barrier"]
  F --> G["Authority executes exact command and journals disposition"]
  G --> H{"Signed terminal receipt?"}
  H -->|yes| I["Owner settles nonce once"]
  I --> R["Return canonical response with no-store"]
  H -->|uncertain| J["Return unavailable and retain barrier"]
  J --> K["Inspect same nonce with fresh reconciliation grant"]
  K -->|terminal proof| I
  K -->|unknown| J
```

## Service binding API and expected callers

```ts
type AdminResultV1 = { status: number; body?: Uint8Array; location?: string; cacheControl: 'no-store' }
interface TalosAdmin {
  execute(call: Call, input: Intake): Promise<AdminResultV1>
}
interface MapiAdminOwner {
  authorizeRead(call: Call, input: Intake): Promise<Reply<Grant>>
  prepare(call: Call, input: Intake): Promise<Reply<Prepared>>
  pending(call: Call, projectId: string, nonce: string, purpose: 'inspect' | 'cancel', operator: Grant): Promise<Reply<Prepared>>
  settle(call: Call, intent: Prepared, receipt: Receipt): Promise<Reply<'settled'>>
}
```

Only protected MaPi operator intake calls `TalosAdmin`. Admin calls the named MaPi Owner methods above and Authority's `TalosManagement`. No Queue or Workflow calls Admin. Intake supplies observed origin, method/path and ephemeral session/CSRF. MaPi Owner checks current Registry assignment, session, principal, CSRF on writes, and its scoped Keto projection after the policy await. It signs a read grant for list/detail or persists a barrier and signs an exact command. A client cannot select its principal, nonce or current route generation. [Shared types and collaborator grants](../service-contracts.md#common-wire-types)

Authority accepts a prepared **rotation receipt lookup** scoped to its initiating principal and predecessor. Ordinary inventory accepts only an owner read grant bound to action, query and visibility. Validate the cursor against project and canonical filter, enforce page limits, preserve scoped absence and recheck admission before returning results. [F01](../../../diagrams/talos-cloudflare/flow-analysis/flows/admin-admission.md) · [F05](../../../diagrams/talos-cloudflare/flow-analysis/flows/inventory.md)

| Outcome | Admin and owner behavior |
| --- | --- |
| Fresh issue or rotation | Wait for the signed terminal receipt and owner settlement. Only the fresh transient response can forward the 201 and one-time secret. Issue preserves canonical Location. Admin sets `cacheControl` and protected intake sets HTTP `Cache-Control: no-store` for every response. |
| Authorized issue replay | The client issue request ID resolves to the same project, requester, normalized digest, ID and Location. Return the pinned 201 with sanitized metadata and Location, without a secret. A different requester or digest gets conflict without identifiers. |
| Revoke or receipt lookup | Fresh revoke returns 204 after settlement. A new repeat command returns the pinned conflict. Authorized rotation lookup returns only predecessor/successor IDs or scoped absence. A terminal business rejection also receives a signed disposition under its nonce. |
| Lost Authority or owner reply | Return 503 for the unresolved call. Under a scoped operator grant, recover the original nonce via `pending`, call Authority `resolve`, and retry `settle` with the matching signed receipt. If the owner authorizes cancellation, obtain a new cancel-specific grant and call `cancel` on the same nonce. Only its sealed cancellation receipt can release a never-applied mutation. Lost fresh secret delivery requires separately authorized re-key. |

The owner persists terminal receipt digest and disposition atomically with barrier release. An identical settlement is idempotent, even after nonce expiry. A conflicting proof leaves the barrier held. A fresh lookup grant permits only settlement/reconciliation. [Source wire profile](../../../../.agents/plans/talos/docs/source-spec.md)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | `MAPI_ADMIN_OWNER` for scoped authorization, prepare, settlement and reconciliation; `TALOS_MANAGEMENT` for exact prepared operations and authorized reads. |
| Workflows | None. |
| Queue | None. |
| Durable Objects | None directly. MaPi Owner and Authority own their respective state. |
| Secrets Store | None directly. MaPi owns sessions and Authority owns key material. |
| K2 Streams | None. |
| Basin Pipelines, Streams or Sinks | None. Logpush delivers diagnostics separately. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Worker KV | None. |
| Log archive | Account Logpush to R2. No Worker binding to the archive. |

## Environments, configuration and Flagship

| Environment | Worker name and exposure |
| --- | --- |
| Production | `mapi-talos-private-admin-<full_commit_hash>`, private service or managed trigger, no HTTP domain or routes. |
| Preview Dev/Test | `mapi-talos-private-admin-dev-<slot>-<full_commit_hash>`, synthetic isolated bindings and state, no HTTP domain or routes. |
| Staging | `mapi-talos-private-admin-staging-<full_commit_hash>`, private bindings to approved synthetic resources, no HTTP domain or routes. |

Set `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV` and `RELEASE_ID` per environment. Pin allowed origins, bounded request size, deadline and the same-environment Owner and management entrypoints. This Worker has no direct `FLAGS` binding. Follow the [environment and Flagship contract](../stateful-release.md#environments-and-release-record).

## Observability and operational qualification

Enable Workers Logs, Traces, Issues, version metadata and Logpush to private R2 on every deployment. Apply the [sampling, redaction, TEL-1 heartbeat and TEL-2 archive criteria](../stateful-release.md#telemetry-and-alert-evaluation), including their owners and staging tests.

Trace admission, owner authorization, intent preparation, Authority call and settlement. Log bounded action and state. Measure pending intent age, conflicts, dependency errors and settlement latency. Healthy means bounded validation and probe progress. Ready requires current owner route, policy evaluator, and Authority, with conflicting work paused during unresolved intent.

| Alert and paging role | Fire condition and diagnostic | Action, staging test and clear |
| --- | --- | --- |
| ADM-1 · Admin on-call | Owner samples the maximum unsettled intent age in seconds and maximum consecutive failed reconciliations per pending nonce each minute, zero when none. Fire if `gauge(pending_age_s) > 300` or `gauge(reconcile_failures) >= 3`. Inspect the scoped owner journal and Authority receipt. | Preserve the barrier and reconcile the original nonce. In Stage, drop a post-commit reply until the alert fires, then restores it. Clear after three fresh samples below both bounds and exactly one settlement. |
| ADM-2 · Admin on-call | In 5 min, `N(admin,all,5m) >= 100` and `N(admin,unavailable,5m) / N(admin,all,5m) > 0.01`, or `fail3` on the Admin readiness probe. Group by failing binding. | Hold affected actions, check Owner/Keto/Authority readiness. In Stage, interrupt each dependency and verify zero unauthorized writes. Clear after `pass3` and two successive 5-minute windows below threshold or below volume. |

## Stateful release and rollback

Freeze affected operator intake, reconcile every open owner intent and record Authority receipt and owner settlement. Rebind only a facade that understands retained receipts and canonical responses. Reverse under the same barrier. [Shared cutover and rollback](../stateful-release.md#cutover-and-rollback)

## Stage, Test and Dev cleanup

Drain slot intents, verify their recorded disposition, revoke the synthetic session/grant and check the slot has no pending owner barrier. [Slot cleanup and evidence](../stateful-release.md#stage-test-and-dev-cleanup)

## Recovery, custody and data lifecycle

MaPi Owner retains intent settlement. Recovery seals terminal dispositions and cancellation tombstones. Admin keeps session, CSRF and fresh secret responses in memory only. [Acknowledgment and custody matrix](../recovery-protocol.md#acknowledgment-custody-and-retention)
