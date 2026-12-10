# Discovery and public verification keys

**Observed candidate.** The app offers discovery and JWKS aliases. Issuer discovery constrains upstream output to the candidate profile. The candidate mounts the pinned Hydra JWK discovery handler, which can initialize missing required keys. A public metadata GET therefore has a potential issuer-side write on an uninitialized object.

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  D01["D01 RP and App · Request canonical discovery or JWKS"]
  D02{"D02 Issuer Worker and DO · Dispatch aligned metadata request?"}
  D03{"D03 Issuer DO and Worker · Discovery document matches profile?"}
  D04{"D04 Issuer DO and Worker · Valid public JWKS response?"}
  D05(["D05 App and RP · Return public metadata with current cache policy"])
  D06(["D06 Issuer Worker · Reject invalid projection or unavailable issuer"])
  D01 --> D02
  D02 -->|"Discovery"| D03
  D02 -->|"JWKS"| D04
  D02 -->|"Invalid"| D06
  D03 -->|"Valid"| D05
  D03 -->|"Invalid"| D06
  D04 -->|"Valid"| D05
  D04 -->|"Failed"| D06
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="d01"></a>`D01` RP and App | Origin, project issuer, allowed method and route | Public request and project Registry | — | Public endpoint. Restricted routing decision |
| <a id="d02"></a>`D02` Issuer Worker and DO | Canonical issuer, metadata path, empty query | Private binding and issuer DO | Cold object can initialize issuer identity/schema. JWKS handler may initialize missing required key state | Public response fields. Restricted schema. Secret key material remains private |
| <a id="d03"></a>`D03` Issuer DO and Worker | Issuer URLs, supported grant, auth method, S256, scopes and RS256 | Pinned Hydra discovery and projected profile code | Project response in memory. No persistent projection in current pair | Public. Transient |
| <a id="d04"></a>`D04` Issuer DO and Worker | Current JWK set and eligible public fields, key IDs | Issuer JWK state | Read or initialization branch described above. No cache write in current pair | Public JWK fields. Secret at-rest private signing key |
| <a id="d05"></a>`D05` App and RP | Profile or public JWK response | Issuer service result | Current path sends no-store | Public integrity-critical data |
| <a id="d06"></a>`D06` Issuer Worker | Invalid result or missing dependency | Issuer response and private dispatch | — | Restricted diagnostic. No private key output |

## Evidence

Discovery dispatch (local source: `src/workers/hydra-issuer/service-boundary.js#L56`) · Profile allowlist (local source: `src/workers/hydra-issuer/discovery-profile.js`) · Issuer Wasm route (local source: `src/workers/hydra-issuer/main.go#L190`) · [Pinned discovery initializer](https://github.com/ory/hydra/blob/0b84568fffccf151dc5e6c7955fdfb738555bf4b/jwk/handler.go#L94-L155) · [Prior key write inventory](../../production/index.md#signing-operations-and-recovery)
