# Hosted bearer MVP · Specification

Keep mandatory S256, online revocation and offline verification windows explicit. [MVP milestone](../../../mapi/hydra/milestone/02-mvp.md)

| Stage | Observable acceptance |
| --- | --- |
| [H15](prompts/goal-15-freeze-bearer-profile.md) | The owners approve the versioned methods, aliases, claims, scopes, signing and validation rules, confidential client_secret_basic, zero-grace refresh, authenticated RFC 7009 revocation, GET userinfo, online and offline expiry semantics and exclusions. Freeze the meaning of “winning rotation” against the two observed schedules. Name the two RP implementations, official OIDF plan, suite version/variants and Basic OP disposition while preserving mandatory S256. |
| [H16](prompts/goal-16-implement-live-bearer.md) | Exercise real granted nonempty resource audiences, a genuinely expired signed token, foreign key/issuer/client, insufficient scope, wrong token type, missing receipt and inactive or unavailable authority. Verify read-only missing-key lookup, rollover/overlap, GET userinfo, profiled RFC 7009 and online denial after close. Rebuild the signed pair, measure below 55 MiB and run affected race, lifecycle and isolation regressions on its exact bytes. |
| [H17](prompts/goal-17-hosted-bearer-conformance.md) | Pin both RP sources and dependency locks. Run JavaScript and Go independently against each of two origins. Record all four outcomes, cross-project denials, signed audience/key overlap, userinfo, logout, live revocation, offline expiry and the full approved OIDF module results. Verify exact versions before and after, and require W-002 drift checks for method/alias, discovery, scope, status and unsupported claims. |
| [H18](prompts/goal-18-hosted-runtime-mvp-review.md) | Apply the #135 sample and limits to the exact hosted SQLite pair. Report CPU, hot/multi-issuer load, SQL activity, error rates, alarm lag and peak total isolate memory or an explicitly permitted disposition. Record reset diagnostics, canceled events and alert delivery/acknowledgment status. Join the operational results with H17 on identical versions before issuing the MVP decision. |

Use the failure criteria and stop point in each stage. Preserve the [shared invariants](../../SPEC.md) and [trust boundaries](../../refs/boundaries.md).
