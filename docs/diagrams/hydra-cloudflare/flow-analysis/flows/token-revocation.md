# OAuth token revocation

**Observed candidate.** The issuer authenticates the requesting client and closes the exact bound grant. The successful known-token path also deletes access and refresh rows before responding. Residual cleanup runs separately.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  G01["G01 RP and Issuer Worker · Submit allowlisted revoke request"]
  G02{"G02 Issuer DO · Verified client and identifiable credential?"}
  G03{"G03 Issuer DO · Close exact grant under current barrier?"}
  G04(["G04 Issuer Worker · Return success and arrange cleanup if due"])
  G05(["G05 Issuer Worker · Return invalid request, invalid client or unavailable"])
  G01 --> G02
  G02 -->|"Known and valid"| G03
  G02 -->|"Eligible unknown token"| G04
  G02 -->|"Invalid or unavailable"| G05
  G03 -->|"Commit succeeds"| G04
  G03 -->|"Guard or transaction fails"| G05
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="g01"></a>`G01` RP and Issuer Worker | Client auth, token and optional hint, issuer route | RP and sanitized request | — | Secret client auth and token. Transient |
| <a id="g02"></a>`G02` Issuer DO | Client scope, candidate token match and exact original grant identity | Issuer policy, token and grant rows | Preflight reads inside same transaction as possible revocation | Secret credential in memory. Restricted PII-linked match |
| <a id="g03"></a>`G03` Issuer DO | Grant, client, subject, epoch and writer readiness | Issuer grant and version barrier | Atomically close grant, delete access and refresh rows, record residual cleanup job | Restricted security state. PII-linked grant. Durable |
| <a id="g04"></a>`G04` Issuer Worker | Known close or eligible unknown token, cleanup state | Committed issuer result and pending job | Schedule issuer DO alarm separately where due; 200 for valid and eligible unknown | Restricted status. No token echo |
| <a id="g05"></a>`G05` Issuer Worker | Error category and authoritative transaction status | Preflight or commit outcome | Rollback failed mutation. Preserve original row scope | Restricted error. Safe response |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `G04` | [H10 Residual cleanup alarm](issuer-startup.md#h10) |
| `G03` | [J01 Durable wakeup in target](post-commit-jobs.md#j01) |
| `G03` | [Y01 If stronger restore contract applies](independent-revocation-evidence.md#y01) |

## Evidence

Issuer revocation transaction (local source: `src/workers/hydra-issuer/worker.js#L317`) · State mutation and scope checks (local source: `src/workers/hydra-issuer/grant-revoke.js#L6`) · Preflight (local source: `src/workers/hydra-issuer/oauth-revocation-preflight.go`)
