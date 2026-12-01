# Hydra GitHub issues

This index tracks the new Hydra deliverables. [Existing implementation work](existing-work.md) retains its original issue numbers. Native blockers connect new work within this roadmap, and existing gates are linked in each issue body.

GitHub verified 4 issues, their titles, managed bodies, assignments, types, labels, and Priority, Uncertainty and Complexity. It also verified 5 native dependency links.

## Milestones

- [Phase 0 · Feasibility and adoption](../milestone/00-poc.md)
- [Phase 1 · Private issuer integration](../milestone/01-prototype.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/7)
- [Phase 2 · Hosted bearer issuer qualification](../milestone/02-mvp.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/8)
- [Phase 3 · Recovery and issuer release handoff](../milestone/03-production.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/9)

## Tracked work

| Work ID | Deliverable | Milestone | Phase plans | Native blockers | Existing gates | GitHub |
| --- | --- | --- | --- | --- | --- | --- |
| <a id="w-001"></a>W-001 | Gate Hydra release evidence on exact artifact identity | [Phase 1](../milestone/01-prototype.md) | [F-001](../phase/01-prototype/f-001-authorization-and-consent.md) · [F-002](../phase/01-prototype/f-002-code-and-refresh.md) · [F-004](../phase/01-prototype/f-004-logout-and-revocation.md) · [C-001](../phase/01-prototype/c-001-workers-runtime-and-provenance.md) · [C-002](../phase/01-prototype/c-002-private-binding-and-session-authority.md) · [C-003](../phase/01-prototype/c-003-token-release-fencing.md) | — | [#132](../docs/existing-work.md#issue-132) · [#163](../docs/existing-work.md#issue-163) · [#164](../docs/existing-work.md#issue-164) | [#190](https://github.com/aRustyDev/MaPi/issues/190) |
| <a id="w-002"></a>W-002 | Make Hydra issuer compatibility a versioned release contract | [Phase 2](../milestone/02-mvp.md) | [F-001](../phase/02-mvp/f-001-authorization-and-consent.md) · [F-002](../phase/02-mvp/f-002-code-and-refresh.md) · [F-003](../phase/02-mvp/f-003-issuer-keys-and-discovery.md) · [F-004](../phase/02-mvp/f-004-logout-and-revocation.md) · [F-005](../phase/02-mvp/f-005-project-client-boundaries.md) · [C-001](../phase/02-mvp/c-001-workers-runtime-and-provenance.md) · [C-002](../phase/02-mvp/c-002-private-binding-and-session-authority.md) · [C-003](../phase/02-mvp/c-003-token-release-fencing.md) · [C-004](../phase/02-mvp/c-004-issuer-verification.md) | [W-001](#w-001) | [#133](../docs/existing-work.md#issue-133) · [#134](../docs/existing-work.md#issue-134) · [#163](../docs/existing-work.md#issue-163) | [#191](https://github.com/aRustyDev/MaPi/issues/191) |
| <a id="w-003"></a>W-003 | Gate Hydra emergency signing-key retirement with verifier evidence | [Phase 3](../milestone/03-production.md) | [F-003](../phase/03-production/f-003-issuer-keys-and-discovery.md) · [C-004](../phase/03-production/c-004-issuer-verification.md) | [W-002](#w-002) | [#134](../docs/existing-work.md#issue-134) · [#135](../docs/existing-work.md#issue-135) · [#164](../docs/existing-work.md#issue-164) | [#192](https://github.com/aRustyDev/MaPi/issues/192) |
| <a id="w-004"></a>W-004 | Publish the Hydra-only production promotion and rollback handoff | [Phase 3](../milestone/03-production.md) | [F-003](../phase/03-production/f-003-issuer-keys-and-discovery.md) · [F-004](../phase/03-production/f-004-logout-and-revocation.md) · [F-005](../phase/03-production/f-005-project-client-boundaries.md) · [C-001](../phase/03-production/c-001-workers-runtime-and-provenance.md) · [C-004](../phase/03-production/c-004-issuer-verification.md) · [C-005](../phase/03-production/c-005-recovery-authorities-and-handoff.md) | [W-001](#w-001) · [W-002](#w-002) · [W-003](#w-003) | [#128](../docs/existing-work.md#issue-128) · [#135](../docs/existing-work.md#issue-135) · [#161](../docs/existing-work.md#issue-161) · [#162](../docs/existing-work.md#issue-162) · [#164](../docs/existing-work.md#issue-164) · [#165](../docs/existing-work.md#issue-165) · [#167](../docs/existing-work.md#issue-167) · [#168](../docs/existing-work.md#issue-168) · [#170](../docs/existing-work.md#issue-170) · [#189](../docs/existing-work.md#issue-189) | [#193](https://github.com/aRustyDev/MaPi/issues/193) |

## Published phase plans

Verified 23 rendered phase-plan links on 4 existing issues against 21 distinct files on `main`. [Published hydra roadmap](https://github.com/aRustyDev/MaPi/tree/9fcc88f9fda5cc4e3728218d3760b47065620191/.agents/plans/mapi/hydra)
