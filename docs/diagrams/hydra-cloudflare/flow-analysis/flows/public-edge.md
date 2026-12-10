# Public Edge and private request boundaries

The first standalone Edge serves an isolated synthetic cohort on Stage using the existing Session and Issuer writers. The request flow uses a binding set already admitted for its environment and cohort. The [release decisions](#stage-rehearsal-and-production-approval) determine which sets may serve. [Accepted ADR 0006](../../../../src/adrs/hydra/0006-worker-split-and-release-selection.md)

[Flow index](../index.md) · [Full Mermaid map](../current-worker-flows.mmd) · [Data and security](../data-and-security.md)

```mermaid
flowchart TD
  E01{"E01 Edge Worker · HTTPS operation on public allowlist?"}
  E02{"E02 Edge and Session Worker · Resolve active canonical project?"}
  E03{"E03 Edge Worker · Choose narrow private entrypoint"}
  E04["E04 Issuer Worker · Process permitted OAuth operation"]
  E05["E05 Session Worker · Process authorize or browser operation"]
  E06(["E06 Edge Worker · Return scoped protocol or browser result"])
  E07(["E07 Edge Worker · Reject direct admin calls or closed project"])
  E08{"E08 Approved immutable SDK path?"}
  E09{"E09 Evaluate Flagship once for the authorized cohort"}
  E10{"E10 Named same-environment baseline qualified and writers admitted?"}
  E01 -->|"SDK request"| E08
  E08 -->|"Manifest digest found"| E06
  E08 -->|"Unknown"| E07
  E01 -->|"Approved application route"| E09
  E09 -->|"Listed, qualified and admitted"| E02
  E09 -->|"Unlisted or ineligible selection"| E07
  E09 -->|"Evaluation failure"| E10
  E10 -->|"Yes, use baseline"| E02
  E10 -->|"No, hold affected traffic"| E07
  E01 -->|"Unsupported or operator route"| E07
  E02 -->|"Active and matching"| E03
  E02 -->|"Missing moving or closed"| E07
  E03 -->|"OAuth protocol"| E04
  E03 -->|"Authorize or browser operation"| E05
  E04 --> E06
  E05 --> E06
```

## Data by step

| Step and owner | Data needed | Reads from | Writes and timing | Sensitivity and lifetime |
| --- | --- | --- | --- | --- |
| <a id="e01"></a>`E01` Edge Worker | Host, method, route, bounded inputs and client context | Browser or RP request, Edge configuration | No durable request state | Public route syntax. Secret and PII in request context |
| <a id="e02"></a>`E02` Edge and Session Worker | Origin, expected project and current generation. Short response of routing fields | Private route RPC. Registry DO | Read only on request path. Controlled onboarding writes separately | Restricted integrity state. Transient route reference |
| <a id="e03"></a>`E03` Edge Worker | Method, operation category, canonical issuer and sanitized envelope | Route decision and request | Discard external internal-identity headers | Secret cookie, client auth or credential transient |
| <a id="e04"></a>`E04` Issuer Worker | Canonical issuer and allowed exchange, revoke, UserInfo or metadata request | Edge protocol entrypoint. Session Worker for authority. Issuer DO | Issuer flow decides transaction and release | Restricted authority data. Secret response transient |
| <a id="e05"></a>`E05` Session Worker | Scoped route, cookie, browser flow inputs and same-origin proof where required | Edge browser entrypoint. Nextgen DO. Issuer browser-protocol and close capabilities | Session or challenge flow decides writes | Secret password, cookie or CSRF transient. PII stays in owner stores |
| <a id="e06"></a>`E06` Edge Worker | Allowed status, headers, role-bound cookies or redirects | Private binding response | No-store for credential or session output. Metadata follows approved policy | Public or Secret depending on route |
| <a id="e08"></a>`E08` Edge | Digest included by the selected login page | Retained manifest and ASSETS | Serve exact public bytes, immutable on success | Public content. Unknown digest returns 404 |
| <a id="e07"></a>`E07` Edge Worker | Method, route and decision category | Public allowlist and private owner result | Minimal failure, no admin passthrough | Restricted result. Redacted telemetry only |
| <a id="e09"></a><a id="e10"></a>`E09–E10` Edge | Environment, authorized cohort, named binding sets, baseline and writer admission | Flagship and qualified release registry | Read once for a routed request. Immutable asset fetches use the digest manifest directly. | Restricted rollout policy. Discard caller-supplied selection headers. |

## Stage rehearsal and production approval

```mermaid
flowchart TD
  EG01["Stage only: synthetic cohort, standalone Edge, existing Session and Issuer writers and namespaces"]
  EG02["Switch and reverse on Stage: pin SDK, write once, verify state and live grant controls"]
  EG03(["Record Stage result and both writer identities"])
  EG04["Propose an exact intermediate production cohort"]
  EG05{"Hydra release reviewer AND application owner approve its scope and gate before qualification?"}
  EG06["Qualify exact candidate and fallback, H19/H20 authorities and deferred operations"]
  EG07{"Writer or namespace changes?"}
  EG08["Prove held H21 drain, transfer and reversal"]
  EG09{"Release reviewer records pass or hold against the packet"}
  EG10{"Application owner authorizes live movement or later reopening?"}
  EG11(["Admit only the authorized cohort and binding set"])
  EG12(["Hold affected production traffic"])
  EG01 --> EG02
  EG02 --> EG03
  EG04 --> EG05
  EG05 -->|"Yes"| EG06
  EG05 -->|"No"| EG12
  EG06 --> EG07
  EG07 -->|"Yes"| EG08
  EG08 -->|"Evidence complete"| EG09
  EG08 -->|"Missing or failed"| EG12
  EG07 -->|"No, writers pinned"| EG09
  EG09 -->|"Pass"| EG10
  EG09 -->|"Hold"| EG12
  EG10 -->|"Yes"| EG11
  EG10 -->|"Pending or declined"| EG12
```

On Stage, run SDK-1 and the RC1 bearer profile on baseline and candidate. Complete an open login across switch and reversal. Check redirects, cookies, retained SDK digest, scoped write survival, post-revoke denial and a live neighbor. Exercise flag outage, an unlisted selection and loss of the baseline. Keep issuer alarms and existing operator procedures.

For production, name routes and features, writers and bindings, operators for deferred roles, operating bounds, stop conditions, fallback and rollback. Show bounded backlog, alarm rediscovery after restart, original-ID reconciliation, compatible pending readers and per-Worker redacted R2 delivery with ongoing on-call acknowledgment. The full five-Worker H21/W-004 handoff additionally requires JOB-1, ADMIN-1, two-direction RELEASE-1 and operations evidence for all five roles. [Edge SPEC](../../../../src/hydra/workers/edge.md#production) · [Cohort contract](../../../../src/hydra/service-contracts.md#edge-composition-and-release-authority)

## Flow handoffs

| Step | Related step |
| --- | --- |
| `E05` | [A01 Authorize using Session-sourced identity](authorization.md#a01) |
| `E04`, `E05` | [SG02 Signed token or authorize request](signed-grant.md#sg02) |
| `E04` | [U01 Signed bearer and userinfo](userinfo.md#u01) |
| `E04` | [T01 Exchange or refresh](token-exchange.md#t01) |
| `E04` | [G01 Token revoke](token-revocation.md#g01) |
| `E04` | [D01 Metadata](discovery-jwks.md#d01) |
| `E05` | [L01 Login or session](nextgen-session.md#l01) |
| `E05` | [B01 Challenge](browser-challenges.md#b01) |
| `E05` | [Z01 Target logout](target-logout.md#z01) |

## Evidence

Current ingress contract (local source: `worker/hydra-ingress.js#L85`) · [Workers service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/)
