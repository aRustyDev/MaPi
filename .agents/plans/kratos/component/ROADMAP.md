# MaPi Kratos conversion roadmap

Kratos owns identities, credentials, self-service flow state and sessions. ZITADEL remains the user-facing frontend. MaPi terminates project routing and orchestrates login and consent with Hydra. The Kratos handoff exports actor and session references plus current validity and revocation observations. Hydra, Keto, Talos, and the combined MaPi release have their own roadmaps and acceptance. [Source assessment](../docs/assessment.md) · [Source contract](../docs/source-spec.md)

| Milestone | Component outcome |
| --- | --- |
| [Kratos PoC](../milestone/00-poc.md) | Compare actual stock flows and test the Go/Wasm, credential verification and PostgreSQL seams. |
| [Kratos Prototype](../milestone/01-prototype.md) | Establish project identity ownership and the local browser and live-session contracts. |
| [Kratos MVP](../milestone/02-mvp.md) | Qualify the isolated hosted candidate with the official frontend, real-origin revocation, private operator reads and any approved email journeys. |
| [Kratos Production](../milestone/03-production.md) | Rehearse primary loss and cohort reversal, then hand the qualified component to the application roadmap. |

The existing component issues supply feasibility, adoption, hosted port, sessions and frontend work. Their proof and decision status determines entry into later Kratos milestones. [Existing work](../docs/existing-work.md) · [Engineering plan](PLAN.md) · [Features](../FEATURES.md) · [Capabilities](../CAPABILITIES.md) · [Tracked issues](../docs/github-issues.md)
