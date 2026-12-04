# 0014.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0014 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0014-account-recovery/PLAN.md and the current authoritative evidence.

Scope
Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.
Current run boundary · Ready to prepare · Prepare negative cases and cross-project fixtures locally alongside 0013, using synthetic code delivery. Hosted execution consumes the representative browser binding and 0013 sender proof.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0005 for local preparation · 0007 browser baseline and 0013 for adopted hosted journeys. Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.

Tasks
- Record which journeys apply by project and outcome. Bind the one-time code to the exact intended identity, purpose, project and expiry.
- Use the retained browser and approved sender to test valid, consumed, expired, foreign, wrong purpose, disabled account and retry cases. Compare public failures for known and unknown addresses.
- Verify the recovery session grants only restricted settings, successful reset closes prior sessions and fresh sign-in works with new credentials. Verify independent store state and cleanup.

Acceptance criteria
- An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

Stop point
Keep an adopted invitation blocked if delivery is missing. Mark reset excluded only for a project without qualified recovery, with disabled route evidence. Hand each exact project/journey outcome to #143.
```
