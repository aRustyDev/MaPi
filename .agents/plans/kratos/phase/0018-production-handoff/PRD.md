# 0018 · Product requirements

## Outcome

Deliver a release-consumable Kratos dossier with maintainer, security updates, validated rollback and explicit operational ownership.

## In scope

Exact source/artifact/schema/client/recovery provenance, compatibility, threat and outage evidence, telemetry and retention, patching/rebuild steps and owner sign-off.

## Out of scope

No automatic application rollout, claiming production approval, substituting a different candidate, or closing downstream work without its separate acceptance.

## Release criteria

- [ ] Exact candidate dossier is reproducible, proof scope and limitations are explicit, and independent reviewers and the named owner sign off the component handoff.
- [ ] Release consumers have the compatibility, recovery, authority and rollback evidence required for their own decisions. All scoped open issues are correctly dispositioned.
- [ ] An independent reviewer can reproduce the profile, trace each gate to its exact evidence and distinguish the component verdict from the application decision in #185/#188/#189. Record aRustyDev's patch and security handoff.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A verified Kratos-only production handoff for MaPi release and recovery decision-makers.

## Disposition

If any receipt, reproducibility check or reviewer decision is missing, return the dossier with that field open. Stop at component handoff and await the separate rollout decision.

[#232](https://github.com/aRustyDev/MaPi/issues/232) · [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189)
