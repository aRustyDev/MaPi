<a id="app-hydra"></a>
# Hydra Worker flows and security boundaries

December 7, 2026. This walkthrough follows the isolated SQLite Hydra/Nextgen candidate in the local MaPi working tree based on `d30e245`. It covers Hydra-facing operations and the Nextgen project, login, session, operator and recovery paths they depend on. The candidate runs pinned Hydra v26.2.0. The prospective five-Worker layout is a design projection. [Prior seam inventory](../worker-decomposition/index.md) · [Candidate service-pair evidence](../../../reports/hydra/service-pair-local.md)

- The merged Mermaid map connects the protocol steps to two evidence subgraphs, **I11 placement** and **H18 release**. Dotted arrows link each scheduled operation to its protocol flow. The separate RC1 map is the digest-pinned H16 design input. [Current merged map](current-worker-flows.mmd) · [Evidence by observer](#mvp-evidence-by-observer) · [Frozen RC1 map](full-flowchart.mmd)
- [Data, storage, and security boundaries](data-and-security.md) inventories durable owners, ephemeral fields, sensitive data, scope, and allowed operations.
- [Synthetic data walkthrough](../../../reports/hydra/data-flow-steps.md) ties each flow step to example objects, authority, state changes and failure handling. The [data flow report](../../../reports/hydra/data-flow-map.md) covers lifecycle, scope and product fit.
- [Recommended architecture](architecture.html) shows the five Workers, private entrypoints, and Cloudflare bindings and separates Stage rehearsal from the production approval path. The [binding inventory](data-and-security.md#recommended-bindings) names the permitted callers and commands.
- [Delivery variants and dependencies](../../../../.agents/plans/hydra/delivery/index.md) work backward from the five Worker specs to the two-Worker MVP, Prototype and PoC.

<a id="target-flows"></a>
## Five-Worker target flows

Start in the [Hydra architecture chapter](../../../src/hydra/README.md). The links below connect the owning Worker, its integration contract and the production acceptance case. The merged diagram retains the observed two-Worker subgraphs as implementation evidence.

| Target operation | Path and authoritative decision | Design and qualification |
| --- | --- | --- |
| Route, SDK and metadata | Browser → Edge. Immutable SDK digest → Assets. Canonical project → Session. Enabled discovery/JWKS → Issuer. | [Public ingress](flows/public-edge.md), B01–B03/B08, SDK-1 and W-002 route/discovery drift |
| Login, consent and authorization | Edge → Session → Issuer. Session derives identity. Issuer commits the code and checks the final live session before release. | [Session](../../../src/hydra/workers/session.md), B02/B04/B05, H04–H05 challenge and code receipts |
| Exchange and refresh | Edge → Issuer → SessionAuthority. T04 precedes code consumption or refresh rotation. T07 follows the receipt commit. After active T07, Issuer decides release at T08. The caller verifies delivery. | B03/B05/B07, H05–H07 and H15 replay schedules. [Signed grant evidence](flows/signed-grant.md#placement-and-release-evidence) · [Issuer](../../../src/hydra/workers/issuer.md) |
| GET UserInfo | After bearer and receipt checks, Session answers B05 once at U04. At U05 Issuer compares grant-bound and current enrollment and checks the fences before testing `openid`. The caller verifies the response. | B03/B05, BEARER-1. [GET UserInfo evidence](flows/userinfo.md#placement-and-release-evidence) |
| Browser logout and lost response | Session persists the original close, Issuer returns a qualified epoch, Session deletes the exact incarnation and clears the cookie. | [Target logout](flows/target-logout.md), B02/B04/B18, CLOSE-1 |
| Grant revocation and strong acknowledgment | Issuer resolves live rows or durable tombstones. A close can require independent journal confirmation before success. | [Closure and retry](flows/independent-revocation-evidence.md), B03/B18, REVOKE-1 |
| Post-commit jobs and dead letters | Issuer outbox → Queue → Jobs → Issuer. An operator uses Control for scoped status and redrive. | [Cleanup flow](flows/post-commit-jobs.md), B09–B13/B15/B19, JOB-1 |
| User/client administration and onboarding | Management caller → Control → owning Worker. One-time delivery is synchronous. Workflow steps carry references. | [Private control](flows/private-control.md), B13–B16, ADMIN-1 |
| Normal or emergency signer change | Control authorizes, Issuer publishes the combined JWKS and switches one signing purpose, verifier owners confirm cache/expiry behavior. | [Key lifecycle](flows/key-rotation.md), B14/B15, H19 |
| Owner move, restore and reopen | Independent hold → owner barriers → restore/replay or relocation → separate reopen. | [Relocation](flows/project-owner-move.md), [recovery](flows/recovery-workflow.md), B14–B18/B20/B21, RESTORE-1 |
| Edge cohort admission | Rehearse standalone Edge only on Stage, keeping both writers pinned. The release reviewer and application owner approve any proposed intermediate production cohort and gate before qualification. The reviewer records pass or hold and the application owner authorizes movement or reopening. | [Stage and production decisions](flows/public-edge.md#stage-rehearsal-and-production-approval), ADR 0006 and SDK-1 |
| Writer transfer and reversal | Drain active writers and asynchronous work, transfer namespaces, verify old-binding rejection and reopen only the approved generation. | [Release runbook](../../../src/hydra/stateful-release.md), RELEASE-1 and H21 |

[Binding catalog and acceptance fixtures](../../../src/hydra/service-contracts.md) · [Public conformance matrix](../../../../.agents/plans/hydra/docs/source-spec.md#five-worker-public-profile) · [Operational qualification](../../../../.agents/plans/hydra/docs/telemetry.md#five-worker-qualification-and-response)

## Worker specifications

| Worker | Exposure | Primary responsibility |
| --- | --- | --- |
| [Edge](../../../src/hydra/workers/edge.md) | Public | Canonical HTTPS ingress and approved release selection |
| [Session](../../../src/hydra/workers/session.md) | Private | Project routing, Nextgen identity/session authority, and browser protocol bridge |
| [Issuer](../../../src/hydra/workers/issuer.md) | Private | Hydra protocol and per-issuer SQLite write authority |
| [Jobs](../../../src/hydra/workers/jobs.md) | Private | Queue delivery, bounded cleanup dispatch, and acknowledgment |
| [Control](../../../src/hydra/workers/control.md) | Private | Scoped operator commands, Workflows, and independent holds and evidence |

These are proposed contracts. The [architecture](architecture.html) locates the bindings. The [data inventory](data-and-security.md) describes sensitive data and its owners. Production DNS, account IDs, Secrets Store IDs, alert ownership, and qualification results still need environment-specific values.

## Recommendation

The first standalone **Edge** rehearsal serves an isolated synthetic Stage cohort using the existing **Session** and **Issuer** writers and namespaces. Keep alarm cleanup and scoped operator procedures with their owners. Before exposing an intermediate production composition, qualify its named operators, bindings, fallback and rollback under the [separate cohort gate](../../../src/hydra/service-contracts.md#edge-composition-and-release-authority). The full production target adds **Jobs** for queued delivery and **Control** for privileged commands and Workflows. **Issuer** owns one SQLite DO per canonical issuer and all grant, credential, fence and signer writes within that object.

Authorize, token exchange, and closure use synchronous private calls. The code and token release steps require the current Nextgen result and an issuer-local receipt and fence check. Durable jobs carry only opaque references. Workflow steps use operation IDs and generation guards. Production reopen requires evidence independent of the SQLite snapshot being restored. [Architecture](architecture.html) · [Release-fence evidence](../../../reports/hydra/mvp-settlement.md) · [Recovery plan](../../../../.agents/plans/hydra/docs/recovery.md)

## Observed two-Worker candidate

The following flows describe the isolated candidate and retain its original actor names. See the target table above for the intended owners and new recovery behavior.

## Current MaPi app Worker

| Flow | Entry and handoff |
| --- | --- |
| [Request admission and dispatch](flows/request-routing.md) | Public HTTP, exact project routing, SDK asset and status paths, issuer request envelope |
| [Nextgen login and session reads](flows/nextgen-session.md) | Official login and form fallback, password challenge, handoff exchange, current session and CSRF |
| [Hydra login and consent bridge](flows/browser-challenges.md) | Browser continuation and consent, scoped issuer challenge read and acceptance |
| [Private live session authority](flows/live-session-verification.md) | Named issuer callback verifies the authoritative Nextgen session and project generation |
| [Managed logout](flows/managed-logout.md) | Form or SDK session deletion after the synchronous issuer close |
| [Project bootstrap and user administration](flows/project-and-user-admin.md) | Operator project registration, routing activation, user creation and status |
| [Nextgen maintenance, bookmark and recovery](flows/nextgen-restore.md) | Operator-scoped bookmark, restore and recovery epoch |
| [OAuth client registration](flows/client-registration.md) | App operator checks bracket the private issuer create and one-time secret response |

## Current private Hydra Worker

| Flow | Entry and handoff |
| --- | --- |
| [Authorization and code release](flows/authorization.md) | Hydra validates the browser request, advances challenges and releases a bound code |
| [Code exchange and refresh rotation](flows/token-exchange.md) | Client preflight, synchronous mint, live authority recheck, release or quarantine |
| [Token revocation](flows/token-revocation.md) | Client-authenticated grant closure, synchronous access/refresh deletion, residual cleanup |
| [Discovery and JWKS](flows/discovery-jwks.md) | Canonical public metadata served through an allowlisted private method |
| [Startup, local cleanup and settlement](flows/issuer-startup.md) | DO initialization, schema and version barriers, restart reconciliation and alarms |

The issuer also participates in the app’s [challenge bridge](flows/browser-challenges.md), [client registration](flows/client-registration.md) and [managed logout](flows/managed-logout.md). The checked-in isolated Wrangler configs have the Hydra gates off. The flow map follows the enabled candidate. The separate Nextgen experimental OIDC engine and local fault fixtures have their own execution paths. [App config](../../../../src/workers/hydra-issuer/wrangler.app-isolated.jsonc) · [Private issuer config](../../../../src/workers/hydra-issuer/wrangler.jsonc)

<a id="shared-api"></a>
### Shared service binding contract

Use the [versioned service and event contracts](../../../src/hydra/service-contracts.md#shared-types) for shared types, failure handling, compatibility and fixtures. Each Worker spec defines its method signatures.

<a id="release-contract"></a>
### Commit-named releases and environment isolation

Use `<project>-<subproject>-<public|private>-<function_name>-<commit_hash>` for every deployed Worker. The examples use `mapi-hydra` and the full source Git SHA. In a shared account, the function field includes `-staging` or `-dev-<slot>` for isolated targets. All examples use custom Edge domains or private bindings with `workers_dev: false` and `preview_urls: false`. The public issuer hostname remains stable when its Edge Worker changes. Set `REPO = github.com/aRustyDev/mapi`, `COMMIT = <full build SHA>`, `BRANCH = <source ref name>`, `MAPI_ENV`, and `RELEASE_ID` in each named environment. CI confirms the artifact digest and Worker/binding identity against those inputs. [Wrangler names and config](https://developers.cloudflare.com/workers/wrangler/configuration/#inheritable-keys)

- Deploy Dev/Test with synthetic identities, isolated state, credentials, and Queue/Workflow resources. Promote the tested artifact through Staging and verify the specific Prod binding composition before exposure. Private companion targets stay named Workers in the same account as their callers. A Worker Preview service binding resolves to a deployed Worker, so verify the actual companion bindings before exposing a test composition. [Workers Previews comparison](https://developers.cloudflare.com/workers/previews/compare-workflows/) · [Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)
- Edge evaluates `hydra.release` using an environment-specific Flagship app. Evaluate after authorizing any tester cohort. Accept a release ID from a fixed registry of deployed binding sets, contract versions, state profiles, and eligible audiences. Keep selection stable across a browser flow or use compatible handoffs, reject an unlisted or ineligible selection, and on evaluation failure use the named same-environment baseline only while its writers are admitted. Hold affected traffic if no eligible baseline exists. Publish the flag only after its targets are reachable and verified. Remove caller-supplied routing/version overrides from the trusted envelope and test platform-level reachability separately. [Flagship binding](https://developers.cloudflare.com/flagship/binding/)
- A new commit-named script is a new Worker identity. For **Session**, **Issuer**, and **Control**, keep one active state writer per scoped object. A stateful release closes admission, drains prior writers and asynchronous work, transfers the existing SQLite classes to the new script, updates callers, verifies the namespace ID, schema and generation, then reopens. Use the verified class transfer mechanism for the chosen Wrangler config. Existing candidate namespaces use the `migrations` array and require a reviewed transfer plan. Keep compatibility with existing object names, schema markers, and data. Run the full sequence against synthetic namespaces before any production transfer. [Current issuer config](../../../../src/workers/hydra-issuer/wrangler.jsonc) · [Cloudflare class transfers](https://developers.cloudflare.com/durable-objects/reference/durable-object-class-migrations-legacy/#transfer-migration)
- A Jobs release switches the environment's consumer after the old one drains. A Control release stops new runs and drains existing instances or reconciles an explicit handoff. Keep stable queue/workflow resource names and per-operation receipts. Verify every producer/consumer schema and the actual workflow script owner before resuming. A Flagship rollback can switch compatible application bindings. State transfers, write generation changes, and persisted effects require their own recovery path. [Queues configuration](https://developers.cloudflare.com/queues/configuration/configure-queues/) · [Workflow retry rules](https://developers.cloudflare.com/workflows/build/rules-of-workflows/)

<a id="observability-baseline"></a>
### Observability requirements for every Worker

Use this Wrangler fragment in every deployed environment. Start with full structured log coverage for the defined outcome records. Initial trace sampling is **10% in Prod** and **100% for controlled Stage/Dev validation**. Verify query redaction, log shape, retention, and cost before widening production traffic. Emit only sanitized errors for Issues. Upload reviewed source maps for supported runtime code. Source maps and archive settings are part of release validation. [Workers observability](https://developers.cloudflare.com/workers/observability/) · [Issues](https://developers.cloudflare.com/workers/observability/issues/)

```jsonc
{
  "observability": {
    "enabled": true,
    "redact_query_string": true,
    "logs": { "enabled": true, "invocation_logs": false, "head_sampling_rate": 1 },
    "traces": { "enabled": true, "head_sampling_rate": 0.1 },
    "issues": { "enabled": true }
  },
  "version_metadata": { "binding": "VERSION_METADATA" },
  "logpush": true
}
```

- Trace the named handler, approved binding, critical owner transaction and outcome. Relate Queue and Workflow attempts to their original operation via safe correlation and trace links. Log bounded route/command name, outcome, reason, release, environment, runtime version ID, and opaque correlation ID. Use aggregated dimensions for metrics. Keep credentials, raw URLs, raw headers/bodies, linkable user IDs, and consent contents out of emitted telemetry. Check automatic captures with synthetic sentinels. Keep authoritative audit and recovery evidence in owner stores independent of diagnostic sampling.
- Build one release-aware view of each role's Healthy and Ready signals, invocation outcomes and latency, and the role-specific measurements in its spec. Derive security and completion counters from complete, minimal outcome events. Use platform metrics for infrastructure measurements and sampled traces for drill-down. Treat absent telemetry as a separate signal. Each spec records proposed thresholds and the first checks. Assign the on-call owner and validate alert delivery in Stage before Prod.
- Create account-level Logpush jobs for `workers_trace_events` with an allowlist of the applicable commit-named scripts. Workers Trace Events Logpush requires Workers Paid. Write to private `mapi-hydra-workers-logs-<env>` R2 buckets under `workers/{DATE}/`. Initial archive fields are `ScriptName`, `ScriptVersion`, `Entrypoint`, `EventTimestampMs`, `EventType`, `Outcome`, `CPUTimeMs`, `WallTimeMs`, and reviewed structured `Logs`. Exclude raw `Event` and `Exceptions` payloads. The Logpush job holds scoped destination credentials. Workers have zero archive bucket bindings. Proposed initial archive retention is 30 days in Prod and 7 days in Stage/Dev, pending security and cost review. Check the destination receipt and content under active test traffic. Start with an alert after 15 minutes of expected delivery without a matching archive record, then tune against measured delivery lag. [Workers Logpush](https://developers.cloudflare.com/workers/observability/logs/logpush/) · [Dataset fields](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/) · [R2 destination](https://developers.cloudflare.com/logs/logpush/logpush-job/enable-destinations/r2/)

#### MVP evidence by observer

Join these records by protected run and case references on the exact serving versions. Keep each observer’s outcome and timing independently attributable.

| Observer | Evidence for a scheduled case |
| --- | --- |
| Session | B05 reports bounded live Session status. Code exchange and refresh have T04 initial and T07 final checks. Canonical GET UserInfo has one U04 check. Record the phase, status and answer Issuer used. [Live Session handoff](flows/live-session-verification.md#signed-mvp-handoff) · [Session verification evidence](../../../src/hydra/workers/session.md#mvp-session-verification-evidence) |
| Issuer | After active B05, compare the grant-bound and current eligible enrollment. For tokens, record the original mutation, final T08 fence and enrollment verdict, and release count. For GET, record U05 allow or deny with zero authorization writes. Use policy-commit and decision order from owner receipts. [Issuer decision evidence](../../../src/hydra/workers/issuer.md#mvp-final-enrollment-decision-evidence) |
| Caller | Edge records ingress completion. The synthetic caller independently records actual HTTP status or transport failure, header checks, full-body RC1 verdict and elapsed time. Retain redacted verdicts and receipt references. [Caller delivery evidence](../../../src/hydra/workers/edge.md#mvp-caller-delivery-evidence) |

**I11 placement** requires **12 ENROLL-04 results** in its own fault window. Native A and variant B each exercise code exchange, refresh and canonical GET UserInfo in both orders, with an active final B05 and intact transport. That gives eight token results and four GET results. Record both arm manifests. Use acknowledged policy commits and Issuer readback to establish order. [Paired case oracles](../../../src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

| Order on each arm | Final Issuer decision | Independent caller delivery |
| --- | --- | --- |
| Clear and same-URI re-enrollment commit first | T08 denies after one committed token mutation, with zero releases. U05 denies the old bearer with zero authorization writes. | Token 400 `invalid_grant`, or empty GET 401 with the Bearer `invalid_token` challenge. |
| Issuer decides first, then clear and same-URI re-enrollment commit before delivery | T08 releases the original attempt once. U05 allows the eligible read with zero authorization writes. | Delayed token 200, or delayed GET 200 containing only `sub`. |

Adoption requires six witnessed passes per arm and the other I11 guardrails. A missing case or unproven order leaves placement inconclusive. A confirmed clear-first credential release or subject disclosure vetoes adoption. [I11 placement ledger](../../../src/hydra/h18-hosted-runtime/evidence-matrix.md#i11-placement-evidence)

**H18 release** scores **97 scheduled observations** on the selected signed pair in its own #135 window. The 85 metadata requests comprise one first discovery, 12 each of sequential discovery and JWKS, and 20 mixed discovery/JWKS reads at each concurrency of 1, 2 and 4. Only the 12 healthy sequential refreshes exercise B05. Under each refresh ID, join T04, the original rotation, T07 and the T08 release count to the caller’s delivery verdict. A lost reply after release stays a failed delivery. Stop the chain and reconcile the original attempt. Only scheduled H18 IDs enter release counts and caller latency. Code exchange and GET UserInfo have zero scheduled H18 requests. [H18 score sheet](../../../src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload) · [Telemetry contract](../../../../.agents/plans/hydra/docs/telemetry.md#issuer-and-caller-receipts)
