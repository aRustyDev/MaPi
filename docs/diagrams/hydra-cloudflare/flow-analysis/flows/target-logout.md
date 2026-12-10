# Recoverable logout across Session and Issuer

**Five-Worker target.** Success requires the selected close acknowledgment and exact session deletion. [Target index](../index.md#target-flows) · [CLOSE-1](../../../../src/hydra/service-contracts.md#compatibility-and-fixtures) · [Observed two-Worker logout](managed-logout.md)

```mermaid
flowchart TD
  Z01{"Z01 Prove origin, scope, submitted cookie and CSRF"}
  Z02["Z02 Current Session owner finds or commits original close intent"]
  Z03{"Z03 Issuer confirms exact close ID, epoch and required receipt?"}
  Z04{"Z04 Session owner generation still matches?"}
  Z05["Z05 Commit session deletion and completion receipt together"]
  Z06(["Z06 Send cookie clearing and form or SDK success"])
  Z07(["Z07 Keep pending, return unavailable and reconcile original ID"])
  Z08(["Z08 Return ordinary proof denial"])
  Z01 -->|"Live session"| Z02
  Z01 -->|"Exact completed retry proof"| Z06
  Z01 -->|"Invalid"| Z08
  Z02 --> Z03
  Z03 -->|"Confirmed"| Z04
  Z03 -->|"Unknown"| Z07
  Z04 -->|"Yes"| Z05
  Z04 -->|"Moved or held"| Z07
  Z05 -->|"Committed"| Z06
  Z05 -->|"Unknown"| Z07
  Z07 -.->|"Authorized retry after reconciliation"| Z01
```

| Step | Data, store and mutation |
| --- | --- |
| <a id="z01"></a>Z01 | Session verifies actual submitted proof in its project scope. Retries after deletion match an expiring keyed lookup for that exact cookie/CSRF pair. |
| <a id="z02"></a>Z02 | Project DO persists one close ID, scoped session incarnation, owner generation and restricted retry verifier. Raw cookie and CSRF stay in request memory. |
| <a id="z03"></a>Z03 | Issuer atomically closes the exact fence and records jobs and original epoch. Under journaled acknowledgment, B18 must confirm independent evidence before returning the receipt. |
| <a id="z04"></a>Z04 | Check B20 and the local owner barrier before committing. Keep a moved intent held until reconciled at the approved generation. |
| <a id="z05"></a>Z05 | Project DO deletes only the original session and records completion in the same transaction. Preserve adjacent sessions. |
| <a id="z06"></a>Z06 | Send a no-store response for the matching submitted session. An authenticated duplicate can recover lost delivery within the receipt lifetime. |
| <a id="z07"></a>Z07 | Return an incomplete no-store 503 without clearing the cookie. An outstanding close stays effective. Check the original operation before retry. |
| <a id="z08"></a>Z08 | Expired/missing proof receives ordinary denial without exposing whether a given session existed. |
