# ZITADEL · 01 Hosted login and account experience

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/23)

## Objective

Qualify a two-project browser flow on the official login component with Hydra and Kratos boundaries.

## Exit gate

A hosted synthetic candidate completes successful and failed journeys, cookie and CSRF tests, supported account paths and the stale-session matrix. Backend gates remain owned by the referenced issues.

## Issue sequence

1. [W-003](../docs/github-issues.md#w-003) Qualify versioned login and Console asset delivery · waits on [W-001](../docs/github-issues.md#w-001) · [#218](https://github.com/aRustyDev/MaPi/issues/218)
2. [W-004](../docs/github-issues.md#w-004) Qualify the ZITADEL browser journey across Hydra and Kratos · waits on [W-002](../docs/github-issues.md#w-002), [W-003](../docs/github-issues.md#w-003) · [#220](https://github.com/aRustyDev/MaPi/issues/220)
3. [W-005](../docs/github-issues.md#w-005) Qualify browser state across logout, revocation, and ambiguous replies · waits on [W-004](../docs/github-issues.md#w-004) · [#222](https://github.com/aRustyDev/MaPi/issues/222)
4. [W-006](../docs/github-issues.md#w-006) Gate the selected ZITADEL account screens on Kratos capabilities · waits on [W-002](../docs/github-issues.md#w-002), [W-004](../docs/github-issues.md#w-004) · [#224](https://github.com/aRustyDev/MaPi/issues/224)

The asset version check and adapter fixtures can advance independently. Use hosted authority evidence only after its current gate passes.

## Phase plans

- [F-001 Official login and RP return](../phase/01-login/f-001-official-login.md)
- [F-002 Session status, browser lifecycle and logout](../phase/01-login/f-002-browser-session.md)
- [F-003 Selected account journeys](../phase/01-login/f-003-account-journeys.md)
- [F-004 Console SPA, project bootstrap and sign-in](../phase/01-login/f-004-console-shell.md)
- [C-001 Static Assets, same-origin routing and builds](../phase/01-login/c-001-assets-origin.md)
- [C-002 Browser adapter and authority contracts](../phase/01-login/c-002-identity-adapter.md)
- [C-004 Fault coverage, telemetry and release reversibility](../phase/01-login/c-004-evidence-lifecycle.md)
