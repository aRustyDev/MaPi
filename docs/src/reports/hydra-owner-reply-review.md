# Hydra owner reply review

December 5, 2026. Sol verified the three replies through the authenticated GitHub API on MaPi main at `6eff8a0eb2ca89385b350108defd316b6452b8f5`. The replies were posted by repository owner `aRustyDev`. All seven pinned evidence links and their requested anchors resolved. #565 changed a Kratos report. Hydra inputs match the #564 baseline. The retained Prototype artifact and module inventory for `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3` matched, and Node 24.22.3 reproduced checker fingerprint `8fba52a2330d5c8536dd84e6c9356ecfe8ba704a8f96d5cb0076d260ff5d4779`. [Owner request packet](hydra-h12-h16-owner-requests.md) · [Verifier and packaging evidence](hydra-539-reconciliation.md)

## H15 rotation decision

The December 5 #133 reply defines winning rotation as exactly one durable refresh mutation consuming the presented token, with zero grace for authenticated reuse. The healthy uncontested control requires one HTTP success and its matching release receipt.

| Observed ordering | Owner-approved requirement |
| --- | --- |
| Reuse closes the grant after commit and before release | The durable winner settles denied. Both responses are token-free `400 invalid_grant` and the release receipt count is zero. |
| Rotation releases before authenticated reuse | One `200` with its matching receipt. Reuse returns token-free `400 invalid_grant`, closes the chain and denies subsequent refresh and live use of the successor. |

Neighboring grants remain usable. An uncertain attempt is reconciled under its original identity. The linked synthetic local evidence supports the two orderings, with retained manifest and harness scope recorded in that report. Exact signed-candidate hosted verification of the two orderings, the uncontested control and the other #133 cases remains open. [#133 owner reply](https://github.com/aRustyDev/MaPi/issues/133#issuecomment-7432922272) · [Controlled local schedules](hydra-refresh-replay-local.md)

## H15 bearer scope and qualification decision

The December 5 #134 reply accepts GET-only authorization and UserInfo, mandatory S256, and the proposed qualification plan for the restricted MaPi profile. It defers Basic OP while the OIDC Core POST requirements and the pinned suite's incompatible cases remain open. RP-Initiated Logout stays outside the profile. Qualify the managed Nextgen form and SDK logout paths. [#134 owner reply](https://github.com/aRustyDev/MaPi/issues/134#issuecomment-7432922563)

- Pin OIDF suite `release-v5.3.4` at `23353b36957d6466010de767c812d2c91ed37638`. Run the full `oidcc-config-certification-test-plan` with discovery and static registration on both issuers. Run `oidcc-ensure-request-with-valid-pkce-succeeds` from `oidcc-test-plan` separately with discovery, static registration, `client_secret_basic`, code, default response mode and fixture scope `openid`. [H15 exact variant matrix](hydra-h15-bearer-profile.md#proposed-official-conformance-selection)
- Use the independent Hydra JavaScript browser RP and the Go RP with `golang.org/x/oauth2` and `github.com/coreos/go-oidc/v3` on both isolated projects and the same signed candidate. Hosted receipts still need the selected origins and runner pins, exact suite build and variants, per-module outcomes, project isolation, signed audience and claims, UserInfo, rollover, live denial and the offline expiry boundary. [Four-cell matrix](hydra-h17-offline-rps.md#hosted-matrix)
- Carry the accepted rotation, method scope, logout and conformance decisions into #191. The reply addresses scope and qualification. The linked v0.1.0 draft still needs explicit approval or amendments for its remaining concrete contract choices, including the alias and status matrix, claim and audience mapping, and token lifetime, JWKS cache and overlap bounds. #191 remains open with no decision comment. [Versioned bearer proposal](hydra-h15-bearer-profile.md) · [#191](https://github.com/aRustyDev/MaPi/issues/191)

## H12 held on release and staging evidence

The #164 reply names `aRustyDev` as H10 release owner for the exact retained manifest. H10 still requires either an authenticated deployed SQLite predecessor with its schema, config and artifacts and a passing disposable upgrade, or the owner's dated first-release disposition after protected history review. The designation names who can make that decision. [#164 owner reply](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7432922709) · [H10 disposition criteria](hydra-h10-prior-release.md#proposed-disposition-for-the-release-owner)

The H11 custodian and independent reviewer, H12 operator and reviewer, and fresh independent review session remain pending. The protected intake remains mode 0600 in its mode 0700 staging directory. The metadata check found no additional evidence there after intake; the protected CLI session and scoped provider inputs are unavailable. There is no verified creation/no-transfer/no-prior-handler record or old-writer and event drain. H12 also needs the accepted H09–H11 records and an approved candidate-specific runbook and exclusive window. The hosted record still covers the disabled, unbound app bootstrap. [H11 provenance request](hydra-h12-h16-owner-requests.md#h11-staging-account-custodian-and-independent-reviewer) · [H12 authorization and verification](../../../.agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-12-stage-pair-deploy.md)

## H16 held on final contract and matching build source

The reviewed H08 handoff still needs an immutable build source and case-to-artifact matrix. Current main lacks issuer `main.go`, `worker.js`, the SQLite experiment sources and `scripts/hydra-test-inputs.mjs`. The local source comparison recorded at #564 matched the retained issuer and ingress tree hashes and identified the missing and changed paths on main. That comparison is an input to source review. H16 requires a reviewed source selection with exact source, module, config and harness hashes and fresh receipts for affected H08 cases if inputs change. It can start locally when those inputs and the approved versioned H15 profile are available. [Source request and hashes](hydra-h12-h16-owner-requests.md#hydra-patch-maintainer-and-h16-implementer) · [H16 stage](../../../.agents/plans/hydra/phase/0600-bearer-mvp/prompts/goal-16-implement-live-bearer.md)

All three owner replies were received and checked. The approved decisions and designation advance the ledger. Both execution stages remain held. This review used public decision links and redacted summaries, and performed no staging or issuer writes.
