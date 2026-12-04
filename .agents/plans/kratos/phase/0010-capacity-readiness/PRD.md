# 0010 · Product requirements

## Outcome

Use an instrumented short hosted preflight to identify and remove the documented memory or latency failure before a full workload run.

## In scope

Per-request isolate/Go/Wasm allocation, uncached session read cost, verifier queue, typed results, runner completeness and repeatable exact cleanup.

## Out of scope

A short test gives no #227 closure. Do not lower Argon2, enable authorization caching, omit failed calls or reclassify provider sampling as complete coverage.

## Release criteria

- [ ] A corrected exact candidate passes the agreed readiness preflight with no observed resource-limit or overload failures and complete request accounting. Stock authentication and immediate scoped revocation remain intact.
- [ ] Keep the seed and teardown receipts, independent stock hash-parameter comparison, deployed versions, and the sampling and coverage statement with the preflight. Hand the measurement definitions to 0011.
- [ ] If using the new reader, compare valid, malformed, rotated token, revoked, expired, disabled, foreign owner and stronger-assurance cases with stock. An unavailable dependency closes the read. Preserve approved stock fallback, the first 401 after Admin 204 and a 200 neighbor.
- [ ] Repeat the documented 24-owned-identities-per-lane, 45-second profile, 20 password-eligible each. Account for 900/90 primary and 45 neighbor scheduled calls and all 80 browser sign-ins, including actual mixed-mode overlap. Require expected successes, zero misses, unchanged independently checked stock Argon2, no CPU/memory/overload failures and independent cleanup. Record timing distributions and provider coverage.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A ready candidate and preflight evidence, or a bounded performance defect with a verified safe rollback.

## Disposition

A resource-limit event, credential or assurance mismatch, missed work, unknown coverage or pin change blocks the full run. End load, restore any experimental primary, observe 100% traffic and lifecycle, reconcile both databases, and retain the failed record. After a passing preflight, hand its unmodified candidate manifest to 0011 and end the stage.

[#227](https://github.com/aRustyDev/MaPi/issues/227) · [#49](https://github.com/aRustyDev/MaPi/issues/49)
