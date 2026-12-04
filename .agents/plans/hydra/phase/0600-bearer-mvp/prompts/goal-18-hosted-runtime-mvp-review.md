# H18 · Measure hosted runtime and review MVP

**Scope:** Approved synthetic load and evidence review. **Tracking:** C-001, C-004, W-002 · #135, #161, #162, #164, #191. **Dispatch:** Preparation only. Map thresholds and failure diagnostics now. Scored load needs the approved hosted bearer candidate and its own window. MVP review also needs H17.

## Goal

Qualify operational runtime of the exact bearer candidate and issue the scoped MVP decision.

## Non-goals

Live production rollout, inventing thresholds, or using uncontrolled load.

## Context and prerequisites

- [H14](../../0500-hosted-prototype/prompts/goal-14-prototype-review.md) and [H16](goal-16-implement-live-bearer.md) provide the reviewed Prototype and signed candidate for hosted measurements. [H17](goal-17-hosted-bearer-conformance.md) supplies the conformance matrix for the final decision.
- Operational inputs: Approved #135 thresholds and load schedule, exact package fingerprint and open #161/#162/#164 investigations
- Start offline with #135 thresholds, the #161/#162 incidents, #164 operations and #236 alert dependency. To score hosted load, require H14, H16, stable H12-equivalent deployment receipts for the signed candidate and an approved workload window. H17 is required for the final decision only. Use 12 sequential requests per route and 20 mixed discovery/JWKS requests at each concurrency 1, 2 and 4. The limits are first discovery ≤5 s, sequential discovery p95 ≤2 s, refresh p95 ≤3 s, zero confirmed memory resets and upload below 55 MiB.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[MVP milestone](../../../../mapi/hydra/milestone/02-mvp.md) · [Telemetry and operational evidence](../../../../mapi/hydra/docs/telemetry.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Credential and operation boundaries](../../../AUTH.md)

[Approved workload](https://github.com/aRustyDev/MaPi/issues/135) · [Alert dependency](../../../../mapi/docs/workstream-dependencies.md#hydra-operator-alert-delivery)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Use the owner-approved #135 profile and runbook. Measure startup/cold/warm latency, CPU, memory, hot issuer/multi-issuer load, failures, alarm lag and redacted traces, then disposition #161/#162/#164. Reconcile profile cases, rollback rehearsal scope and unresolved risks with reviewer.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the runtime report and reviewer-recorded MVP decision from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Apply the #135 sample and limits to the exact hosted SQLite pair. Report CPU, hot/multi-issuer load, SQL activity, error rates, alarm lag and peak total isolate memory or an explicitly permitted disposition. Record reset diagnostics, canceled events and alert delivery/acknowledgment status. Join the operational results with H17 on identical versions before issuing the MVP decision.

## Failure criteria

Budget exceeded, unapproved thresholds, unmeasured critical limits without required disposition or missing release review. Treat missing required evidence or authorization as blocked and explain the dependency.

Use the issue #135 numbers as the approved scoring criteria. Keep the historical compact deployment’s results in the comparison column. Measure total isolate memory separately from sampled Wasm linear memory. For the incident drill, distinguish signal emission, monitor evaluation, dispatch and operator acknowledgment in the selected sink.

## Example

If no reliable peak isolate-memory signal exists, identify the exact limitation and obtain reviewed evidence/disposition rather than relabeling Wasm bytes as memory.

## Stop point

Offline preparation ends at a runnable workload and incident checklist. A completed load run can hand off measurements while H17 is open. Withhold MVP acceptance on a missing required profile case, an exceeded threshold or an undispositioned operational risk. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H18 — Measure hosted runtime and review MVP — from .agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-18-hosted-runtime-mvp-review.md.
Dispatch: Preparation only. Map thresholds and failure diagnostics now. Scored load needs the approved hosted bearer candidate and its own window. MVP review also needs H17.
Scope: Approved synthetic load and evidence review. Qualify operational runtime of the exact bearer candidate and issue the scoped MVP decision.
Out of scope: Live production rollout, inventing thresholds, or using uncontrolled load.
Prerequisites: Offline design now. Hosted measurements after H14 and H16. Final decision after H17. Operational inputs: Approved #135 thresholds and load schedule, exact package fingerprint and open #161/#162/#164 investigations. Start offline with #135 thresholds, the #161/#162 incidents, #164 operations and #236 alert dependency. To score hosted load, require H14, H16, stable H12-equivalent deployment receipts for the signed candidate and an approved workload window. H17 is required for the final decision only. Use 12 sequential requests per route and 20 mixed discovery/JWKS requests at each concurrency 1, 2 and 4. The limits are first discovery ≤5 s, sequential discovery p95 ≤2 s, refresh p95 ≤3 s, zero confirmed memory resets and upload below 55 MiB.
Tasks: Use the owner-approved #135 profile and runbook. Measure startup/cold/warm latency, CPU, memory, hot issuer/multi-issuer load, failures, alarm lag and redacted traces, then disposition #161/#162/#164. Reconcile profile cases, rollback rehearsal scope and unresolved risks with reviewer.
Accept only if: Apply the #135 sample and limits to the exact hosted SQLite pair. Report CPU, hot/multi-issuer load, SQL activity, error rates, alarm lag and peak total isolate memory or an explicitly permitted disposition. Record reset diagnostics, canceled events and alert delivery/acknowledgment status. Join the operational results with H17 on identical versions before issuing the MVP decision.
Fail or block if: Budget exceeded, unapproved thresholds, unmeasured critical limits without required disposition or missing release review. State any missing prerequisite or permission explicitly.
Offline preparation ends at a runnable workload and incident checklist. A completed load run can hand off measurements while H17 is open. Withhold MVP acceptance on a missing required profile case, an exceeded threshold or an undispositioned operational risk.
```
