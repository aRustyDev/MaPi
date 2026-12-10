# Request admission and dispatch

**Observed candidate.** The app front door selects an exact origin and active project before forwarding a Hydra request. The issuer performs its own private request checks. Project and session gates remain authoritative.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  R01(["R01 Browser or RP · Send HTTPS request"])
  R02{"R02 App · Public SDK asset?"}
  R03(["R03 App · Serve build asset"])
  R04{"R04 App and Registry DO · Resolve origin and project"}
  R05{"R05 App · Admit configured route?"}
  R06{"R06 App · Select operation"}
  R07["R07 App · Forward allowlisted OAuth envelope"]
  R08{"R08 Issuer Worker · Accept private request?"}
  R09(["R09 Issuer Worker · Dispatch by route to issuer DO"])
  R10(["R10 App · Dispatch browser and session routes"])
  R11(["R11 App · Dispatch authenticated operator route"])
  R12(["R12 App or Issuer Worker · Reject or report unavailable"])
  R13(["R13 App · Serve status or API metadata"])
  R01 --> R02
  R02 -->|"SDK"| R03
  R02 -->|"Other"| R04
  R04 -->|"Route found or bootstrapped"| R05
  R04 -->|"Missing route"| R12
  R05 -->|"Admitted"| R06
  R05 -->|"Closed or invalid scope"| R12
  R06 -->|"OAuth protocol"| R07
  R06 -->|"Browser session or challenge"| R10
  R06 -->|"Operator command"| R11
  R06 -->|"Allowed status or metadata"| R13
  R06 -->|"Unsupported"| R12
  R07 --> R08
  R08 -->|"Valid"| R09
  R08 -->|"Rejected"| R12
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="r01"></a>`R01` Browser or RP | Origin, method, path, optional headers and body | Client or browser | Transient request | Public route syntax. Cookie, auth header or body may be Secret / PII |
| <a id="r02"></a>`R02` App | Method, path, official-login flag | Worker configuration | — | Public asset route |
| <a id="r03"></a>`R03` App | Pinned SDK module | Assets binding | — | Public. Build artifact |
| <a id="r04"></a>`R04` App and Registry DO | Canonical origin, projected owner, active state, generation | Registry. Configured origin | Configured default can reserve an absent route. Pending default can activate an existing owner | Restricted routing topology. Durable |
| <a id="r05"></a>`R05` App | Origin, project, current state, route and maintenance flags | Registry. Worker configuration | — | Restricted. Request context |
| <a id="r06"></a>`R06` App | Method, allowlisted path, limits, operation family | Request. Private route context | — | Restricted. Request context |
| <a id="r07"></a>`R07` App | Canonical issuer, bounded request, Hydra cookies, optional cookie-derived auth context | Request. Nextgen DO for authorize identity | No persistence. Strips caller-supplied internal headers and unrelated cookies | Secret / PII. Transient |
| <a id="r08"></a>`R08` Issuer Worker | Bound caller, issuer, path, profile gate, content type and header or body bounds | Service binding. Env. Request | — | Restricted. Credentials transient. Metadata branch is handled before issuer mutation gate |
| <a id="r09"></a>`R09` Issuer Worker | Operation, issuer, opaque request envelope | Issuer namespace binding | — | Restricted. Private issuer lookup |
| <a id="r10"></a>`R10` App | Scoped browser operation, route and cookie or flow inputs | Registry. Request | See browser, session and health flows | Secret / PII. Method-specific |
| <a id="r11"></a>`R11` App | Operation, project route, operator proof | Request. Configured app operator secret | See operator flows | Secret. Never forward raw operator proof to the issuer |
| <a id="r12"></a>`R12` App or Issuer Worker | Validation category or dependency outcome | Request and status | Return scoped error. Current route can emit sanitized failure stage | Restricted error. Transient |
| <a id="r13"></a>`R13` App | Route, state, schema/readiness or allowed OpenAPI path | Nextgen DO. Pinned API metadata | Status/read only. Object startup may initialize | Public response in candidate. Detailed runtime status belongs behind private ops in target |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `R09` | [A01 Authorize](authorization.md#a01) |
| `R09` | [T01 Exchange or refresh](token-exchange.md#t01) |
| `R09` | [G01 Token revocation](token-revocation.md#g01) |
| `R09` | [D01 Discovery or JWKS](discovery-jwks.md#d01) |
| `R10` | [L01 Nextgen login or session view](nextgen-session.md#l01) |
| `R10` | [B01 Challenge bridge](browser-challenges.md#b01) |
| `R10` | [S01 Managed logout](managed-logout.md#s01) |
| `R11` | [C01 Client registration](client-registration.md#c01) |
| `R11` | [P01 Project or user operation](project-and-user-admin.md#p01) |
| `R11` | [N01 Nextgen maintenance](nextgen-restore.md#n01) |

## Evidence

[App dispatcher](../../../../../worker/app.js#L449) · Hydra route allowlist (local source: `worker/hydra-ingress.js#L11`) · Private issuer dispatch (local source: `src/workers/hydra-issuer/service-boundary.js#L49`)
