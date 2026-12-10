---
status: accepted
scope: plan
---

# ADR 0018 · Private operator identity reads

Use private named service bindings and a dedicated read-only database role for the pilot operator’s identity list and exact-ID detail. Validate the operator grant, project route, database ownership, generation and schema before returning identity ID, state, schema ID and timestamps. The list includes identities without sessions or credentials. Page by creation timestamp and identity ID with a project-, organization- and schema-bound cursor. Wrong-scope or wrong-schema identities yield no detail. This allows an operator to inspect the permitted inventory without access to traits or credential configuration. [Stage 0008 contract](../phase/0008-operator-reads/spec.md) · [W-008 scope and acceptance](https://github.com/aRustyDev/MaPi/issues/223)

The December 4 private smoke on two Woven lanes verified the projection, tied timestamps, foreign cursors and cleanup. Reuse the result only after matching the operator bindings, roles, schema and projection. Stages 0010 and 0011 use the private list for concurrent management traffic. Browser session listing and public Admin exposure have separate scopes. [Pinned hosted evidence](https://github.com/aRustyDev/MaPi/blob/1f65ad4b72d16a84fdf4b51db54b3fdf2472e866/docs/src/reports/kratos-operator-reads.md#hosted-evidence) · [Launch journeys](../../../../docs/src/adrs/kratos/launch-account-journeys.md)
