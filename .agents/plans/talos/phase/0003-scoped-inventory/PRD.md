# W-003 product requirements · Project-scoped inventory and cursors

## Problem and outcome

A secret-free list/detail contract plus scoped, ordered pagination evidence.

Current evidence posture. Combined prototype evidence exists. #196 remained open in the issue snapshot.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Validate list/detail metadata for empty, unused, active, expired and terminal keys across two projects.
- Verify actor/status validation and robust scoped pagination with hostile cursor inputs and concurrent list changes where relevant.

## Non-goals

- Cross-tenant reporting, arbitrary projections and permission to read plaintext key material
- Changing key ordering or promising snapshot enumeration
- Exposing cursor payload in versioned evidence

## Evidence for acceptance

- W-003-A supplies fixture inputs and redacted list/detail matrix.
- W-003-B supplies pagination matrix, negative case results and W-003 report.

## Dependencies

[W-001-B](../../phase/0001-provenance-and-wire-contract/prompts/goal-b-compare-native-and-wasm.md). Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
