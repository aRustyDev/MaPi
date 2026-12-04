# W-003 specification · Project-scoped inventory and cursors

C-001, C-002, F-002 · [#196](https://github.com/aRustyDev/MaPi/issues/196)

## W-003-A · Verify scoped list/detail projections

The authority determines project scope. Inventory has its own wire contract and must work without usage history.

**Observable contract**

- Only authorized project metadata appears. Empty lists are successful and absent usage remains absent.
- Foreign detail is indistinguishable from the documented absence case and no list/detail payload contains secret material.
- Own unused detail preserves absent last-used. An empty project has no next token. Foreign detail and all list/detail payloads disclose no foreign metadata or secret.

**Negative cases**

- Foreign row disclosure, invented last-used metadata, a raw key or an inventory write fails.

**Example** A revoked key remains visible as terminal metadata to its authorized owner while verification denies.

Fixture inputs and redacted list/detail matrix. [Stage plan and prompt](prompts/goal-a-verify-list-detail-projection.md)

## W-003-B · Verify ordering, filters and cursor scope

The pinned list uses descending key ID for paging. MaPi signs a project/filter-bound cursor. Pages do not guarantee a cross-request snapshot.

**Observable contract**

- On the frozen fixture each expected ID appears once in descending key-ID order.
- Invalid, foreign and changed-filter cursors fail under the documented response mapping without foreign data or durable changes.
- At page size two, both runtimes return exactly the expected IDs once. Verify pinned status-without-actor validation and independent changed-actor, status and project cursor rejection.

**Negative cases**

- Wrong ordering, a duplicate on the frozen set, a cross-project cursor allow or a leaked cursor fails.

**Example** Reuse a cursor issued for actor A with actor B and require the scoped validation error and zero disclosed records.

Pagination matrix, negative case results and W-003 report. [Stage plan and prompt](prompts/goal-b-verify-filter-and-cursor.md)
