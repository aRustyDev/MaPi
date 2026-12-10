# Confidential OAuth client registration

**Observed candidate.** The app authenticates a currently global operator secret on the project origin. It checks the project owner before and after the issuer call. The caller-selected client ID is the reconciliation reference if the one-time secret response is lost.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  C01{"C01 Operator and App · Authenticate request and active project?"}
  C02{"C02 App · Validate exact client input and owner?"}
  C03{"C03 Issuer Worker and DO · Create exact client under fixed profile?"}
  C04{"C04 App · Post-write owner check still matches?"}
  C05(["C05 Operator and App · Deliver one-time no-store credential"])
  C06(["C06 App and Operator · Deny or reconcile unknown create"])
  C01 -->|"Authorized"| C02
  C01 -->|"Rejected"| C06
  C02 -->|"Current and valid"| C03
  C02 -->|"Invalid"| C06
  C03 -->|"Created"| C04
  C03 -->|"Conflict or result lost"| C06
  C04 -->|"Match"| C05
  C04 -->|"Owner changed or unknown"| C06
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="c01"></a>`C01` Operator and App | Bearer proof, HTTPS origin, route, project and enabled profile | App operator secret. Request. Registry | — | Secret bearer. Restricted project and operator context |
| <a id="c02"></a>`C02` App | Client ID, name, redirect URIs and expected owner generation | Request. Owner and Registry | — | Restricted policy and identifiers. A client name can be PII |
| <a id="c03"></a>`C03` Issuer Worker and DO | Canonical issuer, client registration, supported confidential OAuth settings | Private provisioning RPC, issuer policy and client IDs | Commit new client policy and hashed secret. Duplicate ID does not overwrite. Raw secret only in response | Secret raw secret and verifier. Restricted policy. Hash durable |
| <a id="c04"></a>`C04` App | Owner, route generation and result client ID | Registry and owner status | No second mutation. Post-write check governs secret disclosure | Restricted topology and Secret buffered result. Transient |
| <a id="c05"></a>`C05` Operator and App | Exact client ID and plaintext client secret | Scoped issuer response | Operator takes custody. No persistent plaintext copy in app | Secret. Secure operator/client vault |
| <a id="c06"></a>`C06` App and Operator | Client ID, original scope and error category | Issuer response and operator evidence | Failed gates cause no create. Lost response or owner change can leave committed client | Restricted record. Withheld raw secret. Controlled reissue needed |

## Evidence

[App operator route](../../../../../worker/app.js#L529) · Issuer client create (local source: `src/workers/hydra-issuer/worker.js#L206`) · [Client candidate contract](../../../../../src/workers/hydra-issuer/README.md)
