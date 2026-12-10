# ADR 0006 · Decide the Keto profile for wider Admin delivery

**Status** · Proposed, pending approval. **Decision owner** · @aRustyDev owns the #150 disposition, with runtime and authorization reviewers. **Scope** · Wider MaPi Admin adoption and the Production graph and deployment envelope.

## Recommendation for approval

**Recommended decision.** Take one closed SQLite graph per project owner into the wider Admin comparison. Qualify the five proposed roles for that bounded profile, with the stateless evaluator behind Authority and Control and archive activation subject to their own gates. Keep broader traffic on the existing MaPi path pending #150. Reconsider placement if closure, headroom or recovery cannot qualify.

**First gate.** Production · adoption beyond private staging. K38's comparison can start during private MVP. Use the comparison to choose the candidate for the production loss and capacity proofs (0001, K29 and K33). The #150 disposition and those results feed K34. Public cutover and the #140/#148 integration disposition depend on the recorded scope. The existing private SQLite decision already covers the synthetic stages.

[K19](../delivery-roadmap/issue-tasks.md#task-k19) · [K38](../delivery-roadmap/issue-tasks.md#task-k38) · [K29](../delivery-roadmap/issue-tasks.md#task-k29) · [K33](../delivery-roadmap/issue-tasks.md#task-k33) · [K34](../delivery-roadmap/issue-tasks.md#task-k34)

## Decision question and context

Which topology, storage profile and closed graph boundary should MaPi support beyond synthetic private staging? The project selected pinned Keto Community v26.2.0 with indexed SQLite DOs for Prototype and private-staging MVP. The later split-owner evidence shows client behavior within specific private fixtures. The production seam design has five roles, and expands the deployment and qualification surface. [Private-staging selection](../../../../docs/src/adrs/keto/private-staging.md) · [Phase review](../../../../docs/reports/keto/phase-roadmap-review.md) · [Deployment and data seams](../../../../docs/diagrams/keto-cloudflare/worker-seams/index.md)

## Proposed direction and alternatives

Continue the SQLite comparison on one eligible closed graph per owner DO. Qualify the five-role topology with public MaPi Ingress, private Project Authority and stateless Evaluation, and separate privileged Control and asynchronous Audit Delivery when those capabilities are needed. Enumerate eligible memberships, role catalogs, write paths and graph limits. Hold a scope whose dependencies cannot be qualified. SQLite keeps the local read/commit boundary narrow, while splitting privileged and delayed work limits serving permissions. It adds binding, lifecycle and independent recovery dependencies.

- Keep product admission, graph ownership and evaluation colocated for a narrower release. This reduces network and version coordination at the cost of independent scaling and release isolation. Control and export can still be separately qualified.
- Use a qualified PostgreSQL authority or a larger transactional graph scope if required policy dependencies cannot be closed per project. This buys a wider transactional boundary with separate connection, migration, freshness and loss qualification.
- Retain the current MaPi path for broader traffic if the measured graph envelope, operating ownership or recovery acceptance falls short. The private staging path can continue under its current decision.

<a id="gate-adr-0006"></a>

## Before approval

[Closure matrix · issues, evidence and owners](../delivery-roadmap/adr-closure-matrix.md#closure-0006)

- **Candidate selection.** At K38 compare create, revoke and list against the native MaPi path within #149’s five-engineer-day timebox. Record the supported graph, all revision writers, placement, edition/licensing, upkeep and proposed budgets. Attach hosted PostgreSQL persistence and restart results or the failing step, and record the disposition of #140 if a different profile proceeds.
- **Production evidence.** Attach the functional matrix and K19 capacity verdict for the identified candidate, K33 measurements with its durability mechanism enabled, and K29 evidence for its approved loss and recovery scope. Name maintainers, operating limits, custodians and recovery objectives. The earlier private functional run and D3 diagnostic apply to their recorded fixtures. [Phase evidence](../../../../docs/reports/keto/phase-roadmap-review.md)
- **Approval.** @aRustyDev records the reviewers, evidence and scoped go, narrower adoption or hold in #150. K34 consumes that disposition for release. Scopes outside the qualified graph or operating limits stay on the existing MaPi path.

[K19](../delivery-roadmap/issue-tasks.md#task-k19) · [K33](../delivery-roadmap/issue-tasks.md#task-k33) · [K38](../delivery-roadmap/issue-tasks.md#task-k38) · [Feasibility #149](https://github.com/aRustyDev/MaPi/issues/149) · [Adoption #150](https://github.com/aRustyDev/MaPi/issues/150) · [Admin #148](https://github.com/aRustyDev/MaPi/issues/148) · [ADR 0001](0001-acknowledged-writes-and-primary-loss.md) · [Graph coverage ADR](0002-closed-graph-and-revision-coverage.md)
