# Existing work and scope ownership

## Existing Kratos tracking

The open Kratos issues below retain their current ownership. The new Kratos milestone issues add contract and qualification work around them.

| Issue | Existing deliverable | Kratos milestone use |
| --- | --- | --- |
| [#129](https://github.com/aRustyDev/mapi/issues/129) | Kratos delivery umbrella | Cross-reference the full component lane. |
| [#144](https://github.com/aRustyDev/mapi/issues/144) | Hosted feasibility and comparison | PoC consumes its report and contributes pinned differential and ABI results. |
| [#147](https://github.com/aRustyDev/mapi/issues/147) | Adoption and launch journey decision | Review its recorded decision before hosted delivery. Offline and stock contract work can proceed. |
| [#138](https://github.com/aRustyDev/mapi/issues/138) | Private hosted Worker, DB roles, migrations and basic recovery | Prototype/MVP use its deployment and exact schema candidate. |
| [#142](https://github.com/aRustyDev/mapi/issues/142) | Session-authority implementation, real-origin revocation and Hydra race | MVP consumes its hosted race, restart and adjacent-grant proof. |
| [#143](https://github.com/aRustyDev/mapi/issues/143) | Official ZITADEL login component and approved browser journey | Prototype supplies adapter acceptance. MVP collects its hosted browser results. |

The legacy ZITADEL-only roadmap and issues primarily describe the earlier Nextgen authority. Superseded implementation paths serve as historical evidence. [#35](https://github.com/aRustyDev/mapi/issues/35) is the official password reference fixture and [#92](https://github.com/aRustyDev/mapi/issues/92) is prior session behavior evidence. Keep their work histories and use only the verified applicable behavior when scoping a Kratos conformance claim.

## Interfaces and downstream handoff

- [#133](https://github.com/aRustyDev/mapi/issues/133) supplies the Hydra refresh/revocation prerequisite to #142. [#137](https://github.com/aRustyDev/mapi/issues/137) is the existing Hydra decision input to #147.
- [#49](https://github.com/aRustyDev/mapi/issues/49) supplies the existing MaPi package, startup and browser performance gates. It does not establish a measured Kratos capacity result.
- [#185](https://github.com/aRustyDev/mapi/issues/185) and [#188](https://github.com/aRustyDev/mapi/issues/188) consume the Kratos readiness and recovery evidence at the application layer. The corresponding app milestones retain their own decisions.
- Keto and Talos are adjacent authorization and API-key services. The Kratos interface supplies scoped identity and session references. Independent ports and native dependency graphs are outside this component workstream.

## Roadmap handoff baseline

The local plan was prepared in the MaPi `main` checkout at `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. The separate implementation evidence came from the pinned GitHub default branch revision listed in the [assessment](assessment.md#pinned-evidence). The book and issue checks cover this Kratos plan and its issue manifest. The next implementation evidence belongs to #144 and #138 and should identify its exact source and deployment before the milestone is marked complete.
