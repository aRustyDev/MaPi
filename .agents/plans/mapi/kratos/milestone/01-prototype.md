# Kratos Prototype · Integrate identity and sessions

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/19)

## Objective

Prove the identity-owner schema, browser seam and live session behavior using isolated fixtures and the existing delivery work.

## Exit gate

**Local Prototype complete.** Two projects passed duplicate-ownership, interrupted-browser, missing-session and uncached live session checks. The retained ZITADEL frontend reached the project-scoped Kratos adapter. The pilot dependencies below record the remaining routing, custody and hosting work.

| Gate | Verified behavior |
| --- | --- |
| Duplicate ownership and schema | The PostgreSQL harness verifies separate organization identities for the same identifier and a shared identity for sibling projects. The combined Chromium fixture verifies the same login identifier maps to distinct stock UUIDs and passwords in separate project backends. |
| Scoped browser recovery | MaPi's registry and persisted bindings select both backends. Each interrupted credential submit leaves the old flow unusable and a fresh ZITADEL flow succeeds. Foreign cookies and a stale route are denied. |
| Missing session and uncached authority | Both origins reject missing handles and read live stock WhoAmI. Direct revocation denies the targeted session on its next check and preserves the other project. |
| Scoped inventory and logout | Exact active session identities remain scoped. The local harness exercises pagination, empty results, revocation during a held read, and replayed browser logout with one durable cleanup intent. |

[Reproducible browser, ownership and session results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md)

## Identity ownership evidence

The native v26.2.0 PostgreSQL harness uses two organization databases. It reproduces duplicate external identifiers under separate owners, shared ownership for sibling projects, receipt replay and conflict, schema rejection and rollback after a receipt failure. The active password-owner lookup rechecks project, generation, organization, schema and credential association together. A changed identifier and a stale generation each deny the lookup. [Native PostgreSQL harness](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/identity-postgres.md) · [Scoped owner query](https://github.com/aRustyDev/MaPi/pull/317)

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Define and verify the Kratos identity ownership and schema contract · after [W-001](../docs/github-issues.md#w-001), [W-002](../docs/github-issues.md#w-002) · [#214](https://github.com/aRustyDev/MaPi/issues/214)
2. [W-004](../docs/github-issues.md#w-004) Freeze the MaPi browser-to-Kratos flow contract · after [W-001](../docs/github-issues.md#w-001), [W-003](../docs/github-issues.md#w-003) · [#216](https://github.com/aRustyDev/MaPi/issues/216)
3. [W-005](../docs/github-issues.md#w-005) Verify fresh session reads and scoped session inventory at the Kratos boundary · after [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#219](https://github.com/aRustyDev/MaPi/issues/219)

## Existing tracking

- [#138](https://github.com/aRustyDev/mapi/issues/138) Private Workers/WASM deployment with PostgreSQL and Hyperdrive.
- [#142](https://github.com/aRustyDev/mapi/issues/142) Live Kratos session authority, grant-scoped Hydra cleanup and hosted race.
- [#143](https://github.com/aRustyDev/mapi/issues/143) Official ZITADEL login integration and hosted approved browser journeys.

## Browser and session evidence

The two-project Chromium harness uses MaPi's ProjectRegistry and persisted bindings to select independent stock Kratos SQLite databases. The retained ZITADEL component completed both password flows. Both origins denied missing sessions and recovered with a fresh browser flow after an interruption. Copied cookies and stale routes were denied. Scoped inventory contained the exact live session IDs, and the first application read after direct revocation denied the affected session while its neighbor stayed active. The browser harness uses isolated owner rows backed by live stock Admin identity checks. [Two-project browser and registry evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#two-isolated-project-backends)

The workerd scope fixtures check project ownership before dispatch and use an identity admission epoch before issuing a continuation. Controlled disable and re-enable races deny held browser and application results. The final inventory release checks the requester and candidate bindings again. [Verified route and owner admission](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#verified-route-and-owner-admission) · [Local session fence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#disable-and-re-enable-session-race)

## Pilot dependencies

The chosen private staging target is the existing Woven Neon project. Database provisioning, isolated engine and ingress deployment, stock lifecycle integration and cleanup of unreleased upstream sessions each have tracking. [Private staging](https://github.com/aRustyDev/MaPi/issues/138) · [Session integration](https://github.com/aRustyDev/MaPi/issues/142) · [Unreleased Kratos sessions](https://github.com/aRustyDev/MaPi/issues/306) · [Inactive-session inventory and pagination](https://github.com/aRustyDev/MaPi/issues/330)

## Phase plans

- [F-001 Identity, schema and owner mapping](../phase/01-prototype/f-001-identities.md)
- [F-002 Password and browser self-service](../phase/01-prototype/f-002-password-browser.md)
- [F-003 Session validity, logout and scoped lists](../phase/01-prototype/f-003-sessions.md)
- [C-001 Go/Wasm and transactional Postgres](../phase/01-prototype/c-001-runtime-persistence.md)
- [C-002 Scoped browser and session admission](../phase/01-prototype/c-002-browser-adapter.md)
- [C-003 Network authority and contract verification](../phase/01-prototype/c-003-scope-and-parity.md)
