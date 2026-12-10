# F04 · Revoke an issued credential

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The canonical private revoke returns 204 on fresh success and preserves upstream repeat conflict semantics. A known ambiguous operation can be resolved from its scoped journal. Expiration and revocation are evaluated by live readers.

```mermaid
flowchart TD
V1["V1 Validate private revoke intent, key ID and bounded reason"]
  V2["V2 Read same-project key and terminal replay state"]
  V3{"V3 Active and eligible for revoke?"}
  V4["V4 Reserve writer and recheck key inside local transaction"]
  V5["V5 Write terminal state, audit, intent and pending redo"]
  V6["V6 Seal, finalize and reopen eligible generation"]
  V7["V7 Return 204; new and held predecessor checks deny"]
  V8["V8 Missing/terminal response or unavailable awaiting reconciliation"]
  V1 --> V2 --> V3
  V1 -->|invalid| V8
  V3 -->|no| V8
  V3 -->|yes| V4 --> V5 --> V6 --> V7
  V4 -->|stale or unavailable| V8
  V5 -->|rollback| V8
  V6 -->|ambiguous seal or activation| V8
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| V1–V3 | Prepared owner identity, project, key ID, optional reason, current row and terminal intent. | Read same-project Authority SQLite. Preserve missing and repeat outcomes and constrain reasons. | Reason and actor may be PII, project/key scope. |
| V4–V5 | Current owner epoch, sequence, row status, generations and operation ID. | Reserve writer; single local transaction writes terminal state/updated generation, audit, terminal intent and pending redo/outbox. | Integrity-critical lifecycle and audit. No credential required for Admin revoke. |
| V6–V8 | Off-primary sealed head and active generation or uncertain receipt. | F09 finalizes before 204. Independent records remain authoritative for reconciliation. Held requests check live state in F07. | Project and key scope. Responses contain no raw credential. |
