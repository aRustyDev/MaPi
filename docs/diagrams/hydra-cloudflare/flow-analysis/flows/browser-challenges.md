# Hydra login and consent bridge

**Observed candidate.** Hydra sends the browser to a bounded app route. The app reads or accepts a challenge through a private binding. This adapter accepts login and the requested consent scopes after checks. A user rejection path is an expansion of the current profile.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  B01{"B01 Browser and App · Enter approved challenge route?"}
  B02["B02 App and Nextgen DO · Serve permitted login UI"]
  B03{"B03 App and Nextgen DO · Current session and challenge valid?"}
  B04{"B04 App and Issuer DO · Read challenge and check display scope"}
  B05{"B05 App · Accept same-origin form with CSRF?"}
  B06{"B06 App and Issuer DO · Select scoped private accept operation"}
  B07["B07 Issuer DO · Commit login or consent acceptance"]
  B08(["B08 App · Return approved same-origin Hydra redirect"])
  B09(["B09 App or Issuer · Stop challenged flow"])
  B01 -->|"Login page"| B02
  B01 -->|"Continue or consent"| B03
  B01 -->|"Invalid"| B09
  B02 -->|"After login"| B03
  B03 -->|"Valid"| B04
  B03 -->|"Invalid"| B09
  B04 -->|"User submits"| B05
  B04 -->|"Invalid scope"| B09
  B05 -->|"Accepted"| B06
  B05 -->|"Rejected"| B09
  B06 -->|"Valid"| B07
  B06 -->|"Mismatch"| B09
  B07 -->|"Committed"| B08
  B07 -->|"Failed or ambiguous"| B09
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="b01"></a>`B01` Browser and App | Canonical origin, challenge parameter and operation kind | Browser redirect. Project route | Browser carries opaque challenge. No extra app persistence | Secret challenge-like artifact. Short browser lifetime |
| <a id="b02"></a>`B02` App and Nextgen DO | Login challenge, active project and owner route | Registry. Nextgen login admission. Asset | Continuation URL written into response. May initialize owner fence | Restricted route, Secret challenge. Transient |
| <a id="b03"></a>`B03` App and Nextgen DO | Cookie, route generation, bounded challenge | Nextgen session and app scope | — | Secret cookie and challenge. PII-linked subject |
| <a id="b04"></a>`B04` App and Issuer DO | Challenge reference, expected kind, subject and eligible scopes | Issuer challenge or decoded flow state. Nextgen mapped user | Challenge GET reads protocol state. CSRF form created in response | Secret challenge and CSRF. PII-linked subject and scopes |
| <a id="b05"></a>`B05` App | Origin, challenge, CSRF, current cookie and selected route | Nextgen CSRF and session result | — | Secret values. Transient |
| <a id="b06"></a>`B06` App and Issuer DO | Login subject from Nextgen or consent scopes from refreshed issuer challenge | Nextgen session. Issuer challenge and policy | — | PII-linked subject, Restricted scope/redirect data. Transient |
| <a id="b07"></a>`B07` Issuer DO | Purpose-bound challenge, scoped decision, live flow state | Issuer SQLite or decoded flow state | Hydra advances protocol state and produces a verifier/redirect. Remember is false | Secret verifier. PII-linked durable records where Hydra persists them |
| <a id="b08"></a>`B08` App | Hydra redirect, registered origin and allowed path | Issuer accept response. Project route | 303 to browser. Verifier carried in redirect | Secret verifier. Expiring browser value |
| <a id="b09"></a>`B09` App or Issuer | Scope, CSRF, invalid challenge or delivery error | Validation state | Deny, or report unavailable after uncertain response. Rely on Hydra challenge rules | Restricted outcome. No secret in telemetry |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `B02` | [L01 Nextgen login](nextgen-session.md#l01) |
| `B08` | [A01 Browser resumes authorization](authorization.md#a01) |

## Evidence

Bridge routes and forms (local source: `worker/hydra-ingress.js#L111`) · [Private challenge methods](../../../../../src/workers/hydra-issuer/private-boundary.js#L15)
