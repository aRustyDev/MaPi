---
status: accepted
date: 2026-12-08
decision-makers:
  - Project decision-maker
responsible-roles:
  - Conformance owner
---

# ADR 0019 · Should H17 still require the supplemental Comprehensive-plan S256 module?

## Context and problem statement

The December 5 profile required `oidcc-ensure-request-with-valid-pkce-succeeds` from the Comprehensive `oidcc-test-plan`. The approved December 8 RC1 allocation assigns official discovery testing to Config OP and mandatory S256 coverage to the Hydra cases and independent JavaScript and Go RP journeys. This decision resolves how H17 records the earlier module. [December 5 profile](https://github.com/aRustyDev/MaPi/blob/8dd57e7317211c73dac2f3f23b251b805c1911a8/docs/src/reports/hydra-h15-bearer-profile.md) · [RC1 decision history](../../../reports/hydra/h16-entry.md#release-decision) · [ADR 0005](0005-conformance-and-h16-gate.md#official-suite-selection)

## Considered options

- **Supersede the supplemental requirement for RC1.** The four RP journeys provide independent successful S256 exchanges, and Hydra product cases exercise rejection paths. This removes a separately maintained scoring run and gives up one suite-authored positive PKCE result.
- **Retain the historical module as a required supplement.** A third harness would exercise successful S256 on both issuers. The conformance owner would pin its module and variants on the approved image, verify compatibility with the admitted profile and retain both results. Its verdict would be reported separately from Config OP.

## Decision outcome

**Accepted by the project decision-maker on December 8, 2026.** The December 5 Comprehensive-plan S256 module is superseded for RC1. H17 scores mandatory S256 through the product cases and independent RP journeys. The conformance owner records the historical module as superseded in the RC1 scoring plan. Keep the full Config OP allocation on both issuers and preserve the December 5 qualification record. [Scoring decision](../../../../.agents/plans/hydra/adrs/README.md#gate-h17-pkce) · [#134](https://github.com/aRustyDev/MaPi/issues/134)

## Confirmation

| Evidence on the admitted signed pair | Required H17 result |
| --- | --- |
| Official configuration coverage | Run the complete `oidcc-config-certification-test-plan` with discovery and static registration on each issuer using the approved 5.3.4 linux/arm64 image. Retain each effective plan and the `oidcc-discovery-endpoint-verification` verdict. The official claim is limited to configuration coverage. |
| Independent S256 success | Retain four separate successful code journeys, JS and Go against each of the two issuers, with exact registered callbacks, S256 and confidential Basic. Bind all receipts to the same deployed versions. |
| Product S256 denials | Missing or plain PKCE on an otherwise trusted authorization request yields the frozen callback error `invalid_request`. A bad verifier on code redemption yields `400 invalid_grant` and releases no tokens. Record these verdicts separately from the official discovery results. |

The conformance owner reconciles the module disposition and the required verdicts against W-002. Missing required results keep the affected H17 claim open. Basic OP and full Core coverage remain outside the scoped MVP claim. [Suite and module pins](../../../reports/hydra/h16-entry.md#rp-and-suite-pins) · [Public response contract](0003-public-routes-and-error-responses.md#decision-outcome) · [H17 task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-rps)
