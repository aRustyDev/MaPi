# Signing key rotation and public key publication

**Proposed production Workflow.** Rotate with issuer-owned key generation, active signer selection and a versioned public JWKS. H16 exercises routine rotation on the signed pair. H19 qualifies emergency retirement. Approved RC1 uses no-store public JWKS. The enrolled RPs use a separately authenticated issuer inventory with kid, purpose, thumbprint, revision and at most 60 seconds of validity. [Verifier policy](../../../../src/adrs/hydra/0001-signed-token-format-and-keys.md)

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  K01{"K01 Operator and Control Worker · Authorize exact issuer, access or ID purpose and expected signer version?"}
  K02["K02 Workflow and Issuer DO · Prepare distinct kid for selected purpose"]
  K03{"K03 Issuer DO · Publish both purposes in one versioned JWKS?"}
  K04{"K04 Workflow · Ready after at least 60 seconds of prepublication?"}
  K05{"K05 Issuer DO · CAS selected purpose to prepared key?"}
  K06(["K06 Workflow and Issuer DO · Retire previous kid after at least 330 seconds of overlap"])
  K07(["K07 Control Worker · Hold and reconcile or use emergency procedure"])
  K01 -->|"Approved"| K02
  K01 -->|"Denied"| K07
  K02 -->|"Prepared"| K03
  K02 -->|"Failed"| K07
  K03 -->|"Published"| K04
  K03 -->|"Mismatch"| K07
  K04 -->|"Ready"| K05
  K04 -->|"Timeout or emergency"| K07
  K05 -->|"Activated"| K06
  K05 -->|"Guard or delivery fails"| K07
  K08["K08 Hold affected issuance and disable exact compromised purpose and kid for online use"]
  K09(["K09 Verify new signer, verifier caches and offline exposure before reopening"])
  K07 -->|"Authorized emergency retirement"| K08 --> K09
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="k01"></a>`K01` Operator and Control Worker | Operator grant, issuer, action kind, purpose, expected per-purpose signer version, operation ID | Control policy and issuer inventory | Record approved rotation intent | PII operator and Restricted key control metadata |
| <a id="k02"></a>`K02` Workflow and Issuer DO | Issuer, operation ID, expected signing version and approved algorithm | Issuer key store and secret dependencies | Generate an issuer-unique kid and persist encrypted private material under its purpose. Repeat detects existing prepared key | Secret key bytes and wrapping key. Durable encrypted material at issuer |
| <a id="k03"></a>`K03` Issuer DO | New kid, public fields, current signing version and publication generation | Issuer signed policy and key state | Atomically publish the union of eligible keys for both purposes, including simultaneous rotations. Public fields are kty, use, alg, kid, n, e. Publish the public-only projection | Public integrity-critical JWKs. Durable version |
| <a id="k04"></a>`K04` Workflow | Publication evidence, cache horizon, clock skew and profile limits | Public probe and approved timing policy | Record redacted evidence and durable wait. Step may retry | Restricted operational evidence. No signing key in state |
| <a id="k05"></a>`K05` Issuer DO | Prepared kid, expected prior version and public visibility evidence | Current key control state | Change only the selected purpose. The sibling signer remains active. Same operation ID prevents duplicate activation | Restricted signer selection. Durable |
| <a id="k06"></a>`K06` Workflow and Issuer DO | Old kid, token expiry and retirement decision | Issuer state and verifier policy | After approved overlap, publish retirement and retire old signing material according to retention. Record change | Public JWKS and Secret retired key custody |
| <a id="k07"></a>`K07` Control Worker | Same operation ID and observed key/publication versions | Issuer and approved operator authority | Keep current known signer state. Emergency retirement has explicit approval and verifier impact checks | Restricted incident metadata. Durable |
| <a id="k08"></a>`K08` Control and Issuer | Emergency action, incident, exact issuer, purpose, kid and expected signer version | Authorized incident decision and current signer | Record hold and retire key for online acceptance under CAS | Restricted privileged operation |
| <a id="k09"></a>`K09` Control and verifier owners | Replacement signer, observed cache state, offline expiry horizon | Issuer and independent verifier evidence | Approve resumption only after H19 checks. Record outstanding offline window | Restricted evidence |

## Flow handoffs

| Step | Related step |
| --- | --- |
| `K03` | [D04 Public key version](discovery-jwks.md#d04) |

## Evidence

Current discovery route (local source: `src/workers/hydra-issuer/worker.js#L180`) · [Production key lifecycle work](../../../../../.agents/plans/hydra/phase/03-production/f-003-issuer-keys-and-discovery.md)
