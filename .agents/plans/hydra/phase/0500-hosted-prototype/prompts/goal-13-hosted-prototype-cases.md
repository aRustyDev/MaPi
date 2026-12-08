# H13 · Exercise the hosted Prototype journey and failure cases

**Scope:** Hosted synthetic functional qualification. **Tracking:** F-001, F-002, F-004, C-002, C-003 · #132, #133, #164. **Dispatch:** Hosted hold after the bounded concurrent refresh rerun exceeded its 503 limit. The local authority-failure fixture reproduced the outcome. See phase memory for the required correlation review and new authorization.

## Goal

Verify the real Nextgen/Hydra hosted login, consent, S256, strict rotation, scoped revocation, managed logout and unavailable-authority behavior.

## Non-goals

Changing release flags, injecting faults on shared infrastructure, or running the full production profile.

## Context and prerequisites

- [H12](goal-12-stage-pair-deploy.md) supplies redacted deployment, binding and route receipts for both Workers.
- Hosted qualification inputs: `scripts/test-hydra-hosted-rp.mjs` and case coverage in the RP readiness report. The hosted runner needs protected staging operator/user inputs and may create persistent client state. Reuse the existing synthetic project and user. The bootstrap provisioning runner is for an uninitialized app.
- Require H12 receipts for the enabled pair, documented origin and callback, existing protected synthetic user, a persistent-client registration budget and approved mechanisms for receipt inspection, outage and replacement. Reconcile unknown registration outcomes by their original intent.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Hydra-specific RP readiness](../../../../../../docs/src/reports/hydra-hosted-rp-readiness.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Staging review and hosted app bootstrap](../../../../../../docs/src/reports/hydra-staging-review-local.md) · [Credential and operation boundaries](../../../AUTH.md) · [Mint settlement and barrier design](../../../../../../docs/src/reports/hydra-mvp-settlement.md)

[RP capability and limits](../../../../../../docs/src/reports/hydra-hosted-rp-readiness.md) · [Hosted app session](../../../../../../docs/src/reports/hydra-staging-review-local.md#hosted-bootstrap-session) · [Hosted sequence under review](../../../../../../docs/src/reports/hydra-staging-review-local.md#proposed-hosted-qualification-sequence-for-review)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Bracket each run with provider provenance checks. Use isolated synthetic projects/clients and an approved callback, churn budget and failure mechanism. For code and refresh record outages or closure before admission, after reservation, after commit before release, and after release. Record how the original attempt settles after lost acknowledgments and a replacement. Run normal, replay, wrong-binding, 8-way refresh, >100-grant scoped revocation, logout and permitted restart/replacement or outage schedules with transaction/receipt correlation where observable.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the redacted hosted functional report with case and version IDs from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

| Case | Record |
| --- | --- |
| Real browser → consent → S256 | Callback and authorized ID-token claim checks; wrong proof and replay must emit no credentials. |
| Eight-way refresh | Committed rotation count, released-response count, release receipts, reuse outcome and both ordered schedules. |
| More than 100 grants | Actual grant count, selected and adjacent grant outcomes, bounded cleanup where observable, plus neighboring-session control. |
| Managed logout and authority unavailable | Last authority check, response class and proof of no credential release. Keep held schedules, platform outage and replacement clearly labeled by method and environment. |
| Version or Wasm routing skew | Before/after exact-version comparison and the cases discarded on a mismatch. |

## Acceptance criteria

Bracket hosted cases with stable version/binding receipts. Prove real login/consent, S256 and replay denial, both refresh orderings with durable and wire counts, one scoped revocation among at least 101 grants, a same-session neighbor and a separate session, managed logout, token-free authority failure and hosted restart/replacement. Record the evidence mechanism for each case. A current live session must be accepted through the enabled private issuer path.

## Failure criteria

Version drift, incomplete safety controls, no hosted witness for a required failure/restart case, or separate fault-only deployment presented as the exact candidate. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A real browser and JS RP verify issuer/audience/nonce and reject a wrong S256 verifier. A persistent client with a lost reply uses reconciliation, not blind registration retries.

## Stop point

Stop with a per-case pass/fail/blocked table. Record a missing durable witness, unexercised provider schedule, or version drift as a gap. A successful hosted RP alone cannot close the fault, receipt or many-grant cases. Halt on a leaked credential, unaccounted mutation, cross-project effect or unverifiable cleanup. Preserve the original operation reference. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H13 — Exercise the hosted Prototype journey and failure cases — from .agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-13-hosted-prototype-cases.md.
Dispatch: Hosted hold after the bounded concurrent refresh rerun exceeded its 503 limit. The local authority-failure fixture reproduced the outcome. See phase memory for the required correlation review and new authorization.
Scope: Hosted synthetic functional qualification. Verify the real Nextgen/Hydra hosted login, consent, S256, strict rotation, scoped revocation, managed logout and unavailable-authority behavior.
Out of scope: Changing release flags, injecting faults on shared infrastructure, or running the full production profile.
Prerequisites: H12. Hosted qualification inputs: scripts/test-hydra-hosted-rp.mjs and case coverage in the RP readiness report. The hosted runner needs protected staging operator/user inputs and may create persistent client state. Reuse the existing synthetic project and user. The bootstrap provisioning runner is for an uninitialized app. Require H12 receipts for the enabled pair, documented origin and callback, existing protected synthetic user, a persistent-client registration budget and approved mechanisms for receipt inspection, outage and replacement. Reconcile unknown registration outcomes by their original intent.
Tasks: Bracket each run with provider provenance checks. Use isolated synthetic projects/clients and an approved callback, churn budget and failure mechanism. For code and refresh record outages or closure before admission, after reservation, after commit before release, and after release. Record how the original attempt settles after lost acknowledgments and a replacement. Run normal, replay, wrong-binding, 8-way refresh, >100-grant scoped revocation, logout and permitted restart/replacement or outage schedules with transaction/receipt correlation where observable.
Accept only if: Bracket hosted cases with stable version/binding receipts. Prove real login/consent, S256 and replay denial, both refresh orderings with durable and wire counts, one scoped revocation among at least 101 grants, a same-session neighbor and a separate session, managed logout, token-free authority failure and hosted restart/replacement. Record the evidence mechanism for each case. A current live session must be accepted through the enabled private issuer path.
Fail or block if: Version drift, incomplete safety controls, no hosted witness for a required failure/restart case, or separate fault-only deployment presented as the exact candidate. State any missing prerequisite or permission explicitly.
Stop with a per-case pass/fail/blocked table. Record a missing durable witness, unexercised provider schedule, or version drift as a gap. A successful hosted RP alone cannot close the fault, receipt or many-grant cases. Halt on a leaked credential, unaccounted mutation, cross-project effect or unverifiable cleanup. Preserve the original operation reference.
```
