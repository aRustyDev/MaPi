# H15 · Freeze the bearer and conformance profile

**Scope:** Product and test design. **Tracking:** F-001–F-005, C-004, W-002 · #133, #134, #191. **Dispatch:** Ready in parallel. Draft the versioned profile, strict-reuse decision and OIDF variants. Acceptance requires the named owners’ decisions.

## Goal

Define the supported OAuth/OIDC routes, client and grant types, audience and claims rules, refresh policy, and approved conformance target.

## Non-goals

Changing implementation, accepting permissive PKCE or claiming certification.

## Context and prerequisites

- [H00](../../0000-feasibility/prompts/goal-00-adoption-evidence.md) supplies adoption evidence map.
- Contract inputs: Canonical source spec and open #133/#134 decisions
- The adoption go and published #133/#134 requirements are enough to start drafting. The strict-reuse and OIDF decisions are outputs. Use the JWT experiment, the RP limits and the W-002 fixture requirements as inputs.
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[MVP milestone](../../../../mapi/hydra/milestone/02-mvp.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Cloudflare platform references](../../../refs/cloudflare.md)

[Winning rotation requirement](https://github.com/aRustyDev/MaPi/issues/133) · [Profile decision](https://github.com/aRustyDev/MaPi/issues/134) · [JWT experiment](../../../../../../docs/src/reports/hydra-jwt-experiment.md)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Decide approved algorithms and claims, method/alias matrix, RFC 7009 behavior, userinfo, online revocation vs offline expiry, overlap, exclusion cases and strict-reuse availability. Map mandatory S256 to an applicable approved OIDF plan, and specify two independent RPs and projects.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the versioned bearer matrix and conformance decision from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

The owners approve the versioned methods, aliases, claims, scopes, signing and validation rules, confidential client_secret_basic, zero-grace refresh, authenticated RFC 7009 revocation, GET userinfo, online and offline expiry semantics and exclusions. Freeze the meaning of “winning rotation” against the two observed schedules. Name the two RP implementations, official OIDF plan, suite version/variants and Basic OP disposition while preserving mandatory S256.

## Failure criteria

Empty audiences, unnamed owners, unsupported features in discovery, or treating an upstream certificate as MaPi profile evidence. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

If the selected test suite requires a no-PKCE case, preserve mandatory S256 and record the supported qualification route rather than relaxing policy implicitly.

## Stop point

Stop at the approved versioned profile or return a proposed matrix with named open decisions. A draft, experimental empty audience or an open interpretation of #133 cannot release H16. See the [dispatch index](../../INDEX.md) for successors.

## Agent prompt

```text
Execute only H15 — Freeze the bearer and conformance profile — from .agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-15-freeze-bearer-profile.md.
Dispatch: Ready in parallel. Draft the versioned profile, strict-reuse decision and OIDF variants. Acceptance requires the named owners’ decisions.
Scope: Product and test design. Define the supported OAuth/OIDC routes, client and grant types, audience and claims rules, refresh policy, and approved conformance target.
Out of scope: Changing implementation, accepting permissive PKCE or claiming certification.
Prerequisites: H00. Contract inputs: Canonical source spec and open #133/#134 decisions. The adoption go and published #133/#134 requirements are enough to start drafting. The strict-reuse and OIDF decisions are outputs. Use the JWT experiment, the RP limits and the W-002 fixture requirements as inputs.
Tasks: Decide approved algorithms and claims, method/alias matrix, RFC 7009 behavior, userinfo, online revocation vs offline expiry, overlap, exclusion cases and strict-reuse availability. Map mandatory S256 to an applicable approved OIDF plan, and specify two independent RPs and projects.
Accept only if: The owners approve the versioned methods, aliases, claims, scopes, signing and validation rules, confidential client_secret_basic, zero-grace refresh, authenticated RFC 7009 revocation, GET userinfo, online and offline expiry semantics and exclusions. Freeze the meaning of “winning rotation” against the two observed schedules. Name the two RP implementations, official OIDF plan, suite version/variants and Basic OP disposition while preserving mandatory S256.
Fail or block if: Empty audiences, unnamed owners, unsupported features in discovery, or treating an upstream certificate as MaPi profile evidence. State any missing prerequisite or permission explicitly.
Stop at the approved versioned profile or return a proposed matrix with named open decisions. A draft, experimental empty audience or an open interpretation of #133 cannot release H16.
```
