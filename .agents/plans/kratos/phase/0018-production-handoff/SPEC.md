# 0018 · Technical specification

## Contract

Deliver a release-consumable Kratos dossier with maintainer, security updates, validated rollback and explicit operational ownership. aRustyDev owns the port and security updates per #147. Application rollout and cross-store recovery retain separate decisions and scopes.

## Scope and preconditions

Exact source/artifact/schema/client/recovery provenance, compatibility, threat and outage evidence, telemetry and retention, patching/rebuild steps and owner sign-off.

0015 pilot dossier, 0016 and 0017 signed rehearsal receipts, exact release pins and the release-matrix and cross-store recovery consumers. Require the exact accepted cohort, signed pilot and rehearsal receipts, release-consumer acknowledgment path, port/security owner and supported source/toolchain/patch profile.

## Observable behavior

- Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.

## Denial and failure boundary

Missing reviewer, unverified compatibility/recovery, owner mismatch, obsolete pin, undocumented dependency or implied production authorization prevents component closure. No automatic application rollout, claiming production approval, substituting a different candidate, or closing downstream work without its separate acceptance.

## Reference scenario

A patched verifier or Worker changes the artifact pin and triggers impact review and gated replay before the dossier can claim it.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Canonical Production milestone](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/milestone/03-production.md)
- [Cross-workstream gates](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/docs/workstream-dependencies.md)
- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Kratos telemetry and evidence contract](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/telemetry.md)
