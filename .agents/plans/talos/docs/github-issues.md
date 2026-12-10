# GitHub issue index

The Talos plan uses its own work IDs and milestones. The [manifest](github-issues.json) records proposed metadata and in-plan blocker edges.

GitHub confirmed 8 issue numbers, managed bodies, milestones, types, labels, Priority, Uncertainty and Complexity, and 10 native blocker links.

## Talos milestones

- [Talos · PoC](../milestone/00-poc.md) · [GitHub](https://github.com/aRustyDev/MaPi/milestone/10)
- [Talos · Prototype](../milestone/01-prototype.md) · [GitHub](https://github.com/aRustyDev/MaPi/milestone/11)
- [Talos · MVP](../milestone/02-mvp.md) · [GitHub](https://github.com/aRustyDev/MaPi/milestone/12)
- [Talos · Production](../milestone/03-production.md) · [GitHub](https://github.com/aRustyDev/MaPi/milestone/13)

## Existing implementation and release work

[#131](https://github.com/aRustyDev/MaPi/issues/131) owns the port. [#139](https://github.com/aRustyDev/MaPi/issues/139) qualifies the edition and storage. [#141](https://github.com/aRustyDev/MaPi/issues/141) records adoption. [#145](https://github.com/aRustyDev/MaPi/issues/145) delivers the port and lifecycle. [#152](https://github.com/aRustyDev/MaPi/issues/152) integrates ingress with the approved permission path.
[#146](https://github.com/aRustyDev/MaPi/issues/146), [#148](https://github.com/aRustyDev/MaPi/issues/148) and [#150](https://github.com/aRustyDev/MaPi/issues/150) own permission-related dependencies. [#153](https://github.com/aRustyDev/MaPi/issues/153) owns the separate Oathkeeper decision. Combined-release evidence flows to [#185](https://github.com/aRustyDev/MaPi/issues/185), [#188](https://github.com/aRustyDev/MaPi/issues/188) and [#189](https://github.com/aRustyDev/MaPi/issues/189).

## Tracked Talos gaps and gates

| Work ID | Deliverable | Milestone | Phase plans | Native blockers | Existing gates | GitHub |
| --- | --- | --- | --- | --- | --- | --- |
| <a id="w-001"></a>W-001 | Freeze Talos candidate provenance and the pinned client contract | [Talos · PoC](../milestone/00-poc.md) | [F-001](../phase/00-poc/f-001-issued-key-lifecycle.md) · [F-002](../phase/00-poc/f-002-key-inventory.md) · [C-001](../phase/00-poc/c-001-wire-provenance.md) · [C-002](../phase/00-poc/c-002-project-authority.md) | — | [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141) | [#194](https://github.com/aRustyDev/MaPi/issues/194) |
| <a id="w-002"></a>W-002 | Prove safe Talos issuance and rotation after ambiguous replies | [Talos · Prototype](../milestone/01-prototype.md) | [F-001](../phase/01-prototype/f-001-issued-key-lifecycle.md) · [C-001](../phase/01-prototype/c-001-wire-provenance.md) · [C-002](../phase/01-prototype/c-002-project-authority.md) | [W-001](github-issues.md#w-001) | [#145](https://github.com/aRustyDev/MaPi/issues/145) | [#195](https://github.com/aRustyDev/MaPi/issues/195) |
| <a id="w-003"></a>W-003 | Verify Talos tenant-scoped list and detail contracts | [Talos · Prototype](../milestone/01-prototype.md) | [F-002](../phase/01-prototype/f-002-key-inventory.md) · [C-001](../phase/01-prototype/c-001-wire-provenance.md) · [C-002](../phase/01-prototype/c-002-project-authority.md) | [W-001](github-issues.md#w-001) | [#145](https://github.com/aRustyDev/MaPi/issues/145) | [#196](https://github.com/aRustyDev/MaPi/issues/196) |
| <a id="w-004"></a>W-004 | Prove Talos expiry and last-used maintenance stay outside authorization | [Talos · Prototype](../milestone/01-prototype.md) | [F-003](../phase/01-prototype/f-003-machine-request.md) · [F-004](../phase/01-prototype/f-004-operations.md) · [C-002](../phase/01-prototype/c-002-project-authority.md) | [W-002](github-issues.md#w-002) · [W-003](github-issues.md#w-003) | [#145](https://github.com/aRustyDev/MaPi/issues/145) | [#197](https://github.com/aRustyDev/MaPi/issues/197) |
| <a id="w-005"></a>W-005 | Verify the Talos machine-ingress and Admin credential boundary | [Talos · MVP](../milestone/02-mvp.md) | [F-003](../phase/02-mvp/f-003-machine-request.md) · [C-002](../phase/02-mvp/c-002-project-authority.md) · [C-003](../phase/02-mvp/c-003-authorization-observability.md) | [W-002](github-issues.md#w-002) · [W-003](github-issues.md#w-003) · [W-004](github-issues.md#w-004) | [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) · [#152](https://github.com/aRustyDev/MaPi/issues/152) | [#198](https://github.com/aRustyDev/MaPi/issues/198) |
| <a id="w-006"></a>W-006 | Measure Talos revocation freshness, runtime, and redaction under load | [Talos · MVP](../milestone/02-mvp.md) | [F-003](../phase/02-mvp/f-003-machine-request.md) · [F-004](../phase/02-mvp/f-004-operations.md) · [C-002](../phase/02-mvp/c-002-project-authority.md) · [C-003](../phase/02-mvp/c-003-authorization-observability.md) · [C-004](../phase/02-mvp/c-004-recovery-handoff.md) | [W-005](github-issues.md#w-005) | [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152) | [#199](https://github.com/aRustyDev/MaPi/issues/199) |
| <a id="w-007"></a>W-007 | Prove an acknowledged Talos revoke survives primary loss | [Talos · Production](../milestone/03-production.md) | [F-001](../phase/03-production/f-001-issued-key-lifecycle.md) · [F-003](../phase/03-production/f-003-machine-request.md) · [F-004](../phase/03-production/f-004-operations.md) · [C-002](../phase/03-production/c-002-project-authority.md) · [C-004](../phase/03-production/c-004-recovery-handoff.md) | [W-006](github-issues.md#w-006) | [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#188](https://github.com/aRustyDev/MaPi/issues/188) | [#200](https://github.com/aRustyDev/MaPi/issues/200) |
| <a id="w-008"></a>W-008 | Rehearse Talos authority handoff and publish its release gate | [Talos · Production](../milestone/03-production.md) | [F-001](../phase/03-production/f-001-issued-key-lifecycle.md) · [F-003](../phase/03-production/f-003-machine-request.md) · [F-004](../phase/03-production/f-004-operations.md) · [C-003](../phase/03-production/c-003-authorization-observability.md) · [C-004](../phase/03-production/c-004-recovery-handoff.md) | [W-007](github-issues.md#w-007) | [#131](https://github.com/aRustyDev/MaPi/issues/131) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#189](https://github.com/aRustyDev/MaPi/issues/189) | [#201](https://github.com/aRustyDev/MaPi/issues/201) |

## Published phase plans

Verified 31 rendered phase-plan links on 8 existing issues against 21 distinct files on `main`. [Published talos roadmap](https://github.com/aRustyDev/MaPi/tree/9fcc88f9fda5cc4e3728218d3760b47065620191/.agents/plans/mapi/talos)
