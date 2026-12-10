# Nextgen maintenance, bookmark and recovery

**Observed candidate.** The candidate app has scoped Nextgen bookmark, restore and recover operations behind an app operator credential and recovery gates. Coordinating restoration across Nextgen and Hydra needs the independent recovery workflow.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  N01{"N01 Operator and App · Authorize scoped maintenance or bookmark request?"}
  N02(["N02 Nextgen DO · Read current bookmark"])
  N03{"N03 App and Nextgen DO · Maintenance armed for current recovery epoch?"}
  N04["N04 Nextgen DO · Request restore of validated bookmark"]
  N05(["N05 Nextgen DO · Apply Nextgen recover action"])
  N06(["N06 App · Reject or report unavailable"])
  N01 -->|"Bookmark read"| N02
  N01 -->|"Restore or recover"| N03
  N01 -->|"Rejected"| N06
  N03 -->|"Restore"| N04
  N03 -->|"Recover"| N05
  N03 -->|"Closed or invalid"| N06
  N04 -->|"Subsequent authorized recovery call"| N01
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="n01"></a>`N01` Operator and App | Operator proof, project route and action | Worker secret and Registry | — | Secret bearer. Restricted project |
| <a id="n02"></a>`N02` Nextgen DO | Authorized project and object identity | Nextgen SQLite storage API | Return current bookmark. No database mutation | Restricted recovery capability material |
| <a id="n03"></a>`N03` App and Nextgen DO | Maintenance flag, expected epoch, object state and action | Environment and Nextgen recovery marker | — | Restricted control metadata |
| <a id="n04"></a>`N04` Nextgen DO | Authorized bookmark and exact target owner | Operator request and DO recovery API | Schedule restore on next session and reset instance. App acknowledges request with 202 | Restricted bookmark. Restored DB can contain all protected data |
| <a id="n05"></a>`N05` Nextgen DO | Project and configured new recovery epoch | Nextgen restored state and environment | Invoke pinned recovery mutation and write its epoch/evidence. App returns 204 on success | Restricted recovery records and PII-linked revocation writes |
| <a id="n06"></a>`N06` App | Invalid proof, bookmark or recovery state | Authorization and owner result | No authorized reopen from these endpoints | Restricted diagnostic |

## Evidence

[App operator maintenance dispatch](../../../../../worker/app.js#L599) · [Owner restore and recover](../../../../../worker/app.js#L328) · [Recovery contract](../../../../../.agents/plans/hydra/docs/recovery.md)
