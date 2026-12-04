# Kratos product requirements

## Objective and users

Deliver private, scoped identity and session authority for the MaPi application. A pilot user completes the retained ZITADEL browser journey. Authorized operators receive projected list and detail. MaPi continues to orchestrate Hydra login and consent. SRE and the release owner receive a pinned and reproducible dossier.

## Pilot requirements

| Requirement | Success measure | Stage |
| --- | --- | --- |
| Hosted password and session | Official browser login, explicit invalid and unavailable outcomes, scoped listing, immediate expiry/revoke and safe logout on both private origins | [0007](phase/0007-hosted-browser/PLAN.md) |
| Operator inventory | Exact detail projection, deterministic paging and no foreign tenant or schema results | [0008](phase/0008-operator-reads/PLAN.md) |
| Live Hydra grant boundary | No token release after committed target revocation. Durable exact grant cleanup survives interruption and leaves a neighbor usable | [0009](phase/0009-hydra-grant-lifecycle/PLAN.md) |
| Runtime and capacity | ≤55 MiB uncompressed per Worker, ≤750 ms startup, ≤3.5 s warm sign-in p95, stock Argon2, zero CPU/memory/overload errors on the approved full profile | [0010](phase/0010-capacity-readiness/PLAN.md) · [0011](phase/0011-sustained-capacity/PLAN.md) |
| Hosted failure | A single isolated origin fails closed without a session. The neighbor stays available and the origin safely restores | [0012](phase/0012-origin-outage/PLAN.md) |
| Approved account journeys | Reliable courier for adopted one-time activation of an existing account, and reset on projects with qualified recovery | [0013](phase/0013-courier-delivery/PLAN.md) · [0014](phase/0014-account-recovery/PLAN.md) |

## Scope ceiling

The current staging scope is private and synthetic. Keep public self-registration, unsupported factors, external IdP, raw token APIs and unrestricted identity CRUD out of the selected pilot. An invitation is part of the launch matrix. Omitting it from a narrower synthetic pilot needs a recorded scope decision. Retain Nextgen as the first Hydra-only pilot's session authority.

## Release decision

The Kratos owner accepts the full MVP evidence and the explicit cohort scope. The application rollout, production failover authorization and cohort movement are distinct decisions. Conflicting or incomplete evidence leaves the affected gate open.

[Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md) · [Canonical MVP milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/02-mvp.md) · [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
