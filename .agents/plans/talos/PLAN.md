# Talos program execution plan

**Current dispatch** W-005-D authenticated the canonical timing successor commitment and verified the live deployment pin. W-006-A local preparation and W-006-C offline preparation are covered. Hosted W-006 awaits the approved window and single-writer handoff. The MVP decision remains on HOLD. [Stage-by-stage readiness](phase/INDEX.md) · [MVP evidence used](refs/mvp-evidence.md)

## Goals

Qualify the Go/Wasm Talos OSS v26.2.0 port on Workers with one SQLite Durable Object per project. Prove the pinned issued-key profile, private MaPi verification, delegated authorization, 10,000-key hosted maturity, and the production recovery and handoff gates in order.

## Non-goals

Broad upstream parity, commercial PostgreSQL adoption, public Talos administration, Oathkeeper enablement for the first qualified machine routes, and ownership changes for Admin, OAuth, browser, webhook or Keto policy.

## Context and stages

Use the eight W-series work IDs. The [roadmap](ROADMAP.md) groups them by milestone and the [stage index](phase/INDEX.md) gives every readiness fence. Treat an already accepted exact artifact as input after verification. Rerun only the work invalidated by a candidate or evidence change.

## Orchestration

1. Use Sol 6.2 as the orchestrator. Assign one bounded stage per implementer, preferring Terra 6.1 and using Sol 6.2 where reasonable. Use Sol 6.2 reviewers, with Astra 6.2 for difficult cross-authority changes. Keep implementer and reviewer independent for a consequential fence.
2. Divide branches and owned files up front. Allow parallel local and read-only tasks. Assign a single owner to each shared deployment or fixture mutation. Give a read-only observer the same approved workload window.
3. Favor small PRs, short validation cycles, and auto-merge where repository controls permit. Bind merge to the independently reviewed exact head and green checks. When authorization permits, record nonblocking problems on the owning issue with evidence and continue.
4. Verify each handoff contains a disposition, inputs, revision and artifact identity, sanitized checks, observed scope, authority and cleanup state. Stop a stage at its declared fence. Additional permissions or downstream work have separate gates.
5. Hold publication of private evidence until its destination-specific approval. Preserve unsuccessful runs and distinguish a measured failure from an invalid run or hold. Never auto-close a W tracker based on local preparation alone.

## Program acceptance

- W-001 through W-004 have current source, contracts, lifecycle, scoped inventory and restart evidence. The edition and private adoption disposition is explicit.
- W-005 proves two isolated hosted projects, Oathkeeper off, separate credential lanes, correct scope/policy intersection and fresh and held revoke behavior, with zero rejected effects in observed stores. Its exact public OWNER commitment is authenticated before hosted W-006 execution.
- W-006 runs the exact approved 10,000-key, 70/30, 100 arrivals/s for 30 minutes load and failure profile. Evidence covers latency tails, CPU, memory, startup, bundle, errors, storage, cost and audit with tracing disabled. Pass on full accepted bounds or an explicitly approved measured cohort with independent review.
- W-007 and W-008 independently prove replacement-primary recovery and a one-writer cutover/rollback before a Talos release decision.

## Failure and stop

Missing approval, unclear cleanup or uncertain provenance yields HOLD. A reproduced invariant failure yields FAIL and a specific remediation. The program stops at the requested milestone with a current disposition and reviewed evidence. Plan publication is its own activity.

[Program specification](SPEC.md) · [Product requirements](PRD.md) · [Authorization](AUTH.md)
