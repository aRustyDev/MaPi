# H19 · Qualify emergency signer retirement

**Scope:** Isolated operational exercise. **Tracking:** F-003, C-004, W-003 · #134, #164, #192. **Dispatch:** Blocked. After H18, run the signer exercise alongside H20 only with isolated signers, verifiers and state.

## Goal

Measure emergency hold, replacement and retirement for online and offline verifiers.

## Non-goals

Operating on production keys or conflating emergency retirement with normal JWKS overlap.

## Context and prerequisites

- [H18](../../0600-bearer-mvp/prompts/goal-18-hosted-runtime-mvp-review.md) supplies runtime report and reviewer-recorded MVP decision.
- Key retirement inputs: Approved synthetic signer, known online/offline verifiers, TTL and cache settings
- Read the repository instructions and check the stage's [authorization boundary](../../../AUTH.md). Record the source revision and exact candidate when applicable.

[Production milestone](../../../../mapi/hydra/milestone/03-production.md) · [Hydra source and target contracts](../../../../mapi/hydra/docs/source-spec.md) · [Recovery and transition contract](../../../../mapi/hydra/docs/recovery.md) · [Existing issue ownership](../../../../mapi/hydra/docs/existing-work.md) · [Credential and operation boundaries](../../../AUTH.md)

[Signer retirement](https://github.com/aRustyDev/MaPi/issues/192)

## Steps and tasks

1. Reconcile prerequisite receipts and confirm the candidate, scope and target before execution.
2. Use tagged synthetic signers and known verifier cache bounds. Hold mint, retire compromised signer, replace, recheck fresh and cached JWKS and online live validation, and watch neighboring issuer. Measure residual offline JWT lifetime separately.
3. Collect positive and failure-case results. Record the candidate, environment, config and harness digests, or the applicable reviewed decision. Redact credentials and identifiers.
4. Link the emergency rotation and verifier-window receipt from [phase memory](../MEMORY.md) or the canonical evidence report. Record unresolved cases with the required evidence or owner.

## Acceptance criteria

Online staleness and offline expiry satisfy the approved boundaries; independent evidence ties key, verifier, candidate and time window to W-003.

## Failure criteria

Old signer still releases credentials, key material recorded, adjacent project outage, or offline invalidation claimed without evidence. Treat missing required evidence or authorization as blocked and explain the dependency.

## Example

An offline verifier may accept an old valid JWT until its approved expiry even after online callers correctly reject it.

## Stop point

Stop after recording the emergency rotation and verifier-window receipt and its disposition, or after documenting the missing prerequisite that prevents that handoff. The next consumers are [H21](goal-21-cutover-handoff.md). A successor requires its own execution or review decision.

## Agent prompt

```text
Execute only H19 — Qualify emergency signer retirement — from .agents/plans/hydra/phase/0700-production-handoff/prompts/goal-19-emergency-key-retirement.md.
Dispatch: Blocked. After H18, run the signer exercise alongside H20 only with isolated signers, verifiers and state.
Scope: Isolated operational exercise. Measure emergency hold, replacement and retirement for online and offline verifiers.
Out of scope: Operating on production keys or conflating emergency retirement with normal JWKS overlap.
Prerequisites: H18. Key retirement inputs: Approved synthetic signer, known online/offline verifiers, TTL and cache settings
Tasks: Use tagged synthetic signers and known verifier cache bounds. Hold mint, retire compromised signer, replace, recheck fresh and cached JWKS and online live validation, and watch neighboring issuer. Measure residual offline JWT lifetime separately.
Accept only if: Online staleness and offline expiry satisfy the approved boundaries; independent evidence ties key, verifier, candidate and time window to W-003.
Fail or block if: Old signer still releases credentials, key material recorded, adjacent project outage, or offline invalidation claimed without evidence. State any missing prerequisite or permission explicitly.
Stop after recording the emergency rotation and verifier-window receipt and disposition. Include candidate and environment, redacted evidence, and unresolved cases. Do not start a successor.
```
