# Talos Prototype features

Private synthetic operator and project services demonstrate scoped lifecycle and inventory. A lost reply or same-object restart preserves one terminal outcome.

| Feature or capability | Phase deliverable |
| --- | --- |
| [F-001 Issue, rotate and revoke machine keys](f-001-issued-key-lifecycle.md) | Atomically store key, requester, normalized digest, receipt and audit. Identical authorized replay returns the same key ID after restart. Commit successor and retired predecessor together. Persist scoped receipts. Separate same-nonce resolution from a new revoke on a terminal key. |
| [F-002 List and inspect issued key metadata](f-002-key-inventory.md) | Test descending key-ID order, actor/status filters, unused keys, scoped absence and project/filter-bound pagination. |
| [F-003 Authenticate machine routes and enforce scope](f-003-machine-request.md) | Evaluate current local status and trusted time even if every alarm is stopped. Cover malformed credentials and unavailable crypto. Model the owner route and policy adapter locally. Distinguish denial from unavailability and test stale generation. |
| [F-004 Expiry, last-used and operator controls](f-004-operations.md) | Optional direct-only usage row and bounded alarm. A stale flush after revoke or expiry cannot reauthorize a key or alter its status. Model prepare, execute, resolve and settle against the project journal. Race cancellation with delayed execution. Only a proved terminal outcome clears the barrier. |
| [C-001 Pinned release, client and route conformance](c-001-wire-provenance.md) | Compare canonical routes, wrong method, malformed paths and supported response fields with the native oracle. Version RPC and durable fixtures. Reject unknown required fields or actions before state changes. |
| [C-002 Project-scoped durable key and policy authority](c-002-project-authority.md) | Reject foreign object scope and preserve local schema, rows and journal across restart. |

[Cross-phase feature tracks](../../delivery/feature-tracks.md) · [Phase plan](plan.md) · [Feature inventory](../../FEATURES.md) · [Delivery feature tracks](../../delivery/index.md)
