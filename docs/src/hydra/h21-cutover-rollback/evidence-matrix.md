# H21 cutover and rollback evidence matrix

**Blank Stage qualification record.** Every case starts **Planned**. Copy it into the versioned W-004 report for the selected release pair. Record a verdict, named operator/reviewer, timestamped protected receipt and digest for each cell. Retain failed or inconclusive attempts alongside reruns. Mark conditional cases with the approved scope and rationale. Use aliases and counts in the published record. Keep credentials, raw tokens, provider identifiers and protected checkpoints in custody. [Runbook](index.md) · [W-004 acceptance](https://github.com/aRustyDev/MaPi/issues/193)

## Entry and fixtures

| ID | Accountable role | Required witness | Verdict / receipt |
| --- | --- | --- | --- |
| <a id="gate-h21-h19"></a>H21-H19 | Key, RP and release reviewers | Accepted W-003 disposition on the actual signer/publisher/cohort, authorized cutoff and reopening criteria, replacement eligibility, online refusal, measured warm/cold offline exposure and unaffected issuer. | Planned / — |
| <a id="gate-h21-h20"></a>H21-H20 | Recovery owner and independent custodian | Accepted loss domain and custody/acknowledgment class, covered bookmark, independent post-backup close and owner high-water marks. Join restored-service target denial and sibling success to measured RPO/RTO and separate restore/reopen decisions. | Planned / — |
| <a id="gate-h21-scope"></a>H21-SCOPE | Release operator and reviewer | Approved Stage window, exact scope and namespace blast radius, stable issuer origins, predecessor/candidate/return manifests, provider versions, binding pairs, SDKs, schemas, public verification keys, custody and writer grants. Disposition any change from W-001/W-002 or H19/H20. | Planned / — |
| <a id="gate-h21-drain-history"></a>H21-DRAIN-HISTORY | Session, Issuer and Control owners | For each namespace match provider creation, transfers and applied migration tags to all prior scripts, immutable versions, forwarding bindings, timers, retries, consumers and instances. Legacy paths have provider-backed exclusion and verified drain. Withhold one prior-writer or in-flight settlement receipt and observe clearance refused. Restore verified evidence and record the supported clearance action, named reviewer and readback. | Planned / — |
| <a id="gate-h21-fixture"></a>H21-FIXTURE | RP, Issuer, Jobs and Control owners | Witness existing session and open login page, old access/refresh, revoked target, live sibling, outside-scope issuer, pending attempt, outbox/Queue/DLQ reference and sleeping Workflow checkpoint. Record expected behavior per credential, owner and original operation. | Planned / — |
| <a id="gate-h21-composition"></a>H21-COMPOSITION | Hydra reviewer and application owner | Record Stage-only Edge routing, approved intermediate cohort or full five-role scope. For intermediate qualification, attach prior joint approval, named operators for deferred roles, restart/alarm rediscovery, bounded backlog and original-ID recovery. For full W-004 attach all five roles and their applicable gates. | Planned / — |

## Writer ledger

Use a line **per owner, namespace and transition point**. Record actual release/version, signed writer identity, owner/writer generation, hold generation, local barrier and last admitted sequence, settlement or explicitly fenced attempt references, provider ownership, current B20 admission and a confirming request. Session, Issuer and Control sign their own drain and readiness receipts. For ControlState transfer include the independent freeze and checkpoint. The release operator verifies prior-writer exclusion before clearing a barrier. [Writer admission](../stateful-release.md#writer-admission)

| Transition point | Expected authority for protected application writes | Observed writer, provider and owner readbacks / UTC |
| --- | --- | --- |
| Before forward freeze | Predecessor only | — |
| Forward drain complete → transfer → target prepared | None. In-flight work accounted for. Stage recovery/transfer actions use scoped authority. | — |
| After forward activation | Candidate only, current generation. Record the first successful write. | — |
| Reverse drain complete → return transfer → return owner prepared | None. Reconcile candidate-era commits and outstanding work. | — |
| After reverse activation | Compatible return release only, newly admitted generation. Record the surviving candidate-era write and first new decision. | — |

## Directional rehearsal

Fill both direction columns with independent receipts on the actual state. A successful forward case does not populate its reverse cell. For each stale-work probe record the attempted origin and generation, receiving role, checked authority, observed decision, and owner before/after counters for mutation and release. A network error alone cannot demonstrate exclusion. [RELEASE-1 and related fixtures](../service-contracts.md#compatibility-and-fixtures)

| Case | Acceptance criterion | Forward / receipt | Reverse / receipt |
| --- | --- | --- | --- |
| <a id="gate-h21-freeze"></a>H21-FREEZE | Engage external/Control hold and owner-local barriers, close affected admission and drain prior writers. Settle or fence buffered responses, alarms, retries, Queue/DLQ and sleeping instances by original ID. An incomplete drain leaves transfer and barrier clearance held. | Planned / — | Planned / — |
| <a id="gate-h21-transfer"></a>H21-TRANSFER | Stable namespace and object identity, correct class migration and per-step provider readback. Exactly one expected destination and no application writes in the held interval. Include ControlState's independent freeze when moved. | Planned / — | Planned / — |
| <a id="gate-h21-partial"></a>H21-PARTIAL | Interrupt between owners or lose a migration reply. Verify which move committed before retry. Mismatched generations stay held, safety outcomes reconcile and a neighbor outside the blast radius stays healthy. | Planned / — | Planned / — |
| <a id="gate-h21-admit"></a>H21-ADMIT | Verify bindings, credential withdrawal, schema/key/receipt compatibility and both local prepared barriers. Publish active B20 last under a scoped Stage clearance. Current authority performs one authorized write, predecessor is excluded. Cold/restarted owners reacquire current admission. | Planned / — | Planned / — |
| <a id="gate-h21-forwarded"></a>RELEASE-1 · forwarded owner command | An old binding may reach the new receiver. A retired originating grant is refused there and cannot be re-signed as current. Verify no durable effect or credential release. | Planned / — | Planned / — |
| <a id="gate-h21-alarm"></a>RELEASE-1 · delayed alarm | Persisted stale schedule generation has no mutating authority. Current-generation alarm can rediscover eligible work. | Planned / — | Planned / — |
| <a id="gate-h21-queue"></a>RELEASE-1 · queued delivery | Retired consumer cannot mutate. The single current eligible consumer reads a supported pending envelope and reconciles its original issuer cursor without a duplicate effect. | Planned / — | Planned / — |
| <a id="gate-h21-sleep"></a>RELEASE-1 · sleeping Workflow | Retired step cannot act under an obsolete intent/generation. A compatible owner resumes the original command from its verified checkpoint, or the instance stays pinned/drains under approved handling. | Planned / — | Planned / — |
| <a id="gate-h21-reader"></a>H21-READER | Forward target reads predecessor state. Returning release reads candidate-era grant, revocation, receipts, message formats and checkpoints. Exercise an incompatible reader on an isolated branch and observe hold or qualified roll-forward. | Planned / — | Planned / — |

## Continuity and operational evidence

For H21-OPS, use the [on-call handoff checklist](../alert-delivery-decision/on-call-handoff.md) and record this cohort’s email cases in the [redacted evidence template](../alert-delivery-decision/email-drill-evidence-template.md).

| ID | Required observation | Verdict / receipt |
| --- | --- | --- |
| <a id="gate-h21-continuity"></a>H21-CONTINUITY | At baseline, after transfer and after reversal, compare origin, discovery/JWKS, key purpose, code/S256 exchange, signed claims, cookie/redirect, old access and refresh behavior and live UserInfo. Verify the candidate-era write survives return, exercise the new grant and its refresh lineage with the return reader, and confirm the closed grant stays denied while its eligible sibling and neighbor work. Account for rotations by lineage and for offline acceptance by H19 limits. | Planned / — |
| <a id="gate-h21-sdk"></a>SDK-1 · Edge owners | Switch and reverse with a login page already open. Both eligible versions serve its pinned SDK digest, unknown digest yields 404. Confirm scoped write survival and writer identity on both paths. On flag outage use only the eligible baseline, reject unlisted selection and hold if the eligible baseline is lost. | Planned / — |
| <a id="gate-h21-job"></a>JOB-1 · Jobs and Issuer | Lost initial enqueue triggers alarm rediscovery. Duplicate delivery, lost Issuer reply and ambiguous continuation reconcile via the same job/cursor. Acknowledge only terminal/stale work or durable progress with an accepted continuation. Exercise authorized redrive for pending and alarm-completed jobs and an older envelope still in DLQ on rollback. | Planned / — |
| <a id="gate-h21-admin"></a>ADMIN-1 · Control and state owners | Per activated Workflow family, record stable intent/instance/step and original owner receipt. Resume lost replies once, reject conflicting arguments, keep partial activation held, and prove checkpoint compatibility on return. Verify applicable lost one-time secret delivery uses scoped retirement/reissue with nonsecret status. | Planned / — |
| <a id="gate-h21-ops"></a>H21-OPS | For each deployed role and version, verify observability, Logs, Traces, Metrics, Issues and redacted Logpush intake in private R2. For full handoff cover Edge, Session, Issuer, Jobs and Control. Correlate caller-side signal, monitor evaluation, Cloudflare email dispatch, routing, verified duty mailbox receipt and authenticated human acknowledgment on this cohort. Confirm the primary acknowledges by 5 minutes or, on the missed-primary branch, the secondary is emailed at 5 and acknowledges by 10 minutes total from first receipt. A double miss triggers duty-lead email, an out-of-band call and a release hold. Record approved operating thresholds, sample windows and #161/#162 dispositions on this composition. | Planned / — |
| <a id="gate-h21-clean"></a>H21-CLEAN | Confirm final writer/namespace readbacks, predecessor mutating-grant withdrawal, fixture closure, neighbor health, one eligible consumer and original-ID settlement/quarantine of pending work. Verify last archive delivery and withdrawal of temporary access. Give each retained reader, SDK, key, checkpoint, filter and rollback resource an owner, dependency, expiry and retirement readback. | Planned / — |

### Credential and pending-work ledger

Use an entry for every original credential family or pending work reference, including the newly created grant. Keep credential values outside this sheet. Record a closure or restart disposition for each item before the return leg and include the resulting ledger digest in W-004.

| Fixture or operation alias | Predecessor owner, state and expected continuity | Candidate outcome and receipt | Return owner, outcome and receipt | Unresolved scope, owner and expiry |
| --- | --- | --- | --- | --- |
| _session / grant / close / job / checkpoint_ | — | — | — | — |

## W-004 packet challenges

The reviewer evaluates copies of the evidence packet. Preserve the original independently held records. Record the exact input digest, changed field, expected and observed verdict, and reviewer for each case. [#193 packet acceptance](https://github.com/aRustyDev/MaPi/issues/193)

| ID | Review input | Expected reviewer disposition | Observed / receipt |
| --- | --- | --- | --- |
| <a id="gate-h21-packet"></a>W-004-COMPLETE | Exact composition, full writer and credential ledgers, H19/H20 receipts, both transitions, thresholds and owners. | Eligible for the application owner's decision when every required gate passes. | Planned / — |
| <a id="gate-h21-missing-close"></a>W-004-MISSING-CLOSE | Remove the independent post-backup revoke receipt. | Hold promotion and reopening. The later online denial alone cannot prove recoverable closure. | Planned / — |
| <a id="gate-h21-stale-checkpoint"></a>W-004-STALE-CHECKPOINT | Substitute a replay checkpoint older than the required cutoff. | Hold promotion and reopening until the covered bookmark, contiguous sequence and owner high-water marks match. | Planned / — |
| <a id="gate-h21-missing-credential"></a>W-004-MISSING-CREDENTIAL | Omit the disposition of an old refresh or the candidate-era grant. | Hold promotion, rollback clearance and reopening until that credential's authority, lineage and behavior are verified on both paths. | Planned / — |
| <a id="gate-h21-missing-writer"></a>W-004-MISSING-WRITER | Omit a prior writer/disposition or substitute a different writer generation or manifest in a leg's receipt. | Hold promotion, rollback clearance and reopening. Obtain the missing exclusion or matched release evidence. | Planned / — |

## Application-owner decision record

Publish a dated record under the W-004 packet version. The Hydra review, live movement authorization and subsequent reopening each have a distinct actor, scope, time and reference. Leave unissued decisions pending. [Application release #189](https://github.com/aRustyDev/MaPi/issues/189)

| Field | Required content | Current entry |
| --- | --- | --- |
| Exact proposal | Component and integrated candidate IDs, published profile, cohort/RPs, canonical issuers, pilot/canary steps, role/binding/writer manifest and reversible target. | Pending |
| Evidence and bounds | H19/H20 and H18 operating receipts, both directional ledgers, public and async controls, per-class RPO/RTO, post-backup revoke, offline exposure, incident/on-call and closeout. Record approved thresholds with units, time windows, queries, responders and advance/stop/rollback actions. | Pending |
| Hydra recommendation | Reviewer name, dated pass or hold, residual risks and owners, due dates, conditions requiring new evidence, release packet digest and protected receipt index. | Pending |
| Application-owner movement decision | Named application owner, approve/hold/decline, exact integrated candidate, scope/window, operator, stop authority, rollback trigger and authorized rollback operator, fallback target and decision reference. | Pending |
| Application-owner reopening decision | Separately scoped authorization after verified writer, settlement, custody and service readbacks. Record conditions, owner, generation and decision reference. | Pending |
