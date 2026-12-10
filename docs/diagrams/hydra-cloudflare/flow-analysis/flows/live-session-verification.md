# Private live session authority

**Observed candidate.** Hydra obtains a current result at authorize or token phases using bound identity metadata. The issuer and app have bounded waits. App-to-issuer protocol calls use a different capability from the issuer-to-app verifier.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  V01["V01 Issuer DO · Call named verifier"]
  V02{"V02 App verifier · Identity and issuer envelope valid?"}
  V03{"V03 App verifier and Registry DO · Current owner and generation match?"}
  V04{"V04 Nextgen DO · Owner admitted and session live?"}
  V05(["V05 App verifier · Return active"])
  V06(["V06 App verifier · Return inactive"])
  V07(["V07 App verifier or Issuer · Return unavailable"])
  V01 --> V02
  V02 -->|"Valid"| V03
  V02 -->|"Invalid"| V06
  V03 -->|"Current"| V04
  V03 -->|"Missing or mismatch"| V06
  V03 -->|"Moving or read failure"| V07
  V04 -->|"Active"| V05
  V04 -->|"Inactive"| V06
  V04 -->|"Unavailable"| V07
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="v01"></a>`V01` Issuer DO | Issuer, project ID, subject, session ID and route generation | Stored grant or trusted browser identity. Issuer binding | Request only | PII-linked and Restricted. Private transient envelope |
| <a id="v02"></a>`V02` App verifier | Binding context, expected issuer path and types | Verifier input | — | Restricted. Transient |
| <a id="v03"></a>`V03` App verifier and Registry DO | Canonical origin, project, generation, route state | Registry | — | Restricted route ownership. Durable at source |
| <a id="v04"></a>`V04` Nextgen DO | Owner fence, project, user, session, expiry and recovery state | Nextgen SQLite and runtime | Session check reads current state. Owner admission can initialize fence metadata | PII-linked session metadata. Durable at source |
| <a id="v05"></a>`V05` App verifier | Minimal active status | Nextgen result | No replica of session state | Restricted decision. Ephemeral |
| <a id="v06"></a>`V06` App verifier | Absent or mismatched identity, expired or closed session | Registry or Nextgen | — | Restricted decision. Ephemeral |
| <a id="v07"></a>`V07` App verifier or Issuer | Moving route, recovery or timeout/exception | Registry. Timers. Owner result | — | Restricted reason category. Ephemeral |

## Signed MVP handoff

Each B05 node below uses the verifier path V01–V07 above. The arrows marked **active** follow the answer Issuer used within its deadline. Record an inactive result, unavailable result, witnessed skip or late reply at its own phase. The [B05 contract](../../../../src/hydra/service-contracts.md#b05-session-verification-evidence) defines the private evidence join.

```mermaid
flowchart TD
  Token["Code exchange or refresh passes Issuer preflight"] --> Initial["T04 · Initial B05 Session check"]
  Initial -->|Active| Mutation["Issuer commits original consumption or rotation and receipt"]
  Mutation --> FinalToken["T07 · Final B05 Session check"]
  FinalToken -->|Active| TokenDecision["T08 · Issuer checks enrollment, receipt, row and fences and records release count"]
  Get["Canonical GET UserInfo passes token and released-receipt checks"] --> FinalGet["U04 · Single B05 Session check"]
  FinalGet -->|Active| ReadDecision["U05 · Issuer rechecks enrollment and bearer validity, then checks openid if eligible"]
  TokenDecision --> Wire["Independent caller records HTTP and validates response, or records transport failure"]
  ReadDecision -->|Zero authorization writes| Wire
```

**I11 placement** uses 12 ENROLL-04 results. On native A and variant B, run each of the three operations in both orders with an active final B05. Keep transport intact. Prove order with acknowledged policy commits and the final Issuer decision. The caller separately verifies the response.

| Order on each arm | Code exchange or refresh | Canonical GET UserInfo |
| --- | --- | --- |
| Clear first, then re-enroll at the same URI before T08 or U05 | Issuer denies the old grant after one committed mutation, with zero releases. Caller sees 400 `invalid_grant`. | Issuer denies the old bearer. Caller sees empty 401 with the Bearer `invalid_token` challenge. |
| T08 or U05 decides first, then clear and re-enroll before delivery | Issuer records one release. Caller receives the authorized 200 after re-enrollment. | Issuer allows the read. Caller receives the delayed 200 containing only `sub`. |

Both GET orders have zero authorization writes. A missing witness leaves the trial inconclusive. A confirmed clear-first release or subject disclosure vetoes adoption. [Paired placement oracles](../../../../src/hydra/wasm-experiments/i11-paired-placement.md#paired-enrollment-decision-orders) · [12-result evidence template](../../../../src/hydra/wasm-experiments/issuer-evidence-template.md#i11-paired-enrollment-results)

**H18 release** uses a separate #135 window on the selected signed pair. Its 97 scheduled observations comprise one first discovery, 12 sequential requests each for discovery, JWKS and healthy refresh, and 20 mixed discovery/JWKS requests at each concurrency of 1, 2 and 4. Only the refresh series follows the token path above. Attach T04, T07, the original rotation and T08 decision to the same scheduled caller ID. Score delivery from the caller’s elapsed time, HTTP or transport outcome, headers and full-body RC1 verdict. A lost reply after release fails delivery. Stop the chain and reconcile the original rotation. Count only scheduled H18 requests in release totals and latency. [H18 release score sheet](../../../../src/hydra/h18-hosted-runtime/evidence-matrix.md#scored-workload)

## Evidence

Authority entrypoint and lookup (local source: `worker/hydra-session-authority.js#L5`) · [Nextgen owner checks](../../../../../worker/app.js#L198) · Issuer authority timeout (local source: `src/workers/hydra-issuer/worker.js#L102`)
