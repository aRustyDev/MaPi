# W-006 product requirements · Hosted capacity, freshness, and redaction

## Problem and outcome

An exact-pinned full capacity and failure run with reviewed telemetry, audit and cleanup, or an explicitly approved measured cohort disposition.

Current evidence posture. The compact successor delivered 70.74 successful checks/s, 3.11 s client p95 and 56 Talos memory-limit events. The timing build has a private admission pass and awaits its own #199 run. No reduced release cohort has been accepted.

## Users and reviewers

MaPi operators own authorized scope and release decisions. Implementers build or exercise the scoped contract. Independent reviewers verify isolation, failure behavior and reproducibility. Consumers receive the handoff from this workstream.

## Requirements

- Freeze the release thresholds and observation coverage, validate the scheduler locally, and scope the protected run opportunity.
- Run the original full-capacity profile and required failure probes, preserving honest denominators and cleanup.
- Capture the exact window’s CPU, memory, cold starts, deployment size, SQL calls/rows, runtime errors and cost drivers. Verify redacted telemetry and durable audit with tracing disabled.
- Produce a reviewable W-006 disposition against the default full-profile thresholds or an explicitly approved evidence-backed cohort.

## Non-goals

- Starting hosted relays or load during preparation
- Changing the success threshold to fit a diagnostic
- Benchmarking an unsigned successor or mixing versions
- Counting an interrupted or small diagnostic as the full gate
- Publishing raw traces or protected identifiers
- Estimating single-object memory by dividing an isolate percentile
- Implicit cohort downgrades or treating merged code as hosted capacity
- Production handoff before the MVP gate passes

## Evidence for acceptance

- W-006-A supplies reviewed run manifest, preflight and observation checklist.
- W-006-B supplies protected schedule and protocol results, journals, continuity record and held-revocation evidence.
- W-006-C supplies sanitized metrics/audit dataset and protected raw capture index.
- W-006-D supplies decision memo, report links, and explicit release bounds or remediation list.

## Dependencies

[W-005-A](../../phase/0005-hosted-admission/prompts/goal-a-verify-machine-admission-boundary.md), [W-005-D](../../phase/0005-hosted-admission/prompts/goal-d-authorize-owner-commitment.md). Use W-005-A for preparation. W-005-D gates the live portion. Release authority and exact scope follow the [program authorization matrix](../../AUTH.md).

[Stage sequence](PLAN.md) · [Technical acceptance criteria](SPEC.md)
