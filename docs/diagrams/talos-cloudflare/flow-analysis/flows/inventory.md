# F05 · List and inspect issued-key metadata

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

List and detail exist in the staging compatibility Worker. The target moves them behind Talos Admin's authorized read capability. List status filtering requires actor. Pagination is keyset-based and each request reads a fresh page.

```mermaid
flowchart TD
L1["L1 Resolve private inventory authorization"]
  L2{"L2 List or detail?"}
  L3["L3 Validate page size and actor/status filter; authenticate cursor scope"]
  L4["L4 Read same-project rows in descending key-ID order"]
  L5["L5 Project allowed fields; emit next cursor only if needed"]
  L6["L6 Validate key ID and read same-project row"]
  L7["L7 Project allowed fields or return absent"]
  L8["L8 Return no-store result under current authority"]
  L9["L9 Reject bad scope/cursor or return unavailable"]
  L1 --> L2
  L1 -->|not authorized| L9
  L2 -->|list| L3 --> L4 --> L5 --> L8
  L2 -->|detail| L6 --> L7 --> L8
  L3 -->|invalid| L9
  L4 -->|unavailable| L9
  L6 -->|invalid or unavailable| L9
  L8 -->|generation closed or mismatched| L9
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| L1–L2 | Trusted operator and current project route, action and read policy. | Read owner state and pass explicit permitted read scope to Authority. | Project plus operator and approved actor visibility. |
| L3 | Size, actor, status, opaque cursor, independent cursor key and trusted time if token has TTL. | Validate filter and authenticate token bound to project and canonical filter. | Cursor is sensitive metadata. Do not log it. |
| L4–L7 | Project SQLite key metadata, terminal state, optional last-used and keyset boundary. | Read ordered page or designated ID. Project approved fields only; mint scoped continuation when needed. | Key IDs, names, actor, restrictions and last-used require inventory permission. No cross-project row enumeration. |
| L8–L9 | Result, owner epoch and active sequence. | Check authority before returning. No inventory-derived credential eligibility or state mutation. | Private, bounded no-store response. |
