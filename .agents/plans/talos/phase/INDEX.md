# Stage index

Reviewed December 4, 2026 against MaPi `a96b87ca140c` and the private timing-build handoff.

## Ready to run in parallel

| Stage | Work available now | Stop point |
| --- | --- | --- |
| [W-005-D](0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md) | Compare the protected timing-build qualification with its historical record and canonical #198. Prepare the exact OWNER handoff privately. | If the line is missing, stop at the private draft until publication is authorized. |
| [W-006-A](0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) | Rehearse scheduler, strict failure labels, provenance checks and reconciliation with local fixtures. | Hand off a run manifest specifying the load writer, window and observer. |
| [W-006-C](0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) | Exercise parsers with existing sanitized captures. Map versioned invocation metrics, namespace/time samples, canaries, audit and startup coverage. | Hand off the observer plan. Live capture and final acceptance remain gated. |

The three lanes can start from recorded inputs with independent outputs. Assign one owner to the shared deployment pin. After commitment and window approval, verify or complete the tracing-disabled audit and retire its fixtures. W-006-B owns the only load writer while W-006-C observes. B returns its actual interval, strict result and cleanup to C. W-006-D consumes both outcomes. [Evidence and candidate identities](../refs/mvp-evidence.md)

## All stages

**REUSE** means the named scope has evidence to verify on handoff. **READY IN PARALLEL** applies only to the listed activity. **BLOCKED** identifies an unmet MVP fence. **DEFERRED** follows the production dependency chain.

| Standalone stage | Milestone | Prerequisites | Execution scope | Dispatch at review |
| --- | --- | --- | --- | --- |
| [W-001-A · Pin edition and build inputs](0001-provenance-and-wire-contract/prompts/goal-a-pin-edition-and-build.md) | PoC | None | Local evidence | REUSE · pinned local profile |
| [W-001-B · Compare native and Worker contracts](0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | PoC | [W-001-A](0001-provenance-and-wire-contract/prompts/goal-a-pin-edition-and-build.md) | Local synthetic | REUSE · native/workerd contract |
| [W-002-A · Prove transactional lifecycle and replay](0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md) | Prototype | [W-001-B](0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Local synthetic | REUSE · local lifecycle |
| [W-002-B · Review the dedicated Admin grant and route](0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md) | Prototype | [W-002-A](0002-lifecycle-replay/prompts/goal-a-prove-lifecycle-atomicity.md) | Local and read-only review | REUSE · dedicated grant |
| [W-002-C · Verify hosted trusted Admin response loss](0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md) | Prototype | [W-002-B](0002-lifecycle-replay/prompts/goal-b-review-admin-authorization.md) | Private synthetic staging | REUSE · hosted #195 |
| [W-003-A · Verify scoped list/detail projections](0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md) | Prototype | [W-001-B](0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md) | Local synthetic | REUSE · scoped inventory |
| [W-003-B · Verify ordering, filters and cursor scope](0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md) | Prototype | [W-003-A](0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md) | Local synthetic | REUSE · pagination |
| [W-004-A · Verify synchronous expiry and revocation](0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md) | Prototype | [W-002-C](0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md) | Local synthetic | REUSE · synchronous expiry |
| [W-004-B · Fence delayed maintenance and restart](0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md) | Prototype | [W-004-A](0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md) | Local synthetic | REUSE · deterministic restart |
| [W-005-A · Verify the machine admission boundary locally](0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | MVP | [W-002-C](0002-lifecycle-replay/prompts/goal-c-hosted-admin-replay.md), [W-003-B](0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md), [W-004-B](0004-expiry-and-maintenance/prompts/goal-b-delay-flush-across-restart.md) | Local synthetic | REUSE · local admission |
| [W-005-B · Freeze the exact private deployment](0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md) | MVP | [W-005-A](0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Read-only inventory and separately approved deployment | REUSE · private inventory, recheck on use |
| [W-005-C · Run the integrated private hosted matrix](0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md) | MVP | [W-005-B](0005-hosted-admission/prompts/goal-b-freeze-private-deployment.md) | Private synthetic staging | REUSE · private timing-build pass |
| [W-005-D · Authorize and verify the OWNER commitment](0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md) | MVP | [W-005-C](0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md) | Read-only commitment review, publication only with explicit approval | READY IN PARALLEL · read-only review only |
| [W-006-A · Prepare load tools and exact evidence plan](0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) | MVP | [W-005-A](0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md) | Local and read-only preparation | READY IN PARALLEL · local run preparation |
| [W-006-B · Run full load and held-revocation probes](0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md) | MVP | [W-005-D](0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md), [W-006-A](0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md) | Private synthetic staging | BLOCKED · matching OWNER commitment |
| [W-006-C · Collect redaction, audit and runtime evidence](0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) | MVP | Offline preparation now. For live capture [W-006-A](0006-capacity-and-redaction/prompts/goal-a-prepare-capacity-evidence.md), [W-005-D](0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Finish after W-006-B | Offline observer preparation, gated capture and pre-load audit if needed | READY IN PARALLEL · offline observer preparation only |
| [W-006-D · Decide the capacity and MVP gate](0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md) | MVP | [W-006-B](0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md) (outcomes, including failed or incomplete runs) | Evidence review and scoped owner disposition | BLOCKED · current #199 measurement |
| [W-007-A · Design acknowledgments and recovery fencing](0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md) | Production | [W-006-D](0006-capacity-and-redaction/prompts/goal-d-decide-mvp-capacity-gate.md) | Design and isolated preparation | DEFERRED · MVP capacity gate |
| [W-007-B · Prove replacement-primary survival](0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md) | Production | [W-007-A](0007-replacement-primary-recovery/prompts/goal-a-design-acknowledgement-and-fence.md) | Isolated recovery drill | DEFERRED · recovery design and drill grant |
| [W-008-A · Rehearse fenced cutover and rollback](0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md) | Production | [W-007-B](0007-replacement-primary-recovery/prompts/goal-b-prove-replacement-primary.md) | Isolated release rehearsal | DEFERRED · replacement-primary proof |
| [W-008-B · Record the Talos release go or hold](0008-handoff-and-release/prompts/goal-b-record-release-go-or-hold.md) | Production | [W-008-A](0008-handoff-and-release/prompts/goal-a-rehearse-cutover-and-rollback.md) | Decision and explicitly authorized publication | DEFERRED · rehearsed release handoff |

[Program index](../INDEX.md) · [Execution rules](../PLAN.md)
