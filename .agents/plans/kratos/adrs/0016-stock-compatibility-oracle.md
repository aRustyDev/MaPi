---
status: accepted
scope: plan
---

# ADR 0016 · Stock compatibility oracle

Compare stock Kratos v1.3.1 (`36e624c716e45ab405599c71b42c384dd45bdfbb`) and v26.2.0 (`9d7085948039ffb8960160d4979f71527b5cf4d5`) with the same strategy flags, schema and synthetic identity. The older release reproduces the stock Hydra fixture. Use v26.2.0 as the reference for new adapter and runtime comparisons. Preserve browser redirects, cookie attributes, flow nodes, CSRF, success and typed errors. Capture native JSON flows as a comparison control. MaPi exposes the admitted browser routes only. [Stock differential and pin ledger](../phase/0001-stock-contract/spec.md) · [Version comparison fixture](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#compare-the-stock-versions)

This gives adapter changes a reproducible baseline when the stock releases differ. Replay the bounded login and revoke cases on disposable PostgreSQL and SQLite Durable Objects and record results separately for each backend and environment. Staging uses the separately approved PostgreSQL profile. [Runtime PoC](../phase/0002-runtime-poc/spec.md) · [Project staging decision](../../../../docs/src/adrs/kratos/private-staging.md)
