# Talos stateful release and operational qualification

Proposed runbook for a commit-named private Talos composition. The release operator records the exact deployment. Each state owner attests its barrier. The MaPi release owner approves production movement. Record UTC times, approver identities and evidence references in the protected release record. [Worker inventory](../../diagrams/talos-cloudflare/flow-analysis/index.md#worker-services) · [Hydra stateful release precedent](https://github.com/aRustyDev/MaPi/blob/codex/hydra-microservice-design/docs/src/hydra/stateful-release.md)

## Environments and release record

Set `REPO`, full `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, supported RPC/event/SQLite/artifact versions, byte limits, durations, trust roots and key version references explicitly for every environment. Store secret values in the environment's secret custody. Each spec supplies its script name, bindings, triggers, state and role-specific configuration. The shared record includes artifact digest, provider script/version IDs, class and namespace IDs, owner generations, schema ranges, queue/DLQ and consumer identity, Workflow instance/version inventory, R2 buckets and Logpush allowlist. Verify deployed named entrypoints, `workers_dev: false`, `preview_urls: false`, domain/route absence and actual preview exposure for all four Workers.

Dev and Test slots use isolated synthetic credentials, resources, key versions and owner mappings. Stage rehearses the exact candidate and fallback binding graphs with representative isolated state. Production Flagship selection happens at authorized MaPi ingress using the prequalified same-environment graph. Evaluate once per operation and carry the graph identity through retries. Pin admitted intents, queue readers and Workflow instances to compatible participants until settlement. On evaluation error use the approved compatible baseline or return unavailable. A selection change cannot lift a hold or transfer a writer.

## Cutover and rollback

1. Record predecessor, candidate and fallback versions. Check old/new reader combinations for RPCs, queued events, stored receipts, schemas and checkpoint/redo formats. Verify the pre-move artifact, checkpoint, restore tail and custody. Inventory pending owner intents, alarms, unsent outbox, queue/DLQ, held projects and sleeping or retrying Workflow runs. [Compatibility matrix](service-contracts.md#mixed-version-deployment)
2. Select the movement unit. For **one project**, hold its routing, writer and final dispatch, reconcile accepted work, then restore or move the named project to the isolated target. Other projects continue. For a **DO class transfer**, inventory and fence every writer and project in the source namespace. Record exact migration mechanism, source script/class, destination, namespace and migration tag. Verify retained bindings against actual namespace identity and stale-writer refusal. Class transfer can forward an old class binding to the new class. [Cloudflare class-transfer behavior](https://developers.cloudflare.com/durable-objects/reference/durable-object-class-migrations-legacy/#transfer-migration)
3. To move **Recovery Control itself**, the MaPi release owner first persists an independent release hold in its registry for all affected scopes. All Talos intake, operators, scheduled jobs, alarms and Workflow writers must observe an enforceable freeze or be stopped and drained. Export an independently authenticated pre-transfer Control checkpoint with reservations, holds, admitted writers and latest heads. Record its digest in the protected release record. Demonstrate a stale caller and autonomous writer cannot progress while Control is unavailable. If the independent hold cannot be enforced across every writer, stop before transfer.
4. Rebind under hold. Compare physical identities, current schema, sealed heads, receipts and grant generations. Drain asynchronous runs on their compatible version or resume with the same operation, step IDs and committed cursor. Update the Logpush allowlist before moving traffic. Probe the old writer, neighboring project and new handler. The recovery operator verifies the target and submits distinct reopen approval. MaPi releases its outer hold only after the correct mapping and inner Control admission agree.
5. For rollback, record everything acknowledged after handoff, hold again, and replay through the latest proved head. Verify that a post-cutover revoke still denies, a narrowed successor retains only permitted scopes, and delayed old calls cannot write. Reopen under a new epoch. If the old reader cannot interpret current state, retain the hold and deploy a compatible reader or roll forward. On an unknown provider response read actual bindings, namespaces, consumer and head before acting again. [W-008](../../../.agents/plans/talos/phase/0008-handoff-and-release/SPEC.md)

<a id="sig-diagnostics"></a>
## Telemetry and alert evaluation

Enable Workers Logs, Traces, Issues, version metadata and Logpush on **every deployed Worker**. Use structured terminal outcomes at full coverage, 10% production tracing and 100% controlled Stage/Dev tracing. Issue detection groups failures. Emit bounded error categories and test automatic captures. Verify that a synthetic failure appears in Issues before promotion. [Workers Issues](https://developers.cloudflare.com/workers/observability/issues/) Explicitly configure each environment using this baseline.

```json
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

The observability owner provisions an account `workers_trace_events` job with the exact script allowlist, private per-environment R2 destination and restricted delivery credentials. Export `ScriptName`, `ScriptVersion`, `Entrypoint`, `EventTimestampMs`, `EventType`, `Outcome`, `CPUTimeMs`, `WallTimeMs` and reviewed structured `Logs`. Exclude raw event and exception fields. Proposed archive retention is 30 days Prod and 7 days Stage/Dev, pending cost/security approval. Verify a fresh redacted archive row after each promotion. Audit objects and recovery evidence have their own custody policies. [Workers dataset](https://developers.cloudflare.com/logs/logpush/logpush-job/datasets/account/workers_trace_events/) · [Logpush to R2](https://developers.cloudflare.com/logs/logpush/logpush-job/enable-destinations/r2/)

**Query convention.** Evaluate once per minute per environment, logical Worker and admitted release. Window endpoints use UTC event time. `N(operation,outcome,window)` counts one structured terminal outcome per call, including failures (use `all` for the denominator). `gauge(name)` reads the latest scoped gauge observed within two minutes. Group diagnostic breakdowns by bounded dependency, reason and version. `fail3` is three consecutive failed or overdue *expected* minute probes from the independent monitor. `pass3` is three consecutive successful probes. An empty failure set with a fresh heartbeat means zero. Treat a missing required gauge producer as unknown even when the Worker still emits successful logs. Register its sampling heartbeat separately under TEL-1, including the broker and outbox reconciliation collector. A missing traffic denominator with fresh probes falls back to probe results. Below a minimum traffic denominator rely on probes. Keep per-project identities, key or receipt IDs and comparison evidence in protected records. Exclude raw credentials, session/CSRF, key material, IPs, request bodies, scopes, cursor and grant contents from logs, metric dimensions, spans, Issues and archives. Export aggregate counts and opaque incident references.

| Shared alert and exact condition | Owner, diagnostics and action | Staging fire and clear test |
| --- | --- | --- |
| **TEL-1**, per Worker and required gauge producer. `now - lastObservedHeartbeat > 3 min` while the environment and release are expected active. The monitor schedules one private synthetic invocation or broker probe per minute and records expected ticks outside the Worker. | Observability on-call. Compare expected ticks to observed structured `probe_complete` by script/version. Inspect trigger, monitor and logs, restore the missing path. Business readiness has its own signal. | Stop heartbeat delivery while other services succeed. Verify only that instance pages. Resume and clear on `pass3`. An idle Jobs queue with successful synthetic delivery stays healthy. |
| **TEL-2**, per Worker. At least three locally observed probe events in 15 min and zero matching archived probe events across the last 15 min for that release. | Observability on-call. Join synthetic probe references from Workers Logs with job status and R2 destination records. Restore delivery grant, script allowlist or destination. | Suspend delivery in a test slot. Observe the page, restore delivery, then clear after three successive newly emitted probes appear in R2 and verify sentinel redaction. |

Each Worker alert table names its paging role, diagnostic expression, action and test. The release record maps roles to active on-call routes, pins the saved query or equivalent expression, dashboards and staging evidence. Page integrity failures on the first independently evidenced violation. Clearing a page does not release a project hold. Exercise failure, detection, mitigation and clearing on the same candidate version.

<a id="gate-staging"></a>
## Qualification gates

| Gate | Required release evidence |
| --- | --- |
| Contract and disclosure | Pass F01–F14 fixtures, CLI/SDK parity on adopted routes, zero foreign-scope observations or rejected-write effects. Scan synthetic sentinels in logs, traces, Issues, Queue, Workflow histories, archive and permitted artifacts. Record a redacted durable lifecycle audit with tracing disabled. [Fixtures](service-contracts.md#contract-acceptance-by-flow) |
| W-006 capacity | On the exact composition, exercise 10,000 keys across two projects (7,000/3,000), 100 verify arrivals/s for 30 min. Measure warm regional p95 ≤150 ms, p99, at least 25% memory headroom, Wasm initialization, SQL, CPU, errors, cost and write-fence blackout. Apply the existing bundle target and disposition criteria. Reduced cohorts require measured limits and owner acceptance. [W-006](../../../.agents/plans/talos/phase/0006-capacity-and-redaction/SPEC.md) |
| W-007 recovery | Capture receipts independently, lose one disposable primary after backup and later revoke/rotation, restore and verify highest acknowledgment, two predecessor denials, narrowed access and unaffected neighbor. Measure detection/fence to verified reopen within 60 min. Missing evidence stays held. [W-007](../../../.agents/plans/talos/phase/0007-replacement-primary-recovery/SPEC.md) |
| W-008 release | Rehearse both directions, stale-writer rejection, still-valid asynchronous readers and post-handoff acknowledgments. Record gate owner and evidence for each alert and artifact. MaPi release owner records go or hold against the exact build. [W-008](../../../.agents/plans/talos/phase/0008-handoff-and-release/SPEC.md) |

## Stage, Test and Dev cleanup

Record the run/slot, owner, resource IDs, release, dependency references, retention deadline and evidence pointers. Withdraw only the slot's selection and fixture intake. Follow each Worker’s drain steps. Reconcile uncertain effects under their original IDs, including delayed alarms, sleeping Workflows, DLQ and unresolved outbox confirmations. Preserve required drill evidence, audit and rollback references before revoking fixture grants. Compare actual ownership to the manifest before retiring resources. Shared namespaces, live fallback bindings, active key references or an unresolved hold block disposal. Verify absent routes/grants, surviving evidence readability and an unaffected neighboring slot. Record exceptions with owner and next review date.
