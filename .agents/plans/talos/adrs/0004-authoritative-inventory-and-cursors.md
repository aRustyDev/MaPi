# Talos ADR 0004 · Project-scoped inventory and signed pagination

**Decision scope** · Selected for the private inventory contract.

Read list and detail from the project Authority’s SQLite rows. Return sanitized metadata to an authorized reader, including terminal keys and unused keys with absent last-used data. Preserve the documented absence response for a foreign detail lookup. An inventory read has its own scoped grant. Recovering an initiating operator’s rotation receipt requires the lifecycle path. [W-003 specification](../phase/0003-scoped-inventory/spec.md) · [Admin read and receipt contracts](../../../../docs/src/talos/workers/admin.md#service-binding-api-and-expected-callers)

Page in descending key-ID order. Sign the cursor and bind it to the project and normalized filters. Reject tampering or reuse with a different scope or filter before returning rows. On a fixed fixture, each expected key appears once. Concurrent changes between requests carry no snapshot guarantee. A cross-project projection would require separate authorization and an agreed lag bound. [Inventory flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/inventory.md) · [Decision to keep inventory in Authority](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#seam-decisions)
