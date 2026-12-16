# Keto MVP tasks

- [K13 · Pin and exercise the private hosted product composition](../../delivery-roadmap/issue-tasks.md#task-k13). One synthetic hosted assembly manifest and the real client path through native authentication, owner and evaluator.
- [K14 · Qualify create and revoke receipts across hosted restart](../../delivery-roadmap/issue-tasks.md#task-k14). Same-candidate two-tenant receipt, held-write and native response evidence.
- [K15 · Qualify protected roster ordering and cursor restart](../../delivery-roadmap/issue-tasks.md#task-k15). A normal-client pagination matrix on the same hosted owner/evaluator build.
- [K16 · Reconcile native product audits against hosted outcomes](../../delivery-roadmap/issue-tasks.md#task-k16). A protected source-audit comparison for real grant/revoke, eligible no-op, rollback and duplicate requests in the hosted fixture.
- [K17 · Rehearse a scoped hold and remove temporary staging controls](../../delivery-roadmap/issue-tasks.md#task-k17). A restricted operator procedure with durable intent, owner generation, recovery of unknown outcomes and cleanup inventory.
- [K18 · Verify bounded failure and attribute runtime costs](../../delivery-roadmap/issue-tasks.md#task-k18). Bounded failure, hot/cold controls and CPU, memory and SQL measurement preflight on the identified assembly.
- [K19 · Run the integrated functional gate and D3 soak](../../delivery-roadmap/issue-tasks.md#task-k19). An exact-candidate manifest, functional report and separate D3 verdict with complete workload and resource data.
- [K20 · Compare an isolated shadow journal with populated owner state](../../delivery-roadmap/issue-tasks.md#task-k20). A shadow codec and comparison report scoped to a disposable owner.

**K13–K20 hosted closeout.** K17 supplies the rehearsal before K19. Record each original and retry fixture; reconcile uncertain results before scoped cleanup. Verify ordinary versions, bindings and all 40 smoke assertions before releasing the slot, including failed and deferred runs. Record synthetic access/data disposition separately. Close the optional K20 shadow window at its last comparable ordinal. [Cleanup creation, dependencies and acceptance](../../delivery/transitional-work.md#cleanup-mvp)

## ADR qualification tasks

Carry the recorded Admin cases forward for their pinned private assembly. Requalify a changed dependency and supply the missing cases before widening scope. Each task extends its linked K task. Record the candidate, scoped result and evidence with the issue owner. [Approval readiness and decision order](../../../../../docs/reports/keto/adr-approval-readiness.md)

<a id="qualify-private-auth"></a>
### Qualify the enrolled private Admin composition

**Qualification owner** · Admin integration owner with Identity. **Parent work** · [K13](../../delivery-roadmap/issue-tasks.md#task-k13). **Decisions** · [ADR 0007](../../../../../docs/src/adrs/keto/0007-native-admin-admission.md#remaining-qualification).

**Exit criteria.** Use the real client and the K35 package on the selected session/owner/evaluator assembly. Record route aliases and credential modes, CSRF and overlapping-scope negative cases, exact native responses and unchanged protected data on rejection. Record broader #148 dependencies and scope where this assembly differs. Verify removal of temporary relay and bootstrap access.

**Issues** · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#140](https://github.com/aRustyDev/MaPi/issues/140) · [#244](https://github.com/aRustyDev/MaPi/issues/244).

<a id="qualify-hosted-receipts"></a>
### Qualify retry and authorization boundaries on the selected owner

**Qualification owner** · Project Authority lead. **Parent work** · [K14](../../delivery-roadmap/issue-tasks.md#task-k14). **Decisions** · [ADR 0008](../../../../../docs/src/adrs/keto/0008-scoped-terminal-mutation-receipts.md#remaining-qualification).

**Exit criteria.** On the declared private assembly test changed payload, foreign principal/action/epoch, expiry and revoked caller, known rollback and unkeyed unknown. Witness lost replies for 201, both empty 202 paths and 204 across an acknowledged restart. Reconcile original status/body, one receipt and one audit per real effect, and zero success audits on privacy no-op. Match request correlation and event kind against the native product audit. Reuse unchanged fixture results with their manifest.

**Issues** · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#148](https://github.com/aRustyDev/MaPi/issues/148).

<a id="qualify-hosted-roster"></a>
### Measure roster completion and cursor safety

**Qualification owner** · Admin API/client owner with Project Authority. **Parent work** · [K15](../../delivery-roadmap/issue-tasks.md#task-k15). **Decisions** · [ADR 0009](../../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification).

**Exit criteria.** Compare all returned members in deterministic order to an authorized oracle, including tied sort keys. Reauthorize each page. Exercise altered filter/limit, cross-project, expired/tampered token, lost permission, policy change and change-and-revert. Require typed stale 409 with zero rows/token and measure completion and restart rate versus the agreed churn budget.

**Issues** · [#207](https://github.com/aRustyDev/MaPi/issues/207) · [#148](https://github.com/aRustyDev/MaPi/issues/148).

<a id="qualify-observability"></a>
### Read back hosted diagnostic coverage

**Qualification owner** · Observability lead with Security and each deployed Worker owner. **Parent work** · [K13](../../delivery-roadmap/issue-tasks.md#task-k13), [K18](../../delivery-roadmap/issue-tasks.md#task-k18). **Decisions** · [ADR 0011](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0011).

**Exit criteria.** Record effective observability enablement for each enrolled script and rollback slot, redacted success/denial/failure, source version, and expected logs, trace, metrics, sanitized Issue and Logpush delivery to diagnostic R2. Confirm forbidden fields are absent at every destination and collector data can distinguish the hot and unaffected projects without identifying subjects. Document any unsupported claim before relying on its measurements.

**Issues** · [#208](https://github.com/aRustyDev/MaPi/issues/208) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

<a id="qualify-rehearse-hold"></a>
### Rehearse the manual hold on private staging

**Qualification owner** · Control lead with Identity and the staging operator. **Parent work** · [K17](../../delivery-roadmap/issue-tasks.md#task-k17). **Decisions** · [ADR 0004](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0004).

**Exit criteria.** Pin the enrolled fixture, close one project and exercise an already waiting write, a stale rotation reply, a denied reopen and an unaffected neighbor. Record the independent operator’s readback before reopening. Withdraw fixture privileges and restore ordinary staging. This qualifies the manual procedure until Production can recover accepted jobs.

**Issues** · [#130](https://github.com/aRustyDev/MaPi/issues/130) · [#210](https://github.com/aRustyDev/MaPi/issues/210) · [#211](https://github.com/aRustyDev/MaPi/issues/211).

<a id="qualify-d3"></a>
### Produce an exact-candidate capacity verdict

**Qualification owner** · Project Authority and Evaluation leads, with Sol accountable for the D3 launch and verdict. **Parent work** · [K18](../../delivery-roadmap/issue-tasks.md#task-k18), [K19](../../delivery-roadmap/issue-tasks.md#task-k19). **Decisions** · [ADR 0002](../../../../../docs/src/adrs/keto/0002-closed-graph-and-revision-coverage.md#remaining-qualification), [ADR 0006](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0006), [ADR 0011](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0011), [ADR 0009](../../../../../docs/src/adrs/keto/0009-live-roster-continuation.md#remaining-qualification).

**Exit criteria.** Repeat revoke 99 and subsequent churn, the 10-minute four-project diagnostic, the two-tenant functional matrix and bounded failure with a healthy cold control. After Sol’s hold-lift, run the 30-minute offered mix on the matching versions. Report offered/achieved/skipped work, p95, CPU/memory and owner/graph SQL versus approved budgets. Restore ordinary staging on completion or abort and pass the 40 smoke assertions. Keep the verdict open if attribution or a budget is missing.

**Issues** · [#208](https://github.com/aRustyDev/MaPi/issues/208) · [#291](https://github.com/aRustyDev/MaPi/issues/291) · [#187](https://github.com/aRustyDev/MaPi/issues/187).

<a id="qualify-shadow-history"></a>
### Bound an optional shadow-journal trial

**Qualification owner** · Project Authority and Storage leads. **Parent work** · [K20](../../delivery-roadmap/issue-tasks.md#task-k20). **Decisions** · [ADR 0001](../../../../../docs/reports/keto/adr-approval-readiness.md#adr-0001).

**Exit criteria.** If the journal trial runs, compare shadow records to committed owner receipts and audits on a populated graph. Inject missed, duplicate and ambiguous appends. The private acknowledgment and source state must be identical with the shadow unavailable. Record divergence and revoke trial access. Otherwise document deferral to K21 with the private promise unchanged.

**Issues** · [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#209](https://github.com/aRustyDev/MaPi/issues/209).

[Phase exit criteria](plan.md#exit-criteria) · [Task dependencies and acceptance evidence](../../delivery-roadmap/issue-tasks.md) · [Stage specifications](../../delivery/worker-specs.md)

<!-- OBS-v1 -->
## Worker observability acceptance

For MVP, exercise operational dashboards, owner notification, alert clearing and telemetry loss under the agreed workload. Apply this to each selected role before sign-off. See [Keto OBS-v1](../../observability.md#task-observe).
