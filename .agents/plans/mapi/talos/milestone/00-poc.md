# Talos · PoC

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/10)

## Pin the implementation and contract

Reconcile work underway with the Talos release, active MaPi artifacts and ownership in #139 and #141. Freeze one edition and client/handler contract for the evidence run.

## Exit gate

A reproducible native oracle and selected isolated runtime fixture record source, license/edition limits, toolchain, configuration, exact routes and expected outcomes. #139 has a qualification disposition and #141 records an explicit go or no-go before rollout work relies on the candidate.

## Sequence and dependencies

Existing delivery authority and evidence come from [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141).

- [W-001](../docs/github-issues.md#w-001) Freeze Talos candidate provenance and the pinned client contract · begin with existing implementation evidence · [#194](https://github.com/aRustyDev/MaPi/issues/194)

Provenance and local test-fixture reconciliation can begin while edition evidence is gathered.

The pinned Go/Wasm prototype build passed all six generated SDK operations locally. The native and Worker tests captured canonical routes, wrong methods and slash variants. A separate earlier build passed the two-project smoke on private staging and exceeded the proposed 55 MiB project headroom target. [Combined provenance and contract](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md) · [Hosted results](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-private-staging.md)

W-001 records the exact upstream tag, build and client contract, and the separate upstream commit that adds the OSS license file. The owner approved the pinned OSS SQLite profile for private synthetic staging. The edition qualification and broader adoption decision still track hosted storage recovery and release scope. [Edition and license evidence](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/talos-prototype.md#pinned-edition-and-license-evidence) · [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141 staging decision](https://github.com/aRustyDev/MaPi/issues/141#issuecomment-7402681084)

## Phase plans

- [F-001 Issue, rotate and revoke machine keys](../phase/00-poc/f-001-issued-key-lifecycle.md)
- [F-002 List and inspect issued key metadata](../phase/00-poc/f-002-key-inventory.md)
- [C-001 Pinned release, client and route conformance](../phase/00-poc/c-001-wire-provenance.md)
- [C-002 Project-scoped durable key and policy authority](../phase/00-poc/c-002-project-authority.md)
