---
status: accepted
scope: plan
---

# ADR 0017 · Scoped identity creation and replay

For the Prototype, resolve trusted project and organization ownership before creating an identity. Use one PostgreSQL transaction for stock schema validation and identity creation, the MaPi owner mapping, and the mutation receipt. Bind the receipt to project, authority generation, actor, operation and request key, and store the request digest. After a lost reply, an exact authorized retry returns the original identity. Changed content under that key conflicts. An invalid schema or failed receipt leaves no new identity or mapping. This makes retry safe even when different organizations use the same external identifier. [Prototype contract](../phase/0003-identity-ownership/spec.md) · [Source compatibility cases](../docs/source-spec.md)

The native PostgreSQL fixture used a preconfigured database per organization and independently checked Kratos and MaPi rows. Its trusted caller and tested identifier normalization limit what that result establishes. Hosted routing, Unicode parity and the proposed private MVP reset for an enrolled shared account each require separate evidence. [Pinned harness and transaction evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/src/workers/kratos/identity-postgres.md) · [Normalization issue](https://github.com/aRustyDev/MaPi/issues/392) · [Sibling-reset proposal](0014-sibling-project-password-reset.md)
