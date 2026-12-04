# W-001 product requirements · Provenance and wire contract

## Problem and outcome

One reviewable source and build manifest and a native-to-Worker contract comparison for the issued-key profile.

Current evidence posture. Pinned local evidence exists. #194 and the broader edition, adoption, and delivery trackers were open in the issue snapshot.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Reconcile the exact upstream commit, generated client, edition, build chain, runtime settings and supported dependencies.
- Prove canonical issue, list, detail, verify, rotate and revoke semantics and record route-shape differences.

## Non-goals

- Commercial PostgreSQL purchase or rollout
- Hosted activation and a broader API compatibility promise
- Imported keys, general metadata edits, public JWKS and full Talos parity
- Production credentials and live traffic

## Evidence for acceptance

- W-001-A supplies pin manifest, edition disposition and exact oracle recipe.
- W-001-B supplies contract matrix, build hashes and verification report.

## Dependencies

None. Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
