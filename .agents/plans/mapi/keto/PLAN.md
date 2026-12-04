# Keto engineering plan

## Request and mutation path

1. MaPi ingress authenticates the caller using the current session or bearer authority. Bind trusted tenant, project, principal, action and resource. Require CSRF for applicable cookie-authenticated mutations. Derive scope from verified claims and project authority rather than request input alone.
2. The private binding evaluates the pinned Keto policy version against the scoped PostgreSQL graph. It returns allow, deny or unavailable. An error, uncertain scope, expired version or incomplete graph blocks the protected action. Preserve cancellation across the Worker, Wasm bridge and SQL statement.
3. For Admin mutations, the target project's owner rechecks authorization at the actual commit. Use the authoritative grant generation and preserve exactly one terminal outcome and product audit. A retry carrying the same scoped mutation key consults the stored outcome. Never blindly resubmit after a transport timeout.
4. Return a public success only when the scoped grant effect and promised audit can be read back and the later fresh-decision requirement holds. Recovery reconciles Postgres tuples and MaPi owner records before the graph is available again. [Recovery contract](docs/recovery.md)

Local native Nextgen session and grant integration is recorded in the [native Admin owner local report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/native-admin-owner-local.md). Keto co-compilation, hosted verification, concurrent commit-fence testing, and release gates remain open.

## Critical path and handoff

The existing #146 model and candidate reconciliation can proceed independently of the source oracle. Reuse the pinned native MaPi permission path, local owner fixtures and Hydra bridge harness as comparison evidence. The Keto implementation revision is the outstanding input for candidate-dependent tests. [Evidence and remaining work](docs/assessment.md#implementation-evidence-and-remaining-work) Runtime sealing and OPL parity converge before hosted integration. Existing #140 owns the private Worker and migrations, #149 owns the timeboxed feasibility report, and #148 owns Admin integration. New work supplies distinct observable exit gates. Review the adoption/production disposition in #150 against actual progress without restarting the work. [Existing work](docs/existing-work.md)

Use a pinned native upstream and local Worker fixture at PoC and Prototype. Run hosted qualification and isolated recovery when the work is implemented and the appropriate environment is approved. Do not change live routing in a rehearsal. Product rollout remains in the application track. [Keto milestones](ROADMAP.md) · [Telemetry](docs/telemetry.md)

## Candidate capacity gate

Proposed qualifying fixture is two tenants with two independent projects each and 25,000 active tuples per project. Drive the hot project for 30 minutes with 15 point checks/s, two Admin list requests/s and one grant mutation/s. Mix direct edges, shallow inheritance, deliberate upper-depth and candidate caps, and a concurrent cold project. Initial same-region test targets are p95 ≤125 ms for checks and ≤400 ms for acknowledged admin writes, with at least 25% isolate memory headroom. Record concurrent connection/pool budget, active SQL work, CPU, startup, bundle bytes and actual tenant skew. The selected provider, regions, workload and measured results govern the release envelope. [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) · [Hyperdrive architecture](https://developers.cloudflare.com/hyperdrive/concepts/how-hyperdrive-works/)

Treat cross-project traversal, expanded public API parity and product-wide rollout as separate decisions. The Keto operation receipts are scoped to tenant, project, logical dataset epoch, authorized stable principal, action and caller key. Authority generation governs admission and commit independently. Verify resumed requests still have permission before returning protected result details.
