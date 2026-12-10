# Code exchange and refresh rotation

**Observed candidate.** Code exchange and refresh share the same admission and release transaction design. They differ in the proof supplied, rows consumed or rotated, and replay handling.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  T01{"T01 RP and Issuer Worker · Which allowed token grant?"}
  T02{"T02 Issuer DO · Preflight authenticates exact credential and client?"}
  T03{"T03 Issuer DO · Matches live grant and current fence?"}
  T04{"T04 Issuer DO and Nextgen · Live authority permits processing?"}
  T05["T05 Issuer DO · Reserve, consume code or rotate refresh, mint and commit"]
  T06{"T06 Issuer DO · Committed result matches original attempt?"}
  T07{"T07 Issuer DO and Nextgen · Final live session active?"}
  T08{"T08 Issuer DO · Receipt, active access row and fence still match?"}
  T09(["T09 Issuer Worker and App · Return no-store OAuth token response"])
  T10["T10 Issuer DO · Quarantine an authenticated replay or uncertain outcome"]
  T11(["T11 Issuer Worker · Return credential-free failure"])
  T01 -->|"Code plus verifier"| T02
  T01 -->|"Refresh credential"| T02
  T01 -->|"Unsupported"| T11
  T02 -->|"Valid or authenticated inactive"| T03
  T02 -->|"Invalid"| T11
  T03 -->|"Matching binding"| T04
  T03 -->|"Reuse without matching live binding"| T10
  T03 -->|"Other mismatch"| T11
  T04 -->|"Active and eligible"| T05
  T04 -->|"Inactive or authenticated reuse"| T10
  T04 -->|"Unavailable with no reuse"| T11
  T05 -->|"Response returned"| T06
  T05 -->|"Ambiguous invocation"| T10
  T06 -->|"Exact committed result"| T07
  T06 -->|"Mismatch or uncertain"| T10
  T06 -->|"Known token-free failure"| T11
  T07 -->|"Active"| T08
  T07 -->|"Inactive or unavailable"| T10
  T08 -->|"Released"| T09
  T08 -->|"Closed or uncertain"| T10
  T10 --> T11
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="t01"></a>`T01` RP and Issuer Worker | Client auth, grant type, code plus S256 verifier and redirect URI, or refresh credential | RP request. Route envelope | Take a bounded in-memory snapshot | Secret Basic auth, code, verifier and refresh token. Transient |
| <a id="t02"></a>`T02` Issuer DO | Client policy and verifier, code or refresh lookup, grant ID, client, subject, reuse status | Issuer SQLite via read-only Hydra preflight | — | Secret client auth. Restricted lookup and PII-linked subject |
| <a id="t03"></a>`T03` Issuer DO | Exact binding, issuer, project, subject, session, client, route generation and epoch | Issuer binding and fence | No normal mint. Eligible authenticated reuse can quarantine exact grant | PII-linked scope. Restricted integrity state |
| <a id="t04"></a>`T04` Issuer DO and Nextgen | Bound identity and current status | Private verifier | — | PII-linked RPC envelope. Status ephemeral |
| <a id="t05"></a>`T05` Issuer DO | Attempt ID, open epoch, client proof, code or refresh session, signing state | Hydra SQLite and signer. Scoped fences | Single transaction reserves and settles attempt, consumes code or rotates lineage, writes active credential state and receipt linked to the access-token signature digest. Rollback on faults | Secret response bytes. Durable signatures/receipts. PII in claims and linkage |
| <a id="t06"></a>`T06` Issuer DO | Attempt state, grant, epoch, digest of the access-token signature extracted from the buffered response | Issuer receipts and response memory | Terminal cancellation can be committed with a token-free OAuth error | Secret response bytes expire with request. Restricted receipt durable |
| <a id="t07"></a>`T07` Issuer DO and Nextgen | Same grant identity and current status | Private verifier and issuer receipt | — | PII-linked envelope. Ephemeral result |
| <a id="t08"></a>`T08` Issuer DO | Attempt ID, access-signature digest, grant and epoch, access receipt, current fence and recovery cutoff | Issuer SQLite | Atomic release decision marks attempt released before response leaves issuer | Restricted integrity record. Durable |
| <a id="t09"></a>`T09` Issuer Worker and App | Only released access, refresh and any ID token with expiry | Buffered result | RP receives credentials. Discard request buffers | Secret tokens. ID token claims may be PII. RP retains per expiry |
| <a id="t10"></a>`T10` Issuer DO | Validated inactive credential, exact grant and attempt evidence | Issuer binding, receipt and fences | Close eligible exact grant and create cleanup work. Same grant reuse can run a token-free handler path only | Restricted PII-linked recovery record. Durable |
| <a id="t11"></a>`T11` Issuer Worker | Protocol error or dependency outcome | Issuer validation and receipts | No new successful release. Retain evidence for uncertain commits | Restricted outcome. No sensitive payload in telemetry |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `T09` | [T01 Later refresh grant](token-exchange.md#t01) |
| `T04` | [V01 Initial live authority](live-session-verification.md#v01) |
| `T07` | [V01 Final live authority](live-session-verification.md#v01) |
| `T10` | [H10 Scoped quarantine cleanup](issuer-startup.md#h10) |
| `T10` | [J01 After committed quarantine](post-commit-jobs.md#j01) |

## Evidence

[Token orchestration](../../../../../src/workers/hydra-issuer/token-orchestration.js#L31) · Issuer outer transaction (local source: `src/workers/hydra-issuer/worker.js#L327`) · Access receipt (local source: `src/workers/hydra-issuer/access-receipt.js`)
