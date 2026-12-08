# Hydra H13 concurrent refresh — local reproduction

December 7, 2026. The retained PostgreSQL-free Hydra Prototype reproduced the hosted failure in local workerd when the session authority became unavailable after a refresh committed. The issuer withheld all token fields and settled the committed attempt as denied. A separate local control passed. H13 remains held because the hosted run exceeded its availability limit and the hosted traces could not identify the branch taken by any individual response. [Hosted decision and postflight](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/docs/src/reports/hydra-staging-handoffs-20261207.md#h13-hold)

## Candidate and checks

The documentation baseline is `e38e9842a046979021e267f037d9d4dce1926145` after [#590](https://github.com/aRustyDev/MaPi/pull/590). The [retained Prototype manifest](hydra-staging-review-candidate.json) is SHA-256 `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`. The local reproduction used Miniflare/workerd, disposable synthetic state, the exact prebuilt app and issuer modules, and a fixture-controlled session-authority binding. The change was confined to the local harness and binding. This result concerns the retained Prototype candidate on Workers with SQLite Durable Objects. The [signed bearer candidate](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/docs/src/reports/hydra-h16-signed-bearer-local.md) has its own evidence.

For the report, Sol checked the manifest, matched the retained assets, configurations and all three module inventories with the repository verifier, matched the original live-races harness to the protected source archive, and checked the local log and fixture against their index digests. The completed local reproduction exited zero and its captured result matched the index. An earlier fixture launch exited 126 before producing any result. The protected control index records a zero exit from the original live-races harness against the retained pair. [H08 source custody and matching inputs](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/docs/src/reports/hydra-h16-local-dispatch.md#accepted-inputs)

## What the local result establishes

The fixture kept authority active for the first refresh's initial check. It held the final authority check until the first rotation had durably committed and all seven concurrent requests were waiting on their inactive-credential checks. It then returned `unavailable` for the committed rotation's final check and for six of the seven inactive-credential verifications. The remaining verification returned `inactive`.

| Observation | Bounded hosted rerun | Local controlled reproduction |
| --- | --- | --- |
| Wire | Seven HTTP 503 `temporarily_unavailable`, one HTTP 400 `invalid_grant`, zero token-bearing responses | Same status and OAuth error counts, zero token-bearing responses |
| Durable refresh evidence | One committed mutation denied with a settled receipt, zero durable releases, zero pending attempts | One anchor and one closed grant, one denied committed attempt with a settled receipt, zero releases, zero winner receipts, zero pending or nonterminal attempts |
| Evidence for the response branches | No request-level match from the available telemetry | Fixture-controlled authority replies plus exact issuer orchestration and matching durable counts |

The issuer returns 503 when the post-commit authority check cannot establish that the session is active. The candidate quarantines the affected grant and withholds release. On the inactive-credential path, an unavailable authority result can also produce 503 after exact-grant quarantine. An inactive result permits a definitive 400 under the controlled schedule. The reproduced mix is consistent with one post-commit 503, six inactive-credential 503s and one inactive-credential 400. The local run establishes a sufficient cause for that mix. Other issuer failure paths share the same 503 wire error. [Matching issuer orchestration](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/src/workers/hydra-issuer/token-orchestration.js) · [Settlement design](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/docs/src/reports/hydra-mvp-settlement.md)

The hosted run allowed at most one 503 when no request succeeded. Seven exceeded that limit. The failure and the local reproduction both support safe withholding of tokens under the observed schedule. Hosted availability and full Prototype qualification remain open. [Bounded rerun decision](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7500767060)

## Remaining gaps

- The protected issuer and app event and trace queries for the prior hosted run returned HTTP 200 with zero matching records. They establish no cause for the authority result, no per-request branch attribution, and no coverage guarantee for the next window.
- The fixture forced its authority answers. The actual reason for the hosted 503s, including whether the final authority check returned unavailable and whether the other responses came from reuse, remains unverified. The original local control and exact-module reproduction establish local behavior. A hosted observation with correlation is still needed.
- H13 still needs the required hosted evidence matrix, including both ordered refresh cases with correlated release and settlement receipts and any remaining scoped revocation, authority failure and restart or replacement cases. [H13 acceptance and stop criteria](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/.agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-13-hosted-prototype-cases.md)

## Review before another hosted run

1. The staging owner, H13 reviewer and Sol should review the protected local and historical receipts. Agree whether the expected authority behavior needs a candidate fix, a telemetry-only diagnostic, or an exact-candidate rerun. Keep the recorded #133 winning-rotation decision and the existing 503 allowance explicit. Any change to the acceptance rule needs an owner-recorded decision. [Winning rotation decision](https://github.com/aRustyDev/MaPi/issues/133) · [Hosted hold](https://github.com/aRustyDev/MaPi/issues/164#issuecomment-7500767060)
2. Review a correlation plan that demonstrates usable telemetry before the race. It should join each synthetic request to its issuer branch, the app authority outcome and stage, and the commit, quarantine, settlement and release receipts. Confirm sampling, retention and trace access for the proposed window. Publish redacted outcomes and fingerprints, and keep raw correlation data in protected custody. If capturing this evidence changes deployed modules, bindings, or configuration, pin the resulting candidate and recheck the affected receipts before scoring. [H12 pair evidence](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/docs/src/reports/hydra-staging-handoffs-20261207.md#h12-acceptance-of-the-enabled-pair)
3. Require a candidate-specific runbook and new approved window with one staging operator and an independent reviewer. Verify both Workers, their bindings and routing before and after. Review the live synthetic session, existing client or registration budget, cleanup, and the stop conditions for excessive 503s, any mutation that cannot be reconciled, token leakage or version drift. Record wire and durable counts together before considering H13 or H14 cleared. [Operation boundaries](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/.agents/plans/hydra/AUTH.md) · [H13 stage](https://github.com/aRustyDev/MaPi/blob/e38e9842a046979021e267f037d9d4dce1926145/.agents/plans/hydra/phase/0500-hosted-prototype/prompts/goal-13-hosted-prototype-cases.md)

## Protected fingerprints

| Protected receipt or input | SHA-256 |
| --- | --- |
| Completed local authority reproduction index | `2cb7fabab32c2f22fe9a4c0cfd377b84ccc179736cf9b977b3181c2ac855ebdc` |
| Fixture for the completed local run | `d1e94c9462965ba0dc1f696ec4fc76c36437804c24dee05259e15f7b3b362bc2` |
| Original live-races harness | `7652021a00e22e757fb4eae8e7c097591a6eeb88060a6bee21d2dde0b20f75a1` |
| Retained issuer token orchestration source | `01e976546f3f50e45a507dd7464728434ad896ec10342c49bf24327d9c133946` |
| Original local control index | `c96944d0c827780c165f74d447ed8dbfa7c62277b55a1d128809bfae3cab7f88` |
| Historical hosted observability query index | `56dfd908a59dbd1cae96464e5154679c37ce2a96eb9d7e02fffac3ef241dbca9` |
| Historical hosted wire results | `cdb6086da2e434611f2ce0adf1d0b6903b52104447e874e4efa2dc0b50c090c2` |

Raw fixture material, logs, provider responses and exact identities remain in protected custody. This report review used the existing packets and made no hosted requests to the candidate.
