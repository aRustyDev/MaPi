# H16 · Implement and locally prove the selected signed bearer surface

**Scope:** Local implementation and candidate rebuild. **Tracking:** F-003, F-004, F-005, C-003, C-004, W-002 · #133, #134, #191. **Dispatch:** Local work in progress. Use the verified H15 approval and matching H08 inputs recorded in phase memory.

## Goal

Implement pinned Hydra JWT access tokens with issuer-owned audience policy, privacy-scoped userinfo and revocation that honors live receipts and Nextgen.

## Non-goals

Putting JWTs into discovery before tests, relying on unverified claims, or reusing prior manifests for changed bytes.

## Context and prerequisites

- [H08](../../0400-pair-and-lifecycle/prompts/goal-08-exact-local-composition.md) supplies exact local service-pair receipts and matched case matrix.
- [H15](goal-15-freeze-bearer-profile.md) supplies versioned bearer matrix and conformance decision.
- Bearer inputs: `scripts/test-hydra-jwt-e2e.mjs`, receipt checks and release build/size recipes. Inspect the JWT experiment's missing audience and key-read concerns.
- Require H08 and an approved H15 contract. Use a separate candidate and retained directory so bearer changes cannot alter the opaque Prototype under review.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Isolated service-pair configuration](../../../../../../docs/src/reports/hydra-service-pair-local.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Local JWT experiment](../../../../../../docs/src/reports/hydra-jwt-experiment.md) · [128-grant and refresh race evidence](../../../../../../docs/src/reports/hydra-refresh-replay-local.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md)

[JWT experiment](../../../../../../docs/src/reports/hydra-jwt-experiment.md) · [Live bearer requirements](../../../../mapi/hydra/phase/02-mvp/local-workstreams.md#public-bearer-and-revocation-implementation)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Use approved consent audiences and read-only key lookup. Check token-use, signature, issuer/audience/subject/expiry, validated requester/client and exact receipt, current session and open fence. Add negative cases for wrong key, scope, project, token type, absent link and unavailable authority. Rebuild and revalidate all affected gates.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the release manifest and local profile/regression matrix from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Exercise real granted nonempty resource audiences, a genuinely expired signed token, foreign key/issuer/client, insufficient scope, wrong token type, missing receipt and inactive or unavailable authority. Verify read-only missing-key lookup, rollover/overlap, GET userinfo, profiled RFC 7009 and online denial after close. Rebuild the signed pair, measure below 55 MiB and run affected race, lifecycle and isolation regressions on its exact bytes.

## Failure criteria

Discovery overclaims, unauthorized scopes, wrong audience, validation that creates a missing key, resurrected grant or a size/provenance mismatch. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

A cryptographically valid JWT remains usable offline to declared expiry, but a live userinfo request after exact-grant revocation is denied.

## Stop point

Stop with the new signed candidate manifest and local release matrix. Experimental Wasm, an ID token or an expiry predicate alone cannot satisfy the access-token gate. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H16 — Implement and locally prove the selected signed bearer surface — from .agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md.
Dispatch: Local work in progress. Use the verified H15 approval and matching H08 inputs recorded in phase memory.
Scope: Local implementation and candidate rebuild. Implement pinned Hydra JWT access tokens with issuer-owned audience policy, privacy-scoped userinfo and revocation that honors live receipts and Nextgen.
Out of scope: Putting JWTs into discovery before tests, relying on unverified claims, or reusing prior manifests for changed bytes.
Prerequisites: H08, H15. Bearer inputs: scripts/test-hydra-jwt-e2e.mjs, receipt checks and release build/size recipes. Inspect the JWT experiment's missing audience and key-read concerns. Require H08 and an approved H15 contract. Use a separate candidate and retained directory so bearer changes cannot alter the opaque Prototype under review.
Tasks: Use approved consent audiences and read-only key lookup. Check token-use, signature, issuer/audience/subject/expiry, validated requester/client and exact receipt, current session and open fence. Add negative cases for wrong key, scope, project, token type, absent link and unavailable authority. Rebuild and revalidate all affected gates.
Accept only if: Exercise real granted nonempty resource audiences, a genuinely expired signed token, foreign key/issuer/client, insufficient scope, wrong token type, missing receipt and inactive or unavailable authority. Verify read-only missing-key lookup, rollover/overlap, GET userinfo, profiled RFC 7009 and online denial after close. Rebuild the signed pair, measure below 55 MiB and run affected race, lifecycle and isolation regressions on its exact bytes.
Fail or block if: Discovery overclaims, unauthorized scopes, wrong audience, validation that creates a missing key, resurrected grant or a size/provenance mismatch. State any missing prerequisite or permission explicitly.
Stop with the new signed candidate manifest and local release matrix. Experimental Wasm, an ID token or an expiry predicate alone cannot satisfy the access-token gate.
```
