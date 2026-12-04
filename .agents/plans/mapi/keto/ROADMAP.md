# MaPi Keto conversion roadmap

Qualify Ory Keto as MaPi's relationship authorization backend behind the private permission adapter. MaPi's Zitadel frontend, Hydra issuer, Kratos identity/session authority and Talos API-key authority remain adjacent integration boundaries. This standalone component roadmap is intended to feed a later MaPi application roadmap. [Source assessment](docs/assessment.md) · [Existing trackers](docs/existing-work.md)

The indexed private candidate and pinned SQLite native oracle have published, reproducible evidence. The private storage decision selects SQLite Durable Objects. Broader adoption and alternate PostgreSQL qualification remain separate. [Candidate evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/keto-prototype-qualification.md) · [Storage decision](https://github.com/aRustyDev/MaPi/blob/main/docs/src/decisions/keto-private-staging.md)

1. [Keto PoC](milestone/00-poc.md) reconciles the actual implementation baseline and captures the pinned REST oracle.
2. [Keto Prototype](milestone/01-prototype.md) proves scoped OPL behavior and transaction boundaries.
3. [Keto MVP](milestone/02-mvp.md) qualifies the first hosted Admin slice, including grant revocation, tenant isolation and honest empty lists.
4. [Keto Production](milestone/03-production.md) proves recovery and controlled authority switching in staging and delivers the component evidence package.

The first supported surface is the existing MaPi Admin grant creation, grant deletion and administrator listing scope in #148, plus the private checks they require. The selected private runtime preserves Keto's Go evaluator in Wasm behind a Worker and gives each project graph an owning SQLite Durable Object. The alternate PostgreSQL profile uses Hyperdrive. [Engineering plan](PLAN.md) · [Compatibility matrix](docs/source-spec.md) · [Issue index](docs/github-issues.md)
