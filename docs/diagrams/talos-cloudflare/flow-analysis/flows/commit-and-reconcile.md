# F09 · Seal lifecycle changes and reconcile uncertain replies

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Projected production protocol. Each project has one off-primary Recovery Control DO that serializes writer reservations and final admission. A deterministic transaction delta, rather than a receipt alone, makes replay possible. W-007 must prove each failure cut.

```mermaid
flowchart TD
D1["D1 Read open owner epoch, sequence and authenticated recovery head"]
  D2["D2 Reserve operation/next sequence in Control DO; close project admission"]
  D3["D3 Authority applies local transaction and persists unpublished state"]
  D4{"D4 Known local outcome?"}
  D5["D5 Recovery writes immutable encrypted redo and CASes ordered R2 head"]
  D6{"D6 Is exact seal durable and replayable?"}
  D7["D7 Authority verifies applied sequence; prepares activation"]
  D8["D8 Control opens only matching owner/sequence; release success and outbox"]
  D9["D9 Stay closed; reconcile operation ID, local journal and R2 head"]
  D10["D10 Cancel only a proved no-effect reservation or resume same operation"]
  D1 --> D2 --> D3 --> D4
  D2 -->|reservation fails| D9
  D4 -->|applied| D5 --> D6
  D4 -->|uncertain or rejected| D9
  D6 -->|yes| D7 --> D8
  D6 -->|no or ambiguous| D9
  D7 -->|not proven| D9
  D8 -->|reply lost| D9
  D9 --> D10
  D10 -->|applied and unsealed| D5
  D10 -->|exact sealed head| D7
  D10 -->|proved no effect; same prior head| D1
  D10 -->|unprovable| D9
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| D1–D2 | Active owner instance, monotonic authority epoch, prior committed sequence/head/hash, project and scoped operation ID. | Control SQLite serializes reservation and closes current admission before local writes. Concurrent writers receive busy/unavailable. | Critical recovery fence; private control grants. |
| D3–D4 | Deterministic delta, checked epoch, lifecycle inputs, prior generation and expected per-key versions. | Authority SQLite commits operation-specific changes, redacted audit/replay, pending redo and withheld outbox. Recheck reservation under the single-writer fence. | Sensitive key metadata. Raw key never enters delta or journal. |
| D5–D6 | Project/epoch/sequence, previous hash, operation and authenticated encrypted delta. | Recovery Worker creates immutable R2 record and conditionally updates ordered head. On lost reply read back and compare full identity/digest. | Separate recovery cryptographic custody. Bucket is off-primary and private. |
| D7–D8 | Durable seal, prepared local activation proof and independently selected owner/sequence. | Reconcile local and Control state. Open Control only for exact tuple; subsequent reads compare against it. Release fresh response and permit eligible export. | A response earlier than this would violate production RPO. Lost reply stays redacted. |
| D9–D10 | Same operation identity, Control reservation, local journal, release marker and protected R2 head. | Keep admission closed for a reserved change until exact effect is proved. Cancel only with durable prevention of delayed commit; otherwise resume seal or recovery. A lost reply after activation is resolved without closing again if state is proven current. | Critical recovery evidence. No auto-reissue or replacement during ambiguity. |
