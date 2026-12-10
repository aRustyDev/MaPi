---
status: accepted
date: 2026-12-03
---

# Kratos adoption for private synthetic staging

On December 3, 2026, aRustyDev approved Kratos OSS v26.2.0 at `9d7085948039ffb8960160d4979f71527b5cf4d5` for isolated MaPi private staging and accepted responsibility for the port and security updates. This record preserves that decision at its original scope. [Decision on MaPi #147](https://github.com/aRustyDev/MaPi/issues/147#issuecomment-7399925678) · [Original decision at the recorded revision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)

## Approved scope

Serve synthetic identities behind private ingress using dedicated durable PostgreSQL, TLS through cache-disabled Hyperdrive, a separate migration owner and a restricted runtime role. The private native verifier uses stock Kratos Argon2 and its parameters. Staging covers password sign-in, live session validation, revocation, restart and recovery. The adopted journeys are admin-provisioned accounts, one-time invitation activation and password reset for qualified projects. [Private staging #138](https://github.com/aRustyDev/MaPi/issues/138) · [Approved launch journeys](launch-account-journeys.md)

Nextgen supplies the official browser baseline and remains the first Hydra-only session authority. The port owner tracks Kratos and Go advisories and repeats browser, storage, revocation and runtime qualification when upgrading. Record the compatible schema and Worker versions together.

## Decisions that follow staging

The composed pilot still requires live Hydra revocation, frontend acceptance and capacity evidence on the exact candidate. The Worker split and independent journal remain proposals. Production cutover, public access and reopening a held authority each require their own scoped decision. [Kratos plan decisions](../../../../.agents/plans/kratos/adrs/README.md) · [Pilot and production gates](../../../../.agents/plans/kratos/delivery/roadmap/phases.md)
