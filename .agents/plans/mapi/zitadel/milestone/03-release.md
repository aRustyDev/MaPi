# ZITADEL · 03 Frontend release and handoff

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/25)

## Objective

Qualify the exact frontend artifact and exercise rollback while the Ory authorities remain in place.

## Exit gate

The artifact passes the supported browser suite, hosted performance and telemetry checks and an isolated frontend-only rollback. The application roadmap gets the evidence bundle and named outstanding dependencies.

## Issue sequence

1. [W-011](../docs/github-issues.md#w-011) Qualify one exact ZITADEL frontend release candidate · waits on [W-005](../docs/github-issues.md#w-005), [W-006](../docs/github-issues.md#w-006), [W-008](../docs/github-issues.md#w-008), [W-009](../docs/github-issues.md#w-009) · [#234](https://github.com/aRustyDev/MaPi/issues/234)
2. [W-012](../docs/github-issues.md#w-012) Rehearse ZITADEL frontend rollback and hand off release evidence · waits on [W-011](../docs/github-issues.md#w-011) · [#235](https://github.com/aRustyDev/MaPi/issues/235)

The combined release consumes this milestone’s evidence and retains its own decision and recovery gates.

## Phase plans

- [F-001 Official login and RP return](../phase/03-release/f-001-official-login.md)
- [F-002 Session status, browser lifecycle and logout](../phase/03-release/f-002-browser-session.md)
- [F-003 Selected account journeys](../phase/03-release/f-003-account-journeys.md)
- [F-004 Console SPA, project bootstrap and sign-in](../phase/03-release/f-004-console-shell.md)
- [F-005 Scoped Console users list and detail](../phase/03-release/f-005-console-users.md)
- [F-006 Delegated administrator experience](../phase/03-release/f-006-console-administration.md)
- [C-001 Static Assets, same-origin routing and builds](../phase/03-release/c-001-assets-origin.md)
- [C-002 Browser adapter and authority contracts](../phase/03-release/c-002-identity-adapter.md)
- [C-003 Console runtime and scoped API projection](../phase/03-release/c-003-admin-adapter.md)
- [C-004 Fault coverage, telemetry and release reversibility](../phase/03-release/c-004-evidence-lifecycle.md)
