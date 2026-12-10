# F11 · Provision a project and manage signing epochs

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The staging Worker receives one HMAC secret. The target requires versioned project signing and cursor keys with independently survivable secret custody. The proposed [F11 ownership and acknowledgment protocol](../../../../src/talos/recovery-protocol.md#f11-project-bootstrap-and-epoch-ownership) assigns approval, orchestration, local commit and seal. Production custody and restore still require qualification.

```mermaid
flowchart TD
K1["K1 MaPi project operator requests bootstrap or epoch change"]
  K2["K2 Recovery verifies Registry assignment and scoped approval"]
  K3["K3 Security custodian attests provisioned project key references"]
  K4["K4 Authority prepares designated project schema and writer"]
  K5["K5 Validate readable epochs, compatibility and backup prerequisites"]
  K6["K6 Authority commits epoch references and Recovery seals"]
  K7["K7 Issuance uses new epoch; verification accepts permitted retained epochs"]
  K8{"K8 Retention and live/recovery dependencies clear?"}
  K9["K9 Recovery checks references before approved retirement"]
  K10["K10 Keep project or candidate epoch unavailable; reconcile"]
  K1 --> K2 --> K3 --> K4 --> K5 --> K6 --> K7 --> K8
  K2 -->|not authorized| K10
  K5 -->|missing material or provenance| K10
  K6 -->|uncertain| K10
  K8 -->|yes| K9
  K8 -->|no| K7
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| K1–K2 | Project/tenant assignment from trusted registry, operator role, target identity, desired epoch and approval ref. | MaPi supplies signed Registry assignment. Recovery verifies it and journals the approved operation in Control. | Project/org and privileged operator scope. |
| K3 | New signing/verifying key and separate cursor protection, epoch and policy. | Security provisions versioned secret material and signs its scoped reference manifest. Store only refs in Talos control and recovery records. | Critical. Separate project, environment and cryptographic purpose. |
| K4–K5 | Expected schema, DO instance, migration state, retained refs, backup and interoperability requirements. | Authority initializes project SQLite atomically and check private dependencies. Existing route remains fenced as needed. | Project schema/owner integrity. No material in Workflow inputs or logs. |
| K6–K7 | Scoped change, references and current owner/head. | F09-style reserve, commit and seal. Authority records active/retained epochs. Recovery seals and acknowledges the specific operation. Authority issues with the active epoch and verifies eligible retained epochs. | Epoch rotation can affect all issued keys. Store no signing material in lifecycle redo. |
| K8–K10 | Live key compatibility, recovery retention horizon, rollback references and confirmed retirement plan. | Authority and Recovery attest live and restore dependencies. Security authorizes retirement and destroys material only after sealed disposition and retention clearance. Hold on missing refs or uncertain state. | Destroying a required epoch can invalidate live or restorable credentials. |
