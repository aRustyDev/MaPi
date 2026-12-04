# 0008 · Product requirements

## Outcome

Qualify private operator identity list and detail behavior with exact tenant projection, stable pagination and no credential exposure.

## In scope

Read-only operator binding, list and point detail, sort/cursor semantics, zero-child identity, authorized scope, and hosted evidence.

## Out of scope

Public Admin, writes, unrestricted filter/detail expansion, command console behavior and routine production access are excluded.

## Release criteria

- [ ] List and detail return exactly the permitted identities and fields, with deterministic tied-timestamp order and continuation. Empty and absent outcomes are represented distinctly.
- [ ] Both private named bindings prove tenant and schema denial without exposing secrets or credential configuration.
- [ ] Distinguish private operator identity reads from browser session listing. Record both lane bindings, expected field set and deterministic page order. For changed pins, identify affected projections and rerun the affected cases.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

Scope/projection evidence for the actual Console and the management workload branch of 0010/0011.

## Disposition

Transfer the operator contract to 0010/0011. Management overlap and throughput remain separate acceptance observations.

[#223](https://github.com/aRustyDev/MaPi/issues/223) · [#228](https://github.com/aRustyDev/MaPi/issues/228)
