# F13 · Recover, cut over or roll back a project authority

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

Projected W-007 and W-008 path. Recovery holds the project closed through an isolated replacement, or through a planned authority transfer. The rollback target must incorporate all changes acknowledged after cutover.

```mermaid
flowchart TD
H1["H1 Private Recovery operator requests replacement, cutover or rollback"]
  H2["H2 Control closes admission and bars old writer generation"]
  H3["H3 Drain/reconcile reserved operation and pin sealed head"]
  H4["H4 Workflow authenticates snapshot, ordered redo and epoch refs"]
  H5["H5 Rebuild isolated candidate under recovery-only capability"]
  H6["H6 Compare receipts, generations, old-key denials and neighbor scope"]
  H7{"H7 Exact proof and approved owner handoff?"}
  H8["H8 Bind new owner/epoch and open exact verified sequence"]
  H9["H9 Require fresh requests; retire old writer identity"]
  H10["H10 Keep project fenced; retry safe steps or escalate disposition"]
  H1 --> H2 --> H3 --> H4 --> H5 --> H6 --> H7
  H3 -->|unknown outcome/head| H10
  H4 -->|missing delta, secret ref or broken chain| H10
  H5 -->|interrupted| H10
  H7 -->|no| H10
  H7 -->|yes| H8 --> H9
  H8 -->|uncertain| H10
  H10 -.->|same recovery operation| H3
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| H1–H2 | Authenticated control principal, approved project/fault envelope, target instance, operation ID and current authority epoch. | Recovery persists run and fences in independent Control DO. Old grants and generations cannot activate. | Highest privilege. Separate from normal lifecycle and public trust boundary. |
| H3–H4 | Scoped outstanding intent, authenticated checkpoint/redo/head, receipts, policy sequence and allowed retained key refs. | Resolve exact in-flight outcomes. Read off-primary R2/control custody; Workflow persists IDs/status only. | Sensitive recovery state, no raw material in artifacts. Missing material keeps gate closed. |
| H5–H6 | Verified mutation payloads, expected row/schema versions and replay order; independent evidence. | Restore isolated Authority SQLite idempotently; compare histories, replay, terminal eligibility, current policy and scope. | Recovery RPC is private and restricted to designated target. |
| H7–H8 | Attested candidate digest, current head and approved owner/epoch switch. | Update the durable owner mapping and Control gate using guarded compare-and-set steps. Resume only for exact recovered sequence. | One writer under current non-reusable epoch. No reopening from stale lease or snapshot. |
| H9–H10 | Final state, retired owner and bounded outcome. | Require clients to retry fresh. Maintain fence and retry idempotent steps when evidence is missing. Record redacted receipt. | Release records remain purpose-scoped. RPO/RTO are qualification targets. |
