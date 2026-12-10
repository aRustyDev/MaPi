# Keto engineering plan

## Request and mutation path

SQLite Durable Objects own the selected Prototype and private-staging MVP graph. PostgreSQL remains the alternate hosted comparison for the wider adoption decision. [Approved private profile](../../../docs/src/adrs/keto/private-staging.md) · [Wider adoption K38](delivery-roadmap/issue-tasks.md#task-k38)

1. MaPi ingress authenticates the caller using the current session or bearer authority. Bind trusted tenant, project, principal, action and resource. Require CSRF for applicable cookie-authenticated mutations. Derive scope from verified claims and project authority rather than request input alone.
2. The scoped graph owner evaluates the pinned policy locally or supplies a bounded view to the private evaluator, according to the selected profile. It returns allow, deny or unavailable. An error, uncertain scope, expired version or incomplete graph blocks the protected action. Preserve the enclosing deadline across the Worker, Wasm bridge and storage reads. Qualify cancellation on the actual binding and storage path.
3. For Admin mutations, the target project's owner rechecks authorization at the actual commit. Use the authoritative grant generation and preserve exactly one terminal outcome and product audit. A retry carrying the same scoped mutation key consults the stored outcome. Never blindly resubmit after a transport timeout.
4. Return success only when the scoped effect and promised audit can be read back and the later fresh-decision requirement holds. For a production recovery, reconcile the selected graph, owner records and applicable accepted history under hold before reopening. [Recovery contract](docs/recovery.md) · [Profile and acknowledgment classes](../../../docs/src/keto/stateful-release.md#acknowledgment-barriers)

## Critical path and handoff

The existing #146 model and candidate reconciliation can proceed independently of the source oracle. Reuse the pinned native MaPi permission path, local owner fixtures and Hydra bridge harness as comparison evidence. The Keto implementation revision is the outstanding input for candidate-dependent tests. [Evidence and remaining work](docs/assessment.md#implementation-evidence-and-remaining-work) Runtime sealing and OPL parity converge before hosted integration. Existing #140 owns the private Worker and migrations, #149 owns the timeboxed feasibility report, and #148 owns Admin integration. New work supplies distinct observable exit gates. Review the adoption/production disposition in #150 against actual progress without restarting the work. [Existing work](docs/existing-work.md)

Use a pinned native upstream and local Worker fixture at PoC and Prototype. Run hosted qualification and isolated recovery when the work is implemented and the appropriate environment is approved. Do not change live routing in a rehearsal. Product rollout remains in the application track. [Keto milestones](ROADMAP.md) · [Telemetry](docs/telemetry.md)

## Candidate capacity gate

Proposed qualifying fixture is two tenants with two independent projects each and 25,000 active tuples per project. Drive the hot project for 30 minutes with 15 point checks/s, two Admin list requests/s and one grant mutation/s. Mix direct edges, shallow inheritance, deliberate upper-depth and candidate caps, and a concurrent cold project. Initial same-region test targets are p95 ≤125 ms for checks and ≤400 ms for acknowledged admin writes, with at least 25% isolate memory headroom. Record concurrent connection/pool budget, active SQL work, CPU, startup, bundle bytes and actual tenant skew. The selected provider, regions, workload and measured results govern the release envelope. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Hyperdrive architecture](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/)

Treat cross-project traversal, expanded public API parity and product-wide rollout as separate decisions. The Keto operation receipts are scoped to tenant, project, logical dataset epoch, authorized stable principal, action and caller key. Authority generation governs admission and commit independently. Verify resumed requests still have permission before returning protected result details.


## Delivery profile

SQLite Durable Objects are selected through private-staging MVP. The PostgreSQL comparison and broader adoption remain separate gates. See the [delivery roadmap](delivery-roadmap/index.md) and [review](../../../docs/reports/keto/phase-roadmap-review.md).

Use the [Cloudflare permissions map](../../../docs/reports/keto/cloudflare-permissions-map.md) to review the required roles, credential scopes, recovery custody and retirement before each hosted window.

## Recorded decisions

The [plan decision register](adrs/README.md#recorded-plan-decisions) records the native oracle, the private Admin assembly, the D3 entry gate and the staging fixture lifecycle. Project decisions govern the [private storage profile](../../../docs/src/adrs/keto/private-staging.md) and the [tenant-visible audit window](../../../docs/src/adrs/tenant-visible-audit-retention.md).

## Proposed architecture decisions

The [decision extraction inventory](../../../docs/reports/keto/adr-extraction.md) maps the new drafts and existing decisions to their requirements, evidence and owners.

- [ADR 0006 · Wider delivery profile](adrs/0006-wider-delivery-profile.md) · K38 adoption.
- [ADR 0007 · Native Admin admission](adrs/0007-native-admin-admission.md) · K06 and K13 caller and composition qualification.
- [ADR 0008 · Scoped terminal mutation receipts](adrs/0008-scoped-terminal-mutation-receipts.md) · K08 and K14 mutation and replay qualification.
- [ADR 0009 · Live roster continuation](adrs/0009-live-roster-continuation.md) · K09 and K15 roster and cursor qualification.
- [ADR 0010 · Mixed-version release and rollback](adrs/0010-mixed-version-release-and-rollback.md) · K31 and K36 cohort and release-pair qualification.
- [ADR 0011 · Diagnostic data and coverage](adrs/0011-diagnostic-data-and-coverage.md) · K18 and K32 telemetry and cleanup qualification.
