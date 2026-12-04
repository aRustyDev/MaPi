# W-001-A · Pin edition and build inputs

W-001 / W-001-A · PoC · [#194](https://github.com/aRustyDev/MaPi/issues/194)

**Execution scope** Local evidence

**Evidence at the planning snapshot** Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot.

**Dispatch** REUSE · pinned local profile. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The selected private profile uses Talos OSS v26.2.0, the Go/Wasm overlay and SQLite-backed Durable Objects. #139, #141 and #145 distinguish qualification, adoption and delivery.

[Existing Talos engineering plan](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/PLAN.md) · [assessment.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/assessment.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/experiments/talos-poc/README.md) · [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141) · [#145](https://github.com/aRustyDev/MaPi/issues/145)

## Goals

- Reconcile the exact upstream commit, generated client, edition, build chain, runtime settings and supported dependencies.

## Non-goals

- Commercial PostgreSQL purchase or rollout
- Hosted activation and a broader API compatibility promise

## Prerequisites

- This stage has no predecessor.
- Read root and owning AGENTS.md, the Talos assessment, and current #139/#141/#145 evidence. Use isolated synthetic builds.
- Use the v26.2.0 OSS and SQLite disposition recorded in #141/#145 and the exact recipe in the prototype report. Identify the target artifact before comparing it.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Record the upstream tag and commit, license/edition and adapter revision. Check the generated SDK and gateway mount against that revision.
2. Record Go/Node/Wrangler versions, compatibility flags, config, build commands and SHA-256 of actual artifacts. Separate raw Wasm, optimized Wasm and bundle measurements.
3. Record the scope and holder of the private staging disposition. Capture any remaining edition or delivery decision as an explicit open item.

## Acceptance criteria

- [ ] Artifacts and the native oracle are attributable to one pin and reproducible recipe.
- [ ] The edition disposition states the allowed staging scope and distinguishes open production decisions.
- [ ] Record source, edition, adapter, build tools and hashes for each binary actually tested. Label the compact hosted bundle and experimental variants separately.

## Failure criteria

- A mutable tag alone, mismatched generated inputs, or an unrecorded optimizer step breaks provenance.
- Missing edition authority blocks any dependent hosted action.

## Example

The recorded decision permits private synthetic staging while the broader adoption tracker remains open.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile build
```

## Outputs and stop point

Deliver pin manifest, edition disposition and exact oracle recipe.

Reuse the verified manifest for the matching build. Keep broader adoption and the Linux optimized-build follow-up #421 with their owners.

Eligible dependent stages after acceptance [W-001-B](../../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md).

## Copyable agent prompt

```text
Run stage W-001-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Pin edition and build inputs. Lane: Local evidence.
Workstream: W-001 / GitHub #194. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · pinned local profile.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The selected private profile uses Talos OSS v26.2.0, the Go/Wasm overlay and SQLite-backed Durable Objects. #139, #141 and #145 distinguish qualification, adoption and delivery.

Goals:
- Reconcile the exact upstream commit, generated client, edition, build chain, runtime settings and supported dependencies.

Out of scope:
- Commercial PostgreSQL purchase or rollout
- Hosted activation and a broader API compatibility promise

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: none.
- Read root and owning AGENTS.md, the Talos assessment, and current #139/#141/#145 evidence. Use isolated synthetic builds.
- Use the v26.2.0 OSS and SQLite disposition recorded in #141/#145 and the exact recipe in the prototype report. Identify the target artifact before comparing it.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Record the upstream tag and commit, license/edition and adapter revision. Check the generated SDK and gateway mount against that revision.
2. Record Go/Node/Wrangler versions, compatibility flags, config, build commands and SHA-256 of actual artifacts. Separate raw Wasm, optimized Wasm and bundle measurements.
3. Record the scope and holder of the private staging disposition. Capture any remaining edition or delivery decision as an explicit open item.

Acceptance:
- Artifacts and the native oracle are attributable to one pin and reproducible recipe.
- The edition disposition states the allowed staging scope and distinguishes open production decisions.
- Record source, edition, adapter, build tools and hashes for each binary actually tested. Label the compact hosted bundle and experimental variants separately.

Failure conditions:
- A mutable tag alone, mismatched generated inputs, or an unrecorded optimizer step breaks provenance.
- Missing edition authority blocks any dependent hosted action.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Pin manifest, edition disposition and exact oracle recipe.
Stop point: Reuse the verified manifest for the matching build. Keep broader adoption and the Linux optimized-build follow-up #421 with their owners.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
