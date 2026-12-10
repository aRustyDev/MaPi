---
status: accepted
date: 2026-12-04
---

# Talos ADR 0001 · Pinned OSS runtime and project-owned SQLite

**Decision scope** · Owner-approved for private synthetic staging.

The OSS handlers use a shared network identifier. MaPi must still isolate two projects that reuse a request ID or key material. Run Ory Talos OSS v26.2.0 at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3` as Go/Wasm under Workers. Route each trusted project to its own SQLite-backed Durable Object. Its Authority owns the lifecycle rows, receipts and current verification state. On December 4, 2026, aRustyDev approved this profile for synthetic projects over private bindings. Staging operations own the deployment ledger and fixture cleanup. [Edition and staging decision](https://github.com/aRustyDev/MaPi/issues/141#issuecomment-7402681084)

Use an unmodified native server at the same revision and the pinned client as the wire oracle for issue, verify, rotate, revoke, list and detail. The local PoC demonstrated the four lifecycle operations. W-001 also requires inventory and negative transport cases. Commercial PostgreSQL adoption and production rollout have separate decisions. [W-001 specification](../../../../.agents/plans/talos/phase/0001-provenance-and-wire-contract/spec.md) · [Local PoC evidence and limits](../../../reports/talos/local-poc.md)
