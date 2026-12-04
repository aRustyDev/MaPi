# 0014 · Product requirements

## Outcome

Qualify approved one-time invitation, verification and password recovery outcomes on each eligible pilot project and document excluded journeys.

## In scope

Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.

## Out of scope

Public registration, arbitrary invitation-created users, unsupported password/history/MFA features and real user mail are excluded.

## Release criteria

- [ ] An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- [ ] Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- [ ] Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Return the per-project activation and recovery matrix, candidate, courier and session receipts, and any documented scope exception.

## Disposition

Keep an adopted invitation blocked if delivery is missing. Mark reset excluded only for a project without qualified recovery, with disabled route evidence. Hand each exact project/journey outcome to #143.

[#225](https://github.com/aRustyDev/MaPi/issues/225) · [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#147](https://github.com/aRustyDev/MaPi/issues/147)
