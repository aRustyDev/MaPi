# GET userinfo and live bearer validation

For an admitted GET on the canonical issuer, Edge checks presentation. Issuer owns the read-only decision. In the RC1 wire path below, U05 includes the [final enrollment comparison](#post-b05-enrollment-decision) required by ADR 0018. Every response is no-store. [Edge wire contract](../../../../src/hydra/workers/edge.md#public-response-contract) · [LIVE-01–03](../../../../src/adrs/hydra/0005-conformance-and-h16-gate.md#hydra-conformance-cases)

```mermaid
flowchart TD
  U01{"U01 Edge classifies bearer presentation on the admitted route"}
  U02{"U02 Issuer verifies access-purpose JWT and exact audience?"}
  U03{"U03 Requester, released receipt, active grant, recorded scopes and epochs match?"}
  U04{"U04 B05 Session status on the bound tuple?"}
  U05{"U05 Final local admission, client policy, expiry, key, receipt, row and fences current?"}
  U08{"U08 Verified granted scope includes openid?"}
  U06(["U06 Return 200 JSON with exactly sub"])
  U07(["U07 Return empty 401 invalid_token"])
  U09(["U09 Return empty 503 without challenge"])
  U10(["U10 Return empty 403 insufficient_scope"])
  U11(["U11 Return empty 400 invalid_request"])
  U12(["U12 Return empty 401 with bare Bearer challenge"])
  U01 -->|"Malformed or ambiguous"| U11
  U01 -->|"Absent or unsupported scheme"| U12
  U01 -->|"One bearer"| U02
  U02 -->|"Valid"| U03
  U02 -->|"Invalid"| U07
  U02 -->|"Unavailable"| U09
  U03 -->|"Match"| U04
  U03 -->|"Mismatch or missing"| U07
  U03 -->|"Unavailable"| U09
  U04 -->|"Active"| U05
  U04 -->|"Inactive"| U07
  U04 -->|"Unavailable"| U09
  U05 -->|"Current"| U08
  U05 -->|"Closed or invalid"| U07
  U05 -->|"Unavailable"| U09
  U08 -->|"Present"| U06
  U08 -->|"Missing"| U10
```

| Step | Data, store and lifetime |
| --- | --- |
| <a id="u01"></a>U01 | Resolve canonical route and generation. Check for query/body credentials, duplicate or comma-joined Authorization, empty bearer and values over 8,192 bytes before classifying a single scheme. Forward one bounded bearer through B03 in request memory. |
| <a id="u02"></a>U02 | Verify the complete access profile including RS256, at+jwt, exact issuer, time and singleton resource audience. Resolve (issuer, access purpose, kid) from issuer-owned inventory. |
| <a id="u03"></a>U03 | Compare verified claims with the pinned requester, client policy, exact signature-linked released attempt, active access row, grant epoch and project generation in issuer SQLite. A scope mismatch is invalid even when the token claims openid. |
| <a id="u04"></a>U04 | B05 checks the bound subject, session and generation on the current Session owner. Only bounded status crosses back. |
| <a id="u05"></a>U05 | After B05, Issuer compares the grant’s enrollment generation to the currently eligible generation for its canonical issuer/client. In that same local turn it revalidates admission, client audience, expiry, key, exact released receipt, active row and grant/session fences. A clear committed during the gap wins even after same-URI re-enrollment. |
| <a id="u08"></a>U08 | Only an otherwise current bearer can reach this test. Missing openid is a controlled signed fixture with matching requester scopes. Public grant creation requires openid. |
| <a id="u06"></a>U06 | Return only the issuer-bound subject. RP compares it with the verified ID token. No durable write or positive-result cache. |
| <a id="u07"></a>U07 · <a id="u09"></a>U09 · <a id="u10"></a>U10 · <a id="u11"></a>U11 · <a id="u12"></a>U12 | Emit the exact challenge in the Edge wire contract, or none on 503. No claims or writes. Keep tokens, digests and subjects out of telemetry. |

## Post-B05 enrollment decision

```mermaid
flowchart TD
  UI01["B05 returns active for the grant’s bound Session tuple"]
  UI02{"Final Issuer read: grant generation matches active issuer/client enrollment and other U05 checks pass?"}
  UI03{"Recorded scope includes openid?"}
  UI04(["200, exactly sub"])
  UI05(["Empty 401, Bearer invalid_token"])
  UI06(["Empty 503, no challenge"])
  UI07(["Empty 403, Bearer insufficient_scope"])
  UI01 --> UI02
  UI02 -->|"Cleared, retired, unprovable or otherwise invalid"| UI05
  UI02 -->|"Required read unavailable"| UI06
  UI02 -->|"All current"| UI03
  UI03 -->|"Yes"| UI04
  UI03 -->|"No"| UI07
```

An active Session permits fresh consent after re-enrollment. It cannot revive the prior grant. A clear after the final decision can precede HTTP delivery of an already-authorized response. Offline verification of the old JWT follows the RP’s existing trust and expiry window. [Issuer conformance cases](../../../../src/hydra/workers/issuer.md#h16-re-enrollment-checks)

## Placement and release evidence

**I11 placement.** Canonical GET UserInfo accounts for **4 of the 12 ENROLL-04 results**. Native A and variant B each exercise clear-first and decision-first with intact transport, an eligible released bearer and recorded `openid` scope. Each GET has one U04 B05 Session check. Issuer owns the final U05 enrollment and fence decision and records **zero authorization writes** in both orders. [B05 handoff](live-session-verification.md#signed-mvp-handoff) · [12-result placement ledger](../../../../src/hydra/wasm-experiments/issuer-evidence-template.md#i11-paired-enrollment-results)

```mermaid
flowchart TD
  Verified["Issuer verifies token and released receipt"] --> Session["U04 · Single B05 Session check"]
  Session -->|Active| Order{"I11 decision order on this arm?"}
  Order -->|"Clear first"| Clear["Clear and same-URI re-enrollment commit"]
  Clear --> Deny["U05 · Issuer denies bearer bound to retired enrollment"]
  Deny --> Unauthorized["Caller verifies empty 401 and Bearer invalid_token challenge"]
  Order -->|"Decision first"| Allow["U05 · Issuer allows read on current enrollment, with openid at U08"]
  Allow --> Reenroll["Hold delivery until clear and same-URI re-enrollment commit"]
  Reenroll --> Subject["Caller verifies delayed 200 with exactly sub"]
```

Join the U04 answer Issuer used, the acknowledged policy commits, the U05 readback and the independent caller record by protected run and case references. The owner receipts establish order. The caller records elapsed time, actual status, challenge, cache headers and the full-body RC1 verdict. A missing witness leaves placement inconclusive. A confirmed clear-first subject disclosure vetoes adoption. A failed required read after active U04 has its own outage case and yields an empty 503 without a challenge. [I11 case oracles and separate outage control](../../../../src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

**H18 release.** The separate #135 window schedules **97 observations** on the selected signed pair, with **zero GET UserInfo requests**. Its 12 healthy sequential refreshes exercise T04, T07 and T08. The other 85 requests are discovery or JWKS. Only scheduled H18 IDs enter release counts and caller latency. The four GET trials above stay in the I11 placement ledger. [Signed grant evidence](signed-grant.md#placement-and-release-evidence) · [H18 release score sheet](../../../../src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)
