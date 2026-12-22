# Talos ADR 0018 · Registry lifetime and durable authorization

**Accepted on 2026-12-22 for W-005-D and W-006.** See the [approved decision](../../../../docs/src/adrs/talos/0018-registry-continuity.md) and [ADR 0008](../../../../docs/src/adrs/talos/0008-exact-candidate-qualification.md). Preserve the strict process verdict. A Registry reconstruction is eligible only with independently proven continuity of both live owners, durable authorization and complete traffic accounting. Owner restart or a gap fails the affected window.

## Evidence and handoff

The [local comparator](../../../../src/experiments/talos-machine-composition/continuity-review.mjs) checks the pinned build, both owner reports, timing, denial matrix, durable routes and schema, post-drain controls and every skip category. It cannot authenticate a deployment or reconstruct a missing audit interval. Run the [tests](../../../../src/experiments/talos-machine-composition/continuity-review.test.mjs) with Node 24 or later. The six unpolled Run 56 windows served 6,496 of 6,500. Strict lifetime passed two. Five satisfied the local diagnostic. The last 15-second window missed four slots. A separate 1,482/1,500 repeat does not repair it.

Keep [W-005-D](../phase/0005-hosted-admission/SPEC.md) open pending the exact-candidate admission matrix, independent protected archive pagination and readback, deployment provenance and the matching OWNER commitment. Verify these before [W-006](../phase/0006-capacity-and-redaction/SPEC.md). Require 180,000 scheduled slots over 30 minutes at 100/s, 10,000 keys and 70/30 traffic, no false allows, warm p95 at most 150 ms and at least 25% memory headroom. Any change of serving composition reopens affected checks. No hosted load is part of this proposal.

### Offline archive check

The separate `reviewArchive` diagnostic accepts two independently pinned owner snapshots per quiet window. Its [local tests](../../../../src/experiments/talos-machine-composition/continuity-review.test.mjs) compare a three-page synthetic archive with both owner observations, reject crossed intervals, missing or repeated pages, a changed audit head, release drift and extra fields, and preserve the strict result. The release owner still has to supply an authenticated deployment commitment and the reviewer must inspect the actual archive. This diagnostic cannot establish the provenance of its inputs or authorize W-006.
