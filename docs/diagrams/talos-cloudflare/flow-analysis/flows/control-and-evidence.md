# F14 · Operate private controls and inspect qualification evidence

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The pinned staging source has test-only grant, reconciliation and aggregate evidence entrypoints. In the proposed production split, Admin performs scoped operator settlement, Recovery owns the independent project gate, and the fixture-only grant/evidence methods stay in isolated qualification configurations.

```mermaid
flowchart TD
E1["E1 Trusted operator or scoped qualification caller"]
  E2{"E2 Which authorized control capability?"}
  E3["E3 Fixture grants: verify protected scope and no pending intent"]
  E4["E4 Update scoped fixture grant in MaPi Owner SQLite"]
  E5["E5 Admin intent reconciliation reads pending owner state"]
  E6["E6 Resolve/cancel exact Talos operation and settle owner"]
  E7["E7 Fixture evidence: bind exact project, caller and permitted action"]
  E8["E8 Return typed verify, status or redacted count only"]
  E9["E9 Recovery-control request dispatches checkpoint or handoff"]
  E10["E10 Reject wrong scope, purpose or unavailable control"]
  E1 --> E2
  E2 -->|fixture grant| E3 --> E4
  E2 -->|resolve Admin intent| E5 --> E6
  E2 -->|fixture evidence| E7 --> E8
  E2 -->|recovery operator| E9
  E2 -->|none| E10
  E3 -->|busy or wrong scope| E10
  E6 -->|uncertain| E10
  E7 -->|invalid| E10
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| E1–E2 | Bound caller, role, project, operation and separate fixture credential when relevant. | Resolve canonical scope; only known named entrypoints. | Credential and environment are sensitive. Fixture credentials and prod actions have independent grants. |
| E3–E4 | Scoped principal/action, allow/revoke control, pending owner barrier. | Fixture owner updates local grant only when barrier clear. Production policy writers stay with MaPi/Keto. | Permission and user IDs; high-integrity owner state. |
| E5–E6 | Pending intent, route version, matching Talos journal. | Resolve or durably cancel the nonce, then settle owner state. No secret is returned. | Scoped privileged operations; no generic SQL or lifecycle binding for evidence consumers. |
| E7–E8 | Exact qualification project, operation, independent evidence auth, synthetic key ID or transient proof. | Read narrow fixture conditions only. Return typed result, status or counts and keep diagnostics bounded. | Sensitive even for synthetic runs; no audit principals or credential echo. |
| E9–E10 | Approved operation ref and control identity, or bounded unavailable/deny reason. | Private Recovery entrypoint starts guarded Workflow or refuses. | Control path and evidence outputs are role-restricted. |
