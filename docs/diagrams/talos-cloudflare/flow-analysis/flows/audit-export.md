# F10 · Publish and consume redacted audit events

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Audit commits with the lifecycle transaction, including when traces are disabled. A proposed optional audit-export Queue and Jobs consumer fan out settled receipts. Queue and DLQ availability are outside the access decision and primary recovery protocol.

```mermaid
flowchart TD
Q1["Q1 Authority transaction writes local audit and withheld event pointer"]
  Q2["Q2 After activation, Authority alarm reads bounded eligible outbox"]
  Q3["Q3 Send stable redacted event to audit Queue"]
  Q4["Q4 Mark published after confirmed send"]
  Q5["Q5 Private Jobs validates schema, scope and event ID"]
  Q6["Q6 Create immutable event projection in separate audit R2"]
  Q7["Q7 Ack after successful write or exact duplicate"]
  Q8["Q8 Retry transient delivery failure"]
  Q9["Q9 DLQ quarantines exhausted or invalid delivery"]
  Q10["Q10 Authorized review and bounded re-drive"]
  Q11["Q11 Republish same redacted ID to the original Queue"]
  Q12["Q12 Audit operator compares retained outbox and sink bytes"]
  Q13["Q13 Authority records signed sink confirmation"]
  Q1 --> Q2 --> Q3
  Q3 -->|confirmed| Q4
  Q3 -->|unknown: retry same event ID| Q2
  Q3 -.->|queue delivers| Q5
  Q5 -->|valid| Q6 -->|created or same digest| Q7
  Q5 -->|invalid: bounded retry policy| Q8
  Q6 -->|transient| Q8 --> Q5
  Q6 -->|digest mismatch: alert and bounded retry to DLQ| Q8
  Q8 -->|attempts exhausted| Q9
  Q9 --> Q10
  Q10 --> Q11
  Q11 -.->|approved re-drive| Q5
  Q4 -.-> Q12
  Q7 -.-> Q12
  Q12 -->|absent after lag budget| Q11
  Q12 -->|exact digest| Q13
  Q12 -->|conflict: preserve evidence| Q10
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| Q1–Q2 | Project-local audit row (operation, authorized actor, key and optional successor, time), stable event ID, finalization state. | Authority writes audit and outbox with mutation. Alarm leases bounded eligible rows only after authoritative activation. | Canonical audit is restricted and may be PII; keep in project store. |
| Q3–Q4 | Schema version, event ID, opaque project reference, operation, sequence and approved redacted fields. | Authority sends to Queue then marks published in SQLite. On ambiguous send, retry stable ID. | Queue and DLQ share approved redaction and retention. No bearer, raw actor, scope, reason or receipt body. |
| Q5–Q7 | Redacted message, digest, sink object key and retry attempt. | Jobs validates trusted producer schema and writes create-only audit projection. Ack only on durable write or identity-matching duplicate. | Integrity-targeted audit store. Jobs binds audit R2 only. |
| Q8–Q11 | Message ID, bounded error category, retry budget and operator decision. | Queue retry; configured DLQ on exhaustion. Under the separate re-drive grant, publish the same redacted identity back to the source Queue after review. | Redacted DLQ and access-controlled re-drive. Project eligibility never waits on export. |
| Q12–Q13 | Environment, opaque project/event ID, expected canonical digest, authorized sink observation. | Audit operator scans activated unconfirmed outbox and reads the scoped sink. Authority requeues missing originals or records signed exact matches. Prune only after confirmation and retention clearance. | Independent audit-operator grant, bounded pages and protected conflict evidence. [Consumer and reconciliation](../../../../src/talos/workers/jobs.md#service-binding-api-and-expected-callers) |
