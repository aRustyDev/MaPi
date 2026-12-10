---
status: accepted
date: 2026-12-09
decision-makers:
  - Project decision-maker
---

# ADR 0013 · Which release evidence can be transferred to a successor?

## Context and problem statement

W-001 requires exact artifact identity. H08 receipts match the retained opaque pair and RC1 is approved. Signed RC1, hosted serving configuration, and production restore or transfer each consume distinct evidence. The release join needs an accountable verifier and explicit rules for evidence reuse when the build, config or writer changes. [Evidence levels](../../../../.agents/plans/hydra/SPEC.md#evidence-levels) · [H08 crosswalk](../../../reports/hydra/h16-entry.md#h08-receipt-crosswalk) · [Retained pair provenance](../../../reports/hydra/retained-pair-provenance.md)

## Considered options

- Match a full manifest and rerun every affected case on a changed artifact. This gives a clear audit trail and costs qualification time.
- Allow case-specific reuse of unchanged dependencies with a reviewer-recorded equivalence proof. This can shorten reruns and requires an explicit dependency map and a mismatch test.

## Decision outcome

**Accepted by the project decision-maker on December 9, 2026.** Enforce exact candidate and configuration matching in CI under W-001. Rerun affected cases on change. Permit reuse only for an individual case with declared dependencies, identical relevant inputs, the original protected receipt and a reviewer’s recorded equivalence finding.

Capture environment, artifact/configuration and harness digests, case verdict, and applicable serving version, bindings and namespace. Claims about current hosted behavior and independent recovery require observations on the target deployment or recovery domain.

## Approval owners

The release owner approves the CI enforcement point and release disposition. The evidence owner approves the receipt schema and signs each case-specific reuse with its dependency comparison.

## Confirmation

- Demonstrate a passing exact match. Independently change one module, binding, SDK digest, namespace and input revision. CI must reject a mismatched join or require the affected rerun.
- Demonstrate one justified reuse, traceable to its original report and reviewer. Show that H08 opaque receipts, H16 signed-local results and H17/H18 hosted observations are attributable to their own artifacts and scopes. [Prototype review task](../../../../.agents/plans/hydra/delivery/implementation-tasks.md#task-prototype-review) · [W-001](../../../../.agents/plans/hydra/docs/github-issues.md#w-001) · [W-002](../../../../.agents/plans/hydra/docs/github-issues.md#w-002)
