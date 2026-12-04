# W-003-A · Verify scoped list/detail projections

W-003 / W-003-A · Prototype · [#196](https://github.com/aRustyDev/MaPi/issues/196)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Combined prototype evidence exists. #196 remained open in the issue snapshot.

**Dispatch** REUSE · scoped inventory. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The authority determines project scope. Inventory has its own wire contract and must work without usage history.

[Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [#196](https://github.com/aRustyDev/MaPi/issues/196)

## Goals

- Validate list/detail metadata for empty, unused, active, expired and terminal keys across two projects.

## Non-goals

- Cross-tenant reporting, arbitrary projections and permission to read plaintext key material

## Prerequisites

- Accepted predecessor handoffs [W-001-B](../../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md).
- Use verified canonical contracts and a synthetic project pair with known issued and terminal states.
- Compare the scoped SDK matrices in the prototype report and #196 against the same local profile.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Prepare rows in each project, including an unused key and a no-key project fixture. Compare list/detail metadata and pinned response envelopes.
2. Probe foreign and unknown key IDs. Compare empty responses, terminal records and absent last-used values.
3. Inspect serialize/read responses and fixture audit for credentials and rejected mutations.

## Acceptance criteria

- [ ] Only authorized project metadata appears. Empty lists are successful and absent usage remains absent.
- [ ] Foreign detail is indistinguishable from the documented absence case and no list/detail payload contains secret material.
- [ ] Own unused detail preserves absent last-used. An empty project has no next token. Foreign detail and all list/detail payloads disclose no foreign metadata or secret.

## Failure criteria

- Foreign row disclosure, invented last-used metadata, a raw key or an inventory write fails.

## Example

A revoked key remains visible as terminal metadata to its authorized owner while verification denies.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver fixture inputs and redacted list/detail matrix.

Reuse the local proof while the projection and project authority match.

Eligible dependent stages after acceptance [W-003-B](../../../phase/0003-scoped-inventory/prompts/goal-b-verify-filter-and-cursor.md).

## Copyable agent prompt

```text
Run stage W-003-A for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Verify scoped list/detail projections. Lane: Local synthetic.
Workstream: W-003 / GitHub #196. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · scoped inventory.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The authority determines project scope. Inventory has its own wire contract and must work without usage history.

Goals:
- Validate list/detail metadata for empty, unused, active, expired and terminal keys across two projects.

Out of scope:
- Cross-tenant reporting, arbitrary projections and permission to read plaintext key material

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-001-B.
- Use verified canonical contracts and a synthetic project pair with known issued and terminal states.
- Compare the scoped SDK matrices in the prototype report and #196 against the same local profile.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Prepare rows in each project, including an unused key and a no-key project fixture. Compare list/detail metadata and pinned response envelopes.
2. Probe foreign and unknown key IDs. Compare empty responses, terminal records and absent last-used values.
3. Inspect serialize/read responses and fixture audit for credentials and rejected mutations.

Acceptance:
- Only authorized project metadata appears. Empty lists are successful and absent usage remains absent.
- Foreign detail is indistinguishable from the documented absence case and no list/detail payload contains secret material.
- Own unused detail preserves absent last-used. An empty project has no next token. Foreign detail and all list/detail payloads disclose no foreign metadata or secret.

Failure conditions:
- Foreign row disclosure, invented last-used metadata, a raw key or an inventory write fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Fixture inputs and redacted list/detail matrix.
Stop point: Reuse the local proof while the projection and project authority match.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
