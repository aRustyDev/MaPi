# Transactional outbox and queued cleanup

**Proposed.** Make committed cleanup state the source of truth. Use a Queue for wakeups and buffering when background processing warrants a separate Worker. An alarm or bounded durable scan can rediscover pending work.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  J01["J01 Issuer DO · Commit closed fence and job together"]
  J02{"J02 Issuer DO relay · Durable scan finds unpublished or stalled job?"}
  J03{"J03 Issuer DO relay and Queue · Queue accepts message?"}
  J04{"J04 Jobs Worker · Validate delivery and issuer job scope?"}
  J05{"J05 Issuer DO · Persist bounded cleanup or known terminal outcome"}
  J06{"J06 Jobs Worker · More eligible work remains?"}
  J07(["J07 Jobs Worker and Queue · Acknowledge progress safely"])
  J08{"J08 Jobs Worker and Queue · Retry eligible failure or exhaust attempts?"}
  J09{"J09 Jobs Worker and Queue · Continuation accepted by broker?"}
  J10(["J10 Operator and Queue · Inspect dead letter and reconcile original job"])
  J01 --> J02
  J02 -->|"Eligible work"| J03
  J03 -->|"Delivery"| J04
  J03 -->|"Send failed or ambiguous"| J02
  J04 -->|"Valid command"| J05
  J04 -->|"Malformed or unavailable"| J08
  J05 -->|"Durable result"| J06
  J05 -->|"Commit unknown or failed"| J08
  J06 -->|"More remains"| J09
  J09 -->|"Broker delivers continuation later"| J04
  J06 -->|"Complete or verified stale"| J07
  J09 -->|"Continuation accepted"| J07
  J09 -->|"Continuation failed"| J08
  J08 -->|"Retry"| J04
  J08 -->|"Retry limit reached"| J10
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="j01"></a>`J01` Issuer DO | Exact grant or session, epoch, job ID, generation and work kind | Issuer SQLite | Transaction creates outbox/work row together with close. Existing cleanup row can serve when contract fits | Restricted PII-linked scope remains in issuer DO |
| <a id="j02"></a>`J02` Issuer DO relay | Job ID, opaque issuer routing handle, generation, pending status and due time | Issuer outbox and cursor | Scan and claim bounded work. Persisted job survives a missed wakeup | Restricted job reference. No credential payload |
| <a id="j03"></a>`J03` Issuer DO relay and Queue | Version, opaque job ID and issuer route handle, generation | Committed job | Publish after commit. Record successful publication after broker accepts. Ambiguity can duplicate send | Restricted queue body. Retention bounded |
| <a id="j04"></a>`J04` Jobs Worker | Schema, job ID, handle and generation | Queue. Scoped cleanup RPC | No direct store mutation. Defer to issuer current job state | Restricted job metadata. Transient consumer memory |
| <a id="j05"></a>`J05` Issuer DO | Job scope, current fence and cursor, affected matching credential rows | Issuer SQLite | Transaction removes exact residual rows and advances cursor/completes work. Duplicates or stale generations produce status | Restricted PII-linked state and credential rows stay at owner |
| <a id="j06"></a>`J06` Jobs Worker | Durable result, same job ID and current continuation | Issuer RPC result | Branch on exactly one result: more, done or verified stale | Restricted delivery metadata |
| <a id="j07"></a>`J07` Jobs Worker and Queue | Message handle and committed result or verified terminal/stale result | Issuer and broker result | Acknowledge after durable step and successful continuation if required | Restricted delivery status. Broker retains by policy |
| <a id="j08"></a>`J08` Jobs Worker and Queue | Delivery attempt, redacted error and job ID | Queue broker and issuer job | Retry with bounded backoff. Exhausted delivery goes to configured DLQ | Restricted job metadata. Bounded DLQ retention |
| <a id="j09"></a>`J09` Jobs Worker and Queue | Same job ID, issuer handle and current generation | Committed issuer cursor and Queue producer binding | Schedule next wakeup before acknowledging the prior message. Durable scan covers interrupted continuation | Restricted continuation envelope |
| <a id="j10"></a>`J10` Operator and Queue | Original job ID, scoped outcome, redacted failure | DLQ and authorized job status | Use B13/B15 jobStatus. Record verified terminal disposition, or use authorized redriveJob to wake the original ledger row. Reuse the same committed job reference | Restricted incident and broker metadata |

## Evidence

Current alarm and restart scan (local source: `src/workers/hydra-issuer/worker.js#L46`) · [Cloudflare delivery guarantees](https://developers.cloudflare.com/queues/reference/delivery-guarantees/) · [Queue settlement](https://developers.cloudflare.com/queues/configuration/batching-retries/)
