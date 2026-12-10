---
status: accepted
date: 2026-12-08
decision-makers:
  - Project decision-maker
responsible-roles:
  - Release owner
  - RP owners
---

# ADR 0017 · Can H16 start locally before the Stage relying parties are enrolled?

## Context and problem statement

H16 must establish whether a new native signed pair implements RC1. Eight opaque H08 receipts match, the project approved RC1 and its corrected suite image, and both purpose-aware relying parties (RPs) are pinned. Both adapters passed the TLS fixtures and rejected the retained issuer’s native tokens after real consent. The two Stage issuer records, four client/callback registrations and inventory trust references are still outstanding. The prior dispatch rule made these Stage records a prerequisite for local H16. [Entry checklist](../../../../.agents/plans/hydra/adrs/README.md#gate-h16-enrollment) · [Observed results and missing enrollments](../../../reports/hydra/purpose-rp-local.md)

## Considered options

- **Keep named Stage enrollment at H16 entry.** Owners would settle callback and trust custody before any signed build work. Local correction of the observed wire failures would wait on those external inputs.
- **Allow local-only dispatch and require named enrollment at H17.** Issuer and Edge could qualify native behavior while the Stage owners collect registrations. Local fixtures would provide no evidence of the real callback controllers, deployed versions or Stage trust.

## Decision outcome

**Accepted by the project decision-maker on December 8, 2026.** H16 may dispatch locally using isolated fixtures. Named Stage enrollment is required for H17 scoring. The release owner and RP owners verify the approved packet and identify the local fixture owners for the run. The signed build and Stage qualification still need their own receipts. [H16 dispatch](../../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md) · [W-002/#191](https://github.com/aRustyDev/MaPi/issues/191)

## Confirmation

1. **At local dispatch**, verify the RC1 wire and case digests, eight matching H08 inputs and pinned adapters. Identify two isolated local issuer origins, four disposable RP registrations and issuer-specific fixture trust. Use separate local state and credentials. [Input verification](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-rc1-inputs)
2. **At H16 exit**, both RPs must accept native code and refresh tokens after real local consent on both origins. Retain the new manifest, all 17 signed case verdicts, cold metadata and regression receipts, and a full upload below 55 MiB. Verify retirement of fixture-only trust and access at the applicable handoff. [Native qualification](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-rc1-native-wire) · [Signed package](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-signed-package)
3. **Before H17 scoring**, Stage and RP owners must match two named issuers, four registrations and per-issuer inventory trust to the verified signed deployment. H17 also requires H14 and accepted H16. Four hosted RP journeys and two Config OP results belong to that deployment. [Enrollment on Stage](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-h17-enrollment) · [Hosted qualification](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-mvp-rps)
