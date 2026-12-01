# MaPi Hydra conversion roadmap

Deliver the Hydra OAuth2/OIDC issuer as a component of MaPi. The plan carries forward the adopted Hydra OSS pin, existing Workers/Wasm integration and in-progress GitHub work. MaPi retains the ZITADEL frontend and uses Nextgen as the session authority for this first Hydra issuer lane.

1. [Hydra Phase 0](milestone/00-poc.md) records the completed functional spike and accepted adoption decision.
2. [Hydra Phase 1](milestone/01-prototype.md) qualifies the private issuer integration and makes the selected candidate's evidence traceable.
3. [Hydra Phase 2](milestone/02-mvp.md) qualifies the hosted bearer profile with isolated projects, independent relying parties and an agreed conformance route.
4. [Hydra Phase 3](milestone/03-production.md) verifies recovery, emergency key retirement, cutover and rollback. It produces an issuer-specific handoff for the application roadmap.

Kratos owns the separate identity/session replacement track, Keto owns authorization, and Talos owns API keys. ZITADEL-only issuer planning is historical for this lane. Keep cross-component dependencies as interface expectations while the later application roadmap assembles the release. [Engineering plan](PLAN.md) · [Existing MaPi work](docs/existing-work.md) · [New Hydra work](docs/github-issues.md)
