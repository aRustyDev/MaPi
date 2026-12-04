# Hydra product requirements

MaPi project operators need an OAuth 2.0 and OpenID Connect issuer hosted on Cloudflare with no PostgreSQL dependency in its issuer runtime. Users continue to sign in through the existing Nextgen browser session authority and ZITADEL frontend. Relying parties receive standard responses tied to the registered project and client.

| Audience | Required outcome | Evidence gate |
| --- | --- | --- |
| Sign-in user | Real login and consent, registered callback and S256 authorization code, user and session bound to the approved request | H04, H08, H13 |
| Confidential RP | One-time code redemption, strict refresh, issuer/grant isolation and reliable rejection after managed logout or scoped revocation | H05–H08, H13 |
| MaPi operator | Verifiable private issuer package below 55 MiB, predictable startup and isolated staging deployment | H01–H02, H09–H14 |
| Bearer consumer | Approved signed claims and audience, bounded userinfo and revocation, discoverable tested features | H15–H18 |
| Release and recovery owner | Emergency signer replacement, verified recovery and scoped rollback preserving acknowledged revocation and one writer | H19–H21 |

The Prototype addresses the core issuer and local/hosted evidence. MVP adds signed access tokens, the approved profile and operational qualification. The final roadmap phase produces a Hydra handoff with separately authorized live actions. Product decisions still needed include genuine earlier schema release versus first release, strict-reuse availability disclosure, approved conformance plan, verifier windows and operational thresholds. [Canonical milestones](../mapi/hydra/ROADMAP.md) · [Source and target contracts](../mapi/hydra/docs/source-spec.md)

Outside this work are the Kratos identity replacement, Keto policy, Talos API keys, and the broader MaPi release decision.
