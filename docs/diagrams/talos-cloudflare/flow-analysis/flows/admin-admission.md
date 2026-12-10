# F01 · Private Admin admission and intent settlement

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The private staging profile prepares intents in MaPi Owner SQLite and settles the same intent against Talos. The target adds a route-less Talos Admin facade and extends private authorization to list and detail. The MaPi owner retains its session, grant and pending-intent authority.

```mermaid
flowchart TD
A1["A1 Operator through private MaPi Admin channel"]
  A2["A2 Talos Admin: canonical operation, origin and body checks"]
  A3["A3 MaPi owner: resolve route, read session, CSRF and grant"]
  A4["A4 Keto: evaluate scoped policy and bind result to projection"]
  A5{"A5 Authorized and current?"}
  A6{"A6 Read or prepared command?"}
  A7["A7 Owner rechecks inputs and persists intent before RPC"]
  A8["A8 Dispatch approved operation to Talos Authority"]
  A9{"A9 Terminal result known?"}
  A10["A10 Owner settles intent; return approved wire response"]
  A11["A11 Keep barrier; private reconciliation resolves or cancels nonce"]
  A12["A12 Deny malformed/unauthorized; unavailable on uncertain dependency"]
  A13["A13 Pass scoped read authorization to inventory"]
  A1 --> A2 --> A3 --> A4 --> A5
  A2 -->|invalid| A12
  A3 -->|missing or unavailable| A12
  A5 -->|no| A12
  A5 -->|yes| A6
  A6 -->|read| A13
  A6 -->|command or receipt| A7
  A7 -->|busy or inputs changed| A12
  A7 --> A8 --> A9
  A9 -->|yes| A10
  A9 -->|unknown| A11
  A11 -->|resolved| A10
  A11 -->|still uncertain| A12
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| A1–A2 | Authenticated route and method, operator session, Origin, CSRF for writes, body, project-scoped action. | Admin request memory. Reject unknown route/method and oversized payloads. | Session and CSRF are secrets. Names and reason text can contain PII. |
| A3 | Registry origin → project and route generation, owner session/expiry, current principal and grants. | Read MaPi Registry and Owner DOs. The request body supplies no authority. | Project/org/user scope. Protected owner and session records. |
| A4–A5 | Scoped principal/action, grant projection or owner-approved resource policy. | Keto evaluates. Validate result binding and outcome. Reject dependency errors and mismatched projection. | Restricted policy and principal IDs. Never send session or CSRF to Keto. |
| A6, A13 | Authorized command kind or authorized inventory request. | Read RPC gets action, canonical project and bounded query. No lifecycle write. | Project plus authorized user; filtered inventory only. |
| A7 | Current projection digest, request digest, principal, action, project, route generation, nonce and deadline. | Owner SQLite records pending intent/barrier before crossing into Talos. | Confidential authority metadata. Body and credentials stay in memory. |
| A8–A9 | Prepared intent and canonical bounded request. | Narrow Authority RPC. Durable result or uncertain call. The first valid issue/rotate result can carry a secret. | Strict caller capability and object-name check. Secret-bearing response is transient. |
| A10 | Matching terminal nonce/status and optional response. | Owner SQLite settles barrier once. Authorized success travels via private Admin with no-store. Reconciliation returns disposition only. | Project, initiating principal, action and nonce. |
| A11–A12 | Pending intent, terminal journal or missing nonce, current owner route and control authorization. | Private control checks Talos journal; can persist a cancellation tombstone only if no command can later commit. Then settle owner. Ambiguity yields unavailable. | Sensitive control scope. No secret recovery. |
