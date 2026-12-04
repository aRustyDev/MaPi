# Kratos private staging adoption

**Go for private staging.** On December 3, 2026, aRustyDev approved the decision and accepted ownership of the Kratos port and security updates. [Decision record on #147](https://github.com/aRustyDev/MaPi/issues/147#issuecomment-7399925678)

Deploy Kratos OSS v26.2.0, source revision `9d7085948039ffb8960160d4979f71527b5cf4d5`, as a private Worker behind isolated MaPi staging ingress. Use a dedicated durable PostgreSQL database over TLS through cache-disabled Hyperdrive. Run schema migrations separately with an owner role, then serve requests with a restricted runtime role. The private native verifier uses the stock Kratos Argon2 implementation and parameters.

The hosted PoC demonstrated password login and immediate revocation with authoritative storage readback. Its disposable PostgreSQL origin served as feasibility evidence. Private staging will establish durability and recovery on the selected origin. The Nextgen deployment supplies the official browser baseline and remains the first Hydra-only session authority. [Kratos and Nextgen comparison](../reports/kratos-pilot-comparison.md) · [PoC evidence](../reports/kratos-workers-poc.md) · [Feasibility #144](https://github.com/aRustyDev/MaPi/issues/144) · [Hydra adoption decision](https://github.com/aRustyDev/MaPi/issues/137#issuecomment-7235803309)

Staging uses synthetic identities and covers password sign-in, live session validation, revocation, restart, and recovery. The approved launch matrix retains admin-provisioned accounts, one-time invitation activation, and password reset only for qualified projects. [Private staging #138](https://github.com/aRustyDev/MaPi/issues/138) · [Approved launch journeys #147](https://github.com/aRustyDev/MaPi/issues/147)

aRustyDev tracks Kratos and Go security advisories, evaluates upgrades and backports, maintains the pinned patches and build, and repeats browser, storage, session revocation, and runtime qualification before upgrading. Record compatible schema and Worker versions together in the staging runbook.

The composed pilot still requires live Hydra grant revocation, official frontend acceptance, and capacity on the exact deployed candidate. Production cutover requires a separate decision. [Rollout #129](https://github.com/aRustyDev/MaPi/issues/129) · [Revocation #142](https://github.com/aRustyDev/MaPi/issues/142) · [Frontend #143](https://github.com/aRustyDev/MaPi/issues/143) · [Capacity #227](https://github.com/aRustyDev/MaPi/issues/227)
