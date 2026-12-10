# Project bootstrap and user administration

**Observed candidate.** Default bootstrap, new-origin registration, operator status and user creation are part of the app Worker. They establish the project and user state Hydra depends on. Current operator paths have a broad bearer credential.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  P01{"P01 Operator and App · Authorize operator operation?"}
  P02{"P02 App and Registry DO · Existing reservation or new project?"}
  P03["P03 Nextgen DO · Provision project and initial flow and policy"]
  P04{"P04 Registry DO · Activate exact project and owner?"}
  P05{"P05 Nextgen DO · Add user for active project?"}
  P06(["P06 App · Return bounded status or operation result"])
  P07(["P07 App · Reject or leave resumable pending state"])
  P01 -->|"Project registration or init"| P02
  P01 -->|"Authorized user creation"| P05
  P01 -->|"Status read"| P06
  P01 -->|"Unauthorized"| P07
  P02 -->|"Stable owner"| P03
  P02 -->|"Conflict"| P07
  P03 -->|"Provisioned"| P04
  P03 -->|"Failed or result lost"| P07
  P04 -->|"Activated"| P06
  P04 -->|"Failed"| P07
  P05 -->|"Created"| P06
  P05 -->|"Rejected"| P07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="p01"></a>`P01` Operator and App | Operator proof, operation, expected origin and maintenance/readiness requirements | Worker secret, request and owner status | — | Secret proof and Restricted operation. Transient |
| <a id="p02"></a>`P02` App and Registry DO | Canonical origin, project name and reserved owner | Registry and optional default origin | Reserve a pending stable owner in Registry if absent | Restricted project topology. Durable |
| <a id="p03"></a>`P03` Nextgen DO | Name, origin, owner and master-key-backed runtime configuration | Registry reservation and Nextgen DO | Write owner origin as needed. Upstream transaction writes project/default release and password policy. Repeat returns existing identity | Restricted config, project records and key context. Durable |
| <a id="p04"></a>`P04` Registry DO | Canonical origin, reserved owner, resulting project ID | Registry reservation and Nextgen result | Transaction activates routing and initial owner generation. Retry reuses reservation if interrupted | Restricted integrity state. Durable |
| <a id="p05"></a>`P05` Nextgen DO | Email, password and current project owner | Operator request, user index and project policy | Create user and password verifier with audit transaction. Duplicate is rejected | PII email and Secret password. Plaintext transient, verifier/audit durable |
| <a id="p06"></a>`P06` App | Project ID, origin, user outcome or authorized owner status | Nextgen and Registry results | Deliver result only | Restricted project admin or PII-linked user result |
| <a id="p07"></a>`P07` App | Conflict, unavailable owner, maintenance or invalid request | Registry and owner result | Pending reservation or already committed project can survive intermediate failure | Restricted state and error. Durable only at owner |

## Evidence

[Default and new-origin registration](../../../../../worker/app.js#L449) · [Owner provisioning and user mutation](../../../../../worker/app.js#L288) · [Operator routes](../../../../../worker/app.js#L599) · [Registry transactions](../../../../../worker/registry.js#L41)
