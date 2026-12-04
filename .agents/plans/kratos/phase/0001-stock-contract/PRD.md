# 0001 · Product requirements

## Outcome

Freeze a replayable browser and native password contract for stock Kratos v1.3.1 and v26.2.0 and identify which differences MaPi must adapt.

## In scope

Disposable stock controls, same synthetic identity shape and strategy flags, browser and native contract capture, normalized fixture and provenance.

## Out of scope

Worker implementation, live account changes, external IdP and public native-route enablement belong to other stages.

## Release criteria

- [ ] Both stock versions have reproducible records for browser redirects, flow fields, CSRF, cookie attributes, wrong and correct password, and the native control.
- [ ] The manifest pins releases, fixture revision and profile. A rerun yields the same normalized outcomes or an explained version-specific difference.
- [ ] The version ledger maps each expected adapter difference to a stock observation and identifies v26.2.0 as the downstream oracle. Include the release checksums.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A redacted, replayable version differential and adapter expectations for 0002, 0003 and 0004.

## Disposition

Retain the reviewed ledger. A changed oracle reopens only affected comparisons.

[#212](https://github.com/aRustyDev/MaPi/issues/212) · [#144](https://github.com/aRustyDev/MaPi/issues/144)
