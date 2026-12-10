# Talos ADR 0002 · Private Worker responsibilities by phase

**Decision scope** · Selected delivery design for Talos.

A caller that verifies a machine key needs fewer privileges than an operator who rotates it. Keep the canonical key row in Authority and expose distinct private binding entrypoints for verification, the final gate, management and recovery. MaPi owns ingress, sessions and protected resources. Keto evaluates resource permission. A separate verification store would introduce a second view of revocation. [Worker seam decisions](../../../../docs/diagrams/talos-cloudflare/flow-analysis/index.md#seam-decisions) · [Binding and caller contracts](../../../../docs/src/talos/workers/authority.md#service-binding-api-and-expected-callers)

PoC and Prototype exercise these responsibilities with local Workers and fixtures. The MVP design puts private Admin and Authority on the serving path and limits Recovery to isolated staging drills. The production design adds Jobs for audit export and puts Recovery on the live fence and acknowledgment path. Each composition needs its own evidence. The four-Worker target has no production rollout approval in this plan. [Release cuts](../delivery/index.md#release-cuts) · [Reconciliation of MVP and production responsibilities](../delivery/reconciliation.md#findings-and-dispositions)
