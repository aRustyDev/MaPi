# ZITADEL · 02 Hosted Console and scoped administration

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/24)

## Objective

Integrate the supported ZITADEL Console screens with authorized MaPi APIs and Keto decisions.

## Exit gate

Both test projects pass real sign-in, scoped list and detail, visible grant changes and immediate permission loss. Direct routes and stale tabs remain protected. The Talos UI study is optional.

## Issue sequence

1. [W-007](../docs/github-issues.md#w-007) Compose the ZITADEL Console runtime with MaPi authorities · waits on [W-003](../docs/github-issues.md#w-003), [W-005](../docs/github-issues.md#w-005) · [#226](https://github.com/aRustyDev/MaPi/issues/226)
2. [W-008](../docs/github-issues.md#w-008) Qualify scoped Console user lists and detail screens · waits on [W-006](../docs/github-issues.md#w-006), [W-007](../docs/github-issues.md#w-007) · [#228](https://github.com/aRustyDev/MaPi/issues/228)
3. [W-010](../docs/github-issues.md#w-010) Decide the initial Talos API-key experience in the ZITADEL Console · waits on [W-007](../docs/github-issues.md#w-007) · [#230](https://github.com/aRustyDev/MaPi/issues/230)
4. [W-009](../docs/github-issues.md#w-009) Qualify ZITADEL Console delegated-admin journeys · waits on [W-007](../docs/github-issues.md#w-007), [W-008](../docs/github-issues.md#w-008) · [#233](https://github.com/aRustyDev/MaPi/issues/233)

The Talos screen study is independent from users and delegated administration after Console runtime is in place.

## Phase plans

- [F-004 Console SPA, project bootstrap and sign-in](../phase/02-console/f-004-console-shell.md)
- [F-005 Scoped Console users list and detail](../phase/02-console/f-005-console-users.md)
- [F-006 Delegated administrator experience](../phase/02-console/f-006-console-administration.md)
- [F-007 Optional API-key experience](../phase/02-console/f-007-api-key-experience.md)
- [C-001 Static Assets, same-origin routing and builds](../phase/02-console/c-001-assets-origin.md)
- [C-003 Console runtime and scoped API projection](../phase/02-console/c-003-admin-adapter.md)
- [C-004 Fault coverage, telemetry and release reversibility](../phase/02-console/c-004-evidence-lifecycle.md)
