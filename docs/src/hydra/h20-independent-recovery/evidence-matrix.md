# H20 independent recovery evidence matrix

**Blank qualification record.** All cases are **Planned**. Copy the sheet into the execution report for the authorized target. Record each branch against its actual candidate, issuer, recovery epoch, authority and bookmark. A successful held-denial branch proves containment. The covered positive branch also needs controlled availability, preserved revocation and a working neighbor. [Runbook](index.md) · [#170 acceptance criteria](https://github.com/aRustyDev/MaPi/issues/170)

For every row capture the named operator, independent reviewer, run and attempt, window, input/expected result, actual owner state and public outcome, verdict, UTC timestamps and opaque receipt/digest. Keep exact bookmarks, client/session identifiers, credentials, replay payloads, keys and provider exports in protected custody. Verdicts for execution are Passed, Failed, Blocked or Inconclusive. Record remediation and original evidence when repeating a case.

## Admission, coverage and fixtures

| ID | Owner | Required evidence | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h20-h18"></a>H20-H18 | Release reviewer | Accepted H18 MVP decision joined to H17 on the signed pair. Match actual H20 composition, backup lineage, writer and deployed authorities, including dispositions of any changed dependency. | Planned / — |
| <a id="gate-h20-domain"></a>H20-DOMAIN | Recovery owner and independent custodian | Declared primary-loss and rollback boundary, independent account/operators, custody, authenticated live access, audit and independently retained hold. Confirm authority survives the test loss. Identify synthetic #168 receipts and live #165/#167 dependencies for #170. | Planned / — |
| <a id="gate-h20-policy"></a>H20-POLICY | Recovery owner, application release owner, independent custodian and project decision-maker | Record project approval of the covered failure domain, named independent custodian, oldest supported restore point and acceptable data loss and recovery time per acknowledgment class. Attach custody and retention attestations and identify distinct restore and reopen authorities. Keep the stronger acknowledgment pending while any term is open. | Planned / — |
| <a id="gate-h20-fixtures"></a>H20-FIXTURES | Issuer, Session and RP owners | Protected fixture inventory covers pre-activation close, post-backup live grant, managed logout, A same-subject sibling on an independent session, B control, client change, cached token/downstream session and ambiguous in-flight attempt. Verify initial health and B isolation. | Planned / — |
| <a id="gate-h20-floor"></a>H20-FLOOR | Custodian and state owners | Under hold reconcile earlier local closes and pending work. Attest first covered checkpoint, lineage, per-owner sequence starts, key versions and usable horizon. Retain covered pre-revoke and older out-of-coverage bookmark references. Record journal activation time and generation. | Planned / — |

## Covered restore and closure replay

| ID | Owner | Expected result and case-specific witness | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h20-preclose"></a>H20-PRECLOSE | Issuer | Close one grant before journal activation. Baseline independently accounts for its denial or resolved drain. Covered restoration preserves that denial. Record original acknowledgment as local. | Planned / — |
| <a id="gate-h20-postclose"></a>H20-POSTCLOSE | Issuer and custodian | Verify the second grant was usable at backup. Later local close, durable B18 sequence and receipt precede strong acknowledgment to the authenticated client. Join all three witnesses and pre-loss online denial. | Planned / — |
| <a id="gate-h20-revoke-1"></a>H20-REVOKE-1 | Issuer, client and journal owner | Lose reply after append, remove active rows, repeat authenticated revoke through the original tombstone. Strong success follows confirmed original receipt. Show one close effect and sequence, persisted local denial, conflict held and healthy neighbor. | Planned / — |
| <a id="gate-h20-logout"></a>H20-LOGOUT | Session, Issuer and RP owners | Join managed close, independent receipt, applicable Nextgen deletion/completion and delivered acknowledgment. Recover from the older snapshot and show the original session/grants and covered downstream session cannot resume. | Planned / — |
| <a id="gate-h20-hold"></a>H20-HOLD | Control, Session and Issuer | Before restoration show external hold, old writer drain, both local fences and closed B20 admission. New or buffered mint, client and replay work cannot introduce unaccounted effects. Prove primary state is unavailable to the recovery path. | Planned / — |
| <a id="gate-h20-restore-1"></a>H20-RESTORE-1 | Restore operator and custodian | Bind B17 restore decision to exact target, hold generation, operation and attested pre-revoke bookmark. Verify completed restore into the isolated target. Include a covered earlier-epoch snapshot in a successful restore and verify the current hold survives its older epoch. Both owners stay held while rewound state is present. | Planned / — |
| <a id="gate-h20-replay"></a>H20-REPLAY | Session and Issuer owners | B21 pages are scoped to the authorized owner and ordered through that owner's sealed high-water mark. Capture start/end sequences and terminal receipts per owner. Effects and applied cursor commit together. Session receives only applicable session closures. | Planned / — |
| <a id="gate-h20-inventory"></a>H20-INVENTORY | Provisioning and credential custodians | Compare client metadata, revocations, credential versions, replay state and independent audit with the restored store. A retired client stays denied. Missing/hash-only credentials follow authorized retirement/reissue with readback. Unsettled issuance and client writes remain fenced or reach one proven disposition under the original ID. | Planned / — |
| <a id="gate-h20-reopen"></a>H20-REOPEN | Independent approver, Control and state owners | Both owners report verified local barriers, replay completeness and readiness. A distinct scoped B17 reopen decision precedes publishing active B20 generation last. Verify old writer exclusion and authoritative status after any lost reply. | Planned / — |
| <a id="gate-h20-target"></a>H20-TARGET | Issuer, Session and RP owners | After controlled availability, a covered revoked access token fails GET UserInfo with 401 invalid_token and the revoked grant cannot refresh (400 invalid_grant) under the [RC1 wire contract](../h16-wire-and-claims.md#wire-matrix). Correlate denial with reapplied closure, including pre-activation and journaled cases. Confirm held/unavailable evidence and passive expiry are scored separately. | Planned / — |
| <a id="gate-h20-neighbors"></a>H20-NEIGHBORS | A and B operators | B remains independently usable before, during and after A's hold, restore, fault and reopen. Probe B issuance/refresh and UserInfo, compare its writer/epoch and reject foreign credentials. After A reopens, its unaffected same-subject sibling succeeds while the target stays denied. | Planned / — |
| <a id="gate-h20-rps"></a>H20-RPS | Enrolled RP owners | Record per-RP results for online cached access and downstream session invalidation, held in-flight effects and restored admission. Separately measure last offline acceptance and denial at expiry for a pre-revoke JWT under the verifier's actual trust/clock. Name any uncovered downstream path. | Planned / — |

### Custody and acknowledgment ledger

Use one entry per effect and owner audience. The custodian retains independent receipt and acknowledgment witnesses outside the rollback domain. Public rows carry redacted references and times. For a managed logout attach both owner readbacks. Retain ambiguous attempts as explicit entries.

| Run / class / target alias | Original operation, local commit / epoch | Independent checkpoint, stream / sequence, append receipt | Client acknowledgment / time | Restored bookmark, applied cursor / effect | Post-reopen verdict / reviewer |
| --- | --- | --- | --- | --- | --- |
| _alias and acknowledgment class_ | _protected references_ | _receipt or local-only class_ | _delivered / lost / pending_ | _verified / unresolved / held_ | _receipt or blocked reason_ |

## Held and interrupted branches

Keep these results with their own restore target, observation interval and control receipts. A safe hold requires denied protected operations, zero unauthorized release and an unaffected B. Uncovering the reason for the hold does not itself authorize reopening. [Restore and replay procedure](index.md#restore-and-replay-under-hold)

| ID | Variant | Expected observable result | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h20-age"></a>H20-AGE | Restore at the oldest supported bookmark, then request an older one | At the floor, complete authenticated history and usable keys permit verified replay. Older or unverifiable lineage remains held. Record both target decisions and measured restore ages. | Planned / — |
| <a id="gate-h20-gap"></a>H20-GAP | Withhold independent checkpoint, an acknowledged closure receipt or a required replay page | Missing, stale or incomplete history blocks completion at the affected owner. Capture expected and observed sequence, held admission, no later skip and neighbor success. | Planned / — |
| <a id="gate-h20-key"></a>H20-KEY | Withhold a required lookup, decryption or verification key version | Expose the missing dependency through safe status. Hold the scope even if the snapshot and journal are otherwise readable. After restoring the verified key, resume from the original operation/cursor. | Planned / — |
| <a id="gate-h20-interrupt"></a>H20-INTERRUPT | Interrupt Session and Issuer separately during replay, including loss of acknowledgment after an applied page | Restart sees the current external hold. Read durable cursor and effects, resume without a gap or duplicate effect, and reach the original seal. Preserve neighboring state. | Planned / — |
| <a id="gate-h20-auth"></a>H20-AUTH | Independent admission unavailable/stale, wrong scope or owner for replay, or restore proof submitted as reopen authority | Rejected or unavailable, no unauthorized records disclosed or mutations applied. Stale/local active markers cannot bypass current B20. Unknown Control continuity keeps affected admission held. | Planned / — |

## RPO and RTO by acknowledgment class

Before dispatch enter the owners' approved targets, units and loss domain in each applicable row. At loss, seal the independently evidenced required cutoff for each class. Compare it with the latest contiguous recovered point and report any acknowledged-but-missing, ambiguous or intentionally fenced effects. Record the source and time uncertainty for each endpoint. With incomplete evidence the measured RPO is unknown. The safety target of zero resurrected **covered** closures also requires the post-reopen target and healthy control results.

| Class and owner | Approved RPO / RTO | Independent cutoff → recovered point, missing effects / measured RPO | Unavailable → verified controlled availability / measured RTO | Verdict / receipt |
| --- | --- | --- | --- | --- |
| Released code/refresh and in-flight settlement · Issuer | Pending | — | — | Planned / — |
| Grant revoke · Issuer and journal custodian | Pending by local or journaled profile | — | — | Planned / — |
| Managed logout and downstream session closure · Session and RP owners | Pending by scope/profile | — | — | Planned / — |
| Operator/client writes, retirement and credential custody · Control and Issuer | Pending | — | — | Planned / — |
| Writer admission, independent hold and approval records · Control and custodian | Pending | — | — | Planned / — |

Attach a timeline with loss/unavailability, hold commit, verified restore, replay completion per owner, signed reopen, active-generation publication and first verified availability for the class. Include restart and approval wait. If a branch stays held, record elapsed duration and no recovery completion. Report snapshot age separately. [RPO and RTO procedure](index.md#measure-rpo-rto-and-offline-exposure)

## Closeout and H21

| ID | Owner | Acceptance and deliverable | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h20-cleanup"></a>H20-CLEANUP | State owners and independent custodian | Retire disposable targets, drill grants/sessions, temporary access and approvals. Verify old writer exclusion, neighbor health, unresolved holds, auditable disposal and retained checkpoint/journal/key readability through the approved horizon. Assign follow-up and expiry for quarantined state. | Planned / — |
| <a id="gate-h20-decision"></a>H20-DECISION | Recovery owner, application release owner and custodian | Sign the actual loss domain, acknowledgment classes, floor, covered/held branches, per-class observed versus approved RPO/RTO, online/offline limits, residual risks and scoped disposition. Missing independent authority or an unproved protected class holds that claim. | Planned / — |
| <a id="gate-h20-h21"></a>H20-H21 | H20 and H21 reviewers | Match release, custody domain, replay sources, writer and namespaces to the selected H21 cohort. Hand over the ledger and separate restore/reopen decisions, neighbor and cleanup evidence, and outstanding owners. Join with H19 and single-writer transfer/reversal receipts before the W-004 decision. [H21 handoff](index.md#h21-handoff) | Planned / — |
