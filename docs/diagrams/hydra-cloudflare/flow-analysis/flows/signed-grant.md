# Signed grant and per-client resource audience

RC1 binds a signed grant to the client’s UserInfo audience. ADR 0018 also binds it to the enrollment that was active at consent. The RC1 chart traces the protocol path. The [H16 decision below](#final-enrollment-check) expands its consent (SG05), preflight (SG06) and final release (SG09) steps. [Audience decision](../../../../src/adrs/hydra/0002-resource-audiences-and-live-authorization.md) · [Issuer SPEC](../../../../src/hydra/workers/issuer.md#signed-access-issuance)

```mermaid
flowchart TD
  SG01["SG01 Control enrolls client, Issuer stores default for exact issuer and client"]
  SG02{"SG02 Authorize or token request contains resource or audience?"}
  SG03{"SG03 Authorize, code exchange or refresh?"}
  SG04{"SG04 Eligible client default equals canonical UserInfo URI?"}
  SG05["SG05 Issuer binds singleton audience and consented scopes to grant"]
  SG06{"SG06 Stored singleton equals current eligible client default?"}
  SG07{"SG07 Refresh scope omitted or equal to grant set?"}
  SG08["SG08 Sign access for resource and ID token for client with distinct keys"]
  SG09(["SG09 Commit receipt and release only through live and final local fences"])
  SG10(["SG10 Reject selector with invalid_request"])
  SG11(["SG11 Deny authorize with access_denied at trusted callback"])
  SG12(["SG12 Deny exchange or refresh with invalid_grant"])
  SG13(["SG13 Deny refresh with invalid_scope"])
  SG01 -.-> SG02
  SG02 -->|"Present"| SG10
  SG02 -->|"Absent"| SG03
  SG03 -->|"Authorize"| SG04
  SG04 -->|"Eligible"| SG05
  SG04 -->|"Missing or ineligible"| SG11
  SG05 -.->|"Subsequent code request"| SG02
  SG03 -->|"Code or refresh"| SG06
  SG06 -->|"Mismatch or missing"| SG12
  SG06 -->|"Exact code grant"| SG08
  SG06 -->|"Exact refresh grant"| SG07
  SG07 -->|"Yes"| SG08
  SG07 -->|"No"| SG13
  SG08 --> SG09
```

| Steps | Owner, data and timing |
| --- | --- |
| <a id="sg01"></a>SG01 | The private provisioning caller conveys the client’s policy choice. H16 uses the current owner procedure. B13/B15 describe the later Control path. Issuer stores the derived default and enrollment lineage in its SQLite DO, scoped by canonical issuer and client ID. |
| <a id="sg02"></a><a id="sg03"></a><a id="sg04"></a><a id="sg05"></a>SG02–05 | Edge/Session preserve authorize input, including aliases, duplicate and empty selectors. After client, redirect, PKCE, scopes and live identity validation, Issuer commits [U], the effective scopes and the active private enrollment generation on the grant. Selectors are rejected before grant mutation. |
| <a id="sg06"></a><a id="sg07"></a><a id="sg08"></a><a id="sg09"></a>SG06–09 | On authenticated code/refresh compare issuer, client, grant, scope set and current client default. Access aud is [U], ID aud is [client_id]. Token mutations and signature-linked attempt commit together. A failed release check follows ordinary quarantine/settlement. Keep raw signed responses in request memory only. |
| <a id="sg10"></a><a id="sg11"></a><a id="sg12"></a><a id="sg13"></a>SG10–13 | Authorize uses a direct 400 until the callback is trusted and a validated error redirect thereafter. Token errors are 400 JSON, no-store. No success credentials on denial. |

## Final enrollment check

```mermaid
flowchart TD
  EN01["Private client-policy command with operation ID and expected client version"]
  EN02{"Issuer checks the receipt and client version"}
  EN03["Return original result"]
  EN04["Conflict without a write"]
  EN05["Clear atomically retires the active generation"]
  EN06["Re-enroll with a never-reused generation, even at the same URI"]
  EN07["Fresh consent binds the new grant to that generation"]
  EN08["Code or refresh preflight compares grant generation and current enrollment"]
  EN09["Commit token attempt and receipt, buffer response, verify B05 Session"]
  EN10{"Final Issuer release decision in one local turn: enrollment still matches and all fences pass?"}
  EN11(["Record release decision, then deliver response"])
  EN12(["Definitive enrollment denial: 400 invalid_grant"])
  EN13(["Required authority unavailable: 503 temporarily_unavailable"])
  EN01 --> EN02
  EN02 -->|"Same ID and arguments"| EN03
  EN02 -->|"Stale new write or conflicting replay"| EN04
  EN02 -->|"Authorized clear"| EN05
  EN02 -->|"Authorized enrollment"| EN06
  EN05 -.->|"Later re-enrollment command"| EN01
  EN06 -.->|"New authorization in the existing login session"| EN07
  EN07 -.->|"Later exchange"| EN08
  EN08 -->|"Eligible, other protocol checks pass"| EN09
  EN08 -->|"Cleared, retired or unprovable"| EN12
  EN08 -->|"Read unavailable"| EN13
  EN09 -->|"Active"| EN10
  EN09 -->|"Session unavailable"| EN13
  EN09 -->|"Session inactive"| EN14(["Deny through the existing grant fence"])
  EN10 -->|"Current"| EN11
  EN10 -->|"Enrollment missing or changed"| EN12
  EN10 -->|"Other fence closed"| EN14
  EN10 -->|"Read unavailable"| EN13
```

Retain enrollment lineage across restart and deletion/recreation of the same client ID. At EN10 compare the grant to the **currently eligible generation** on its issuer/client, along with the exact receipt, active row, grant epoch and admission. A clear committed first wins even if re-enrollment also commits before the decision. A response already authorized can arrive later. Settle any buffered attempt under its original ID. The generation stays private to Issuer. [Seven H16 cases and wire assertions](../../../../src/hydra/workers/issuer.md#h16-re-enrollment-checks) · [Accepted enrollment amendment](../../../../src/adrs/hydra/0018-grant-eligibility-after-client-reenrollment.md#amendment-to-adr-0002)

## Placement and release evidence

For an eligible code or refresh, record the bounded B05 answer Issuer used at T04 and T07. An active T07 lets Issuer make the T08 decision. Read the release count from the original attempt. The caller independently records HTTP status or transport failure, elapsed time and, for a received response, the header and full-body RC1 verdicts. Join those records by protected run and case references. [B05 handoff](live-session-verification.md#signed-mvp-handoff) · [Token attempt and release steps](token-exchange.md#t04)

```mermaid
flowchart TD
  Initial["T04 · Initial B05 Session check after eligible preflight"]
  Initial -->|Active| Commit["Issuer consumes code or rotates refresh and commits the original receipt"]
  Commit --> Final["T07 · Final B05 Session check"]
  Final -->|Active| Schedule{"Which scheduled case?"}
  Schedule -->|"I11 · clear first"| Clear["Clear and same-URI re-enrollment commit"]
  Clear --> Deny["T08 · Issuer denies old grant, zero releases"]
  Deny --> BadGrant["Caller verifies 400 invalid_grant"]
  Schedule -->|"I11 · decision first"| Release["T08 · Issuer releases original attempt once"]
  Release --> Reenroll["Hold delivery until clear and same-URI re-enrollment commit"]
  Reenroll --> Delayed["Caller verifies delayed 200"]
  Schedule -->|"H18 · healthy sequential refresh"| Rotate["T08 · Issuer releases original rotation once"]
  Rotate --> Received["Caller receives and validates the complete 200"]
  Rotate --> Lost["Caller records transport loss"]
  Lost --> Stop["Stop the chain and reconcile the original attempt"]
```

**I11 placement.** Code exchange and refresh account for **8 of the 12 ENROLL-04 results**. Native A and variant B each run both operations in both orders with intact transport. Use acknowledged policy commits and the T08 receipt to prove order. In either order the mutation commits once. Clear-first requires zero releases and a caller body containing only `{"error":"invalid_grant"}`. Decision-first requires one release and a valid token response delivered after re-enrollment. The four canonical GET UserInfo results complete the ledger. A missing witness leaves placement inconclusive, and a confirmed clear-first release vetoes adoption. [GET UserInfo cases](userinfo.md#placement-and-release-evidence) · [I11 decision orders](../../../../src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders)

**H18 release.** The separate #135 window scores **97 scheduled observations** on the selected signed pair. Only the 12 healthy sequential refreshes use this chart. The other 85 requests are discovery or JWKS. Count each refresh once under its scheduled ID, with both B05 witnesses, the original rotation, the T08 verdict and release count, and the caller’s delivery record. A lost reply after release fails delivery even when Issuer confirms one release. Keep the failure under its original ID. Exclude the I11 fault window from H18 counts and latency. [H18 schedule and acceptance criteria](../../../../src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)
