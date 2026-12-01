# MaPi Keto conversion roadmap

Qualify Ory Keto as MaPi's relationship authorization backend behind the private permission adapter. MaPi's Zitadel frontend, Hydra issuer, Kratos identity/session authority and Talos API-key authority remain adjacent integration boundaries. This standalone component roadmap is intended to feed a later MaPi application roadmap. [Source assessment](docs/assessment.md) · [Existing trackers](docs/existing-work.md)

The project owner reports Keto implementation underway. Candidate provenance remains open in [W-001](docs/github-issues.md#w-001). The December 1 reconciliation pinned the Ory source oracle, native MaPi authorization and owner fixtures, and the separate Hydra/PostgreSQL bridge precedent. Use these to qualify the candidate once its exact revision and artifact are available. The native oracle can proceed in parallel. The older Zitadel-only plans are historical context for this work. Current cross-owner, caller, Admin and release issues remain linked where their contracts still apply.

1. [Keto PoC](milestone/00-poc.md) reconciles the actual implementation baseline and captures the pinned REST oracle.
2. [Keto Prototype](milestone/01-prototype.md) proves scoped OPL behavior and transaction boundaries.
3. [Keto MVP](milestone/02-mvp.md) qualifies the first hosted Admin slice, including grant revocation, tenant isolation and honest empty lists.
4. [Keto Production](milestone/03-production.md) proves recovery and controlled authority switching in staging and delivers the component evidence package.

The first supported surface is the existing MaPi Admin grant creation, grant deletion and administrator listing scope in #148, plus the private checks they require. The proposed runtime preserves Keto's Go evaluator in Wasm behind a Worker and uses Hyperdrive with hosted PostgreSQL. An existing decision or counterexample may change that selection. [Engineering plan](PLAN.md) · [Compatibility matrix](docs/source-spec.md) · [Issue index](docs/github-issues.md)
