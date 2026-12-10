---
status: proposed
date: 2026-12-08
---

# Talos ADR 0010 · Keto policy revision at machine dispatch

**Decision** · Open.

**Proposed decision owners** · MaPi resource owner and Keto policy owner jointly. Talos Authority reviews the key-gate ordering and the MaPi release owner confirms the admitted route claim.

## Context

MaPi obtains a scoped Keto result before the final Talos key check. The collaborator contract says the resource owner checks current policy; the final Talos gate carries key and owner state, and the flow ends with a local route and fence check. A Keto grant can change after the allow was evaluated. Which authoritative comparison orders that change against protected dispatch is unspecified. Talos retains key ownership and Keto retains policy ownership under every option. [ADR 0006](0006-machine-admission-and-final-fence.md) · [F07](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/machine-admission.md) · [Collaborator contracts](../../../../docs/src/talos/service-contracts.md#collaborator-contracts)

## Recommended option

For the first private project-status route, have each covered Keto permission revoke durably advance the MaPi resource owner's dispatch fence before acknowledging success. Bind the Keto decision to its authorized scope and policy revision. After the final Talos key check, MaPi checks the policy fence, route and deadline synchronously and starts the handler in the same turn. Keto owns permission policy, Talos owns current key eligibility, and MaPi owns the dispatch decision.

This gives revocation and dispatch a shared ordering point. It adds an owner dependency to the revoke acknowledgment path. A missing, stale or uncertain fence fails closed. The owners must account for every writer that can invalidate the scoped decision. If coverage is incomplete, narrow the route or policy claim explicitly before qualification.

## Options and trade-offs

| Option | Trade-off |
| --- | --- |
| Expose an authoritative scoped revision check and define when the combined decision becomes irreversible. | Reuses the input and revision binding, adds latency and an online dependency. A remote check alone leaves an interval after it returns. A strict policy revocation promise needs an explicit ordering point covering both gates and the writers that can invalidate it. |
| Make participating Keto revocations install an owner-side dispatch fence before they acknowledge. | Gives the resource owner a synchronous final check across existing route and policy fences. Changes revoke latency and availability, needs durable idempotent settlement, and requires coverage of every relevant writer. |
| Qualify policy at an explicitly bounded earlier comparison and keep the existing final key gate. | Preserves the call shape and key revoke guarantee. It permits policy changes after that comparison to race a held request. Requires approval to narrow any governing requirement for current policy at dispatch. |

## Evidence and decision criteria

The MaPi resource owner and Keto policy owner must agree on the writer inventory, fence and acknowledgment ordering, and loss-of-dependency and reply-loss behavior. W-005 must exercise both dispatch orderings with a valid Talos key and independent observations. W-006 must measure exact-candidate dispatch and revoke acknowledgment latency and availability against the agreed budgets. Retain the independent key-revoke control and repeat affected checks if the Production composition changes. [TADR-04 qualification task](../delivery/adr-resolution.md#qualify-policy-fence) · [#198](https://github.com/aRustyDev/MaPi/issues/198) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Local implementation evidence

The synthetic owner-fence experiment passed both orderings and failed closed on lost or mismatched evidence. Joint approval of the distributed ordering contract and exact W-005 evidence remain open. [Local results and W-005 decision packet](../../../../docs/reports/talos/adr-contract-experiments.md#adr-0010-local-evidence) · [TADR-04 focused run and remaining evidence](../../../../docs/reports/talos/tadr-04-local-qualification/index.md) · [W-005/W-006 candidate readiness](../../../../docs/reports/talos/tadr-04-candidate-readiness.md)
