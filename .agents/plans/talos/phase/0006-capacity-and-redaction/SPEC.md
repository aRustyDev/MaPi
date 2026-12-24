# W-006 specification · Hosted capacity, freshness, and redaction

C-002, C-003, C-004, F-003, F-004 · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## W-006-A · Prepare load tools and exact evidence plan

Preparation can run in parallel with W-005-B through D. The scheduled workload is 10,000 keys, 7,000/3,000, 100 total verify arrivals per second for 30 minutes. Start #199 relays and hosted traffic only after W-005-D, approved workload/telemetry window and exact preflight prerequisites.

**Observable contract**

- The manifest can reproduce profile, scheduler parameters, probes, source/artifact pins, allowed relay endpoints and the exact reporting thresholds.
- Local doubles and authorized evidence reads can proceed. Hosted load requires W-005-D, an approved workload and telemetry window, and a reconciled exact profile.
- Rehearse preflight rejection, schedule persistence, late versus concurrency misses, strict failure labels, interruption and same-profile reconciliation. Name the load writer, observer, exact window, region, artifact identities and evidence required to start.

**Negative cases**

- Unbounded or unauthenticated live operations, missing cold/SQL/cost telemetry, imprecise targets, or unreviewed scheduler semantics block the run.

**Example** At 100 arrivals/s for 1,800 seconds, the scheduler must account for all 180,000 slots across successes, attempts, errors and missed categories.

Reviewed run manifest, preflight and observation checklist. [Stage plan and prompt](prompts/goal-a-prepare-capacity-evidence.md)

## W-006-B · Run full load and held-revocation probes

Apply [ADR 0018](../../adrs/0018-registry-continuity.md). Record strict lifetime, durable authorization and traffic separately for each window. Only verified Registry reconstruction may pass despite a strict lifetime failure. Owner restarts, evidence gaps and missed slots still fail the window.

The successor fixture authenticates the exact accepted admission build and uses an exclusive protected journal. Control probes must be attributable apart from scheduled traffic.

**Observable contract**

- A candidate full run has the required profile and schedule, traceable attempts and misses, valid continuity/postflight checks and verified key/grant retirement.
- Fresh and stale-held denial after acknowledgments is independently visible and rejected cases produce zero unauthorized effects.
- Reconcile all 180,000 slots to attempts plus misses, and attempts to successes plus errors, including drain. In both projects record hold, revoke acknowledgment, first fresh denial and released stale denial. Correlate injected failures with the authorized same-pin isolated effects matrix. Retain strict result, owner observations, pre/post inventories, uninterrupted deployment history and cleanup.

**Negative cases**

- Version drift, incomplete schedule, stale allow, missing fault proof or unverified cleanup prevents qualification. Preserve the failed run and its reason.

**Example** 52,605 concurrency misses would be recorded as misses even if all requests that reached the handler stayed correctly authorized.

Protected schedule and protocol results, journals, continuity record and held-revocation evidence. [Stage plan and prompt](prompts/goal-b-run-exact-full-profile.md)

## W-006-C · Collect redaction, audit and runtime evidence

Prepare the observer offline. Capture alongside the authorized W-006-B run and analyze its recorded UTC interval afterward. Reuse exact tracing-disabled audit evidence or complete a separate pre-load audit.

**Observable contract**

- Pinned measurements reconcile to the load window with scope, units and known sampling limits. Raw telemetry and identifiers stay in the protected evidence.
- Durable scoped lifecycle evidence remains observable with tracing disabled, and no sampled credentials are disclosed.
- Attribute invocation rows to exact Worker/owning-Worker versions. Scope periodic memory, storage and billing by namespace and UTC window. Record missing or mismatched groups and capture coverage. Scan bounded tails with real disposable and invalid canaries. Verify durable issue/rotate/revoke readback with tracing off on Talos and its control.

**Negative cases**

- Redaction failure, missing durable lifecycle readback, uncertain measurement scope or unreconciled audit keys prevents stage acceptance.

**Example** Cloudflare reports memory per isolate, possibly shared by several objects. Compare that scope with local per-reactor linear memory explicitly.

Sanitized metrics/audit dataset and protected raw capture index. [Stage plan and prompt](prompts/goal-c-collect-redaction-and-runtime.md)

## W-006-D · Decide the capacity and MVP gate

Prior full and small profile results are evidence, with capacity and latency misses carried forward. A smaller pilot is a diagnostic until a named owner approves a measured cohort limit.

**Observable contract**

- W-006 passes only with supported hosted evidence for the agreed thresholds or a specific approved measured cohort and zero false allows/rejected mutations.
- Every acceptance criterion has a current artifact and a known authority. Unmet criteria produce HOLD with named next action.
- Compare achieved 100/s, warm regional p95 ≤150 ms, ≥25% memory headroom, the proposed 55 MiB uncompressed bundle target and zero false allows/rejected effects. Explain p99, errors, startup, SQL and cost. Any reduced cohort needs its own measured limits and explicit owner acceptance.

**Negative cases**

- An unapproved reduction, metric substitution, missing exact build/audit evidence, or an attempted GO with a failed hard fence blocks release.

**Example** A fully completed 3/s diagnostic can inform a proposed cap. It cannot turn a failed 100/s result into the full-profile pass.

Decision memo, report links, and explicit release bounds or remediation list. [Stage plan and prompt](prompts/goal-d-decide-mvp-capacity-gate.md)
