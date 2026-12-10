---
status: proposed
date: 2026-12-08
---

# ADR 0014 · How do enrolled verifiers learn emergency key retirement?

## Context and problem statement

RC1 specifies routine rotation with no-store JWKS and a separately authenticated, purpose-bound inventory. H16 exercises it on the signed candidate. H19 disables the compromised key for mint and live use, then requires independent verifier evidence before reopening. The emergency design still needs a publisher authority and a decision on how an already loaded, unexpired inventory participates in the cutoff. [Approved verifier policy](../../../../docs/src/adrs/hydra/0001-signed-token-format-and-keys.md#decision-outcome) · [K08–K09](../../../../docs/diagrams/hydra-cloudflare/flow-analysis/flows/key-rotation.md#k08) · [H19](../phase/0700-production-handoff/prompts/goal-19-emergency-key-retirement.md)

## Considered options

- Enforce immediate online retirement at Issuer. Publish a newer authenticated inventory and measure enrolled offline exposure under the last valid inventory, clock and token bounds. This preserves offline verification and allows residual acceptance.
- Require a separately authenticated emergency revision floor for enrolled verifiers that promise faster cutoff. Hold those verifiers on stale or unavailable status. This adds a dependency and requires cold-start and rollback proof.

## Decision outcome

**Proposed, pending approval.** On emergency retirement, hold affected minting and remove the compromised signer from online mint and live verification eligibility. Have a trusted publisher issue a newer authenticated inventory for the replacement. For the enrolled offline RPs, qualify the residual acceptance window under the prior inventory, token lifetime and allowed clock skew.

For a cohort that requires a faster cutoff, require an independently authenticated minimum inventory revision and hold verification when that status is stale or unavailable. Scope the RC1 overlap rule to routine rotation.

## Approval owners

Key operators and trust custodians nominate the emergency publisher and cutoff bounds. Both enrolled RP owners attest verifier behavior. The release reviewer validates the measurements and submits them for the project decision.

**December 9, 2026 · Open at H19.** The project decision-maker will decide the maximum acceptable offline exposure and criteria for scoped reopening after reviewing H19 measurements. Key and trust operators must identify the publisher, and both enrolled RP owners must attest their measured windows. The release reviewer records pass or hold against the resulting decision. Actual reopening requires separate authorization.

Use the [H19 decision packet](../../../../docs/src/hydra/h19-emergency-signer-retirement/decision-packet.md) for the evidence, scoring rules and post-measurement project sign-off.

## Confirmation

- At H19, use synthetic signers with warm and cold JS and Go verifiers. Exercise a still-valid old inventory, publisher outage, a newer authenticated revision and a slow verifier clock. If a minimum revision is required, test stale status and rollback across restart.
- Measure time to online refusal and last offline acceptance separately. Verify replacement issuance and validation, continued service for an unaffected signing purpose and issuer, and evidence for the scoped reopen decision. [Signer task](../delivery/implementation-tasks.md#task-production-signer) · [W-003](../docs/github-issues.md#w-003)
