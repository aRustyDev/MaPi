# Talos ADR 0018 · Registry lifetime and durable authorization

**Proposed for W-005-D and W-006, 2026-12-21.** The Talos qualification owner must decide whether process lifetime is itself contractual. [ADR 0008](../../../../docs/src/adrs/talos/0008-exact-candidate-qualification.md) remains authoritative. The existing strict verdict governs until review and approval.

## Decision to evaluate

Report process lifetime, durable authorization and traffic accounting independently. A reconstructed Registry may be acceptable only if both projects identify the same reconstruction and each owner stays live with unchanged authority. A restarted owner, missing evidence, inconsistent boot reports, changed routes, schema, generation or alarm state, stale permission, extra side effect or missed request fails the affected gate. A repeat belongs to its own time window.

Before accepting a deployment require exact serving Worker versions, bindings, namespaces, projects, policy revision and candidate commitment. Check generation and lifecycle audit continuity across reconstruction with independent durable evidence. Connection-local SQLite change counts cannot prove that no writes occurred across a boot. Exercise allowed requests, invalid principals, revoked fresh and held requests, dependency faults and post-drain recovery. Reject evidence from a different composition even if every response passed.

## Alternatives and consequences

Keeping strict lifetime preserves the existing failure signal but couples acceptance to instance retention. Polling or adding keepalives changes the experiment. Suppressing a boot change would conceal owner loss. Retain the strict comparator and display a separate local diagnostic with no promotion authority. If an owner requires uninterrupted Registry lifetime, keep that requirement and investigate the runtime or design without revising prior verdicts.

## Evidence and handoff

The [local comparator](../../../../src/experiments/talos-machine-composition/continuity-review.mjs) checks the pinned build, both owner reports, timing, denial matrix, durable routes and schema, post-drain controls and every skip category. It cannot authenticate a deployment or reconstruct a missing audit interval. Run the [tests](../../../../src/experiments/talos-machine-composition/continuity-review.test.mjs) with Node 24 or later. The six unpolled Run 56 windows served 6,496 of 6,500. Strict lifetime passed two. Five satisfied the proposed local checks. The last 15-second window missed four slots. A separate 1,482/1,500 repeat does not repair it.

Keep [W-005-D](../phase/0005-hosted-admission/SPEC.md) open pending the selected protected provenance and OWNER commitment, independent archive pagination and readback, and decision approval. Then repeat the exact-candidate admission matrix before [W-006](../phase/0006-capacity-and-redaction/SPEC.md). Require 180,000 scheduled slots over 30 minutes at 100/s, 10,000 keys and 70/30 traffic, no false allows, warm p95 at most 150 ms and at least 25% memory headroom. Any change of serving composition reopens affected checks. No hosted load is part of this proposal.

### Offline archive check

The separate `reviewArchive` diagnostic accepts two independently pinned owner snapshots per quiet window. Its [local tests](../../../../src/experiments/talos-machine-composition/continuity-review.test.mjs) compare a three-page synthetic archive with both owner observations, reject crossed intervals, missing or repeated pages, a changed audit head, release drift and extra fields, and preserve the strict result. The release owner still has to supply an authenticated deployment commitment and the reviewer must inspect the actual archive. This diagnostic cannot establish the provenance of its inputs or authorize W-006.
