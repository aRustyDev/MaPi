# Kratos PoC · Prove the runtime and identity boundary

[Roadmap](../ROADMAP.md) · [Engineering plan](../PLAN.md) · [GitHub milestone](https://github.com/aRustyDev/MaPi/milestone/18)

## Objective

Reproduce the observed stock fixture and qualify the candidate WASM ABI, PostgreSQL transactions and credential verifier boundaries.

The [Cloudflare feasibility assessment](https://github.com/aRustyDev/mapi/blob/main/docs/src/reports/kratos-cloudflare-feasibility.md) records the source review and projected service seams. It identifies a scoped SQLite Durable Object as the native storage comparison for W-002 after the stock fixture and PostgreSQL transaction bridge are measured. Runtime qualification is pending. Use a stock Container as the control for the supported password profile.

The [PoC report](../docs/kratos-workers-poc.md) records passing stock, local and hosted password and immediate-revocation checks for PostgreSQL through Hyperdrive and SQLite Durable Objects. Both hosted backends used the same packed Wasm and private verifier Container and passed forced transaction rollback. The complete upload was 40,447.85 KiB, below the 55 MiB gate; platform startup was 88–90 ms. Whole-isolate peak memory, first-request decompression latency, concurrency and additional failure checks remain unqualified.

The local PostgreSQL Worker fixture observes cancellation after session insertion and confirms no partial rows, one committed retry, and session survival after a Worker restart. Hosted transaction behavior and resource qualification remain in #213.

## Exit gate

Publish separate stock, local workerd and hosted observations. The feasible candidate must build within the MaPi package gate, pass transactional/cancellation checks, and provide the hosted evidence needed for #144. Record the #147 disposition before authorized hosted delivery.

## Issue sequence

1. [W-001](../docs/github-issues.md#w-001) Record a Kratos version-differential contract fixture · stock and Worker results captured · [#212](https://github.com/aRustyDev/MaPi/issues/212)
2. [W-002](../docs/github-issues.md#w-002) Qualify Kratos transaction and password-verifier seams · after [W-001](../docs/github-issues.md#w-001) · [#213](https://github.com/aRustyDev/MaPi/issues/213)

## Existing tracking

- [#144](https://github.com/aRustyDev/mapi/issues/144) Two-day hosted feasibility comparison and evidence report.
- [#147](https://github.com/aRustyDev/mapi/issues/147) Kratos adoption approval and initial journey matrix.

## Phase plans

- [F-002 Password and browser self-service](../phase/00-poc/f-002-password-browser.md)
- [C-001 Go/Wasm and transactional Postgres](../phase/00-poc/c-001-runtime-persistence.md)
- [C-003 Network authority and contract verification](../phase/00-poc/c-003-scope-and-parity.md)

[Kratos and Nextgen password-pilot comparison](https://github.com/aRustyDev/MaPi/blob/main/docs/src/reports/kratos-pilot-comparison.md) records the evidence for #144 and the decision requested in #147.
