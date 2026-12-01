# MaPi ZITADEL frontend roadmap

Convert and qualify the pinned ZITADEL Nextgen login component and supported Console screens as MaPi's Workers-hosted frontend. The existing Nextgen-backed Worker and native pin supply comparison evidence. The target uses Hydra for OAuth2/OIDC, Kratos for identity and browser sessions, Keto for authorization and Talos for API keys. This workstream owns browser behavior, frontend assets, adapter contracts, and frontend release evidence. Ory porting, authority migrations and the combined MaPi release belong to their existing workstreams.

| Milestone | Frontend outcome |
| --- | --- |
| [00 · Evidence and frontend contract](milestone/00-baseline.md) | Reuse verified work and pin the remaining browser contract and synthetic fixtures. |
| [01 · Hosted login and account experience](milestone/01-login.md) | Qualify the official component through the selected authority chain on two isolated origins. |
| [02 · Hosted Console and scoped administration](milestone/02-console.md) | Qualify supported Console routes, scoped detail and list, and delegated administrator workflows. |
| [03 · Frontend release and handoff](milestone/03-release.md) | Qualify one exact frontend candidate and rehearse frontend-only rollback before application-level integration. |

Local and historical hosted proofs already exist. The new baseline milestone records them and identifies the remaining evidence. It creates no replacement for completed proof issues. The [existing-work register](docs/existing-work.md) records the disposition of older tracking and active dependencies.

[Engineering plan](PLAN.md) · [Feature inventory](FEATURES.md) · [Capability inventory](CAPABILITIES.md) · [Compatibility matrix](docs/source-spec.md) · [GitHub issues](docs/github-issues.md)
