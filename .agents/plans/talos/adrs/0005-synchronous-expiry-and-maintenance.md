# Talos ADR 0005 · Synchronous expiry and fenced maintenance

**Decision scope** · Selected for Prototype and later verification.

Evaluate current key status, generation and expiry against trusted time on every verification. A key denies at its expiry boundary even if its stored status still reads active. An acknowledged revoke and a retired predecessor stay terminal through a restart. A delayed alarm cannot determine whether a request is eligible. [W-004 expiry and restart cases](../phase/0004-expiry-and-maintenance/SPEC.md)

Keep usage tracking off the machine request and final-gate paths. The private direct-verification fixture can opt in to bounded last-used updates. Recheck project, key identity and generation before a delayed flush can change metadata. Exercise a delayed alarm across restart with an active control, a terminal key and an unaffected neighbor. Automatic hosted alarm delivery needs its own evidence. [Authority eligibility contract](../../../../docs/src/talos/workers/authority.md#eligibility-at-dispatch) · [Maintenance flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/last-used-expiry.md)
