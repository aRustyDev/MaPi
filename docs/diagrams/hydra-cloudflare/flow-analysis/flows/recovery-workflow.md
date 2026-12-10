# Fenced recovery with independent hold

**Proposed.** Separate restore authorization from reopen authorization. Maintain holds and required acknowledged revocation evidence outside any DO being restored. The restore scope and acknowledgment contract determine whether the recovery can safely reopen.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  X01{"X01 Operator and Control Worker · Independent hold and approved restore intent?"}
  X02{"X02 Workflow and Authority Workers · Admission closed and old writers drained?"}
  X03["X03 Workflow and scoped owner · Restore authorized store under hold"]
  X04{"X04 Workflow and Authority Workers · Replay or reconcile required outcomes?"}
  X05{"X05 Independent approver and Control Worker · Separate reopen approval for verified current state?"}
  X06(["X06 Authority Workers · Reopen exact generation and record result"])
  X07(["X07 Control Worker and Workflow · Remain held and reconcile pending outcome"])
  X01 -->|"Approved and held"| X02
  X01 -->|"No approval or unavailable"| X07
  X02 -->|"Proven drained"| X03
  X02 -->|"Active or unknown writer"| X07
  X03 -->|"Restore confirmed"| X04
  X03 -->|"Failed or ambiguous"| X07
  X04 -->|"Evidence complete"| X05
  X04 -->|"Missing or invalid evidence"| X07
  X05 -->|"Approved"| X06
  X05 -->|"Rejected or uncertain"| X07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="x01"></a>`X01` Operator and Control Worker | Issuer/project, operation ID, expected writer generation, approved snapshot reference and decision | Independent recovery custody and control journal | Persist non-rewound hold and intent with narrow grants | PII operator. Restricted bookmarks and evidence. Durable |
| <a id="x02"></a>`X02` Workflow and Authority Workers | Hold generation, route/issuer writer identity and trustworthy drain evidence | Control DO, registry, issuer and deployment evidence | Fence issuance, provisioning and relevant authority work. Preserve current acknowledged revocations and attempts independently | Restricted control state. Durable |
| <a id="x03"></a>`X03` Workflow and scoped owner | Opaque approved recovery reference and exact store/generation | Independent journal and owner restore RPC | Owner schedules or applies restore of its own SQLite. Restored rows can rewind | Restricted recovery ref and protected snapshot contents. Credentials excluded from Workflow state |
| <a id="x04"></a>`X04` Workflow and Authority Workers | Independent revocation and settlement evidence, restored generation, attempt IDs and applicable history | B21 ordered independently retained pages through sealed high-water mark and restored DO state | Apply or explicitly deny ambiguous attempts, reassert acknowledged fences and recovery epoch under scoped owner commands | Sensitive PII-linked evidence. Durable with bounded retention |
| <a id="x05"></a>`X05` Independent approver and Control Worker | Proof of current writer, restore validation, held scope, acknowledged revocations and signed decision reference | Independent operator authority and owner readiness | Persist decision and initialize next admitted generation after authorization | PII operator. Restricted integrity control. Durable |
| <a id="x06"></a>`X06` Authority Workers | Expected hold, approved decision and evidenced writer generation | Control record and both owner fences | Prepare both local writer barriers, then publish active B20 generation last. Record separate reopen outcome | Restricted control state |
| <a id="x07"></a>`X07` Control Worker and Workflow | Original op ID, unresolved evidence and conflicting state | Independent journal, operator and affected authority | Preserve hold. Abandon or retry scoped step only after checking authoritative state | Restricted operational evidence |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `X03` | [N04 Scoped Nextgen restore where selected](nextgen-restore.md#n04) |
| `X04` | [H04 Reconcile original attempts](issuer-startup.md#h04) |

## Evidence

[Hydra recovery and acknowledgment contract](../../../../../.agents/plans/hydra/docs/recovery.md) · [Current Nextgen restore support](../../../../../worker/app.js#L328) · [Issuer mint settlement](../../../../reports/hydra/mvp-settlement.md)
