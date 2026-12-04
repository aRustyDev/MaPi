# Kratos Prototype · Integrate identity and sessions

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/19)

## Objective

Prove the identity-owner schema, browser seam and live session behavior using isolated fixtures and the existing delivery work.

## Exit gate

Two projects pass duplicate-ownership, interrupted-browser, missing-session and no-cache regressions. The retained ZITADEL frontend reaches the scoped Kratos adapter. The route and custody rules identify any pilot gaps.

## Evidence to date

The native v26.2.0 PostgreSQL test uses two organization databases to verify duplicate external IDs under separate owners, receipt replay and conflict, schema rejection, and rollback after a receipt write fails. Sibling projects share the organization owner mapping. Verified route selection and integration with the browser remain open. [Native PostgreSQL harness](https://github.com/aRustyDev/MaPi/blob/main/src/workers/kratos/identity-postgres.md)

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Define and verify the Kratos identity ownership and schema contract · after [W-001](../docs/github-issues.md#w-001), [W-002](../docs/github-issues.md#w-002) · [#214](https://github.com/aRustyDev/MaPi/issues/214)
2. [W-004](../docs/github-issues.md#w-004) Freeze the MaPi browser-to-Kratos flow contract · after [W-001](../docs/github-issues.md#w-001), [W-003](../docs/github-issues.md#w-003) · [#216](https://github.com/aRustyDev/MaPi/issues/216)
3. [W-005](../docs/github-issues.md#w-005) Verify fresh session reads and scoped session inventory at the Kratos boundary · after [W-003](../docs/github-issues.md#w-003), [W-004](../docs/github-issues.md#w-004) · [#219](https://github.com/aRustyDev/MaPi/issues/219)

## Existing tracking

- [#138](https://github.com/aRustyDev/mapi/issues/138) Private Workers/WASM deployment with PostgreSQL and Hyperdrive.
- [#142](https://github.com/aRustyDev/mapi/issues/142) Live Kratos session authority, grant-scoped Hydra cleanup and hosted race.
- [#143](https://github.com/aRustyDev/mapi/issues/143) Official ZITADEL login integration and hosted approved browser journeys.

## Browser and session evidence

The retained ZITADEL component passed against stock Kratos v26.2.0 and the workerd SQLite session store. The first live application read after direct revocation denied access. Separate local fixtures cover interrupted-submit fencing and scoped inventory. The combined browser harness exercises a foreign origin against one backend with fixture admission. [Local browser and session report](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md)

The local workerd route fixture verifies the origin, project, generation, organization and schema binding via MaPi's registry. Its separate synthetic browser backend proves that denied routes and owners dispatch no password submit. The real browser run and verified route fixture use different backend setups. [Verified route and owner admission](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#verified-route-and-owner-admission)

The two-project Chromium fixture uses MaPi's ProjectRegistry and persisted bindings to select independent stock Kratos databases. Both sign-ins passed along with interruption recovery, missing-session denial, exact inventory, copied-cookie rejection, and revocation isolation. The local run uses fixture account admission. [Two-project browser and registry evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-prototype-browser-sessions.md#two-isolated-project-backends)

## Phase plans

- [F-001 Identity, schema and owner mapping](../phase/01-prototype/f-001-identities.md)
- [F-002 Password and browser self-service](../phase/01-prototype/f-002-password-browser.md)
- [F-003 Session validity, logout and scoped lists](../phase/01-prototype/f-003-sessions.md)
- [C-001 Go/Wasm and transactional Postgres](../phase/01-prototype/c-001-runtime-persistence.md)
- [C-002 Scoped browser and session admission](../phase/01-prototype/c-002-browser-adapter.md)
- [C-003 Network authority and contract verification](../phase/01-prototype/c-003-scope-and-parity.md)
