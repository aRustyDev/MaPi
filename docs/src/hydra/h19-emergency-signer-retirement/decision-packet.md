# H19 decision packet · Offline exposure after emergency signer retirement

**ADR 0014 · Proposed. Decision due after H19 measurements.** How long may an enrolled relying party (RP) continue accepting tokens signed by the retired key, and what must be true before anyone can authorize reopening the affected issuer and signing purpose? The project decision-maker owns those two choices. The release reviewer scores the candidate against them. [ADR 0014](../../../../.agents/plans/hydra/adrs/0014-emergency-signer-retirement.md) · [W-003 score sheet](evidence-matrix.md)

**Recommended decision.** Permit a bounded residual window for a cohort only if its worst supported offline configuration fits an exposure ceiling the project can tolerate. If the required ceiling is shorter, qualify an independently authenticated minimum inventory revision for that cohort. That choice can interrupt verification during a status outage. Keep the scope held if neither policy meets the ceiling. The RC1 lifetime limits are inputs to the measurement. The acceptable duration is still open.

## Evidence to put before the decision-maker

| Submitted by | Evidence to attach | What the reviewer checks |
| --- | --- | --- |
| Release reviewer, Stage and incident operators | Accepted H18 decision joined to H17, exact serving pair and writer, two synthetic projects A and B, targeted purpose and signer version, drill window, allowed replacement validation and independent hold authority. | Every observation belongs to the admitted candidate and enrolled RP configuration. Account for changed dependencies. Identify any concurrent H20 fixtures and verify isolation. [Entry and approvals](index.md#entry-and-approvals) |
| Issuer, key operators and trust custodian | One timeline for declaration, hold commit, retirement commit (**T0**), last old-key release decision, first sustained online refusal, last inventory permitting the old key and replacement publication. Identify the authenticated publisher and its independent root. | No old-key release decision after hold, including in-flight work. A still-live old bearer gets an empty 401 with the `invalid_token` challenge and no-store on healthy UserInfo after T0. A 503 or passive expiry leaves this result unproved. Fresh JWKS and the higher authenticated inventory agree. [Online and replacement cases](evidence-matrix.md#online-cutoff-and-replacement) |
| JavaScript and Go RP owners, each signing their own results | Connected cutoff and replacement receipts, plus **warm and cold offline** results for each RP. Run at reference time and 30 seconds slow. Include empty cold start, restart with permitted retained material, publisher loss, token and inventory expiry, then a higher revision. Record which inputs were actually read. | Require a valid pre-hold control and the freshest old material permitted by enrollment. Capture last acceptance, first sustained refusal, cadence, clock error and reason for denial. For a faster-cutoff cohort, also show stale or unavailable floor status holds verification and restart cannot restore a below-floor revision. [Offline verifier cells](evidence-matrix.md#offline-verifier-cells) |
| Issuer, RP owners and incident reviewer | Under limited validation, native code and refresh use the replacement, both RPs accept it and reject the old key with fresh trust. Include A’s unaffected signing purpose and B’s independent issuance, refresh and UserInfo before, during and after the incident. | Confirm the old signer stays excluded, pending releases have dispositions and controls remain healthy. Attach incident, alert and cleanup receipts and identify any residual hold. [Closeout cases](evidence-matrix.md#closeout-and-h21) |

## How to score exposure

1. Report elapsed time from T0. If a budget starts at declaration or hold, include the earlier interval and score from that origin. Score Issuer and both connected RP cutoffs separately against their online budgets.
2. For each offline cell, convert the old token expiry, last eligible inventory expiry and any enforced cache or status deadline to reference time. The earliest required deadline bounds acceptance. Subtract T0, with a minimum of zero, and include clock uncertainty. Use the freshest eligible combination. An early refresh can shorten a trial while leaving a longer window possible during publisher loss. [Timing ledger](evidence-matrix.md#timing-ledger)
3. For each RP, present the widest observed cutoff interval and the greatest exposure its enrolled policy permits across all applicable cells. Compare **both** with the proposed ceiling. Last observed acceptance alone gives a lower bound. If timing uncertainty straddles the ceiling, record *Inconclusive* and repeat the affected cell. If the policy permits a longer window, hold or qualify a tighter policy. Missing cells or attestations leave the cohort unqualified.

## Project decision record

Complete after both RP owners attest. Enter seconds and an explicit time origin even when both cohorts share a ceiling. Use protected receipt references for the underlying observations.

| Enrolled cohort and configuration | Worst observed interval / worst permitted exposure | Policy selected and maximum acceptable offline exposure | RP owner / evidence reference |
| --- | --- | --- | --- |
| JavaScript · [configuration] | [last accept, first sustained deny] s / [maximum] s | [policy] · [ceiling] s from [origin] | [owner and receipt] |
| Go · [configuration] | [last accept, first sustained deny] s / [maximum] s | [policy] · [ceiling] s from [origin] | [owner and receipt] |

**Approve the reopening criteria for this scope.** Specify issuer alias, signing purpose, replacement version, enrolled cohorts and required inventory revision or floor. The recommended criteria are confirmed old-key exclusion from mint and live use, reconciled in-flight releases, sustained online refusal, both RP attestations within the selected ceilings, successful replacement validation and healthy sibling and neighbor. Record whether reopening must wait for the residual window to elapse or may proceed within the approved window, and what evidence establishes that point. A failed, missing or ambiguous required check keeps the affected scope held.

**Project sign-off.** Choose *approve the recorded ceilings and criteria*, *return for narrower scope or further evidence*, or *hold*. Record [scope and residual risk], [reopening criteria and timing], [evidence references], [decision-maker] and [date].

**Handoff.** The release reviewer records a separate W-003 pass or hold on the exact candidate. Any actual resumption needs its own scoped authorization. H21 consumes the signed policy, measurements and disposition alongside the H20 recovery evidence. Store the redacted execution report under `docs/reports/hydra/` and link it from [phase memory](../../../../.agents/plans/hydra/phase/0700-production-handoff/MEMORY.md).
