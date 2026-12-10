# Talos · PoC

[Roadmap](../component/ROADMAP.md) · [Engineering plan](../component/PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/10)

## Pin the implementation and contract

Reconcile work underway with the Talos release, active MaPi artifacts and ownership in #139 and #141. Freeze one edition and client/handler contract for the evidence run.

## Exit gate

A reproducible native oracle and selected isolated runtime fixture record source, license/edition limits, toolchain, configuration, exact routes and expected outcomes. #139 has a qualification disposition and #141 records an explicit go or no-go before rollout work relies on the candidate.

The [local issued-key Go/Wasm experiment](../../../../docs/reports/talos/local-poc.md) records the pinned native and workerd comparison, including revocation, project isolation, rollback and restart. It supplies local evidence toward W-001 and leaves the edition qualification and adoption decisions open.

## Sequence and dependencies

Existing delivery authority and evidence come from [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141).

- [W-001](../docs/github-issues.md#w-001) Freeze Talos candidate provenance and the pinned client contract · begin with existing implementation evidence · [#194](https://github.com/aRustyDev/MaPi/issues/194)

Provenance and local test-fixture reconciliation can begin while edition evidence is gathered.

## Phase plans

- [F-001 Issue, rotate and revoke machine keys](../phase/00-poc/f-001-issued-key-lifecycle.md)
- [F-002 List and inspect issued key metadata](../phase/00-poc/f-002-key-inventory.md)
- [C-001 Pinned release, client and route conformance](../phase/00-poc/c-001-wire-provenance.md)
- [C-002 Project-scoped durable key and policy authority](../phase/00-poc/c-002-project-authority.md)
