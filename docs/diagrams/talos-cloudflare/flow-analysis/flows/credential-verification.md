# F06 · Verify an issued credential against current state

[Flow inventory](../index.md#flows) · [Merged Mermaid source](../full-flowchart.mmd) · [Projected architecture](../deployment.html)

The direct path is an isolated private compatibility fixture. Pinned direct verify can return HTTP 200 with is_valid false. The machine entrypoint uses typed allow, deny or unavailable. Its staging implementation reads only and skips maintenance writes.

```mermaid
flowchart TD
C1["C1 Private caller supplies trusted project and presented credential"]
  C2["C2 Select canonical project DO; bound and classify issued credential"]
  C3["C3 Check MAC, prefix and trusted time using allowed epoch"]
  C4["C4 Read current key row: status, expiry, actor, scopes and restrictions"]
  C5{"C5 Eligible and authority current?"}
  C6["C6 Machine result: principal, scopes and scoped generation"]
  C7["C7 Private direct result: pinned verify envelope"]
  C8["C8 Optional last-used observation in compatibility fixture"]
  C9["C9 Typed deny or unavailable; no protected effects"]
  C1 --> C2 --> C3 --> C4 --> C5
  C2 -->|bad format or wrong owner| C9
  C3 -->|bad proof, expired or unavailable| C9
  C5 -->|machine allow| C6
  C5 -->|private direct allow| C7
  C5 -->|denied or unavailable| C9
  C7 -.->|enabled| C8
```

| Step | Required data and source | Destination and change | Sensitivity and scope |
| --- | --- | --- | --- |
| C1–C3 | Presented bearer, project from a trusted caller and allowed epoch refs/secret, verifier clock and format. | Process in request/Wasm memory through a narrow binding. Require issuer/project format and reject missing crypto dependencies. | Raw bearer and HMAC secret are critical. A caller-supplied project claim cannot select authority. |
| C4 | Key ID, current SQLite row, status, expiry, actor, scopes and applicable trusted IP signal. | Read project authority and evaluate restrictions. | IDs and IP are linkable or potentially PII. Scopes and rules are restricted. |
| C5 | Eligibility facts, deadline, owner epoch and lifecycle sequence. | Proposed fresh off-primary gate validates current owner and sequence before positive results. | Integrity-critical and request-bound. |
| C6–C8 | Allow facts or typed direct projection. For opt-in usage, project/key/generation/time only. | Return minimal result via private RPC. Only eligible direct path can append bounded usage metadata via F08. | No credential in response, persistent jobs or logs. |
| C9 | Typed internal/credential outcome only. | Safe client error mapping. Dependency ambiguity maps to unavailable. | Keep diagnostics separate from externally visible errors. |
