# MaPi roadmap and evidence

Start with the [application roadmap](ROADMAP.md) and [engineering plan](PLAN.md). Follow the [cross-workstream blockers](docs/workstream-dependencies.md) to see which evidence each release gate consumes.

- [ZITADEL](zitadel/ROADMAP.md), [Hydra](hydra/ROADMAP.md), [Kratos](kratos/ROADMAP.md), [Keto](keto/ROADMAP.md), and [Talos](talos/ROADMAP.md)
- [Features](FEATURES.md), [capabilities](CAPABILITIES.md), and [source specification](docs/source-spec.md)
- [Assessment](docs/assessment.md), [conversion map](docs/conversion-map.md), [telemetry](docs/telemetry.md), and [recovery](docs/recovery.md)
- [Integrated release issues](docs/github-issues.md), [existing work](docs/existing-work.md), and [book contents](SUMMARY.md)

Build the application and component chapters as one planning book.

```bash
mdbook build --dest-dir /tmp/mapi-roadmap-book .agents/plans/mapi
```
