# 0003 · Product requirements

## Outcome

Prove that project, organization, database, network, schema and generation select one authoritative identity scope and one mutation receipt.

## In scope

Scoped owner resolution, versioned schema validation, idempotent mutation and receipt rollback using isolated PostgreSQL fixtures.

## Out of scope

Admin Console rollout, hosted read projection, legacy identity import and production migration are excluded.

## Release criteria

- [ ] Each scope returns its expected identity and no cross-owner result. Invalid schema or changed digest creates no extra identity or mapping.
- [ ] Exact retry returns the original result and a single durable receipt. A receipt failure rolls back the owned write or exposes a verified equivalent reconciliation boundary.
- [ ] The fixture proves intentional sibling ownership and cross-organization isolation independently. Document the tested normalization profile and track the existing Unicode parity gap in #392.

## Affected users and consumers

This stage hands its result to the next Kratos stage and the tracked consumers below. Use the stated test context to limit any product claim.

A scoped identity contract, migration and receipt constraints, and fixtures for browser and operator stages.

## Disposition

Publish the exact supported identity profile. A changed lookup needs a stock comparison before its results can be used for release.

[#214](https://github.com/aRustyDev/MaPi/issues/214) · [#129](https://github.com/aRustyDev/MaPi/issues/129)
