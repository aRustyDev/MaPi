# Talos ADR 0006 · Machine admission at the protected resource owner

**Decision scope** · Selected for the first private machine route.

MaPi derives tenant and project from trusted ingress. Talos verifies the same-project issued key. MaPi intersects its scope with the requested route and asks Keto for permission on the principal, action and resource. Oathkeeper stays off for the first held project-status route. Admin sessions, OAuth and signed GitHub Ping retain separate credential paths. [W-005 integration specification](../phase/0005-hosted-admission/SPEC.md) · [Machine admission flow](../../../../docs/diagrams/talos-cloudflare/flow-analysis/flows/machine-admission.md)

A policy result can become stale while a request is held. The resource owner performs a final generation and expiry check immediately before dispatch. A later await requires a fresh check. A revoke acknowledged before that gate blocks both new and held requests, with zero handler starts or protected-store effects. Work already admitted can finish. Dependency failure prevents dispatch. Positive cached allows cannot satisfy this contract. [Owner-approved stale-generation case](https://github.com/aRustyDev/MaPi/issues/145#issuecomment-7402681393) · [Final gate contract](../../../../docs/src/talos/workers/authority.md#eligibility-at-dispatch)
