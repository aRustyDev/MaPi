# H19 emergency signer retirement evidence matrix

**Blank W-003 score sheet.** All cases are **Planned**. Copy this sheet into the dated drill report after the [entry gates](index.md#entry-and-approvals) clear. Use A for the incident issuer and B for its independent neighbor. Identify the affected purpose on every case. The worked case targets A's access signer. [W-003](../../../../.agents/plans/hydra/docs/github-issues.md#w-003) · [RC1 key policy](../../adrs/hydra/0001-signed-token-format-and-keys.md#decision-outcome)

## Admission and approved budgets

| Case | Accountable owner | Required evidence | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h19-entry"></a>H19-ENTRY | Release reviewer | Accepted H18 MVP decision, H17/H18 deployment join, signed manifest, H19 preflight and disposition of any composition change. Identify the signer, writer, inventory authority and independently enforceable hold actually exercised. | Planned / — |
| <a id="gate-h19-scope"></a>H19-SCOPE | Stage and incident operators | Named window, two disposable projects, exact purpose/key/version, private command and incident references, authorized validation scope and separate reopening authority. Document H20 isolation if concurrent. | Planned / — |
| <a id="gate-h19-policy"></a>H19-POLICY | Key operators, trust custodian, JS/Go owners and release reviewer | Dated cohort policy, publisher/root reference, cache and expiry rules, time origin, measured clock error/cadence and approved drill bounds below. Leave the offline acceptance ceiling pending until the project decision after measurement. Indicate residual-window or faster-floor policy per RP. | Planned / — |
| <a id="gate-h19-baseline"></a>H19-BASELINE | Issuer and both RP owners | Old A tokens valid on live and enrolled verifier paths, A sibling valid for its own purpose, B issuance/refresh/UserInfo healthy. Record clocks, versions, inventory revision/validity, trust and public key fingerprints, fixture scope and adapter pins. | Planned / — |

| Enrolled RP | Time origin and online budget | Maximum offline exposure and clock/cache assumptions | Publisher / floor policy | Owner attestation / approval |
| --- | --- | --- | --- | --- |
| JavaScript | Pending | Pending | Pending | — |
| Go | Pending | Pending | Pending | — |

For each observation record run/case/attempt, issuer and purpose, serving pair, RP revision/process state, UTC and monotonic time, verifier clock offset, old or replacement token alias and remaining validity, inventory revision and exclusive expiry, JWKS source/fetch time, publisher/floor status, decision and reason, protected receipt and reviewer. Retain original failures and reruns. Share aliases, digests and relative timings. Keep tokens, claims, private keys, cookies, client secrets and raw provider payloads out of the report.

## Online cutoff and replacement

| Case | Owner | Action and expected result | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h19-hold"></a>H19-HOLD | Control and Issuer | Join authorized incident intent, expected purpose/version, durable hold and retirement readback. Capture declaration, hold and T0 separately. Only the selected issuer/purpose changes. If the reply is lost, reconcile the original operation and demonstrate one applied effect. | Planned / — |
| <a id="gate-h19-release"></a>H19-RELEASE | Issuer and independent reviewer | Observe an admitted/in-flight attempt and new code/refresh requests across hold. Join signing, final release decision and delivery to the original attempts. The held scope releases no new credential signed by the retired key. Account for all pending attempts. | Planned / — |
| <a id="gate-h19-live"></a>H19-LIVE | Issuer and Edge owners | A's independently live, unexpired pre-hold access succeeds before retirement. After T0, a healthy UserInfo decision gives empty 401 with Bearer invalid_token and no-store. Confirm current grant/session and the signer exclusion. Distinguish an unavailable-authority 503 or expiry from retirement. | Planned / — |
| <a id="gate-h19-online-js"></a>H19-ONLINE-JS | JS owner | With actual warm and uncached connected configurations, observe old-token verdict, JWKS fetch and inventory revision used. Show sustained refusal within the declared JS budget and replacement acceptance on current trust. | Planned / — |
| <a id="gate-h19-online-go"></a>H19-ONLINE-GO | Go owner | Same probes through the native Go verifier. Supply its own fetch observations, last accept/first sustained deny interval, budget comparison and replacement result. | Planned / — |
| <a id="gate-h19-publish"></a>H19-PUBLISH | Issuer and trust custodian | Independent fresh no-store JWKS and higher authenticated inventory exclude A's retired key, include the unique replacement for the correct purpose and preserve eligible sibling keys. Check old inventory with fresh JWKS and new inventory with prior public material. A key missing from either required source fails verification. Validate issuer, purpose, kid, thumbprint, revision and expiry. | Planned / — |
| <a id="gate-h19-replacement"></a>H19-REPLACEMENT | Issuer and both RPs | In the approved validation scope, verify native code and refresh artifacts use the replacement for A's affected purpose. Both RPs validate the signed pair and live access. Held requests outside the validation scope stay held until separately released. | Planned / — |
| <a id="gate-h19-sibling"></a>H19-SIBLING | A's key custodian and RP owners | Verify A's untouched purpose, key fingerprint and signer version before, during and after retirement. For an access-key incident, independently verify a still-valid ID token. A flow requiring both purposes can pause while affected minting is held. After replacement its ID artifact still uses the eligible sibling signer. | Planned / — |
| <a id="gate-h19-neighbor"></a>H19-NEIGHBOR | B's operator and RP owners | At baseline, during A's hold/publisher fault and after replacement, B can issue, refresh, validate its tokens and serve its UserInfo. Confirm B's admission, signer and trust continuity and continued denial of A's credentials. Record distinct control receipts. | Planned / — |

## Offline verifier cells

Use an isolated verifier without a live Issuer eligibility call. Record whether the client actually read a file, used in-process state, fetched JWKS or contacted the inventory publisher. Keep connected and offline observations in separate ledger lines. Repeat the following variants for **each** cell with reference time and a verifier clock 30 seconds slow. Source the current revision floor independently where the cohort requires it. [Offline procedure](index.md#measure-offline-exposure)

| Case | RP and initial state | Required observation set | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h19-offline-js-warm"></a>H19-OFFLINE-JS-WARM | JS owner, same process that accepted the old token | Retained valid revision, publisher loss, expiry boundaries, replacement delivery and floor policy. Record final old acceptance and first sustained refusal without resetting process state. | Planned / — |
| <a id="gate-h19-offline-js-cold"></a>H19-OFFLINE-JS-COLD | JS owner, new process with enrolled trust | Test empty cache and restart with still-valid old provisioned material. Exercise publisher loss, expiry, replacement delivery and floor policy. Identify the trusted revision supplied on each start. | Planned / — |
| <a id="gate-h19-offline-go-warm"></a>H19-OFFLINE-GO-WARM | Go owner, same native process that accepted the old token | Retained valid revision, publisher loss, expiry boundaries, replacement delivery and floor policy. Record the Go verifier's own decisions and observed refresh count. | Planned / — |
| <a id="gate-h19-offline-go-cold"></a>H19-OFFLINE-GO-COLD | Go owner, fresh native process with enrolled trust | Test empty cache and restart with still-valid old provisioned material. Exercise publisher loss, expiry, replacement delivery and floor policy. Show which trusted inputs survive restart. | Planned / — |

| Variant to record per cell | Expected result |
| --- | --- |
| Still-valid old inventory, then publisher unavailable | Under a residual-window policy, measure actual old-token acceptance while all required local evidence is valid. Empty cold start or failed required lookup cannot establish trust. An unresolved kid after one bounded refresh is denied. Under a faster-floor policy, a current independently authenticated status is also required. |
| Inventory and token expiry | Probe just before and at each exclusive boundary. Deny on verifier time ≥ inventory expiry or token expiry. Record which bound actually ended acceptance and any earlier refusal. Verify each boundary with an independently valid control if the other bound masks it. |
| Higher authenticated revision | Replacement validates with its own purpose/issuer. Old signer is denied once the new trust is installed. Conflicting bytes at one revision or rollback below a trusted revision cannot establish eligibility. |
| <a id="gate-h19-floor"></a>H19-FLOOR · conditional | If a faster cutoff is selected, both RPs hold on stale or unavailable minimum-revision status. After restarting with a valid but below-floor inventory they still hold. Restore current authenticated status and sufficiently new inventory, then show only eligible material verifies. Otherwise cite the approved residual-window decision as the reason this variant is inapplicable. **Planned.** |

### Timing ledger

Fill one line per independent online path and offline cell, clock, policy variant and attempt. Use protected monotonic observations relative to T0 and keep the approver's actual budget origin. Record a baseline acceptance, last acceptance, first denial and subsequent confirming probes. If no post-T0 acceptance was seen, record the observation interval. Report the sampling gap and the upper bound it supports.

| Path / variant / clock | Origin and cutoff commit | Last accept / first sustained deny | Uncertainty / maximum exposure allowed by trust, clock and token | Approved bound / measured verdict / receipt |
| --- | --- | --- | --- | --- |
| _Live, JS/Go online, or warm/cold offline cell_ | _UTC, owner commit and offset_ | _elapsed ms and reason_ | _probe interval, clock uncertainty and limiting condition_ | _per-RP budget, actual verdict and evidence_ |

Compare the measured interval and worst permitted residual to the declared budget. RC1 permits up to 60 seconds of inventory validity and 300 seconds of token life. A clock 30 seconds slow can extend token acceptance to 330 seconds **from mint**. For retained trust, convert token expiry, inventory expiry and any earlier cache/status deadline to the reference clock. The earliest required deadline limits acceptance. Subtract T0 to obtain the remaining exposure at retirement, bounded below by zero. Record earlier refusal on receipt of a higher revision separately. A last acceptance alone is a lower bound. If the interval and uncertainty straddle the approved cutoff, report Inconclusive and repeat with adequate resolution.

## Closeout and H21

| Case | Owner | Acceptance and handoff | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h19-alert"></a>H19-ALERT | Operations and on-call | Correlate the incident and scoped hold with detection, dispatch, operator receipt/acknowledgment, first diagnostic action and final disposition. Retain redacted versioned evidence and record any delivery gaps. | Planned / — |
| <a id="gate-h19-cleanup"></a>H19-CLEANUP | Issuer, Stage, RP and trust custodians | Reconcile pending operations, synthetic grants/sessions and control fixtures. Verify retired signer exclusion, withdrawal of drill-only roots/privileges, restoration of clocks/publisher and final healthy controls. Document retained custody, hold state and remaining cleanup owners. | Planned / — |
| <a id="gate-h19-decision"></a>H19-DECISION | Both RP owners, key operators, trust custodian and release reviewer | Attest measured online and offline exposure for each RP, proof of replacement and unaffected scope. Obtain the project decision-maker’s dated maximum acceptable offline exposure and reopening criteria. The release reviewer records pass or hold, residual risk, approved criterion and separate decision for any scoped resumption. On failure give the owner, next evidence and affected rerun. | Planned / — |
| <a id="gate-h19-h21"></a>H19-H21 | H19 reviewer → H21 release reviewer | Deliver the W-003 decision with manifest, serving pair, writer, issuer/purpose and trust generation, timelines, approved budgets, all cell and cleanup receipts. H21 verifies applicability to its actual authorities, adds H20 and single-writer evidence, and records remaining approvals. [H21 handoff](index.md#h21-handoff) | Planned / — |
