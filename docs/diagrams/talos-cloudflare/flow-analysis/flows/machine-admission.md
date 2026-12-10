# F07 · Admit a machine request at the resource owner

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The evidenced candidate is private and handles GET /_mapi/machine/project/status. Public MaPi ingress in the target is a proposed placement. OAuth, GitHub Ping, and Admin remain distinct MaPi credential lanes. The project-status handler is a read.

```mermaid
flowchart TD
M1["M1 MaPi ingress: exact route and one machine bearer"]
  M2["M2 Current origin-to-project route and tenant mapping"]
  M3["M3 Verify live credential in Talos Authority"]
  M4{"M4 Verify allow and required key scope?"}
  M5["M5 Keto evaluates scoped principal/action/resource tuple"]
  M6{"M6 Resource policy allows?"}
  M7["M7 MaPi resource owner checks route and local fence"]
  M8["M8 Talos rereads key and validates live authority/expiry"]
  M9{"M9 Current eligibility and local owner fence?"}
  M10["M10 Resource handler returns project status"]
  M11["M11 Documented 400/401/403/404 or fail-closed 503"]
  M1 --> M2 --> M3 --> M4
  M1 -->|wrong lane or route| M11
  M2 -->|missing or fenced| M11
  M4 -->|no| M11
  M4 -->|yes| M5 --> M6
  M6 -->|no or unavailable| M11
  M6 -->|yes| M7 --> M8 --> M9
  M9 -->|yes| M10
  M9 -->|revoked, expired, moved or unavailable| M11
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| M1–M2 | Method, exact path, trusted host/origin, credential lane, bearer and trusted route binding. | Ingress validates; reads current registry and tenant mapping. Reject mixed credentials and maintenance. | Project/org mapping and bearer are sensitive. OAuth/session/webhook values stay in their lanes. |
| M3–M4 | Project and bearer to F06. Allow returns project, actor, key, scopes, per-key version and proposed authority stamp. | Reject wrong scope before Keto. Drop bearer from subsequent RPC payloads. | Short-lived eligibility evidence; scope and actor are restricted. |
| M5–M6 | Tenant, project, principal, action and resource type/ID derived from trusted context. | Read approved Keto permission adapter and policy store. Bind its decision to current input. | Relationship graph is sensitive. Key material and scopes need not reach Keto. |
| M7–M9 | Registry owner and generation, key ID/version, authority stamp, expiry, scoped permission result and local fence. | Resource owner obtains fresh key and recovery gate check as last remote eligibility decision, then rechecks local route/fence before dispatch. | Replay-sensitive; trusted binding only. No durable key or permission mutation. |
| M10–M11 | Authorized resource input and local project state or typed error. | Supported handler reads owner DO and returns bounded readiness. Rejected paths start no resource handler. | Project status is scoped. Metrics emit bounded outcomes. |
