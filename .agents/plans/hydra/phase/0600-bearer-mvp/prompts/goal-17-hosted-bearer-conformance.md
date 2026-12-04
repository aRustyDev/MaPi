# H17 · Qualify the hosted profile with two independent RPs

**Scope:** Hosted synthetic profile qualification. **Tracking:** F-001–F-005, C-004, W-002 · #133, #134, #191. **Dispatch:** Preparation only. Pin the independent JS and Go fixtures locally now. Hosted scoring waits for H14, H16 and verified deployment of the signed candidate.

## Goal

Run the signed bearer candidate on both approved projects using independent JavaScript and Go relying parties and the approved OIDF plan.

## Non-goals

Production claims, unrelated issuer testing, or unapproved load.

## Context and prerequisites

- [H14](../../0500-hosted-prototype/prompts/goal-14-prototype-review.md) supplies Prototype decision and milestone links.
- [H16](goal-16-implement-live-bearer.md) supplies release manifest and local profile/regression matrix.
- RP inputs: JavaScript Hydra-specific runner; independent Go harness pinning `golang.org/x/oauth2` and `github.com/coreos/go-oidc/v3`; official approved suite
- Offline fixture preparation can start from #134 now. To score, require H14, H16, H15-approved OIDF variants, separate registered project origins with distinct state, and H11/H12-equivalent provenance and authorization for the actual signed deployment.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[MVP milestone](../../../../mapi/hydra/milestone/02-mvp.md) · [Hydra-specific RP readiness](../../../../../../docs/src/reports/hydra-hosted-rp-readiness.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Credential and operation boundaries](../../../AUTH.md)

[MVP qualification](https://github.com/aRustyDev/MaPi/issues/134) · [Versioned contract](https://github.com/aRustyDev/MaPi/issues/191)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Before scoring, bind the H16 manifest to the actual signed deployment through the H11/H12 checks. Where the issuer namespace already exists, require compatible migration, barrier and old-version treatment for that history. Repeating the initial fresh-namespace assertion requires independent justification. Run both RPs against both projects with repeated synthetic identifiers, distinct keys and state. Verify metadata, aliases/methods, audience/scope, online revocation, offline horizon, key overlap, outage and conformance cases.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the hosted profile and conformance matrix with RP pins from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Pin both RP sources and dependency locks. Run JavaScript and Go independently against each of two origins. Record all four outcomes, cross-project denials, signed audience/key overlap, userinfo, logout, live revocation, offline expiry and the full approved OIDF module results. Verify exact versions before and after, and require W-002 drift checks for method/alias, discovery, scope, status and unsupported claims.

## Failure criteria

Missing candidate identity, simulated evidence called independent, an unapproved suite, or passing one project represented as isolation. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

Give two projects the same client ID; a foreign token must fail userinfo and the verifier must preserve each project's distinct issuer and keys.

## Stop point

Stop offline preparation at pinned fixtures and a four-cell case matrix. Stop hosted work on deployment drift, incomplete project isolation or any unscored required module. Only a completed matrix feeds the H18 MVP decision. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H17 — Qualify the hosted profile with two independent RPs — from .agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-17-hosted-bearer-conformance.md.
Dispatch: Preparation only. Pin the independent JS and Go fixtures locally now. Hosted scoring waits for H14, H16 and verified deployment of the signed candidate.
Scope: Hosted synthetic profile qualification. Run the signed bearer candidate on both approved projects using independent JavaScript and Go relying parties and the approved OIDF plan.
Out of scope: Production claims, unrelated issuer testing, or unapproved load.
Prerequisites: H14, H16. RP inputs: JavaScript Hydra-specific runner; independent Go harness pinning golang.org/x/oauth2 and github.com/coreos/go-oidc/v3; official approved suite. Offline fixture preparation can start from #134 now. To score, require H14, H16, H15-approved OIDF variants, separate registered project origins with distinct state, and H11/H12-equivalent provenance and authorization for the actual signed deployment.
Tasks: Before scoring, bind the H16 manifest to the actual signed deployment through the H11/H12 checks. Where the issuer namespace already exists, require compatible migration, barrier and old-version treatment for that history. Repeating the initial fresh-namespace assertion requires independent justification. Run both RPs against both projects with repeated synthetic identifiers, distinct keys and state. Verify metadata, aliases/methods, audience/scope, online revocation, offline horizon, key overlap, outage and conformance cases.
Accept only if: Pin both RP sources and dependency locks. Run JavaScript and Go independently against each of two origins. Record all four outcomes, cross-project denials, signed audience/key overlap, userinfo, logout, live revocation, offline expiry and the full approved OIDF module results. Verify exact versions before and after, and require W-002 drift checks for method/alias, discovery, scope, status and unsupported claims.
Fail or block if: Missing candidate identity, simulated evidence called independent, an unapproved suite, or passing one project represented as isolation. State any missing prerequisite or permission explicitly.
Stop offline preparation at pinned fixtures and a four-cell case matrix. Stop hosted work on deployment drift, incomplete project isolation or any unscored required module. Only a completed matrix feeds the H18 MVP decision.
```
