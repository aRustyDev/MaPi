# Assessment and pinned evidence

## Target and baseline

MaPi combines an Ory backend with the ZITADEL frontend. Keep the frontend's browser and client contract legible through a compatibility layer while choosing which Ory authorities own back-end state. The current Nextgen-backed Worker implementation is an observed transition and parity baseline. Its evidence does not establish readiness of the combined Ory-backed release.

| Baseline | Evidence and meaning |
| --- | --- |
| ZITADEL Nextgen self-hosted v0.7.0 | Release tag resolves to `b0b74cd4a198428ea9b82910c217259ffc62b65c`. The official component and Nextgen API are the comparison surface, including the 107 bundled OpenAPI operations. Shipped runtime behavior still needs registered handlers and client evidence. |
| Ory Hydra OSS v26.2.0 | Annotated tag peels to `0b84568fffccf151dc5e6c7955fdfb738555bf4b`. The isolated implementation evidence in #128 and #136 used that pin. Later rollout still carries the source/edition decision and exact release-candidate proof. |
| MaPi GitHub main | `a02dceee98eae1d1d5a1036d2885776f91423f03`. Local checkout was behind and had unrelated in-progress changes. The committed target plans, archived references and scoped draft results drive this roadmap. |
| Ory hosted integration | Draft PR #156 at `866b9bd3ae30d5983dab6d912c639943d349bfb5` provides scoped hosted evidence. #161–#164 track staging failures, memory, acceptance gaps and operational/security review. |
| Kratos, Keto, Talos and optional Oathkeeper | Source and edition for each release lane remain adoption/qualification inputs from the tracked work. The local stock Kratos fixture is historical feasibility evidence. |

[Pinned Nextgen source](https://github.com/zitadel/nextgen/tree/b0b74cd4a198428ea9b82910c217259ffc62b65c) · [Pinned Hydra source](https://github.com/ory/hydra/tree/0b84568fffccf151dc5e6c7955fdfb738555bf4b) · [MaPi README](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/README.md) · [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#136](https://github.com/aRustyDev/MaPi/issues/136) · [PR #156](https://github.com/aRustyDev/MaPi/pull/156)

## What is feasible now

- The historical Phase 0 Nextgen baseline is closed. It covers a clean fixture, native and Worker password/session behavior, transactional audit, rollback and isolated single-object bookmark recovery. Phase 1 final runtime, migration, fencing and independently trusted archive gates remain open. A DO restart or a clean point-in-time restore on this fixture does not prove complete multi-store recovery. [Baseline](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/phase-0-baseline.md) · [Phase 1 evidence](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/01-prototype/phase-1-progress.md) · [#22](https://github.com/aRustyDev/MaPi/issues/22)
- Hydra's isolated hosted spike exercised real PostgreSQL via Hyperdrive, a real hosted token handler and the Nextgen login/session boundary. The timeboxed spike leaves production capacity and the hosted Kratos port open. Adopt through #137, #133–#135 and the separate production custody/recovery track. [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#136](https://github.com/aRustyDev/MaPi/issues/136) · [#137](https://github.com/aRustyDev/MaPi/issues/137) · [#170](https://github.com/aRustyDev/MaPi/issues/170)
- Isolated Nextgen API, Console, passkey and management comparisons provide useful fixtures. Their mounts and local results are insufficient for claimed hosted compatibility across an Ory-backed composition. The [source specification](source-spec.md) identifies concrete retained cases and future gaps. [Parity inventory](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/parity-inventory.md) · [#111](https://github.com/aRustyDev/MaPi/issues/111)

## Proof order

Establish selected source, version and deployed build for each authority. Start with signed, redacted functional evidence and deterministic fault checks on isolated Workers, then a two-tenant browser/independent-RP run. Advance to sustained mixed use and complete recovery only on the candidate whose component gates passed. Keep performance measurements scoped to environment and artifact. Reuse the existing per-component track rather than reopening the historical prototype. [Ory rollout plan](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md)

## Component evidence for the application release

The [ZITADEL](../zitadel/docs/assessment.md), [Hydra](../hydra/docs/assessment.md), [Kratos](../kratos/docs/assessment.md), [Keto](../keto/docs/assessment.md) and [Talos](../talos/docs/assessment.md) assessments own source pins, editions and evidence limits. The application matrix records which candidate and proof apply to the full stack. The [dependency register](workstream-dependencies.md#release-selection-and-conditional-gates) distinguishes the accepted Hydra decision recorded in the candidate branch from its still-open public tracker.
