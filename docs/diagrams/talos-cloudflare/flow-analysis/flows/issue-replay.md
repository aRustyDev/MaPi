# F02 · Issue a credential and replay an issue request

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The private prepared path requires a valid request ID. The upstream HTTP issue contract accepts it optionally. The target keeps principal-bound replay and the one-time delivery contract.

```mermaid
flowchart TD
I1["I1 Authority validates prepared issue, project and request"]
  I2["I2 Canonicalize input and read scoped request receipt"]
  I3{"I3 Receipt outcome?"}
  I4["I4 Return same sanitized metadata and Location"]
  I5["I5 Conflict without disclosing the existing key"]
  I6["I6 Load active project key epoch and check issuance policy"]
  I7["I7 Reserve current project writer for a fresh command"]
  I8["I8 Issue key in memory; atomically write row, receipt, audit and pending redo"]
  I9["I9 Production: seal and finalize generation"]
  I10["I10 Fresh 201 + Location + one-time secret"]
  I11["I11 Reject or reconcile without replaying secret"]
  I1 --> I2 --> I3
  I1 -->|bad intent or request| I11
  I3 -->|identical owner and digest, finalized| I4
  I3 -->|different owner or digest| I5
  I3 -->|unsettled| I11
  I3 -->|new| I6 --> I7 --> I8 --> I9
  I6 -->|invalid policy or missing epoch| I11
  I7 -->|unavailable| I11
  I8 -->|transaction error| I11
  I9 -->|verified and current| I10
  I9 -->|uncertain| I11
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| I1–I2 | Prepared intent, name, actor, scopes, TTL, IP policy and approved metadata as supported, request ID and canonical digest. | Validate and read Authority SQLite by project and request ID. | Metadata may identify a person or infrastructure. Never use submitted actor for operator authorization. |
| I3–I5 | Original requester, normalized digest and authorized projection for committed key. | Same requester and digest can recover metadata only. Conflict or pending disposition causes no new issuance. | Project and original operator. Receipt contains no plaintext key. |
| I6–I7 | Current issuance policy, epoch ref, secret and control owner epoch and sequence. | Authority loads secret into memory. Recovery Control serializes a fresh writer reservation. | Critical project signing key. Control gets refs and mutation identity only. |
| I8 | Trusted clock, entropy, new key ID, validated fields, normalized digest and principal. | One SQLite transaction writes issuance row, request receipt, lifecycle audit, terminal intent and pending redo/outbox state. Raw key remains in memory. | Restricted key policy and audit. Raw key is a bearer secret. |
| I9–I11 | Pending sequence, redo and finalization proof. | F09 seals and activates. An observed fresh 201 can carry secret once. An ambiguous response uses scoped metadata or authorized re-key. | Project/key/requester. Persist neither plaintext nor a reusable secret response. |
