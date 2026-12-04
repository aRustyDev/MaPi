# W-003-B · Verify ordering, filters and cursor scope

W-003 / W-003-B · Prototype · [#196](https://github.com/aRustyDev/MaPi/issues/196)

**Execution scope** Local synthetic

**Evidence at the planning snapshot** Combined prototype evidence exists. #196 remained open in the issue snapshot.

**Dispatch** REUSE · pagination. [Review evidence](../../../refs/mvp-evidence.md)

## Context

The pinned list uses descending key ID for paging. MaPi signs a project/filter-bound cursor. Pages do not guarantee a cross-request snapshot.

[Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [talos-prototype.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/talos-prototype.md) · [#196](https://github.com/aRustyDev/MaPi/issues/196)

## Goals

- Verify actor/status validation and robust scoped pagination with hostile cursor inputs and concurrent list changes where relevant.

## Non-goals

- Changing key ordering or promising snapshot enumeration
- Exposing cursor payload in versioned evidence

## Prerequisites

- Accepted predecessor handoffs [W-003-A](../../../phase/0003-scoped-inventory/prompts/goal-a-verify-list-detail-projection.md).
- Use W-003-A projections, a pinned SDK client and intentionally different timestamp and key ID ordering.
- Use the native and workerd actor/status fixture from #307 with four eligible IDs whose timestamp order conflicts with ID order.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Traverse a page-size-two list and compare expected key IDs. Try status without its required actor and confirm the pinned validation result.
2. Tamper with the cursor, replay it under another filter/project and check empty and terminal next-page behavior.
3. Document supported concurrent-change behavior separately from an unchanged dataset and record redacted output.

## Acceptance criteria

- [ ] On the frozen fixture each expected ID appears once in descending key-ID order.
- [ ] Invalid, foreign and changed-filter cursors fail under the documented response mapping without foreign data or durable changes.
- [ ] At page size two, both runtimes return exactly the expected IDs once. Verify pinned status-without-actor validation and independent changed-actor, status and project cursor rejection.

## Failure criteria

- Wrong ordering, a duplicate on the frozen set, a cross-project cursor allow or a leaked cursor fails.

## Example

Reuse a cursor issued for actor A with actor B and require the scoped validation error and zero disclosed records.

## Reproduction entry points

Use the owning build and fixture prerequisites. Run from the MaPi repository root with the local synthetic environment.

```sh
just -f src/experiments/talos-poc/.justfile verify
```

## Outputs and stop point

Deliver pagination matrix, negative case results and W-003 report.

Keep #196 tracking and these local observations distinct. A different cursor format or ordering requires targeted parity checks.

Eligible dependent stages after acceptance [W-004-A](../../../phase/0004-expiry-and-maintenance/prompts/goal-a-verify-synchronous-expiry.md), [W-005-A](../../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md).

## Copyable agent prompt

```text
Run stage W-003-B for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Verify ordering, filters and cursor scope. Lane: Local synthetic.
Workstream: W-003 / GitHub #196. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: REUSE · pagination.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
The pinned list uses descending key ID for paging. MaPi signs a project/filter-bound cursor. Pages do not guarantee a cross-request snapshot.

Goals:
- Verify actor/status validation and robust scoped pagination with hostile cursor inputs and concurrent list changes where relevant.

Out of scope:
- Changing key ordering or promising snapshot enumeration
- Exposing cursor payload in versioned evidence

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-003-A.
- Use W-003-A projections, a pinned SDK client and intentionally different timestamp and key ID ordering.
- Use the native and workerd actor/status fixture from #307 with four eligible IDs whose timestamp order conflicts with ID order.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Traverse a page-size-two list and compare expected key IDs. Try status without its required actor and confirm the pinned validation result.
2. Tamper with the cursor, replay it under another filter/project and check empty and terminal next-page behavior.
3. Document supported concurrent-change behavior separately from an unchanged dataset and record redacted output.

Acceptance:
- On the frozen fixture each expected ID appears once in descending key-ID order.
- Invalid, foreign and changed-filter cursors fail under the documented response mapping without foreign data or durable changes.
- At page size two, both runtimes return exactly the expected IDs once. Verify pinned status-without-actor validation and independent changed-actor, status and project cursor rejection.

Failure conditions:
- Wrong ordering, a duplicate on the frozen set, a cross-project cursor allow or a leaked cursor fails.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Pagination matrix, negative case results and W-003 report.
Stop point: Keep #196 tracking and these local observations distinct. A different cursor format or ordering requires targeted parity checks.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
