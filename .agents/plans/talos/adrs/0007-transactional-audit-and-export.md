# Talos ADR 0007 · Transactional lifecycle audit and asynchronous export

**Decision scope** · Selected audit boundary for the delivery plan.

Commit the redacted lifecycle audit with the mutation in Authority’s project transaction. Issue, rotate and revoke must still be observable with sampled tracing disabled. A lost reply or replay must leave one audit for the committed effect. Logs and traces serve diagnosis. The audit-export destination can lag without changing the key’s eligibility. [Worker seam rationale](../../../../docs/reports/talos/worker-seams.md#why-these-seams) · [MVP audit evidence](../refs/mvp-evidence.md)

Under the four-Worker production design, Authority releases an eligible outbox event after activation. Jobs delivers it with a stable ID, handles duplicates and reconciles uncertain delivery. Enable export only for an authorized scope. Queue or sink availability affects delivery lag. Production recovery requires its own independently sealed history. Export retention and delivery objectives remain open. [Export flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/audit-export.md) · [Delivery reconciliation](../delivery/reconciliation.md#findings-and-dispositions)
