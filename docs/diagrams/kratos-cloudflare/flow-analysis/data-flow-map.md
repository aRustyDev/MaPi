# Kratos synthetic object journeys

[Report, catalogue and lifecycle](../../../reports/kratos/data-flow-map.md) · [Seam index](index.md) · [Merged flowchart](full-flowchart.mmd) · [Binding inventory](data-and-security.md#bindings)

The existing F01–F16 charts supply control flow and node IDs. In these views each node also names the synthetic objects it reads, creates or returns. The tables identify the trust crossing, write or read, physical residence and decision owner. R and W mean read and write. An internal named binding is private unless the crossing says public. The stage and evidence notes in each source ledger govern every row, including conditional production journal and optional Reader steps. Object suffix 1 is an illustration revision. The proposed wire schemas have their own independent versions.

## Linked flows

[F01](#f01) · [F02](#f02) · [F03](#f03) · [F04](#f04) · [F05](#f05) · [F06](#f06) · [F07](#f07) · [F08](#f08) · [F09](#f09) · [F10](#f10) · [F11](#f11) · [F12](#f12) · [F13](#f13) · [F14](#f14) · [F15](#f15) · [F16](#f16)

<a id="f01"></a>

## F01 · Request admission and project routing

Edge → Control → Browser & Session. Observed in private Stage A; public routing and the separate Control binding are proposed. [S1](step-data.md#source-s1)

[Original diagram](flows/f01-admission.mmd) · [Governing step ledger](step-data.md#f01) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F01 Request admission and project routing
    F01A["F01.A Admit host, route, method and origin<br/>Req1 S1"]
    F01B["F01.B Resolve active project and generation<br/>S1"]
    F01C{"F01.C Scope current and journey enabled?<br/>S1 Req1"}
    F01D["F01.D Reject or return unavailable<br/>Res1"]
    F01E["F01.E Dispatch permitted journey<br/>Req1 S1 Res1"]
    F01A-->F01B-->F01C
    F01C-- no -->F01D
    F01C-- yes -->F01E
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F01.A | Req1 S1 | Browser → Edge, public HTTPS B01 | R request metadata; enforce allowed host, path, method, origin and size | Request memory; ingress policy is release config | [Step ledger](step-data.md#f01) · [B01](data-and-security.md#b01) |
| F01.B | S1 | Edge → Control Resolve → registry, B02 B19 | R exact origin mapping and active generation; derive lane rather than taking caller scope | Registry/Scope DOs; Control | [Step ledger](step-data.md#f01) · [B02](data-and-security.md#b02) · [B19](data-and-security.md#b19) |
| F01.C | S1 Req1 | Edge / Browser & Session, B02 B03 | R fixed binding set, approved journey and current audience/scope; deny stale generation | Bound release config and Control registry | [Step ledger](step-data.md#f01) · [B02](data-and-security.md#b02) · [B03](data-and-security.md#b03) |
| F01.D | Res1 | Edge → Browser, B01 | Emit safe denial or unavailable, no fallback lane | None; exact admission result | [Step ledger](step-data.md#f01) · [B01](data-and-security.md#b01) |
| F01.E | Req1 S1 Res1 | Edge → Browser & Session → Edge, B03 | Forward verified request and minimal trusted scope; project safe response and cookie attributes | Request memory; Browser & Session owns projection | [Step ledger](step-data.md#f01) · [B03](data-and-security.md#b03) |

<a id="f02"></a>

## F02 · Initialize and resume password login

Browser & Session → Engine. Observed retained browser path; hosted privately. Browser and stock flow IDs differ. [S1](step-data.md#source-s1) · [S2](step-data.md#source-s2)

[Original diagram](flows/f02-login-flow.mmd) · [Governing step ledger](step-data.md#f02) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F02 Initialize and resume password login
    F02A["F02.A Start login or read a flow<br/>Req1 BF1"]
    F02B{"F02.B Start or resume?<br/>BF1 S1"}
    F02C["F02.C Start stock browser flow<br/>KF1"]
    F02D["F02.D Bind an opaque flow alias<br/>KF1 BF1 Res1"]
    F02E["F02.E Read bound flow<br/>BF1 Res1"]
    F02X["F02.X Reject invalid or unavailable flow<br/>Res1"]
    F02A-->F02B
    F02B-- start -->F02C
    F02B-- resume -->F02E
    F02C-- valid stock response -->F02D
    F02C-- invalid or unavailable -->F02X
    F02E-- invalid -->F02X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F02.A | Req1 BF1 | Browser → Edge → Browser & Session, B01 B03 | R purpose or alias, browser cookie and proof; check scope and limits | Browser state and request memory | [Step ledger](step-data.md#f02) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |
| F02.B | BF1 S1 | Browser & Session → Browser DO, B04 | R alias phase, nonce and expiry for resume; start permitted route otherwise | Browser DO owns alias; Control owns scope | [Step ledger](step-data.md#f02) · [B04](data-and-security.md#b04) |
| F02.C | KF1 | Browser & Session → Engine → primary, B08 B11 | W stock flow; R 303 upstream ID, UI, CSRF and jar; constrain return target | Primary owns stock flow; jar in private call | [Step ledger](step-data.md#f02) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F02.D | KF1 BF1 Res1 | Browser & Session → Browser DO and Browser, B04 B03 B01 | W alias, nonce, upstream flow/CSRF/jar and deadline; release projected UI plus host-only cookie, no-store | Browser DO owns alias; client holds browser proof | [Step ledger](step-data.md#f02) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B04](data-and-security.md#b04) |
| F02.E | BF1 Res1 | Browser & Session ↔ Browser DO / Engine, B04 B08 | R bound state and current UI as required; expired state can only start fresh | Browser DO alias and primary flow remain separate authorities | [Step ledger](step-data.md#f02) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) |
| F02.X | Res1 | Browser & Session → Edge → Browser, B03 B01 | Emit typed invalid or unavailable; no handoff | No new persisted authority | [Step ledger](step-data.md#f02) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |

<a id="f03"></a>

## F03 · Submit password and exchange handoff

Browser & Session → Engine → Verifier. Observed across pinned local/hosted slices. Cleanup of a committed but unbound session is a proposed reconciliation path. [S1](step-data.md#source-s1) · [S2](step-data.md#source-s2) · [S3](step-data.md#source-s3)

[Original diagram](flows/f03-password-login.mmd) · [Governing step ledger](step-data.md#f03) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F03 Submit password and exchange handoff
    F03A["F03.A Validate flow, browser proof and input<br/>BF1 PW1"]
    F03B["F03.B Resolve owner and capture identity epoch<br/>S1 ID1 SS1 BF1"]
    F03C["F03.C Check CSRF and verify password<br/>KF1 PW1"]
    F03D{"F03.D Ordinary rejection or uncertain outcome?<br/>BF1 Op1"}
    F03E["F03.E Confirm session and stock cookie<br/>SS1 Op1 JR1"]
    F03F["F03.F Issue one-time continuation<br/>SS1 BF1"]
    F03G["F03.G Exchange and release browser handle<br/>SS1 BF1 Res1"]
    F03X["F03.X Return generic failure or closed outcome<br/>Res1"]
    F03A-->F03B
    F03B-- eligible -->F03C
    F03B-- denied -->F03X
    F03C-- match -->F03E
    F03C-- no match or failure -->F03D-->F03X
    F03E-- confirmed -->F03F
    F03E-- uncertain -->F03D
    F03F-- scoped and live -->F03G
    F03F-- changed or unavailable -->F03X
    F03G-- failed -->F03X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F03.A | BF1 PW1 | Browser & Session → Browser DO, B03 B04 | R alias, live nonce, phase and scope; hold password in request memory | Browser DO; no password storage | [Step ledger](step-data.md#f03) · [B03](data-and-security.md#b03) · [B04](data-and-security.md#b04) |
| F03.B | S1 ID1 SS1 BF1 | Browser & Session → Engine OwnerRead and Session DO, B08 B11 B05 B04 | R scoped owner and enable/epoch; W submitting phase only after admission | Primary owns identity; Session DO owns local epoch; Browser DO owns phase | [Step ledger](step-data.md#f03) · [B04](data-and-security.md#b04) · [B05](data-and-security.md#b05) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F03.C | KF1 PW1 | Browser & Session → Engine → Verifier / Container, B08 B11 B09 B10 | R current flow, CSRF/jar and selected encoded hash; return bounded native result | Primary owns flow/hash; verifier uses memory only | [Step ledger](step-data.md#f03) · [B08](data-and-security.md#b08) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) · [B11](data-and-security.md#b11) |
| F03.D | BF1 Op1 | Browser & Session → Browser DO and owner readback, B04 B08 | W reset to ready only on ordinary rejection; uncertain submission stays fenced for readback or fresh start | Browser DO phase; Engine owns commit outcome | [Step ledger](step-data.md#f03) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) |
| F03.E | SS1 Op1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | W canonical session and dependent rows, then confirm before stock cookie or stronger-profile acknowledgment | Primary owns session; independent Journal DO proves covered commit | [Step ledger](step-data.md#f03) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F03.F | SS1 BF1 | Browser & Session → Engine and both DOs, B08 B11 B05 B04 | R fresh WhoAmI and epoch; W continuation digest and protected jar, bind nonce/handoff and retire flow; incomplete handoff stays unusable | Primary and Session DO; Browser DO owns handoff | [Step ledger](step-data.md#f03) · [B04](data-and-security.md#b04) · [B05](data-and-security.md#b05) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F03.G | SS1 BF1 Res1 | Browser & Session → Browser and Session DOs → Browser, B04 B05 B02 B03 B01 | Consume one-use handoff and continuation; W handle digest, recheck scope, release host-only handle; lost response needs re-observation or fresh login | Session DO owns handle, prior consume stays durable | [Step ledger](step-data.md#f03) · [B01](data-and-security.md#b01) · [B02](data-and-security.md#b02) · [B03](data-and-security.md#b03) · [B04](data-and-security.md#b04) · [B05](data-and-security.md#b05) |
| F03.X | Res1 | Browser & Session → Edge → Browser, B03 B01 | Emit generic rejection or closed outcome with no usable handle; reconcile committed orphan if needed | Primary/session stores own pending state; projected cleanup remains unqualified | [Step ledger](step-data.md#f03) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |

<a id="f04"></a>

## F04 · Live authorization and session inventory

Browser & Session → Engine; opt-in Live Session Reader. WhoAmI and scoped lists have evidence. The SQL reader is profile-specific and opt-in; hosted browser configs in the pinned source default to stock WhoAmI. [S1](step-data.md#source-s1) · [S2](step-data.md#source-s2) · [S4](step-data.md#source-s4)

[Original diagram](flows/f04-session-reads.mmd) · [Governing step ledger](step-data.md#f04) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F04 Live authorization and session inventory
    F04A["F04.A Authenticate or list sessions<br/>SS1 ID1 Req1"]
    F04B["F04.B Resolve managed handle or scoped candidates<br/>SS1"]
    F04C["F04.C Check each relevant session live<br/>SS1 Digest1 Res1"]
    F04D["F04.D Recheck release fence and scope<br/>SS1 S1"]
    F04E["F04.E Release status or safe page<br/>Res1"]
    F04X["F04.X Deny or return unavailable<br/>Res1"]
    F04A-->F04B-->F04C
    F04C-- live or eligible page -->F04D
    F04C-- deny or unavailable -->F04X
    F04D-- current -->F04E
    F04D-- changed -->F04X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F04.A | SS1 ID1 Req1 | App or Control → Browser & Session, B01 B03 or B18 B07 | R authorize exact caller and validate bounded cursor | Session owner and scoped operator grant | [Step ledger](step-data.md#f04) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B07](data-and-security.md#b07) · [B18](data-and-security.md#b18) |
| F04.B | SS1 | Browser & Session → Session DO, B05 | R handle digest, epochs, IDs, protected jar and managed candidates; self-list filters current before pagination | Session DO owns managed handles; operator identity proof separate F07 | [Step ledger](step-data.md#f04) · [B05](data-and-security.md#b05) |
| F04.C | SS1 Digest1 Res1 | Browser & Session → Engine B08 B11, or Cookie Digest → Reader B29 B23 B24 | R current primary for owner, matched token, expiry and assurance; stock fallback only on explicit unsupported proof | Current PostgreSQL authorization, never a positive cache | [Step ledger](step-data.md#f04) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) · [B23](data-and-security.md#b23) · [B24](data-and-security.md#b24) · [B29](data-and-security.md#b29) |
| F04.D | SS1 S1 | Browser & Session → Session DO and Control, B05 B02 | R recheck current binding and epoch at release; remove candidates that lost authority and confirm caller | Session DO local fence; Control active generation | [Step ledger](step-data.md#f04) · [B02](data-and-security.md#b02) · [B05](data-and-security.md#b05) |
| F04.E | Res1 | Browser & Session → App or authorized operator, B03 B01 or B07 | Emit scoped status or safe page, expiry and cursor | Memory projection; primary and Session DO remain authoritative | [Step ledger](step-data.md#f04) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B07](data-and-security.md#b07) |
| F04.X | Res1 | Browser & Session → caller, same ingress | Emit inactive or unavailable; definitive invalid rows may be omitted, outage aborts protected read | No durable write; preserve distinct internal outcomes | [Step ledger](step-data.md#f04) |

<a id="f05"></a>

## F05 · Browser logout, private revoke and linked cleanup

Edge or Control → Browser & Session → Engine; Workflow → Hydra. Local logout and private direct revoke evidence. The joined Hydra reconciliation and production release fence are proposed integration. [S2](step-data.md#source-s2) · [S5](step-data.md#source-s5) · [S8](step-data.md#source-s8)

[Original diagram](flows/f05-logout-revocation.mmd) · [Governing step ledger](step-data.md#f05) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F05 Browser logout, private revoke and linked cleanup
    F05A["F05.A Choose revoke entrypoint<br/>SS1 Op1"]
    F05B["F05.B Close MaPi release and record intent<br/>SS1 Close1"]
    F05C["F05.C Commit or confirm browser logout<br/>Close1 Op1"]
    F05G["F05.G Commit direct operator revoke<br/>SS1 Op1 JR1"]
    F05D["F05.D Recover lost response or pending cleanup<br/>Close1 Op1"]
    F05E["F05.E Record durable outcome and linked intent<br/>Close1 Grant1"]
    F05F["F05.F Release bounded receipt<br/>Res1 Close1"]
    F05H["F05.H Reconcile linked grants asynchronously<br/>Close1 Grant1 Event1 Op1"]
    F05A-- browser -->F05B-->F05C
    F05A-- operator direct -->F05G
    F05G-- committed -->F05B
    F05G-- uncertain -->F05D
    F05C-- ambiguous or unavailable -->F05D
    F05C-- confirmed scoped outcome -->F05E
    F05D-->F05E
    F05E-->F05F
    F05E-- verified linked intent -->F05H
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F05.A | SS1 Op1 | Browser → Edge → Session or operator → Control, B01 B03 B18 | Validate browser proof or private actor/action against exact session and lane | Browser and Session DO; Control operator grant | [Step ledger](step-data.md#f05) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B18](data-and-security.md#b18) |
| F05.B | SS1 Close1 | Browser & Session → Session DO, B05 | W close fence and exact cleanup intent together; retain minimum protected upstream reference until settled | Session DO local denial and intent | [Step ledger](step-data.md#f05) · [B05](data-and-security.md#b05) |
| F05.C | Close1 Op1 | Browser & Session → Engine, B08 B11; operator followup via B07 | Commit or confirm same stock logout; operator path uses exact primary receipt from F05.G | Primary canonical revocation | [Step ledger](step-data.md#f05) · [B07](data-and-security.md#b07) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F05.G | SS1 Op1 JR1 | Control → Engine → primary / Journal, B12 B11 and conditional B26 B25 B28 | W exact revoke and prove current commit before local close continuation; journal covered revoke before stronger success | Primary revocation and independent Journal DO receipt | [Step ledger](step-data.md#f05) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F05.D | Close1 Op1 | Browser & Session → Engine / Session DO, B08 B11 B05 | Re-read original operation and exact session on lost reply; W pending or confirmed. Keep local denial during ambiguity | Primary owns remote outcome; Session DO owns fence | [Step ledger](step-data.md#f05) · [B05](data-and-security.md#b05) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F05.E | Close1 Grant1 | Browser & Session → Session DO, B05 B07 | W verified primary outcome and exact linked grant targets only for a proven mapping | Session DO owns close intent; Hydra owns grant | [Step ledger](step-data.md#f05) · [B05](data-and-security.md#b05) · [B07](data-and-security.md#b07) |
| F05.F | Res1 Close1 | Browser & Session → Browser or operator, B03 B01 or B07 | Clear handle, return local close receipt with confirmed or explicitly pending canonical outcome | Session DO close receipt and primary evidence remain separate | [Step ledger](step-data.md#f05) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B07](data-and-security.md#b07) |
| F05.H | Close1 Grant1 Event1 Op1 | Control scans B07, starts B20; Workflow reconciles B07 B12 B21 | W intent before cursor/start; resume same instance, exact primary/grant readbacks across pages, settle current mapping revision | Control operation ledger, Session DO and Hydra grant store; Workflow progress only | [Step ledger](step-data.md#f05) · [B07](data-and-security.md#b07) · [B12](data-and-security.md#b12) · [B20](data-and-security.md#b20) · [B21](data-and-security.md#b21) |

<a id="f06"></a>

## F06 · Hydra mint or refresh release

Hydra → Browser & Session → Engine. Private client foundation only. Full cross-service race fencing requires replay on exact artifacts. [S5](step-data.md#source-s5) · [S8](step-data.md#source-s8)

[Original diagram](flows/f06-hydra-release.mmd) · [Governing step ledger](step-data.md#f06) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F06 Hydra mint or refresh release
    F06A["F06.A Stage Hydra response after mint<br/>Grant1"]
    F06B["F06.B Verify exact associated Kratos session<br/>Grant1 SS1 Res1"]
    F06C{"F06.C Fence still permits release?<br/>Grant1 S1"}
    F06D["F06.D Release by Hydra<br/>Res1"]
    F06E["F06.E Close and reconcile affected grant<br/>Grant1 Close1"]
    F06F["F06.F Withhold tokens and reconcile original attempt<br/>Grant1 Op1 Res1"]
    F06A-->F06B-->F06C
    F06C-- active and current -->F06D
    F06C-- confirmed denial with verified cleanup target -->F06E
    F06C-- unavailable or unresolved -->F06F
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F06.A | Grant1 | Hydra issuer → Hydra grant state | R exact issuer/client/grant mapping; stage token bytes in Hydra memory | Hydra authoritative grant and token state | [Step ledger](step-data.md#f06) |
| F06.B | Grant1 SS1 Res1 | Hydra → Browser & Session → live authority, B06 then F04 | R expected identity/session/handle and current state; return minimal typed status | Primary and Session DO; issuer mapping remains Hydra-owned | [Step ledger](step-data.md#f06) · [B06](data-and-security.md#b06) |
| F06.C | Grant1 S1 | Hydra issuer and local release fence | R issuer-local grant state and final eligibility; ordering between B06 and first irreversible release remains open | Hydra owns release decision; Kratos owns revoke state | [Step ledger](step-data.md#f06) |
| F06.D | Res1 | Hydra → relying party, issuer response | Release tokens only from Hydra if required checks permit | Hydra memory/response; no Kratos token copy | [Step ledger](step-data.md#f06) |
| F06.E | Grant1 Close1 | Hydra own grant store and Control reconciliation via F05 B21 | W close exact verified linked grant after authoritative denial and verified mapping; persist owner receipt | Hydra grant store and scoped cleanup ledger | [Step ledger](step-data.md#f06) · [B21](data-and-security.md#b21) |
| F06.F | Grant1 Op1 Res1 | Hydra → client / reconciliation | Withhold tokens on unavailable, missing or ambiguous result; retain original attempt pointer for readback | Hydra owns attempt; no inferred revocation | [Step ledger](step-data.md#f06) |

<a id="f07"></a>

## F07 · Scoped identity ownership and operator reads

Control or Browser & Session → Engine. Owner and operator read behavior is evidenced separately. The recommended Engine placement preserves caller-specific entrypoints; current operator has a dedicated read role. [S6](step-data.md#source-s6)

[Original diagram](flows/f07-operator-identity-reads.mmd) · [Governing step ledger](step-data.md#f07) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F07 Scoped identity ownership and operator reads
    F07A["F07.A Resolve owner or authorize operator query<br/>S1 ID1 Req1"]
    F07B["F07.B Confirm binding and read scoped records<br/>ID1 Page1"]
    F07C{"F07.C Still current and permitted?<br/>S1 Page1"}
    F07D["F07.D Return smallest projection<br/>ID1 Page1 Res1"]
    F07X["F07.X Deny or fail closed<br/>Res1"]
    F07A-->F07B-->F07C
    F07C-- yes -->F07D
    F07C-- no -->F07X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F07.A | S1 ID1 Req1 | Browser & Session → OwnerRead B08 or operator → Control B18 B12 | Derive scope; validate identifier or actor/action, identity/cursor and limits | Trusted Control grant and current route | [Step ledger](step-data.md#f07) · [B08](data-and-security.md#b08) · [B12](data-and-security.md#b12) · [B18](data-and-security.md#b18) |
| F07.B | ID1 Page1 | Engine → current primary, B11 | R projected owner or safe list. Match schema/generation and keyset cursor created_at/ID | Primary under dedicated read role | [Step ledger](step-data.md#f07) · [B11](data-and-security.md#b11) |
| F07.C | S1 Page1 | Engine / Control release boundary, B11 B12 and Control registry B19 | R recheck current binding and action before release, distinguish empty from unavailable | Primary read and Control generation | [Step ledger](step-data.md#f07) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B19](data-and-security.md#b19) |
| F07.D | ID1 Page1 Res1 | Engine → named private caller, B08 or B12 | Project owner ID/null or safe operator fields and validated cursor | No write; current primary owns records | [Step ledger](step-data.md#f07) · [B08](data-and-security.md#b08) · [B12](data-and-security.md#b12) |
| F07.X | Res1 | Engine → named private caller, B08 or B12 | Reject foreign scope, changed profile or cursor; fail closed on outage | No write | [Step ledger](step-data.md#f07) · [B08](data-and-security.md#b08) · [B12](data-and-security.md#b12) |

<a id="f08"></a>

## F08 · Provision, update or disable a scoped identity

Control → Engine + Browser & Session. Local transactional create/receipt evidence. Broader mutations require approved methods and replay. [S6](step-data.md#source-s6) · [S8](step-data.md#source-s8)

[Original diagram](flows/f08-identity-mutations.mmd) · [Governing step ledger](step-data.md#f08) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F08 Provision, update or disable a scoped identity
    F08A["F08.A Authorize a scoped command<br/>S1 ID1 Op1"]
    F08B["F08.B Check receipt and current owner<br/>ID1 Op1"]
    F08C["F08.C Close affected release when needed<br/>SS1 Close1"]
    F08D["F08.D Commit identity and durable receipt<br/>ID1 PW1 Op1 JR1"]
    F08E["F08.E Reconcile and return operation receipt<br/>Op1 Close1 Res1"]
    F08X["F08.X Return prior outcome or conflict<br/>Op1 Res1"]
    F08A-->F08B
    F08B-- new -->F08C-->F08D-->F08E
    F08B-- existing -->F08X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F08.A | S1 ID1 Op1 | Operator → Control → Engine, B18 B12 | Authorize scoped command and expected schema/generation; prepare stable key | Verified operator grant and routed lane | [Step ledger](step-data.md#f08) · [B12](data-and-security.md#b12) · [B18](data-and-security.md#b18) |
| F08.B | ID1 Op1 | Engine → primary, B11 | R owner and prior receipt keyed by scoped operation and digest | Primary owns committed command outcome | [Step ledger](step-data.md#f08) · [B11](data-and-security.md#b11) |
| F08.C | SS1 Close1 | Control / Browser & Session → Session DO, B07 B05 | W session fence/identity epoch for sensitive change; unresolved state stays closed | Session DO governs local release | [Step ledger](step-data.md#f08) · [B05](data-and-security.md#b05) · [B07](data-and-security.md#b07) |
| F08.D | ID1 PW1 Op1 JR1 | Engine → Verifier and primary / Journal, B09 B10 B11 and conditional B26 B25 B28 | W scoped SQL mutation, mapping and receipt; covered transaction includes ordered encrypted outbox, append after commit | Primary owns mutation; Journal DO independent evidence | [Step ledger](step-data.md#f08) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F08.E | Op1 Close1 Res1 | Engine / Control → owner readback, B11 B12 B07 | Reconcile ambiguous commit by same ID, record cleanup, return redacted receipt; reopen through new epoch only if allowed | Primary receipt and Session DO cleanup | [Step ledger](step-data.md#f08) · [B07](data-and-security.md#b07) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) |
| F08.X | Op1 Res1 | Engine → Control, B12 | Return existing result on exact replay or typed conflict on changed digest | Primary scoped idempotency record | [Step ledger](step-data.md#f08) · [B12](data-and-security.md#b12) |

<a id="f09"></a>

## F09 · Invitation and registration

Edge → Browser & Session → Engine. The adopted pilot activates an existing admin-provisioned account. Public self-registration is a separately proposed path. Retained-browser activation is not in the pinned private browser slice. [S1](step-data.md#source-s1) · [S8](step-data.md#source-s8)

[Original diagram](flows/f09-registration.mmd) · [Governing step ledger](step-data.md#f09) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F09 Invitation and registration
    F09A["F09.A Open approved registration or invitation<br/>BF1 KF1 Code1"]
    F09B["F09.B Validate scoped identity and input<br/>ID1 Code1 PW1"]
    F09C["F09.C Activate existing identity and consume invitation<br/>ID1 Code1 PW1 Op1 JR1"]
    F09G["F09.G Create identity if separately adopted<br/>ID1 Op1 JR1"]
    F09D["F09.D Apply chosen activation policy<br/>Code1 Job1 Res1"]
    F09X["F09.X Reject or expire safely<br/>Res1"]
    F09A-- allowed -->F09B
    F09B-- invitation -->F09C-->F09D
    F09B-- separately adopted registration -->F09G-->F09D
    F09A-- invalid -->F09X
    F09B-- invalid -->F09X
    F09C-- failed -->F09X
    F09G-- failed -->F09X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F09.A | BF1 KF1 Code1 | Browser → Edge → Browser & Session → Engine, B01 B03 B04 B08 B11 | R activation policy, browser proof, code verifier, status and expiry | Primary owns invite, Browser DO context | [Step ledger](step-data.md#f09) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F09.B | ID1 Code1 PW1 | Browser & Session → Engine, B08 B11 | R existing pre-provisioned identity, scope, schema and proof; keep password in memory | Primary owns identity and invitation | [Step ledger](step-data.md#f09) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F09.C | ID1 Code1 PW1 Op1 JR1 | Engine → Verifier / primary / Journal, B09 B10 B11 and conditional B26 B25 B28 | W activate existing identity and consume proof once; preserve checked mutation/receipt boundary | Primary owns activation; independent evidence if enabled | [Step ledger](step-data.md#f09) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F09.G | ID1 Op1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | W new identity and owner mapping only under separately adopted registration; qualify uniqueness and abuse controls | Primary identity, plus conditional Journal DO; route closed in adopted pilot | [Step ledger](step-data.md#f09) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F09.D | Code1 Job1 Res1 | Engine → Browser & Session / Courier, B08 B03 and F11 F13 | Apply verification/send policy only when selected; return fresh sign-in unless separately qualified issuance | Primary owns activation; provider separately owns acceptance | [Step ledger](step-data.md#f09) · [B03](data-and-security.md#b03) · [B08](data-and-security.md#b08) |
| F09.X | Res1 | Browser & Session → Browser, B03 B01 | Reject invalid, stale, used, collision or unavailable proof; release no new session | No new identity/activation authority | [Step ledger](step-data.md#f09) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |

<a id="f10"></a>

## F10 · Authenticated settings and sensitive credential changes

Edge → Browser & Session → Engine + Verifier. Settings-password replacement tested locally in recovery. Regular settings, identifier changes and other strategies require adoption. [S7](step-data.md#source-s7) · [S8](step-data.md#source-s8)

[Original diagram](flows/f10-settings.mmd) · [Governing step ledger](step-data.md#f10) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F10 Authenticated settings and sensitive credential changes
    F10A["F10.A Start or resume scoped settings<br/>SS1 BF1 KF1 Code1"]
    F10B["F10.B Classify and authorize submitted change<br/>BF1 KF1 Req1"]
    F10C["F10.C Persist basic profile change<br/>ID1 Op1 JR1"]
    F10D["F10.D Apply sensitive change and close releases<br/>ID1 PW1 SS1 Close1 JR1"]
    F10E["F10.E Return safe result or start fresh login<br/>Res1 Op1 Code1"]
    F10X["F10.X Reject flow or require fresh proof<br/>Res1"]
    F10A-->F10B
    F10B-- basic -->F10C-->F10E
    F10B-- sensitive -->F10D-->F10E
    F10B-- denied -->F10X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F10.A | SS1 BF1 KF1 Code1 | Browser & Session → DOs and Engine, B04 B05 B08 B11 | R current assurance/freshness or settings-only grant; W/R scoped settings flow | Primary and Browser/Session DO ownership | [Step ledger](step-data.md#f10) · [B04](data-and-security.md#b04) · [B05](data-and-security.md#b05) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F10.B | BF1 KF1 Req1 | Browser & Session / Engine, B04 B08 B11 | R CSRF, current flow, field/schema allowlist and stronger proof for sensitive change | Stock flow and scoped admission | [Step ledger](step-data.md#f10) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F10.C | ID1 Op1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | W approved traits and mutation receipt; apply journal profile to covered identity write | Primary owns traits; independent evidence if enabled | [Step ledger](step-data.md#f10) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F10.D | ID1 PW1 SS1 Close1 JR1 | Engine → Verifier / primary / Journal and session lifecycle, B09 B10 B11 B05 B07 and conditional B26 B25 B28 | W password/address, invalidation and receipt; stage F11 if required; coordinate exact prior-session closures | Primary credential and Browser & Session fences | [Step ledger](step-data.md#f10) · [B05](data-and-security.md#b05) · [B07](data-and-security.md#b07) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F10.E | Res1 Op1 Code1 | Browser & Session ↔ Engine → Browser, B08 B03 B01 | Read original receipt on ambiguity; clear reset grant and require fresh sign-in on completion | Primary receipt; no upgrade of recovery grant | [Step ledger](step-data.md#f10) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B08](data-and-security.md#b08) |
| F10.X | Res1 | Browser & Session → Browser, B03 B01 | Emit rejection/fresh-proof response for stale or unauthorized request | No mutation | [Step ledger](step-data.md#f10) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |

<a id="f11"></a>

## F11 · Verify an email address with a code

Edge → Browser & Session → Engine; Courier consumes committed mail. Opt-in stock-compatible code path was exercised locally against PostgreSQL. Retained-browser adoption and sending remain separate. [S7](step-data.md#source-s7) · [S8](step-data.md#source-s8)

[Original diagram](flows/f11-verification.mmd) · [Governing step ledger](step-data.md#f11) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F11 Verify an email address with a code
    F11A["F11.A Initialize or resume verification flow<br/>BF1 KF1 Code1"]
    F11B["F11.B Request delivery for eligible recipient<br/>ID1 Code1 Job1 JR1"]
    F11C["F11.C Validate submitted code<br/>Code1"]
    F11D["F11.D Consume code and verify address<br/>Code1 ID1 Op1 JR1"]
    F11X["F11.X Reject safely or show generic request result<br/>Res1 Code1"]
    F11A-- request -->F11B
    F11A-- redeem -->F11C
    F11B-- later code submission -->F11C
    F11B-- ineligible -->F11X
    F11C-- current -->F11D
    F11C-- invalid -->F11X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F11.A | BF1 KF1 Code1 | Browser & Session → Browser DO / Engine, B04 B08 B11 | R/W scoped flow and short expiry; validate browser proof and CSRF | Primary stock flow; Browser DO browser context | [Step ledger](step-data.md#f11) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F11.B | ID1 Code1 Job1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | R address/version; W verifier/expiry and job under verified consistency; F13 handles send. Return uniform response | Primary owns verifier and job; journal on covered enqueue when enabled | [Step ledger](step-data.md#f11) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F11.C | Code1 | Browser & Session → Engine, B08 B11 | R compare submitted code in memory with current address, expiry, attempts and unconsumed proof | Primary verifier; raw code limited to necessary request or leased delivery | [Step ledger](step-data.md#f11) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F11.D | Code1 ID1 Op1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | W conditional one-use consumption and verification state; no automatic application session | Primary address state and receipt; journal-covered identity update | [Step ledger](step-data.md#f11) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F11.X | Res1 Code1 | Browser & Session → Browser, B03 B01 | Return generic or rejected result. Bound attempts/expiry; no verify on wrong, foreign or used proof | Primary verifier and attempts where policy records them | [Step ledger](step-data.md#f11) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) |

<a id="f12"></a>

## F12 · Recover account, replace password and revoke old sessions

Edge → Browser & Session → Engine + Verifier; Courier and reconciliation async. Opt-in local PostgreSQL code fixture. Production closure across commits and concurrent session races needs qualification. [S7](step-data.md#source-s7) · [S8](step-data.md#source-s8)

[Original diagram](flows/f12-account-recovery.mmd) · [Governing step ledger](step-data.md#f12) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F12 Recover account, replace password and revoke old sessions
    F12A["F12.A Initialize or resume account recovery<br/>BF1 KF1 Code1"]
    F12B["F12.B Request recovery code<br/>Code1 Job1 JR1"]
    F12C["F12.C Redeem code once<br/>Code1 Op1"]
    F12D["F12.D Issue settings-only recovery privilege<br/>Code1 SS1 Close1"]
    F12E["F12.E Replace password through settings<br/>PW1 ID1 SS1 Op1 JR1"]
    F12F["F12.F Consume restricted privilege and require fresh login<br/>Code1 Res1 Close1"]
    F12X["F12.X Return generic result or fail closed<br/>Res1 Op1"]
    F12A-- request -->F12B
    F12A-- redeem -->F12C
    F12B-- later code submission -->F12C
    F12B-- unknown -->F12X
    F12C-- valid -->F12D-->F12E-->F12F
    F12C-- invalid -->F12X
    F12E-- uncertain -->F12X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F12.A | BF1 KF1 Code1 | Browser & Session → Browser DO / primary, B04 B08 B11 | R/W scoped recovery flow and temporary browser context | Primary stock flow; Browser DO context | [Step ledger](step-data.md#f12) · [B04](data-and-security.md#b04) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F12.B | Code1 Job1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | R eligible address; W verifier/job and expiry for F13; uniform public outcome | Primary owns eligible address and job; enqueue evidence if enabled | [Step ledger](step-data.md#f12) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F12.C | Code1 Op1 | Browser & Session → Engine → primary, B08 B11 | Consume once under exact flow, address and deadline; reject expiry/replay without granting settings or revoking sessions | Primary owns code and redemption receipt | [Step ledger](step-data.md#f12) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F12.D | Code1 SS1 Close1 | Engine / Browser & Session → primary and Session DO, B08 B11 B05 B07 | W settings-only privilege and required old-session fences; app/Hydra live proof denies this grant | Primary owns recovery privilege; Session DO local closure | [Step ledger](step-data.md#f12) · [B05](data-and-security.md#b05) · [B07](data-and-security.md#b07) · [B08](data-and-security.md#b08) · [B11](data-and-security.md#b11) |
| F12.E | PW1 ID1 SS1 Op1 JR1 | Engine → Verifier and primary/Journal, B09 B10 B11 and conditional B26 B25 B28; session lifecycle B07 | W replacement hash and scoped receipt; reconcile sessions during reset. Sibling owners and completion need ADR 0014 | Primary credential; all required live authorities must prove denial | [Step ledger](step-data.md#f12) · [B07](data-and-security.md#b07) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F12.F | Code1 Res1 Close1 | Browser & Session / Engine → Browser and reconciliation, B04 B05 B08 B03 B01 B07 | Consume/clear restricted capability and browser state; require F02/F03 fresh login; reconcile exact linked grants via F05 | Primary grant state, DO context and exact owner receipts | [Step ledger](step-data.md#f12) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B04](data-and-security.md#b04) · [B05](data-and-security.md#b05) · [B07](data-and-security.md#b07) · [B08](data-and-security.md#b08) |
| F12.X | Res1 Op1 | Browser & Session ↔ Engine → Browser, B08 B03 B01 | Generic result for unknown target; read same completion on lost reply, preserve fence on ambiguity | Primary receipt, local fence | [Step ledger](step-data.md#f12) · [B01](data-and-security.md#b01) · [B03](data-and-security.md#b03) · [B08](data-and-security.md#b08) |

<a id="f13"></a>

## F13 · Create, relay, deliver and settle courier work

Engine commits the job. Courier Sweep DO scans Engine through B13 and publishes B15 wakeups. Queue → Courier → Engine and provider. Local scan, lease and scheduled opaque Queue wakeup exist. Sender, fenced settlement, DLQ policy and provider ambiguity handling below are proposed. [S7](step-data.md#source-s7) · [S9](step-data.md#source-s9) · [C2](step-data.md#source-c2)

[Original diagram](flows/f13-courier.mmd) · [Governing step ledger](step-data.md#f13) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F13 Create, relay, deliver and settle courier work
    F13A["F13.A Commit job and flow obligation<br/>Job1 Op1 JR1"]
    F13B["F13.B Publish opaque wakeup from durable scan<br/>Job1 Event1"]
    F13C["F13.C Consume and atomically lease<br/>Job1 Lease1"]
    F13D["F13.D Recheck lease and submit to sender<br/>Job1 Lease1 Dispatch1"]
    F13E["F13.E Classify outcome and settle with lease<br/>Dispatch1 Op1 JR1"]
    F13F["F13.F Acknowledge, retry or dead-letter<br/>Event1 Job1 Op1"]
    F13X["F13.X Stop stale attempt<br/>Lease1 Dispatch1"]
    F13A-->F13B-->F13C
    F13C-- lease acquired -->F13D-->F13E-->F13F
    F13C-- terminal or busy -->F13F
    F13D-- fence or lease stale -->F13X-->F13F
    F13E-- stale settlement -->F13X
    F13F-- deferred or lost wakeup -->F13B
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F13.A | Job1 Op1 JR1 | Engine → primary / Journal, B11 and conditional B26 B25 B28 | W courier row and repair obligation; qualify stock consistency before treating multiple writes as atomic | Primary owns eligibility; independent proof if enabled | [Step ledger](step-data.md#f13) · [B11](data-and-security.md#b11) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F13.B | Job1 Event1 | Cron → Sweep DO → Engine and Queue, B14 B13 B15 | R eligible opaque IDs; publish wakeups in trusted lane; W cursor only after Queue acceptance | Engine owns work; Sweep DO cursor, Queue retention | [Step ledger](step-data.md#f13) · [B13](data-and-security.md#b13) · [B14](data-and-security.md#b14) · [B15](data-and-security.md#b15) |
| F13.C | Job1 Lease1 | Queue → Courier → Engine, B15 B13 B11 | W conditional lease/epoch, check expiry and suspension. Respect busy and terminal outcomes | Primary owns lease/eligibility | [Step ledger](step-data.md#f13) · [B11](data-and-security.md#b11) · [B13](data-and-security.md#b13) · [B15](data-and-security.md#b15) |
| F13.D | Job1 Lease1 Dispatch1 | Courier → Engine then provider, B13 B11 B17 | R payload only under lease; W dispatch marker before egress. Only fresh grant can send; existing attempt is query/park | Primary owns marker; provider owns delivery acceptance | [Step ledger](step-data.md#f13) · [B11](data-and-security.md#b11) · [B13](data-and-security.md#b13) · [B17](data-and-security.md#b17) |
| F13.E | Dispatch1 Op1 JR1 | Provider → Courier → Engine and Journal, B17 B13 B11 and conditional B25 B26 B28 | W accepted/terminal/parked with current dispatch and lease; query uncertain response or park; bound explicit transient retries | Primary disposition, provider acceptance, optional journal receipt | [Step ledger](step-data.md#f13) · [B11](data-and-security.md#b11) · [B13](data-and-security.md#b13) · [B17](data-and-security.md#b17) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F13.F | Event1 Job1 Op1 | Courier → Queue/DLQ, Control → Engine, B15 B16 B12 | Ack after durable outcome/no-op; retry or DLQ otherwise. Eligible redrive flows through next sole-producer sweep | Queue owns broker disposition; Engine owns job and redrive eligibility | [Step ledger](step-data.md#f13) · [B12](data-and-security.md#b12) · [B15](data-and-security.md#b15) · [B16](data-and-security.md#b16) |
| F13.X | Lease1 Dispatch1 | Courier / Engine, B13 B11 | Reject stale settlement. Read provider status within usable horizon or park; no blind resend | Primary newer lease and provider acceptance | [Step ledger](step-data.md#f13) · [B11](data-and-security.md#b11) · [B13](data-and-security.md#b13) |

<a id="f14"></a>

## F14 · Database outage, restore and verified reopen

Control → Authority Recovery Workflow → Engine + Browser & Session. Failure closure and isolated qualification pieces exist. Verified zero-loss recovery/reopen remains a production gate. [S3](step-data.md#source-s3) · [S8](step-data.md#source-s8) · [S10](step-data.md#source-s10) · [C3](step-data.md#source-c3)

[Original diagram](flows/f14-authority-recovery.mmd) · [Governing step ledger](step-data.md#f14) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F14 Database outage, restore and verified reopen
    F14A["F14.A Detect loss or receive authorized recovery request<br/>S1 Op1"]
    F14B["F14.B Close traffic and freeze old writers<br/>S1 Op1 Close1 CP1"]
    F14C["F14.C Restore or promote one primary<br/>CP1 JR1 Op1"]
    F14D["F14.D Verify recovered security state<br/>ID1 SS1 Job1 JR1 CP1"]
    F14E["F14.E Publish and reopen after review<br/>S1 Op1 Res1"]
    F14X["F14.X Keep affected lane fenced<br/>Op1 CP1"]
    F14A-->F14B-->F14C-->F14D
    F14D-- verified and approved -->F14E
    F14C-- uncertain -->F14X
    F14D-- incomplete -->F14X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F14.A | S1 Op1 | Monitor/operator → Control, B18 B19 | Identify approved lane, actual outage and operation, no automatic replacement | Control operation/authority state | [Step ledger](step-data.md#f14) · [B18](data-and-security.md#b18) · [B19](data-and-security.md#b19) |
| F14.B | S1 Op1 Close1 CP1 | Control → Registry, Session lifecycle, Engine, Journal, B19 B07 B12 B26 B28 | W independent hold, close applicable admissions, fence or reconcile old writer/in-flight commands before seal | Control registry and independent hold; verify old owner externally | [Step ledger](step-data.md#f14) · [B07](data-and-security.md#b07) · [B12](data-and-security.md#b12) · [B19](data-and-security.md#b19) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F14.C | CP1 JR1 Op1 | Control → Workflow B20 → recovery provider B22 / Engine B12; Engine alone reads B27 B28, writes B11 | Restore backup/WAL under hold. Replay selected encrypted pages idempotently; Workflow gets receipt only | Provider backup provenance, Journal DO seal, restored primary receipts | [Step ledger](step-data.md#f14) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B20](data-and-security.md#b20) · [B22](data-and-security.md#b22) · [B27](data-and-security.md#b27) · [B28](data-and-security.md#b28) |
| F14.D | ID1 SS1 Job1 JR1 CP1 | Engine / Control / Browser & Session, B12 B11 B27 B07 and F13 F05 | R match through seal, identity, credential, deny records and job outcomes; rotate unsafe epoch, reconcile exact targets | Independent checkpoint/receipts and owner readback, not Workflow history | [Step ledger](step-data.md#f14) · [B07](data-and-security.md#b07) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B27](data-and-security.md#b27) |
| F14.E | S1 Op1 Res1 | Independent approval → Control → serving components, B18 B19 B02 B07 | W publish one verified primary/generation and reopen. Check deny/allow, neighbor and current jobs | Control route and each owner proof | [Step ledger](step-data.md#f14) · [B02](data-and-security.md#b02) · [B07](data-and-security.md#b07) · [B18](data-and-security.md#b18) · [B19](data-and-security.md#b19) |
| F14.X | Op1 CP1 | Control / Workflow / Engine, B20 B12 B19 B26 | Keep scope held for stale backup, missing key/record or unknown writer; resume only safe steps by original ID | Independent hold and operation receipt | [Step ledger](step-data.md#f14) · [B12](data-and-security.md#b12) · [B19](data-and-security.md#b19) · [B20](data-and-security.md#b20) · [B26](data-and-security.md#b26) |

<a id="f15"></a>

## F15 · Cohort import, authority flip and reversal

Control → Cohort Cutover Workflow → Engine + Browser & Session. Proposed production rehearsal and reviewed handoff. [S8](step-data.md#source-s8) · [S10](step-data.md#source-s10) · [C3](step-data.md#source-c3)

[Original diagram](flows/f15-cohort-cutover.mmd) · [Governing step ledger](step-data.md#f15) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F15 Cohort import, authority flip and reversal
    F15A["F15.A Select and validate the cohort<br/>S1 Move1 Op1"]
    F15B["F15.B Stage idempotent import<br/>Move1 ID1 Op1 JR1"]
    F15C["F15.C Freeze source and compare final delta<br/>Move1 CP1 Op1"]
    F15D["F15.D Move route and invalidate old session era<br/>S1 SS1 Close1 Move1"]
    F15E["F15.E Verify and either finish or reverse safely<br/>Move1 Op1 SS1"]
    F15X["F15.X Leave cohort fenced<br/>Move1 Op1"]
    F15A-->F15B-->F15C
    F15B-- conflict -->F15X
    F15C-- verified -->F15D-->F15E
    F15C-- incomplete -->F15X
    F15E-- reconciliation incomplete -->F15X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F15.A | S1 Move1 Op1 | Operator → Control → Workflow, B18 B19 B20 | R approved cohort and source/target pins; authorize mapping, hash compatibility or re-enrollment | Control cohort manifest and independent decision | [Step ledger](step-data.md#f15) · [B18](data-and-security.md#b18) · [B19](data-and-security.md#b19) · [B20](data-and-security.md#b20) |
| F15.B | Move1 ID1 Op1 JR1 | Workflow → Engine and primary / Journal, B12 B11 and conditional B26 B25 B28 | W idempotent import, quarantine conflicts and preserve owned addresses. Workflow holds reference/receipt only | Target primary receipts and independent evidence if enabled | [Step ledger](step-data.md#f15) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B25](data-and-security.md#b25) · [B26](data-and-security.md#b26) · [B28](data-and-security.md#b28) |
| F15.C | Move1 CP1 Op1 | Control / Workflow → source and target Engines, B19 B20 B12 B11 B26 | Close old admission, drain and compare final delta with acknowledged outcomes | Source/target receipts and verified writer fence | [Step ledger](step-data.md#f15) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B19](data-and-security.md#b19) · [B20](data-and-security.md#b20) · [B26](data-and-security.md#b26) |
| F15.D | S1 SS1 Close1 Move1 | Control → registry and session lifecycle B19 B02 B07; dependent Courier/Workflow and Hydra recheck | W publish validated target and fresh session era; stale lease/generation cannot act | Control active binding; Session DO denial and primary state | [Step ledger](step-data.md#f15) · [B02](data-and-security.md#b02) · [B07](data-and-security.md#b07) · [B19](data-and-security.md#b19) |
| F15.E | Move1 Op1 SS1 | Control / Engines / independent reviewer, B18 B12 B11 B19 B07 | R verify one writer, allow/deny and neighbor. Reversal holds target and reconciles post-switch writes before new epoch | Independently checked authorities and receipts | [Step ledger](step-data.md#f15) · [B07](data-and-security.md#b07) · [B11](data-and-security.md#b11) · [B12](data-and-security.md#b12) · [B18](data-and-security.md#b18) · [B19](data-and-security.md#b19) |
| F15.X | Move1 Op1 | Control and Workflow, B19 B20 B12 | Keep fenced on incomplete delta/conflict; resume original operation via receipts | Control hold, source/target operation ledgers | [Step ledger](step-data.md#f15) · [B12](data-and-security.md#b12) · [B19](data-and-security.md#b19) · [B20](data-and-security.md#b20) |

<a id="f16"></a>

## F16 · Native password compare and generation

Engine → Verifier Worker → Verifier Container DO. Deployed privately with the pinned verifier in Stage A. Future scaling and concurrency are qualification work. [S3](step-data.md#source-s3)

[Original diagram](flows/f16-password-verifier.mmd) · [Governing step ledger](step-data.md#f16) · [Shared contracts](../../../src/kratos/service-contracts.md#binding-and-caller-contracts)

```mermaid
flowchart TD
    %% F16 Native password compare and generation
    F16A["F16.A Receive compare or generate request<br/>PW1"]
    F16B["F16.B Run native approved Argon2 policy<br/>PW1"]
    F16C["F16.C Return result to Engine<br/>PW1 Res1"]
    F16X["F16.X Return unavailable on capacity or transport failure<br/>Res1"]
    F16A-->F16B
    F16B-- complete -->F16C
    F16B-- unavailable -->F16X
```

| Step | Objects | Producer → consumer and transport | Operation and read/write | Durable store and authority | Sources |
| --- | --- | --- | --- | --- | --- |
| F16.A | PW1 | Engine → Password Verifier, B09 | Check bounded compare/generate input; compare carries selected encoded hash; omit identity/scope PII from payload | Memory; Engine selects credential and authorizes call | [Step ledger](step-data.md#f16) · [B09](data-and-security.md#b09) |
| F16.B | PW1 | Verifier → Container DO/native runtime, B10 | Compare using encoded Argon2 params or generate with approved policy; bound concurrency | Native computation and platform capacity; no DO storage for passwords | [Step ledger](step-data.md#f16) · [B10](data-and-security.md#b10) |
| F16.C | PW1 Res1 | Verifier → Engine, B09 | Return match/mismatch or encoded hash. Engine alone persists approved generated result under B11 | Engine primary credential for persisted hash | [Step ledger](step-data.md#f16) · [B09](data-and-security.md#b09) |
| F16.X | Res1 | Verifier → Engine, B10 B09 | Typed overload/transport/unavailable; fail closed with bound retry policy, no weak fallback | No verifier write; Engine owns client projection | [Step ledger](step-data.md#f16) · [B09](data-and-security.md#b09) · [B10](data-and-security.md#b10) |
