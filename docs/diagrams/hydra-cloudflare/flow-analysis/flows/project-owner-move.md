# Project owner relocation and writer generation change

**Proposed.** The current candidate validates a project owner generation and recognizes moving routes. The split needs a coordinated move protocol before client provisioning can coexist with relocation.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  M01{"M01 Operator and Control Worker · Authorized project move request?"}
  M02["M02 Session Worker and Registry DO · Mark project moving and stop new admissions"]
  M03{"M03 Workflow and both authorities · In-flight provisioning and affected writers drained?"}
  M04{"M04 Session Worker · Verify staged destination with correct state?"}
  M05{"M05 Session and Issuer authorities · Advance ownership and issuer route expectation?"}
  M06(["M06 Control Worker · Reopen and report moved project"])
  M07(["M07 Control Worker · Hold or roll forward after reconciliation"])
  M01 -->|"Authorized"| M02
  M01 -->|"Denied"| M07
  M02 -->|"Held"| M03
  M03 -->|"Drained"| M04
  M03 -->|"Uncertain"| M07
  M04 -->|"Verified"| M05
  M04 -->|"Failed"| M07
  M05 -->|"Consistent and approved"| M06
  M05 -->|"Partial or stale"| M07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="m01"></a>`M01` Operator and Control Worker | Project, exact source and destination, operation ID, current generation and approval | Control journal and Registry current state | Record move intent and approved scope | PII operator. Restricted topology and evidence |
| <a id="m02"></a>`M02` Session Worker and Registry DO | Current origin/owner generation, move ID | Registry and source owner | Commit moving state with compare-and-set. Block new session-dependent and admin writes in affected scope | Restricted routing authority. Durable |
| <a id="m03"></a>`M03` Workflow and both authorities | Move ID, exact origin and generation, issuer in-flight evidence | Registry, old owner, issuer and control proofs | Close or drain current generation per owner. Settle accepted and ambiguous writes while held | Restricted integrity state. Durable |
| <a id="m04"></a>`M04` Session Worker | Project and generation, scoped migration reference and destination verification | Source custody, destination DO and Registry | Apply authorized copy/restore under hold. Destination must validate identity and recovery epoch | PII and credentials in SQLite copy. Encrypted controlled movement |
| <a id="m05"></a>`M05` Session and Issuer authorities | Expected old/new generations and scope, verified destination, release state | Registry, owner and issuer fences | Publish new owner generation with retryable owner-scoped transitions. Admission stays held until all match | Restricted integrity state. Durable |
| <a id="m06"></a>`M06` Control Worker | Proof, move ID, new owner generation and authorized reopen | Control and private owners | Commit admission state for matching generation. Audit without snapshots or cookies | Restricted control and PII operator evidence |
| <a id="m07"></a>`M07` Control Worker | Mismatch, unknown commit, generation and scope | Authoritative owner evidence | Retain moving/hold until intervention. Resume exact operation ID. No reuse of stale generation | Restricted operational status |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `M02` | [V07 Moving route closes live session admission](live-session-verification.md#v07) |

## Evidence

[Registry generation and moving state](../../../../../worker/registry.js#L21) · [Current client provisioning race limitation](../../../../../src/workers/hydra-issuer/README.md) · Hydra authority verification (local source: `worker/hydra-session-authority.js#L16`)
