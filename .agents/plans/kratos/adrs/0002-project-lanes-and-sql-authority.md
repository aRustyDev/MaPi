---
status: proposed
date: 2026-12-08
---

# ADR 0002 · Project-scoped PostgreSQL authority

**Review owners** · Engine and Control owners

**Bindings** · B02, B08, B11, B12, B18, B19

## Context

The same identifier can occur in a foreign organization. Choosing the wrong owner at login could send a password to that owner. The PoC’s PostgreSQL and SQLite DO profiles establish separate fixture results. Private staging already selected durable PostgreSQL with separate migration and runtime roles. [Staging authority](../AUTH.md) · [Engine stages](../../../../docs/src/kratos/workers/engine.md#poc)

## Decision outcome

Bind one PostgreSQL authority lane per pilot project. Control resolves origin, organization, project, network, database, schema and generation from its registry/scope stores. Browser & Session sends the normalized identifier and trusted lane to the B08 owner-read entrypoint. Before submitting a password, Browser & Session must resolve a unique credential owner and use that owner’s separate browser entrypoint. An absent, foreign or ambiguous owner denies admission. By default the project’s Engine lane owns identity, credentials, canonical flow/session/device rows, jobs and mutation receipts. The enrolled-account exception below changes where the credential and its epoch are held. Use lane-specific roles and cache-disabled, hostname-verified Hyperdrive to the current primary. Private operator list/detail and mutation/maintenance use separate grants.

Under proposed Option 1 for the private MVP’s enrolled shared accounts, resolve the verified membership to the organization's designated Engine credential owner before submitting a password. That owner holds the shared credential and credential epoch. Each project owns its sessions and checks membership, epoch and reset hold at admission and release. A sibling that cannot verify freshness denies access for that identity. [Proposed sibling reset ADR 0014](0014-sibling-project-password-reset.md#recommended-direction)

## Alternatives and trade-offs

SQLite DO authority remains a disposable comparison profile. Consolidating projects into one database could reduce provisioning cost, but requires evidence for identifier uniqueness, query and mutation scoping, and credential isolation. Browser coordination DOs cannot supply canonical identity or session state.

## Consequences and qualification

Separate lanes require independent migrations, grants and readbacks. Milestone 0003 rejects foreign or stale owners and conflicting idempotent retries. Milestone 0006 pins both primaries and rollback targets. Milestone 0008 qualifies scoped read-only projections. Each write or maintenance method needs separate authority. An uncertain generation holds the affected lane. [Owner gate](../delivery/implementation-tasks.md#task-ownership) · [Operator gate](../delivery/implementation-tasks.md#task-operator) · [Store inventory](../delivery/roadmap/binding-matrix.md#b11)
