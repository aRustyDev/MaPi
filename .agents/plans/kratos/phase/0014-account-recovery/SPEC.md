# 0014 · Technical specification

## Contract

Qualify approved one-time invitation, verification and password recovery outcomes on each eligible pilot project and document excluded journeys. The launch matrix adopts one-time activation of an existing admin-provisioned account. Reset applies only to projects with qualified recovery. Local stock/Worker PostgreSQL code flows supply the oracle. No hosted provider or frontend result follows from that local fixture.

## Scope and preconditions

Admin-provisioned invitation, approved address/code verification, restricted recovery/settings, anti-enumeration, session retirement/reauthentication and provider-backed synthetic evidence.

Name a pre-provisioned account, two sibling projects sharing its organization, and a foreign organization with the same synthetic login identifier. For hosted proof record the project decision, retained browser asset, enabled route and approved delivery receipt.

## Observable behavior

- An approved code is consumed once and only changes the expected account state. Wrong scope, expiry and replay cause no second activation or credential change.
- Hosted proof covers every selected project/journey with restricted recovery and required prior-session revocation. Excluded rows have a recorded decision and no advertised entry.
- Invitation can activate only the pre-existing account once. For a qualified reset, compare public known/unknown outcomes, verify restricted settings only, reject old credentials, revoke old sessions in both sibling projects, preserve the foreign organization's session and require fresh sign-in. Independently read back the changes.

## Denial and failure boundary

Reusable recovery credential, user enumeration outside the approved policy, a valid old session after required revocation, unapproved provider use, or counting local smoke as hosted blocks the row. Public registration, arbitrary invitation-created users, unsupported password/history/MFA features and real user mail are excluded.

## Reference scenario

A valid reset grants permission to set a replacement password once. A replay cannot change the password or regain a prior application session.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [ZITADEL journey matrix and two-lane staging proof](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-synthetic-composition-local.md)
- [Local courier scan, lease and scheduled relay](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-courier-scan.md)
- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
