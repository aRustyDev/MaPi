# Talos product requirements

## Problem

MaPi needs scoped issued API keys for machine clients while retaining existing Admin, OAuth, webhook and permission ownership. A private Workers-first key authority should be operable at a documented load without stale access after revoke.

## Goals

- Provide issue, verify, rotate, revoke, list and detail for the pinned private issued-key profile.
- Keep project identity, generation, authorization and lifecycle evidence consistent across retries, rotation, revoke, restart and failed dependencies.
- Qualify an exact two-project private deployment with Oathkeeper off and separate Admin, OAuth and webhook credential lanes.
- Establish an evidence-backed support envelope for load and recovery so an operator can make a bounded release decision.

## Users

Machine clients use a scoped issued credential. Admin operators issue, rotate or revoke using the dedicated authorized lane, and can recover sanitized receipts. Release operators maintain provenance, capacity, redaction, recovery and cutover evidence. Broader MaPi program owners decide combined release readiness.

## MVP success

The default profile uses 10,000 keys (7,000 and 3,000), a 70/30 hot-project split and 100 scheduled verifications/s for 30 minutes. Candidate bounds are 150 ms warm-path p95 or better from the chosen staging region, 25% memory headroom and a proposed 55 MiB ceiling for the uncompressed Talos bundle. Require zero false allows and rejected-route durable effects. Report p99, CPU, startup, storage, observation scope, cost and tracing-disabled audit. A reduced cohort requires measured evidence and explicit owner approval.

## Non-goals

A general-purpose public Talos API, imported keys, arbitrary metadata mutations, public self-revoke or derived authentication token surfaces. Broader Ory platform rollout and production recovery are separate gates following the first private MVP.

[Technical specification](SPEC.md) · [Roadmap](ROADMAP.md)
