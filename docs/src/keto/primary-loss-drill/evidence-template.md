# Keto #209 · Staging primary-loss evidence template

**Blank template · Planned.** Copy once per exact candidate into the restricted run dossier. Enter an observed value and a retrievable artifact reference for every required check. Use scoped aliases and digests in the issue extract. Record redacted invocations and opaque references to controlled artifacts. Keep credentials, live handles, receipt bodies and raw graph data out of the dossier and issue. [Operator runbook](index.md) · [Decision and thresholds](../../adrs/keto/0001-acknowledged-writes-and-primary-loss.md) · [W-008](https://github.com/aRustyDev/MaPi/issues/209)

## Candidate and authorization

| Record | Value or restricted evidence reference |
| --- | --- |
| Run ID, UTC date, staging slot, tested scope A and control B, fixture seed | ___ |
| Release manifest, commit, Worker artifacts and versions, effective routes/bindings, prior/current reader versions | ___ |
| Policy and oracle pin, schema migrations, codecs, key versions, checkpoint bucket, journal DB, fence/witness identities | ___ |
| Failure domain, survivors and their effective administration, simulated components and limits of the run | ___ |
| Prerequisite evidence for K19 / K22 / K24 / K28 / K37 | ___ |
| Restricted invocation or job references for seed, admission, fault, seal, restore, inspection, probes and cleanup, with working directory/version | ___ |
| Clock source, resolution, synchronization evidence and elapsed-time method | ___ |
| R7 incident lead, R8 storage verifier, independent key/seal custodian, distinct opener, data owner, R9 and R10, with alternates | ___ |
| Effective grant tests and denial readbacks for serving, deployer, stale writer, verifier and opener | ___ |
| Independent witness location and access, retention rules, evidence owner, holds and closure review | ___ |
| Writer inventory for the closed graph, including membership, catalog, policy and expiry dependencies, with replay or verification source per writer | ___ |

## Timed positive recovery

| Input or result | Daily checkpoint run | 30-day checkpoint run |
| --- | --- | --- |
| Run ID and evidence reference | ___ | ___ |
| Base capture UTC / age-decision UTC / exact difference / time precision | ___ | ___ |
| Verified base manifest and ordinal B₀ / pre-revoke proof / independent seal H and digests | ___ | ___ |
| Available history by record class / shortest verified coverage / expiry and hold checks / historical key and codec versions | ___ | ___ |
| Declared maximum write rate, record sizes and mix / achieved rate, mix and interval / suffix bytes and ordinals | ___ | ___ |
| Old owner and generation / successor and generation / preserved logical epoch / route and both fence readbacks | ___ | ___ |
| Last open readback / fault injected / loss confirmed before local fencing (UTC and source) | ___ | ___ |
| First detection (RTO start) / hold and independent exclusion verified / seal obtained | ___ | ___ |
| Base verified and loaded / replay started / reconciliation completed | ___ | ___ |
| R8 verifier and UTC / distinct opener, approval and UTC / route switched | ___ | ___ |
| Last passing post-reopen client probe (RTO stop), or still-held observation and elapsed time | ___ | ___ |
| Detection-to-stop seconds, including human wait / ≤3,600? / timed verdict | ___ | ___ |
| Expected suffix count H − B₀ / actual unique contiguous ordinals / resulting head and digest / second replay deltas | ___ | ___ |
| Accepted but client-unseen IDs accounted for / unaccepted pending IDs excluded / unmatched witnessed IDs | ___ | ___ |
| Witnessed successes / exact reconstructed matches / lost / divergent / duplicate effects, audits or events | ___ | ___ |
| Policy, SQL state, ownership/registry, revision, receipts, audit and outbox comparison refs | ___ | ___ |

Attach a protected join of **every** witness entry to its restored operation, including the load suffix. Independently compare every sealed ordinal to restored history. A client that lost its reply contributes no witnessed success for that attempt, but an independently accepted append still belongs in replay. Give each mismatch its own finding and affected scope.

| Witness or sentinel class | Operation alias, ordinal, expected status/body digest, effect/audit/outbox IDs or absence | Restored values, fresh probe or authorized replay, delta and evidence |
| --- | --- | --- |
| Keyed revoke (empty 204), immediately followed by fresh deny | ___ | ___ |
| Keyed ID grant (201 with original body), independent fresh allow | ___ | ___ |
| Keyed identifier grant (empty 202 with effect) | ___ | ___ |
| Keyed privacy no-op (empty 202, no change or success audit/event) | ___ | ___ |
| Acknowledged unkeyed change, original internal operation ID | ___ | ___ |
| Append accepted with response lost / delayed append rejected after seal | ___ | ___ |
| Retried unresolved outbox event, same event ID and sink digest | ___ | ___ |

## Stale writer and client observations

Fill a matrix for each timed run. For each attempted old-writer action enter the old handle/generation alias, time, rejection, state or publication delta and trace/readback reference. An inaccessible instance alone cannot prove that the returning stale identity was rejected.

| Old path exercised | While A held after exclusion | After successor reopens |
| --- | --- | --- |
| Protected check and list | ___ | ___ |
| Protected write | ___ | ___ |
| Exact receipt replay | ___ | ___ |
| Audit/outbox publication | ___ | ___ |
| Delayed append/commit and old-generation head | ___ | ___ |

| Fresh client probe | Expected | Daily actual / evidence | 30-day actual / evidence |
| --- | --- | --- | --- |
| Alice then Bob through live MaPi admission | First fresh check denies revoked Alice and allows independently granted Bob | ___ | ___ |
| Authorized roster and earlier cursor | Restored membership, old cursor requires restart | ___ | ___ |
| Current authorized retry and foreign attempt | Exact in-window original receipts, zero extra effects, zero cross-project disclosure | ___ | ___ |
| Healthy B throughout injection, hold and reopen | Baseline responses and no A effects or receipt access | ___ | ___ |

## Interruption and refusal results

Use one row per isolated fault. Enter run ID, injection and observed readback, expected/actual differences, status and evidence. For refusal cases attach blocked ordinary reopen, zero protected disclosures/effects/publications, healthy B, alert destination, query, action and clearing or continuing hold. Record who verified the outcome.

| Case | Status | Actual result and evidence |
| --- | --- | --- |
| Local commit before independent acceptance | Planned | ___ |
| Lost append response after acceptance | Planned | ___ |
| Lost client response after release, original key retried | Planned | ___ |
| Delayed old-generation append accepted before seal | Planned | ___ |
| Delayed old-generation append rejected after seal | Planned | ___ |
| Missing middle ordinal | Planned | ___ |
| Missing final ordinal against independent H | Planned | ___ |
| Stale signed head or seal | Planned | ___ |
| Base 30 days plus one clock unit old at decision | Planned | ___ |
| Missing historical key | Planned | ___ |
| Invalid commitment | Planned | ___ |
| Wrong scope or epoch | Planned | ___ |
| Uncovered dependency writer | Planned | ___ |
| Uncertain writer exclusion | Planned | ___ |
| Unverifiable independent hold | Planned | ___ |

## Disposition and issue extract

Record R10's independent comparison, reviewer identity and date, open findings with owners/retest references, and the overall verdict. Mark **Pass** only when both timed positives and every required safety/control check in the runbook pass with evidence. A witnessed loss, divergent state, duplicate effect, stale-writer success, unsafe reopen or positive run over 3,600 seconds is a **Fail**. Missing prerequisites are **Blocked**. Insufficient observations are **Inconclusive**. Preserve failed attempts alongside reruns. [Verdict and handoff rules](index.md#verdict-and-handoff)

| Closure item | Value or evidence |
| --- | --- |
| Verdict, R10 review, UTC time and case-specific findings | ___ |
| Same-candidate barrier-enabled D3 report, #208 status, latency and capacity limits | ___ |
| Held scopes, outstanding work and named disposition owner | ___ |
| Fault controls retired, routes/grants removed, resource and independent readbacks, retained exceptions | ___ |
| Dossier custodian, closure UTC, earliest eligible witness/dossier expiry (closure + 90 days), active holds and key dependencies | ___ |

Copy the following redacted summary to the issue when a run has evidence.

> **#209 · W-008 / K29 · [Pass / Fail / Blocked / Inconclusive]**<br>
> Candidate and staging run references [___]. Fault covered [___]. Loss-before-fencing proof [___].<br>
> Daily / boundary base ages [___]. Replay range and workload [___]. Witnessed / matched / lost / duplicate or divergent [___].<br>
> Detection-to-last-probe seconds, daily / boundary [___]. Returning stale writer before / after reopen [___]. First deny / allow and healthy neighbor [___].<br>
> Refusal cases and held scopes [___]. Redacted evidence and reviewer [___]. Gaps, owners and retest [___]. D3 reference [___]. Production release decision remains separate.
