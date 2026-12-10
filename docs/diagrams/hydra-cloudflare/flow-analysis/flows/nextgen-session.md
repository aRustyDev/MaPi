# Nextgen login and session reads

**Observed candidate.** The official login uses the pinned Nextgen flow and session exchange behind the app. The form fallback performs the same underlying identifier, password, handoff and session operations directly. Managed deletion is mapped separately.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  L01["L01 Browser and App · Open approved login surface"]
  L02{"L02 App and Nextgen DO · Owner and request admitted?"}
  L03{"L03 Nextgen DO · Throttle admits submission?"}
  L04["L04 Nextgen DO · Start or progress identifier and password challenge"]
  L05{"L05 Nextgen DO · Proof accepted and handoff issued?"}
  L06["L06 Nextgen DO · Exchange handoff for session"]
  L07(["L07 App · Return cookie and continue"])
  L08{"L08 Browser and Nextgen DO · Read session or CSRF"}
  L09(["L09 App · Render app or continuation"])
  L10(["L10 App · Reject or return to login"])
  L01 --> L02
  L02 -->|"Login submission"| L03
  L02 -->|"Existing session read"| L08
  L02 -->|"Denied"| L10
  L03 -->|"Allowed"| L04
  L03 -->|"Limited"| L10
  L04 --> L05
  L05 -->|"Accepted"| L06
  L05 -->|"Failed"| L10
  L06 -->|"Committed"| L07
  L06 -->|"Rejected"| L10
  L07 -->|"Subsequent request"| L08
  L08 -->|"Active"| L09
  L08 -->|"Inactive or unavailable"| L10
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="l01"></a>`L01` Browser and App | Project route, optional Hydra login challenge, approved origin | Registry. Login asset | Browser renders login. No credential state yet | Restricted challenge if present. Browser flow lifetime |
| <a id="l02"></a>`L02` App and Nextgen DO | Current project, route and maintenance or recovery state, origin | Registry. Nextgen DO. Env | Owner setup may initialize tables or project fence | Restricted authority state. Durable |
| <a id="l03"></a>`L03` Nextgen DO | Project, request peer and time bucket | Nextgen login-limit rows | Admission transaction increments counters and removes earlier windows | PII IP or equivalent peer identifier. Bounded window |
| <a id="l04"></a>`L04` Nextgen DO | Project service auth, flow or attempt ID, email and password proof | Project credential, person and verifier records | Commit flow/attempt/challenge progress and associated events under pinned handlers | PII email. Secret plaintext password stays transient. Verifier and events durable |
| <a id="l05"></a>`L05` Nextgen DO | Attempt, completed factors and project context | Nextgen attempt and challenge state | Mint expiring handoff and eligible event state on success | Secret handoff and Restricted attempt metadata. Expiring |
| <a id="l06"></a>`L06` Nextgen DO | One-time handoff, project authorization and TTL policy | Nextgen handoff and policy | Atomically consume handoff, create session and mutation audit | Secret cookie/session proof kept in response or browser. Session and events durable until expiry or retention |
| <a id="l07"></a>`L07` App | Set-Cookie and validated continuation | Nextgen response. Approved origin | Browser stores cookie. No persistent Worker copy | Secret cookie. Browser TTL |
| <a id="l08"></a>`L08` Browser and Nextgen DO | Cookie, project, requested session operation | Nextgen session and project state | Read path returns minimal status or scoped CSRF result | Secret cookie and CSRF. PII-linked subject. Transient view |
| <a id="l09"></a>`L09` App | Active session view or form CSRF | Session result | Page/form response only | PII-linked session. No cache of authenticated page |
| <a id="l10"></a>`L10` App | Inactive, invalid, throttled or unavailable state | Owner and handler result | No successful session from this request. Earlier challenge, throttle or audit writes can remain | Restricted status. No proof in response |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `L07` | [B03 Continue a pending Hydra flow](browser-challenges.md#b03) |

## Evidence

[Nextgen flow and owner admission](../../../../../worker/app.js#L238) · [Form helper and session RPC](../../../../../worker/app.js#L357) · [Browser candidate evidence](../../../../reports/hydra/browser-candidate-local.md)
