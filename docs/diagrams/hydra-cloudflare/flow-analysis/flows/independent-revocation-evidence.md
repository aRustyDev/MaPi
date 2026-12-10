# Independent revocation evidence before acknowledgment

**Proposed production gate.** This flow applies when the selected restore contract requires zero resurrection of acknowledged revocations. It makes replay evidence survive restoration of the issuer or Nextgen DO. Enable the stronger acknowledgment class after validating the journal, restore scope and fault behavior.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  Y01["Y01 Issuer DO · Commit local close and recovery evidence reference"]
  Y02{"Y02 Issuer Worker and Control Worker · Independent journal accepted exact closure?"}
  Y03(["Y03 Issuer Worker and Session Worker · Allow response under stronger acknowledgment class"])
  Y04(["Y04 Issuer Worker · Keep revocation effective and report unconfirmed"])
  Y05{"Y05 Authenticated client and scoped lookup after retry?"}
  Y06(["Y06 Eligible unknown token under healthy admission"])
  Y05 -->|"Original close pending or confirmed"| Y02
  Y05 -->|"Live matching credential"| Y01
  Y05 -->|"Truly unknown"| Y06
  Y05 -->|"Coverage uncertain"| Y04
  Y01 --> Y02
  Y02 -->|"Receipt committed"| Y03
  Y02 -->|"Unavailable or ambiguous"| Y04
  Y04 -->|"Reconcile original close"| Y02
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="y01"></a>`Y01` Issuer DO | Exact issuer, project and grant/session generation, close ID and resulting epoch | Issuer SQLite | Commit close, restricted keyed credential-to-close lookup and stable evidence reference in the same transaction | Restricted security state and PII-linked scope. Durable |
| <a id="y02"></a>`Y02` Issuer Worker and Control Worker | Close ID, opaque scope, generation, typed grant/session closure target, scoped lookup references and applicable key versions | Local committed evidence. Private closure-append binding | Encrypt and append the typed record idempotently in Control’s separate retention domain. Return receipt | Restricted recoverable evidence. Encrypt and limit replay access |
| <a id="y03"></a>`Y03` Issuer Worker and Session Worker | Local commit and independent receipt, plus Nextgen deletion for managed logout | Issuer/Control receipts and Nextgen result | Return approved success only after applicable writes confirmed | Restricted status. Cookie clearing response handled by Session |
| <a id="y04"></a>`Y04` Issuer Worker | Local close ID and unknown or unavailable journal result | Issuer and Control state | Keep local fence closed. Reconcile or retry append with original ID. Delay or withhold stronger acknowledgment | Restricted incident state. No credential retry payload |
| <a id="y05"></a>`Y05` Issuer | Authenticated client, issuer, keyed token lookup | Live credential, closure tombstone and admission state | Resolve original close after active-row deletion. Confirmed duplicate uses prior receipt | Restricted lookup through supported retry/restore horizon |
| <a id="y06"></a>`Y06` Issuer | Healthy profile and complete lookup | Authoritative state | Ordinary RFC 7009 success for eligible unknown input. No grant write | No token echo |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `Y02` | [X04 Independent replay evidence](recovery-workflow.md#x04) |

## Evidence

[Recovery acknowledgment classes](../../../../../.agents/plans/hydra/docs/recovery.md) · [Local managed logout ordering](../../../../reports/hydra/logout-release-local.md)
