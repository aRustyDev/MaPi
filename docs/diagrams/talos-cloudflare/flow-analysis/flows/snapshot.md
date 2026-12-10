# F12 · Capture and authenticate a project checkpoint

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Projected Recovery Workflow. The independent chain needs a consistent checkpoint tied to a known sealed sequence and an exact delta codec. No bulk state is passed through Workflow checkpoints.

```mermaid
flowchart TD
S1["S1 Private Recovery scheduled trigger or approved checkpoint request"]
  S2["S2 Deduplicate workflow run by project and checkpoint request"]
  S3["S3 Read active owner/sequence and acquire consistent snapshot boundary"]
  S4["S4 Export bounded consistent chunks through Recovery-only RPC"]
  S5["S5 Encrypt/authenticate snapshot and write immutable R2 objects"]
  S6["S6 Verify completeness, digest and continuity to sealed head"]
  S7["S7 Publish usable checkpoint catalog entry"]
  S8["S8 Retry with same ID or hold suspect artifact"]
  S1 --> S2 --> S3 --> S4 --> S5 --> S6 --> S7
  S3 -->|fenced or inconsistent| S8
  S4 -->|read interrupted| S8
  S5 -->|ambiguous write| S8
  S6 -->|validation failed| S8
  S8 -->|retryable| S2
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| S1–S2 | Authorized project and checkpoint request ID. | Recovery Worker starts Workflow with opaque operation refs; Control records or resolves deterministic instance ID. | Project and recovery operation scope. Payload safe for persisted workflow state. |
| S3–S4 | Exact project, owner/epoch, schema, sealed sequence and supported snapshot image. | Authority-only snapshot interface emits bound chunks under a consistent snapshot or brief controlled fence. | Highly sensitive lifecycle rows, replay and audit. No secret material or unfinished mutation. |
| S5–S6 | Artifact parts, content hashes, schema and head linkage, separate encryption/authentication secrets. | Recovery privately writes immutable R2 artifacts and verifies all parts plus chain continuity. | Strongly restricted snapshot custody; do not put chunks in Workflow state. |
| S7–S8 | Authenticated manifest and checkpoint cursor or redacted failure outcome. | Record verified snapshot pointer under Control. Retry idempotently; quarantine incomplete artifacts and preserve previous verified checkpoint. | Checkpoint identity and replay order are sensitive. |
