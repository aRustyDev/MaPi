# 0006 · Technical specification

## Contract

Pin a common Kratos artifact and identity schema on two private Worker lanes with separate verified PostgreSQL and Hyperdrive bindings. The common engines measured 41,817,731 bytes each, with 113/94 ms platform startup. After the failed streamed comparison, primary returned to e4ba7a70-58b0-4608-a187-b22c40438345 at 100% in deployment 2c95bf32-1371-4add-adb8-61cf8002bd78. Secondary retained ac8cffd4-a045-4a08-a06b-68b21eafd22b. These are published observations.

## Scope and preconditions

The approved Woven Neon project, dedicated synthetic databases, staging topology, migration and credential roles, stock verifier continuity, deployment pins, rollback and readback.

0002 artifact, 0003 ownership rules, recorded #147 staging approval, an authorized Woven Cloudflare profile, scoped 1Password references and an exact rollback target. Start from the post-comparison deployment receipt. Independently re-read traffic percentages, engine versions, package, schema, verifier, browser asset, private bindings, database roles and TLS settings before allocating either lane. The bounded 0002 feasibility handoff is sufficient for private staging under #147.

## Observable behavior

- Two isolated private engines serve a reviewed common build/schema with verified bindings, 100% desired versions, explicit routes policy, and compatible rollback. Candidate size and startup meet 55 MiB and 750 ms.
- Pinned lifecycle smoke, migration head/count, privilege separation, isolation and cleanup all pass with a redacted run record.
- After any change or rollback, read the active deployment back and verify the retained browser sign-in, targeted first-read 401, live neighbor, expiry and sign-out. Record both database cleanup counts and the migration ledger.

## Denial and failure boundary

Wrong account/database, TLS downgrade, caching on security lookups, unsupported migrations, pin drift, unsafe route, credential discontinuity or failing smoke keeps the change out of service. Public routes, production authority, arbitrary profile selection, sweeping database changes and changing the existing stable engine secret are outside this stage.

## Reference scenario

The 338-entry stock migration ledger through 20260114175904000000 is historical evidence. A different candidate needs actual ledger and artifact observations.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos private staging adoption decision](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/decisions/kratos-private-staging.md)
- [Common private staging build evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#common-engine-build-in-private-staging)
- [Private staging runbook](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/staging-smoke.md)
- [Hosted streamed comparison and restored primary](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-private-staging.md#streamed-wasm-memory-comparison)
