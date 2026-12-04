# W-005-D · Authorize and verify the OWNER commitment

W-005 / W-005-D · MVP · [#198](https://github.com/aRustyDev/MaPi/issues/198)

**Execution scope** Read-only commitment review, publication only with explicit approval

**Evidence at the planning snapshot** The private prepared-Keto/timing replay passed. Its reported inventory matched and its tracing-disabled lifecycle audit passed. Public #198 commitments cover earlier builds. The timing build’s matching OWNER commitment is pending as of this review.

**Dispatch** READY IN PARALLEL · read-only review only. [Review evidence](../../../refs/mvp-evidence.md)

## Context

Issue closure and the current exact private admission pass are separate from the OWNER line that the canonical load fixture authenticates. Earlier comments can attest earlier candidates.

[Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [#198](https://github.com/aRustyDev/MaPi/issues/198) · [#199](https://github.com/aRustyDev/MaPi/issues/199)

## Goals

- Prepare and, with explicit permission, authenticate the public digest commitment for the exact qualification.

## Non-goals

- Publication of raw qualification, project/account identifiers, Worker version IDs, protected URLs or credentials
- Changing the verifier admission contract

## Prerequisites

- Accepted predecessor handoffs [W-005-C](../../../phase/0005-hosted-admission/prompts/goal-c-run-integrated-hosted-matrix.md).
- W-005-C reports a private pass. Review the original and successor raw qualification files, provenance and canonical #198 comments. Verify the inventory for the intended candidate under existing read scope.

Read the repository's instructions and the applicable [authorization matrix](../../../AUTH.md). Verify current source and evidence before using these snapshot assumptions.

## Steps and tasks

1. Hash the exact qualification file bytes including newline. For successors, bind historical bytes and new provenance as in LOAD.md. Preserve original qualification and historical commitment.
2. If an OWNER already posted, authenticate canonical issue, commenter association, exact line and selected comment ID without reposting. Otherwise obtain explicit approval, then publish only the authorized scope.
3. Record the verified selected comment ID in the protected selector where required. Recheck the canonical verifier’s inputs.

## Acceptance criteria

- [ ] The verifier authenticates the canonical #198 state, selected OWNER comment, raw file digest and exact active deployment.
- [ ] The approved public content and private qualification artifacts have distinct destinations and owners.
- [ ] The successor-v1 record binds the original raw qualification and new raw provenance. Use the selected numeric ownerCommentId in the protected selector. The verifier authenticates the canonical closed/completed issue, the original unique OWNER commitment and the selected successor OWNER line/comment ID for these exact bytes.

## Failure criteria

- If a new comment is needed, missing publication permission holds that action. A wrong comment, stale digest, deployment drift or failed verification holds hosted W-006 execution.

## Example

A successor comment uses the exact line defined by LOAD.md. A previous candidate’s valid commitment remains historical evidence.

## Outputs and stop point

Deliver private qualified handoff plus the canonical approved public commitment location.

If the matching line is absent, keep the draft private and return HOLD for publication. Posting needs explicit permission for this digest and destination. If it already exists, authenticate it and avoid a duplicate. Hand off only after verification.

Eligible dependent stages after acceptance [W-006-B](../../../phase/0006-capacity-and-redaction/prompts/goal-b-run-exact-full-profile.md), [W-006-C](../../../phase/0006-capacity-and-redaction/prompts/goal-c-collect-redaction-and-runtime.md).

## Copyable agent prompt

```text
Run stage W-005-D for the Talos conversion in a fresh authorized MaPi work context.
Stage scope: Authorize and verify the OWNER commitment. Lane: Read-only commitment review, publication only with explicit approval.
Workstream: W-005 / GitHub #198. Source snapshot: MaPi a96b87ca140c94911a764d72041d80c1b0745ff6.
Dispatch at review: READY IN PARALLEL · read-only review only.
Talos compatibility pin: OSS v26.2.0 at 7fd7c2131500c3ce09006672e2aef66f9a96d9c3.

Context:
Issue closure and the current exact private admission pass are separate from the OWNER line that the canonical load fixture authenticates. Earlier comments can attest earlier candidates.

Goals:
- Prepare and, with explicit permission, authenticate the public digest commitment for the exact qualification.

Out of scope:
- Publication of raw qualification, project/account identifiers, Worker version IDs, protected URLs or credentials
- Changing the verifier admission contract

Prerequisites:
- Read the repository instructions, this stage and .agents/plans/talos/AUTH.md.
- Load accepted predecessor handoffs: W-005-C.
- W-005-C reports a private pass. Review the original and successor raw qualification files, provenance and canonical #198 comments. Verify the inventory for the intended candidate under existing read scope.
- Verify current authority and the exact source, artifacts or environment required by this stage.

Tasks:
1. Hash the exact qualification file bytes including newline. For successors, bind historical bytes and new provenance as in LOAD.md. Preserve original qualification and historical commitment.
2. If an OWNER already posted, authenticate canonical issue, commenter association, exact line and selected comment ID without reposting. Otherwise obtain explicit approval, then publish only the authorized scope.
3. Record the verified selected comment ID in the protected selector where required. Recheck the canonical verifier’s inputs.

Acceptance:
- The verifier authenticates the canonical #198 state, selected OWNER comment, raw file digest and exact active deployment.
- The approved public content and private qualification artifacts have distinct destinations and owners.
- The successor-v1 record binds the original raw qualification and new raw provenance. Use the selected numeric ownerCommentId in the protected selector. The verifier authenticates the canonical closed/completed issue, the original unique OWNER commitment and the selected successor OWNER line/comment ID for these exact bytes.

Failure conditions:
- If a new comment is needed, missing publication permission holds that action. A wrong comment, stale digest, deployment drift or failed verification holds hosted W-006 execution.

Return PASS, FAIL or HOLD with exact revision/profile, commands, sanitized observations,
artifact paths, unresolved findings and state/cleanup for the reviewed scope.
Required output: Private qualified handoff plus the canonical approved public commitment location.
Stop point: If the matching line is absent, keep the draft private and return HOLD for publication. Posting needs explicit permission for this digest and destination. If it already exists, authenticate it and avoid a duplicate. Hand off only after verification.
Throughout this stage, keep credentials and protected evidence in authorized storage.
Apply the stated stop point to any missing prerequisite and retain partial evidence.
A successor stage requires its own handoff and authorization.
```
