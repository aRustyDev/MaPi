# F03 · Rotate a key and resolve its receipt

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Rotation preserves a single successor and zero predecessor overlap. The protected rotation receipt can identify the successor after a lost reply. Its authority is independent of access to ordinary key inventory.

```mermaid
flowchart TD
R1["R1 Authority validates rotate or rotation-receipt intent"]
  R2{"R2 Receipt lookup?"}
  R3["R3 Read same-project, same-requester receipt"]
  R4["R4 Return predecessor/successor IDs or absent"]
  R5["R5 Read active predecessor, inherited fields and explicit overrides"]
  R6["R6 Reserve writer; recheck predecessor and epoch"]
  R7["R7 One transaction: insert successor and retire predecessor"]
  R8["R8 Commit scoped receipt, audit, intent and pending redo in same transaction"]
  R9["R9 Seal and finalize generation"]
  R10["R10 Fresh 201 with successor secret and predecessor disposition"]
  R11["R11 Conflict/deny or reconcile uncertain result"]
  R1 --> R2
  R1 -->|invalid| R11
  R2 -->|yes| R3 --> R4
  R2 -->|rotate| R5 --> R6 --> R7 --> R8 --> R9
  R5 -->|missing, foreign or terminal| R11
  R6 -->|changed or unavailable| R11
  R7 -->|partial write failure: rollback| R11
  R8 -->|journal or audit failure: rollback| R11
  R9 -->|success| R10
  R9 -->|uncertain| R11
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| R1–R4 | Current private authorization, project, original principal and predecessor ID. | Read scoped rotation receipt after authority check. Response contains IDs or scoped absence. The prepared owner may journal command disposition. | Project and initiating operator. Rotation relationships are restricted. |
| R5–R6 | Prior lifecycle row/version and policy, request overrides, key epoch and writer reservation. | Read same project SQLite and allowed epoch material; reserve via Recovery Control. | Scopes, IP rules, actor link and key material are sensitive. |
| R7–R8 | Fresh successor ID and plaintext credential in memory, old/new metadata, generation and receipt. | Atomic SQLite writes successor, terminal predecessor, lineage, requester receipt, audit, intent, pending redo and outbox. | No predecessor overlap. Plaintext is absent from all stored rows. |
| R9–R11 | Final sealed generation and outcome. | F09 before fresh response. On ambiguity use authorized receipt and a separate re-key if delivery failed. | No secret in receipts, traces, retries or errors. |
