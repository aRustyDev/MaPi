# Authorization start, resume and code release

**Observed candidate.** The same authorize route handles initial requests and browser resumes. Hydra validates the request and issues challenges or a code. A code-bearing redirect requires a matching committed authorization receipt and a final live session check.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  A01["A01 App and Issuer Worker · Receive authorize request or resume"]
  A02{"A02 Issuer DO and Nextgen · Optional trusted session active?"}
  A03{"A03 Issuer DO · Hydra outcome after validation?"}
  A04(["A04 Issuer DO · Return safe login, consent or protocol response"])
  A05["A05 Issuer DO · Atomically commit code, binding and receipt"]
  A06{"A06 Issuer DO and Nextgen · Matching receipt, grant and live session?"}
  A07{"A07 Issuer DO · Atomic release succeeds?"}
  A08(["A08 RP and Browser · Receive code at registered redirect"])
  A09(["A09 Issuer DO · Deny or quarantine affected grant"])
  A01 --> A02
  A02 -->|"Active or no identity"| A03
  A02 -->|"Inactive or unavailable"| A09
  A03 -->|"Challenge or safe response"| A04
  A03 -->|"Code-bearing result"| A05
  A03 -->|"Failure or ambiguous result"| A09
  A05 -->|"Commit"| A06
  A05 -->|"Rollback or result lost"| A09
  A06 -->|"Valid"| A07
  A06 -->|"Failed"| A09
  A07 -->|"Released"| A08
  A07 -->|"Failed"| A09
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="a01"></a>`A01` App and Issuer Worker | Issuer, client ID, redirect URI, state, nonce, S256 challenge, scope, optional verifier and browser context | RP and browser. Route. Nextgen session if present | Snapshot request, strip untrusted identity headers | Secret verifier and cookies. Restricted request correlation. Transient |
| <a id="a02"></a>`A02` Issuer DO and Nextgen | Identity from App, issuer, project, user, session, generation | Registry and Nextgen live verifier | Allocate in-memory authorization attempt ID when identity exists | PII-linked identifiers. Transient authority result |
| <a id="a03"></a>`A03` Issuer DO | Request snapshot, client rules, flow continuation, optional attempt and identity | Issuer policy, consent and flow state | Hydra may persist flow or challenge state. Code path commits next step within same invocation | Restricted policy. Secret challenge. Expiry-bounded |
| <a id="a04"></a>`A04` Issuer DO | Checked response and redirect, no code or grant receipt | Hydra handler result | Browser carries challenge or protocol error | Secret challenge where present. No-store |
| <a id="a05"></a>`A05` Issuer DO | Code request, grant, PKCE and OIDC state, identity and epoch | Issuer transaction. Closed or recovery fence | Code, PKCE/OIDC session, exact grant binding and committed receipt co-commit. Rollback on guard failure | Credential signatures or stored sessions, PII-linked IDs, Restricted receipt. Durable till expiry/retention |
| <a id="a06"></a>`A06` Issuer DO and Nextgen | Buffered redirect, attempt receipt, binding, epoch, live Nextgen status | Issuer SQLite. Nextgen verifier | — | Secret buffered code. Transient. Receipt durable |
| <a id="a07"></a>`A07` Issuer DO | Current grant and session fence, attempt, recovery cutoff | Issuer SQLite | Mark authorization receipt released before emitting redirect | Restricted token release authority. Durable |
| <a id="a08"></a>`A08` RP and Browser | One-time code and OAuth state | Authorized browser redirect | RP holds transient code for exchange | Secret code. Expires and is single use |
| <a id="a09"></a>`A09` Issuer DO | Original attempt, observed binding, current fence | Issuer receipts and grant state | On committed or uncertain outcome, deny/quarantine exact grant where evidence permits and schedule cleanup. Omit credentials | Restricted recovery record. Durable |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `A02` | [V01 Pre-invocation live authority](live-session-verification.md#v01) |
| `A06` | [V01 Pre-release live authority](live-session-verification.md#v01) |
| `A04` | [B01 Login or consent challenge](browser-challenges.md#b01) |
| `A08` | [T01 One-time code](token-exchange.md#t01) |
| `A09` | [H10 Scoped quarantine cleanup](issuer-startup.md#h10) |
| `A09` | [J01 After committed quarantine](post-commit-jobs.md#j01) |

## Evidence

Authorize orchestration (local source: `src/workers/hydra-issuer/authorization-orchestration.js#L77`) · Issuer transaction and bind hook (local source: `src/workers/hydra-issuer/worker.js#L224`) · Authorization receipt (local source: `src/workers/hydra-issuer/authorization-receipt.js`)
