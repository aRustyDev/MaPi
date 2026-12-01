# 01 · Prototype

Qualify runtime limits, exact storage behavior, isolated tenancy and a fenced move on representative fixtures.

[GitHub milestone #2](https://github.com/aRustyDev/MaPi/milestone/2) · [Historical MaPi plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/01-prototype/roadmap.md)

## Exit gate

Final artifact provenance, owner storage integrity, writer drain, independent archive and isolated rehearsal pass. Use 55 MiB uncompressed and 750 ms startup validation budgets, plus 3.5 s warm sign-in p95 unless an explicitly scoped exception is recorded. An actual singleton cutover stays behind #21.

## Issue sequence

Close runtime and data integrity before the representative rehearsal and the separately authorized singleton gate.

| Sequence | Existing issues and component gates |
| --- | --- |
| 1 | [#4](../docs/existing-work.md#issue-4), [#1](../docs/existing-work.md#issue-1), [#7](../docs/existing-work.md#issue-7), [#8](../docs/existing-work.md#issue-8), [#9](../docs/existing-work.md#issue-9), [#10](../docs/existing-work.md#issue-10), [#11](../docs/existing-work.md#issue-11), [#12](../docs/existing-work.md#issue-12) |
| 2 | [#13](../docs/existing-work.md#issue-13), [#14](../docs/existing-work.md#issue-14), [#15](../docs/existing-work.md#issue-15), [#16](../docs/existing-work.md#issue-16), [#17](../docs/existing-work.md#issue-17), [#18](../docs/existing-work.md#issue-18), [#19](../docs/existing-work.md#issue-19) |
| 3 | [#20](../docs/existing-work.md#issue-20), [#22](../docs/existing-work.md#issue-22), [#21](../docs/existing-work.md#issue-21) |
| 4 | [#154](../docs/existing-work.md#issue-154) |

Groups show planning order. Existing issues retain their own milestone, ownership and native dependencies. See [existing work](../docs/existing-work.md) for the issue inventory.

## Private interfaces

Freeze the frontend/identity handoff with [#216](https://github.com/aRustyDev/MaPi/issues/216) · [#217](https://github.com/aRustyDev/MaPi/issues/217), qualify Keto scoped policy under [#205](https://github.com/aRustyDev/MaPi/issues/205), and collect the Talos interface and source basis under [#194](https://github.com/aRustyDev/MaPi/issues/194). Keep project registry and owner checks accountable to the existing runtime issues. [Cross-workstream blockers](../docs/workstream-dependencies.md)

## Feature and capability phase plans

| Phase plan | Objective | Selected tracked work |
| --- | --- | --- |
| [F-004](../phase/01-prototype/f-004-project-isolation.md) · Tenant provisioning, origin routing and project isolation | Qualify project routing and the singleton-move gate. | [#13](../docs/existing-work.md#issue-13), [#14](../docs/existing-work.md#issue-14), [#15](../docs/existing-work.md#issue-15), [#16](../docs/existing-work.md#issue-16) |
| [F-008](../phase/01-prototype/f-008-audit-and-events.md) · Durable mutation audit, event history and retention | Qualify bounded historical audit reconciliation through owner movement. | [#14](../docs/existing-work.md#issue-14), [#15](../docs/existing-work.md#issue-15), [#19](../docs/existing-work.md#issue-19) |
| [F-011](../phase/01-prototype/f-011-operating-and-recovery.md) · Portable operations, recovery, and release readiness | Close the selected candidate's runtime and independent recovery gates. | [#1](../docs/existing-work.md#issue-1), [#4](../docs/existing-work.md#issue-4), [#5](../docs/existing-work.md#issue-5), [#6](../docs/existing-work.md#issue-6) |
| [C-001](../phase/01-prototype/c-001-worker-ingress-and-assets.md) · Worker ingress, Static Assets and scoped routing | Prove asset and ingress separation. | [#29](../docs/existing-work.md#issue-29), [#30](../docs/existing-work.md#issue-30), [#31](../docs/existing-work.md#issue-31), [#33](../docs/existing-work.md#issue-33) |
| [C-002](../phase/01-prototype/c-002-sqlite-owner-and-bridge.md) · Project owner, exact SQLite and transaction bridge | Qualify bounded SQLite and authoritative movement. | [#8](../docs/existing-work.md#issue-8), [#9](../docs/existing-work.md#issue-9), [#10](../docs/existing-work.md#issue-10), [#11](../docs/existing-work.md#issue-11) |
| [C-003](../phase/01-prototype/c-003-wasm-and-postgres.md) · Go/Wasm Worker runtimes and Postgres transaction affinity | Prove candidate runtime capacity and exact bridge semantics. | [#1](../docs/existing-work.md#issue-1), [#4](../docs/existing-work.md#issue-4), [#5](../docs/existing-work.md#issue-5), [#8](../docs/existing-work.md#issue-8) |
| [C-010](../phase/01-prototype/c-010-telemetry-and-envelopes.md) · Redacted traces, metrics, alerts and load envelope | Record scoped runtime evidence without putting a sink on the commit path. | [#4](../docs/existing-work.md#issue-4), [#6](../docs/existing-work.md#issue-6), [#22](../docs/existing-work.md#issue-22) |
| [C-011](../phase/01-prototype/c-011-recovery-and-ownership.md) · Fenced migration, independent recovery and reopening | Prove independent custody, mutation fencing and authoritative reopening. | [#15](../docs/existing-work.md#issue-15), [#16](../docs/existing-work.md#issue-16), [#17](../docs/existing-work.md#issue-17), [#18](../docs/existing-work.md#issue-18) |
| [C-013](../phase/01-prototype/c-013-artifact-provenance.md) · Reproducible candidate, pins and deployment provenance | Bind final Phase 1 measurements to the actual deploying artifact. | [#4](../docs/existing-work.md#issue-4), [#22](../docs/existing-work.md#issue-22), [#31](../docs/existing-work.md#issue-31), [#154](../docs/existing-work.md#issue-154) |

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [Issue index](../docs/github-issues.md)
