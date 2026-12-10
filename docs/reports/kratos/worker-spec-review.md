# Kratos Worker specification review

**December 8, 2026 · Documentation and design review.** The review compares the seven proposed Kratos Worker specs with the Hydra templates, the Kratos seam inventory and the private-candidate source references. The working checkout is at d30e245. The Kratos specs cite locally available origin/main f382595459cedc4b289d1512dd964b4c812aaeb4 and upstream Kratos v26.2.0. No hosted mutation, live telemetry inspection or production recovery test was performed.

## Results

The original specs lacked shared payload schemas, complete caller authorization and cross-worker failure rules. Several Worker diagrams made distinct operations appear sequential. Journal append ordering, in-flight writes during a hold, committed-but-unacknowledged replay and key custody were incomplete. The Reader's cookie-digest boundary differed between its spec and flow inventory. Alert rows did not define a shared event model, missing-data handling or audit custody.

The review adds the [service and event contract](../../src/kratos/service-contracts.md), [stateful release and recovery runbook](../../src/kratos/stateful-release.md), and [observability contract](../../src/kratos/observability.md). Each Worker spec now links to these documents and has corrected flow branches. Browser, Edge, Courier, Verifier, Reader and Control have added operation-specific requirements. The seam inventory includes the new navigation and the architecture page now depicts the independent journal and B25–B28.

The detailed architecture evaluation (local source: `docs/src/microservices/architecture/evaluate/index.md`) records findings and ratings against the original design. The observability evaluation (local source: `docs/src/microservices/observability/review/index.md`) records its production evidence gate.

## Architecture diagram review

The architecture page now includes separate write and restore views for B25–B28. Compared with the Engine and Control specifications, it shows the SQL outbox and journal receipt boundary, scoped admission, Control-owned journal storage in an independent restore domain, Engine-only decryption and replay application, independent custody, and one-writer reopen. The existing control view shows the B20 Workflow start and B12 maintenance path. The earlier review found two possible B27 callers. The revised contract grants B27 only to the authorized restoring Engine. The Workflow sends a scoped command over B12 and receives an operation receipt. The Engine fetches the encrypted pages itself. [Binding inventory](../../diagrams/kratos-cloudflare/flow-analysis/data-and-security.md#b27) · [Recovery view](../../diagrams/kratos-cloudflare/flow-analysis/deployment.html#journal-recovery)

The journal remains a proposed deployment. Hostnames, Worker identities, class transfers, independent storage and custody have no new hosted verification. The HTML accessibility self-check, local link checks, rendering and text-fit inspection are the validation for this diagram update.

## Remaining qualification

- The independent journal is proposed. Verify the exact owner-side writer fence, ordering and append repair, encryption and key custody, consistent checkpoints, retention and restoration against the chosen PostgreSQL and DO fault model. A local availability observation does not prove zero-loss recovery.
- Generate and check real RPC types, byte limits and version fixtures against the selected Workers runtime. Exercise caller authorization, scope, duplicate/conflicting operation IDs, session invalidation and Hydra's final release fence.
- Qualify provider idempotency and ambiguous delivery, queue retries and redrive. Rehearse commit-before-journal failure and a lost client acknowledgment.
- Assign named on-call and recovery custodians, actual diagnostic queries, threshold approvals, alert routing and production retention. Verify all Workers emit sanitized signals and Logpush records in each environment.
- Qualify enforcement of the B27 caller decision on the candidate. Exercise a direct Workflow call, a stale writer, a foreign lane and a changed seal. Confirm denied callers receive no page and inspect B12 Workflow history for receipt-only results. Validate Worker names, domains, bindings and DO class transfers in the exact deployment environment.
