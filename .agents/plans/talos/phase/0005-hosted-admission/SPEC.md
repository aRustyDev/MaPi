# W-005 specification · Integrated admission and exact deployment proof

C-002, C-003, F-003 · [#198](https://github.com/aRustyDev/MaPi/issues/198)

## W-005-A · Verify the machine admission boundary locally

MaPi selects origin/project and resolves the trusted tenant. Talos verifies the same-project key. MaPi compares route scope and calls the approved Keto adapter before the owner rechecks key generation. Oathkeeper is off.

**Observable contract**

- Only the fully authorized same-project machine request reaches the handler. The final generation check follows delegated permission and precedes dispatch.
- Rejected paths show zero handler starts and protected-store mutations. Fault-control actions and intended audit counts are measured separately.
- Test the real owner final gate after policy evaluation. Capture both owners and registry on denials. For the separate #487 cold local fixture, malformed credentials deny and valid-shaped uninitialized lookups return unavailable. Compare schema, SQLite change count, alarm and last-used scheduling before/after.

**Negative cases**

- A decision cache authorizes stale access, raw credentials reach Keto, a failed dependency allows dispatch or evidence counters are missing.

**Example** A held request has a prior successful verification, then sees a revoked generation at the final owner gate and is denied.

Local matrix with independent observation points and reviewed #205 evidence. [Stage plan and prompt](prompts/goal-a-verify-machine-admission-boundary.md)

## W-005-B · Freeze the exact private deployment

The held profile has seven tracked Worker roles and scoped SQLite namespaces. The current active candidate may already match the reviewed build.

**Observable contract**

- The live target matches the candidate source, hashes, relevant bindings and protected fixture scope. The integrated matrix and cleanup have a reviewed execution window.
- Read-only inventory and deployment-write credentials are separately identified and scoped.
- Bind source, Wasm, config, observation flags and the before/after inventory to the same candidate. Merged instrumentation has hosted standing only if those versions contain it.

**Negative cases**

- A mismatch, extra route, missing scope, stranger deployment or unresolved manifest change blocks the replay.

**Example** A code merge alone never changes the qualifying deployment. A version allocation change makes a new candidate.

Private provenance, pre-run inventory and exact replay readiness record. [Stage plan and prompt](prompts/goal-b-freeze-private-deployment.md)

## W-005-C · Run the integrated private hosted matrix

The #198 matrix covers machine, Admin, OAuth and the approved signed GitHub Ping in synthetic project A. The three drivers share observation stores and run serially.

**Observable contract**

- Two isolated hosted projects enforce same-project key, scope and permission. After acknowledged revoke both fresh and held stale requests deny.
- Denied, ambiguous, revoked and unavailable paths have zero rejected handler starts and zero durable mutations in the specified observed stores.
- Admin, OAuth and Ping pass independently. Ping has exactly one expected deduplicated durable receipt.
- On the documented matrix check 2 allows, 12 ordinary denials, 8 fresh and 2 held denials, and 4 receipt-correlated dependency failures. Confirm independent zero rejected effects, both real Admin paths, OAuth exchange/isolation and one deduplicated project-A Ping. Native bad-client rate-budget accounting is expected.

**Negative cases**

- An allow with missing authority, unproven held ordering, nonzero rejected effects, cleanup failure, changed pin or incomplete credential-lane evidence blocks qualification.

**Example** Hold an authorized request at the final check, acknowledge revoke, deny the first fresh request, then release and deny the stale held request.

Private case/effect matrix, reconciled journals and before/after exact inventory. [Stage plan and prompt](prompts/goal-c-run-integrated-hosted-matrix.md)

## W-005-D · Authorize and verify the OWNER commitment

Apply [ADR 0018](../../adrs/0018-registry-continuity.md) to the exact candidate. Require matching independent evidence from both live owners, complete paginated audit readback and unchanged authority across any Registry reconstruction. Retain the strict process verdict. No local comparison can create or replace the authenticated OWNER commitment.

Issue closure and the current exact private admission pass are separate from the OWNER line that the canonical load fixture authenticates. Earlier comments can attest earlier candidates.

**Observable contract**

- The verifier authenticates the canonical #198 state, selected OWNER comment, raw file digest and exact active deployment.
- The approved public content and private qualification artifacts have distinct destinations and owners.
- The successor-v1 record binds the original raw qualification and new raw provenance. Use the selected numeric ownerCommentId in the protected selector. The verifier authenticates the canonical closed/completed issue, the original unique OWNER commitment and the selected successor OWNER line/comment ID for these exact bytes.

**Negative cases**

- If a new comment is needed, missing publication permission holds that action. A wrong comment, stale digest, deployment drift or failed verification holds hosted W-006 execution.

**Example** A successor comment uses the exact line defined by LOAD.md. A previous candidate’s valid commitment remains historical evidence.

Private qualified handoff plus the canonical approved public commitment location. [Stage plan and prompt](prompts/goal-d-authorize-owner-commitment.md)
