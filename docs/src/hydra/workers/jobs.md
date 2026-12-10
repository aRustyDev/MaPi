# Hydra Jobs Worker specification

**Visibility** · Private Queue consumer. **Production name** · `mapi-hydra-private-jobs-<commit_hash>`.

Jobs advances committed issuer cleanup work. The Issuer DO is authoritative for authentication state, job scope, cleanup cursor and completion. Jobs manages delivery, retry, continuation and acknowledgment. [Post-commit flow](../../../diagrams/hydra-cloudflare/flow-analysis/flows/post-commit-jobs.md) · [Architecture](../../../diagrams/hydra-cloudflare/flow-analysis/architecture.html#background-jobs)

[Target architecture](../README.md) · [Service and event contracts](../service-contracts.md) · [Stateful release and rollback](../stateful-release.md)

Signed-profile cleanup receives the committed opaque job reference only. Issuer and Session finish the synchronous UserInfo decision. Issuer retains the client audience policy and both signing-purpose inventories. [Binding catalog](../service-contracts.md#binding-catalog)

## Stage specifications

These stage contracts describe the role and its serving composition. Stage evidence is specific to the identified candidate and environment. All deployed Workers enable observability. [Stage dependencies](../../../../.agents/plans/hydra/phase/INDEX.md#stage-dependencies) · [Temporary work register](../../../../.agents/plans/hydra/delivery/transitional-work.md)

<a id="poc"></a>
### PoC

**Role and composition** · The Issuer harness exercises bounded cleanup against disposable grants. A separate Jobs Worker is not required for this stage.

**Dependencies** · Issuer SQLite fixture, partial cleanup and an independent control grant.

**Exit criteria** · An interrupted cleanup can be repeated and the unrelated grant remains usable. Record the candidate and fixture evidence.

**Temporary components and retirement** · The test owner disposes of synthetic job state after capturing the results and retains the regression fixture.

<a id="prototype"></a>
### Prototype

**Role and composition** · The Issuer DO commits closure and cleanup work together, persists its cursor and resumes through alarms.

**Dependencies** · Issuer fence and durable job state, owner-local transaction and restart-safe alarms. No Queue consumer is needed for this stage.

**Exit criteria** · H06/H07/H08 prove restart rediscovers committed work, makes bounded progress and preserves immediate denial and neighboring grants.

**Temporary components and retirement** · The build owner excludes crash, alarm and cursor fault controls from the retained pair.

<a id="mvp"></a>
### MVP

**Role and composition** · Issuer alarms advance post-commit cleanup. The durable local closure governs the MVP revoke response. A Job or Queue acknowledgment cannot complete an uncertain close. An isolated Queue and DLQ can prepare the production message and continuation contract.

**Dependencies** · Signed Issuer candidate and approved H18 test windows. Queue preparation uses isolated synthetic state and does not change the serving cleanup owner.

**Exit criteria** · H18 measures alarm cleanup lag and foreground impact on the signed candidate. Record isolated Queue outcomes as preparation for the production seam.

**Temporary components and retirement** · Jobs and Issuer test owners retire isolated consumers, grants and synthetic messages after the results are retained. Keep issuer alarm rediscovery.

<a id="production"></a>
### Production

**Role and composition** · Private Jobs consumes B10, invokes B11 and emits B12 continuations. Issuer publishes B09 and the broker sends exhausted messages to B19. Control and Issuer operator paths support scoped redrive.

**Dependencies** · Committed issuer outbox and cursor, one attached Queue consumer, compatible envelope readers, DLQ and authorized job inspection/redrive.

**Exit criteria** · The Stage-only Edge rehearsal keeps cleanup on the existing Issuer alarm. If an intermediate production cohort defers Jobs, name the cleanup, retry and redrive operators. Demonstrate alarm rediscovery after restart, backlog within the cohort’s bound, original-ID reconciliation and rollback that preserves pending readers. Attach those receipts to the cohort gate. [Edge cohort approvals](edge.md#production)

Before activating the single Queue consumer, Issuer and Jobs owners review cursor settlement and reader retention. Queue operations reviews dead-letter access and scoped redrive. For the full H21/W-004 handoff, JOB-1 must show durable progress and continuation acceptance before settling partial work, safe duplicates after lost replies, restart rediscovery, and redrive or terminal disposition against the original Issuer job. Verify outstanding outbox, Queue and DLQ envelopes remain readable after rollback. [Jobs activation qualification gate](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#gate-adr-0010)

**Temporary components and retirement** · Jobs and release owners retire a previous consumer and reader only after pending outbox, in-flight Queue and DLQ references are accounted for.

## Worker flow

```mermaid
flowchart TD
  delivered(["Cloudflare delivers cleanup batch"])
  envelope{"Supported message and scoped references?"}
  advance["Ask Issuer to advance bounded job"]
  result{"Issuer result: more, done, stale, or uncertain?"}
  continuation["Publish continuation for same job"]
  accepted{"Queue accepted continuation?"}
  ack(["Acknowledge this message"])
  retry(["Retry this delivery or let the broker dead-letter it"])
  delivered --> envelope
  envelope -->|"Invalid"| retry
  envelope -->|"Valid"| advance --> result
  result -->|"Unavailable or ambiguous"| retry
  result -->|"Done or verified stale"| ack
  result -->|"More, cursor committed"| continuation --> accepted
  accepted -->|"Accepted"| ack
  accepted -->|"Unknown or failed"| retry
```

## Service binding API and callers

Jobs exports the Queue handler. Business requests have zero named RPC or HTTP interfaces. Use the [Issuer Cleanup contract](issuer.md#service-binding-api-and-callers) for the shared message shape.

```ts
export interface JobsConsumer {
  queue(batch: MessageBatch<CleanupJob>): Promise<void>
}
```

| Caller | Interface and scope |
| --- | --- |
| Cloudflare Cleanup Queue | **B10** invokes `queue` with a broker-owned batch. Handle and settle messages individually within bounded concurrency. |
| Issuer DO | **B09** is the expected initial producer through the Queue. Data needed to resolve grant/session remains in Issuer. |
| Jobs Worker | **B12** emits a continuation using the same job ID and expected generation. |
| Other Workers, Workflows, users | Zero direct callers. Operators inspect the private DLQ and reconcile the original job under an authorized procedure. |

Validate the envelope version, length and references before invoking Issuer. Acknowledge after Issuer proves completion or staleness, or after durable progress plus accepted continuation. Ambiguous sends and commits may repeat delivery. The Issuer DO's job/generation check prevents duplicate side effects. Broker retry exhaustion routes to the DLQ. [Cloudflare Queue delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) · [Batch settlement and retries](https://developers.cloudflare.com/queues/configuration/batching-retries/)

## Expected dependencies

| Capability | Binding and requirement |
| --- | --- |
| Workers | **B11** `ISSUER_CLEANUP` → Issuer `Cleanup.advance`. Exact job and generation scope. No direct binding to Session or Control. |
| Workflows | Triggers none. |
| Enqueue / dequeue | **B10** consumer attachment on `mapi-hydra-cleanup-<env>`. **B12** `CLEANUP_QUEUE` producer for continuation on that queue. **B19** broker routes exhausted deliveries to `mapi-hydra-cleanup-dlq-<env>`. Dev/Test appends its slot to resource names. Jobs has no DLQ consumer attachment. |
| Durable Objects | None. The issuer owns the job ledger and all SQLite progress. |
| K2 Streams | None. |
| Secrets Store | None. |
| Basin Pipelines, Streams, or Sinks | None. The archive is delivered by Logpush. |
| D1 SQLite | None. |
| MoQ Relay | None. |
| Workers KV | None. No shadow deduplication or completion cache. |
| Other | Logpush → R2 at account level. |

## Secrets, vars, config, domains and routes

| Environment | Domain / routes and Worker name |
| --- | --- |
| Production | Private, no HTTP domain or routes. `mapi-hydra-private-jobs-<commit_hash>`. |
| Preview (Dev/Test) | Private synthetic queue and scoped issuer target. `mapi-hydra-private-jobs-dev-<slot>-<commit_hash>`. |
| Staging | Private Stage queue and issuer target. `mapi-hydra-private-jobs-staging-<commit_hash>`. |

- **Vars** · `REPO`, `COMMIT`, `BRANCH`, `MAPI_ENV`, `RELEASE_ID`, accepted `JOB_SCHEMA_VERSIONS`, and a bounded issuer call deadline. Set `workers_dev: false`, `preview_urls: false`, and zero routes. Queue trigger configuration pins the accepted consumer, DLQ, and continuation producer.
- **Initial consumer settings** · Propose batch size 5, batch wait 2 seconds, concurrency 1 and retry limit 5 for Stage. Measure cleanup duration, DO contention, queue delay and DLQ behavior before setting Prod concurrency and retry controls. Use environment-specific Queue and DLQ retention according to recovery requirements. [Queues configuration](https://developers.cloudflare.com/queues/configuration/configure-queues/)
- **Secrets and Flagship** · No secrets and no direct flag binding. Release by changing the queue consumer after draining or reconciling old in-flight work. Keep the previous envelope readable over the maximum pending-message window. Control a pause via queue/issuer admission controls so delivery and settlement semantics stay consistent. [Shared release contract](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#release-contract)

## Settlement and dead-letter handling

B11 returns exactly one durable state. On `more`, send the same job reference through B12 and acknowledge only after the broker accepts. On `done` or owner-verified `stale`, acknowledge. Retry an unknown commit or send result. Issuer must establish staleness from the original job generation or a retained terminal record. Missing evidence, scope mismatch or unavailable authority cannot authorize an acknowledgment.

The queue on-call reads the DLQ with environment-scoped broker access and requests `OperatorAdmin.jobStatus` through B13. Control checks operator scope and calls B15. If the alarm already finished, record the terminal receipt and retire the DLQ delivery. If the original job is due or stalled, authorize `redriveJob` for its exact scope/ID/generation. Issuer schedules its committed outbox entry and returns status. Retire the dead letter after durable redrive or verified terminal disposition. Malformed or unsupported messages stay quarantined for an explicit disposition. Jobs has no privileged redrive binding. Exercise duplicate, failed continuation, alarm-won and stale-generation cases. [Contracts and fixtures](../service-contracts.md#compatibility-and-fixtures)

## Observability and detection

Use [shared Logs, Traces, Issues, and Logpush → R2](../../../diagrams/hydra-cloudflare/flow-analysis/index.md#observability-baseline). Capture broker-to-Issuer-to-settlement evidence with opaque correlation IDs. Keep raw message bodies, issuer handle, credential-state details, and queue inspection links out of logs.

| Signal | Required evidence |
| --- | --- |
| <a id="sig-jobs-trace"></a>Traces | Link receipt and each processing attempt to the original job event. Measure `Cleanup.advance`, durable result, continuation and message settle. Trace retries as separate attempts. |
| <a id="sig-jobs-log"></a>Logs and Issues | Record accepted, invalid schema, durable progress, complete, stale, retry, continuation sent, and ack with bounded failure reason. Group unexpected failures in Issues. Base DLQ counts on broker evidence. |
| <a id="sig-jobs-metrics"></a>Metrics | Backlog and oldest pending work age, throughput, batch and issuer RPC duration, retry rate, DLQ size, and committed progress-to-ack latency. Healthy is successful handler execution and instrumentation in a recent synthetic or live batch. Ready is the active consumer with an accepted envelope version and a responsive issuer capability. Idle by itself is a separate broker observation. |
| <a id="gate-jobs-alert"></a>Issue detection and release check | Proposed alert if oldest pending cleanup is over 5 minutes for 10 minutes, any DLQ message appears, or eligible deliveries show no durable progress for 5 minutes. Inspect broker delivery, consumer release, and issuer cursor in that order. Preserve committed fences while replaying the same authorized references. |
| <a id="gate-jobs-archive"></a>Archive verification | Verify duplicate delivery, failed continuation, and successful ack under synthetic load. Confirm the new script/version is archived before consumer cutover. Check for redaction and a working DLQ alert. |
