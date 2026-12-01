# F-004 Console SPA, project bootstrap and sign-in

[Inventory](../../FEATURES.md#f-004) · [Milestone](../../milestone/01-login.md)

## Delivery

Pair immutable Console and login assets with version-specific navigation and fallback behavior.

## Builds on

Start from the [pinned references and compared proofs](../../docs/assessment.md#verified-evidence). Pinned scripts and runtime read model.

## Implementation steps

1. Build login and Console from the pinned component and lockfile. Bind an asset manifest, routing behavior, CSP and runtime schema to each deployed version. Add a mixed-version browser test that detects stale HTML, wrong MIME, hashed asset delivery and API fallback mistakes. Reuse the existing static mount work.

## Acceptance evidence

- [W-003](../../docs/github-issues.md#w-003) Qualify versioned login and Console asset delivery. Canonical redirect is 308. Deep route gives shell. Missing asset and API get their own 404. Asset MIME and CSP match each complete build. HTML and runtime stay no-store.

[Fixture setup and expected outcomes](../../docs/source-spec.md#compatibility-and-acceptance-matrix)

## Issues and blockers

- [W-003](../../docs/github-issues.md#w-003) Qualify versioned login and Console asset delivery. Waits on [W-001](../../docs/github-issues.md#w-001).

**Open question** Native bootstrap and owner route differences. **Delivery gate** Current auth and routing readiness.

## Related milestones

[Hosted Console and scoped administration](../../phase/02-console/f-004-console-shell.md) · [Frontend release and handoff](../../phase/03-release/f-004-console-shell.md)
