# MaPi Keto conversion roadmap

Qualify Ory Keto as MaPi's relationship authorization backend behind the private permission adapter. MaPi's Zitadel frontend, Hydra issuer, Kratos identity/session authority and Talos API-key authority remain adjacent integration boundaries. This standalone component roadmap is intended to feed a later MaPi application roadmap. [Source assessment](docs/assessment.md) · [Existing trackers](docs/existing-work.md)

The recorded W-001 closure establishes provenance for the selected private SQLite candidate. Each later candidate needs its own manifest. The December 1 reconciliation pinned the Ory source oracle, MaPi owner fixtures and the Hydra/PostgreSQL comparison precedent. [Candidate and phase evidence](../../../docs/reports/keto/phase-roadmap-review.md) · [W-001](docs/github-issues.md#w-001)

1. [Keto PoC](milestone/00-poc.md) reconciles the actual implementation baseline and captures the pinned REST oracle.
2. [Keto Prototype](milestone/01-prototype.md) proves scoped OPL behavior and transaction boundaries.
3. [Keto MVP](milestone/02-mvp.md) qualifies the first hosted Admin slice, including grant revocation, tenant isolation and honest empty lists.
4. [Keto Production](milestone/03-production.md) proves recovery and controlled authority switching in staging and delivers the component evidence package.

The first product scope is MaPi Admin grant creation, grant deletion and administrator listing in #148, plus the private checks they require. The pinned Go/Wasm runtime uses SQLite Durable Objects for the approved Prototype and private-staging MVP. Hosted PostgreSQL through Hyperdrive remains an alternate profile for wider adoption. [Private-staging decision](../../../docs/src/adrs/keto/private-staging.md) · [Wider adoption K38](delivery-roadmap/issue-tasks.md#task-k38) · [Compatibility matrix](docs/source-spec.md) · [Issue index](docs/github-issues.md)

The [six proposed ADR gates in dependency order](delivery-roadmap/index.md#gate-adr-dependencies) link the wider-delivery comparison, browser admission, parallel receipt and roster tests, release-pair qualification, and diagnostic sign-off to their owners and evidence. The [closure matrix](delivery-roadmap/adr-closure-matrix.md) maps each gate to verified results, outstanding tests, approvals and existing issues.

## Wasm runtime selection

The first-tranche Rust/Wasm candidate passed local correctness on the existing private split Admin owner and the enrolled grant and roster policies. Keep the measured input pins and evidence with the candidate. Hosted composition, capacity, and wider adoption remain open under their existing owners. [First-tranche qualification](../../../docs/src/reports/keto-rust-wasm-first-tranche.md)

## Open cleanup gaps

Reviewed December 8, 2026 against live GitHub issue assignments and comments, the project storage decision, and the Keto ADR register. The project approval covers SQLite Durable Objects for the synthetic Prototype and private-staging MVP. @aRustyDev owns the still-open wider adoption decision. The reviewed records leave cleanup custody and the production retention schedule open. [Private-staging approval](https://github.com/aRustyDev/MaPi/issues/150#issuecomment-7401790842) · [Wider adoption #150](https://github.com/aRustyDev/MaPi/issues/150) · [Plan ADR register](adrs/README.md)

| Stage | Confirmed scope or owner | Open sign-off |
| --- | --- | --- |
| PoC | #277 specifies signal-driven teardown for the indexed soak harness and is unassigned. | Project Authority needs to name a local harness maintainer and accept independent readback from the PoC interruption tests. [PoC closeout](delivery/implementation-roadmap.md#cleanup-poc-interruption) · [#277](https://github.com/aRustyDev/MaPi/issues/277) |
| Private-staging MVP | Sol owns D3 hold-lift and capacity sign-off. #244 and #290 define when their distinct indexed fixtures can be removed. | Control needs a named staging operator, identity and data custodians, and an independent verifier. They sign fixture disposition for the original and retry attempts separately from ordinary restoration. [Staging sign-off](delivery/implementation-roadmap.md#cleanup-staging-disposition) · [D3 decision record](https://github.com/aRustyDev/MaPi/blob/f382595459cedc4b289d1512dd964b4c812aaeb4/.agents/plans/keto/keto-d3-hold-lift.md#L118) |
| Production | #100 sets a rolling 90-day window from commit for tenant-visible product audit. Production custody, archive, diagnostics and recovery windows remain open. | Product approves the recovery promise and business retention. Security approves custody and names key custodians. Storage, Operations and Release qualify and sign the candidate and its retirement evidence. [Production sign-offs](delivery/implementation-roadmap.md#cleanup-retention-signoffs) · [#100](https://github.com/aRustyDev/MaPi/issues/100) |

[Draft approval packets](delivery/cleanup-approval-packets.md) · [Cleanup review and observed evidence](../../../docs/reports/keto/cleanup-awareness-review.md) · [Artifact retirement register](delivery/transitional-work.md#cleanup-tasks-by-evidence-window)

<!-- OBS-v1 -->
## Worker observability acceptance

Each active role inherits the stage-specific signal contract and operation proof. Embedded work uses the serving host. Preserve explicitly disabled roles and document their activation gate. See [Keto OBS-v1](observability.md#task-observe).
