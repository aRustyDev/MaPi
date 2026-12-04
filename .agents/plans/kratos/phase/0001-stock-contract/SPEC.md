# 0001 · Technical specification

## Contract

Freeze a replayable browser and native password contract for stock Kratos v1.3.1 and v26.2.0 and identify which differences MaPi must adapt. The stock differential compares redirects, normalized cookie attributes, flow type and nodes, CSRF, success and typed failure. Native observations are an upstream control. The MaPi browser-only route policy is a deliberate boundary.

## Scope and preconditions

Disposable stock controls, same synthetic identity shape and strategy flags, browser and native contract capture, normalized fixture and provenance.

Checksum-verified stock binaries or images for both versions, the release pin ledger, using a disposable database and client/browser fixture. Use the same strategy flags, schema and identity shape on v1.3.1 and v26.2.0. Pin the v26.2.0 source used by downstream tests.

## Observable behavior

- Both stock versions have reproducible records for browser redirects, flow fields, CSRF, cookie attributes, wrong and correct password, and the native control.
- The manifest pins releases, fixture revision and profile. A rerun yields the same normalized outcomes or an explained version-specific difference.
- The version ledger maps each expected adapter difference to a stock observation and identifies v26.2.0 as the downstream oracle. Include the release checksums.

## Denial and failure boundary

A missing pin, mixed strategy profile, raw credential material in the ledger, or a claimed difference without reproducible evidence leaves the stage open. Worker implementation, live account changes, external IdP and public native-route enablement belong to other stages.

## Reference scenario

Browser initialization redirects to the configured login route. Native initialization records its distinct JSON flow and is documented as oracle-only.

Verify the observed outcome with an independent authority, test oracle or control-plane readback appropriate to this stage. Record the exact source, artifact, deployment and schema pin wherever they affect the assertion.

## Evidence

- [Kratos Workers PoC results and code-flow evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-workers-poc.md)
- [Canonical Kratos source specification](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/.agents/plans/mapi/kratos/docs/source-spec.md)
- [Stock version differential fixture and run instructions](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/experiments/kratos-workers-poc/README.md#compare-the-stock-versions)
