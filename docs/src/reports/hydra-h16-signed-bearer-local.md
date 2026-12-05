# H16 signed bearer implementation and local qualification

December 5, 2026. H16 implements the approved H15 bearer contract for the PostgreSQL-free Hydra issuer and its Nextgen app. The release owner froze the contract at revision `8dd57e7317211c73dac2f3f23b251b805c1911a8`, SHA-256 `5bd9a41ca328b6535d9b0c35e93aa273c7c226d26a8cdadb70cc6e480f182958`, including the #133 refresh settlement rule and #134 conformance allocation. [Owner sign-off](https://github.com/aRustyDev/MaPi/issues/191#issuecomment-7433728849)

The protected source baseline is `75869140e1302aecf90662e989996a57f7cd13f5` from the 309 verified source paths of the H08 archive at workspace revision `d30e245df8808ab5fa4b42cc21c4bd267ed46fab`. H08 rechecked eight local workerd receipts on retained opaque Prototype manifest `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`. H08 material is preserved in protected custody. H16 source is `2b4435e8bf929c2af7470d1ddf630b90ae7d5391` on the protected review branch `codex/hydra-h16-cd1aa189`.

## Candidate and environment

| Item | Value |
| --- | --- |
| Enabled local qualification manifest SHA-256 | `fa5632980f557fbc3d732ffeae097498810c84f4e4cc5124b7d2d82a74a05941` |
| Issuer Wasm SHA-256 | `6ade217fb88e1cd97adc2573ea869f4a287487eb1baecb0a976e9ead3a296c03` |
| Nextgen Wasm SHA-256 | `95f4507b90c203fa601e569357a8df0718bf4328548c0089f69af803f9ae8c07` |
| Synthetic Nextgen baseline SHA-256 | `41518e0ec605c887b02c2c7e017bf574bb19bbf45e9d85c47ba10a114368fa22` |
| Issuer source tree SHA-256 | `e12096f34559ffff4e409ac8fc63149b27811e58fa38c41c8ed445bc11a7d5ae` |
| Ingress source tree SHA-256 | `b8db46881eecc73d392d682129e6a9b76b9b3aa386acb01596fae13d1e070707` |
| Nextgen overlay and lock SHA-256 | `cab4c57e36e570b3510f471697d394d8da427ec0cb80d51d089dc63ea74c585f`, `17e1f26cd6d5596d28370e8014659b90b79fd93a85a6f3c25cc1970198770a17` |
| Hydra and Nextgen upstream revisions | `0b84568fffccf151dc5e6c7955fdfb738555bf4b`, `b0b74cd4a198428ea9b82910c217259ffc62b65c` |
| Issuer, enabled app and bootstrap config SHA-256 | `e9adbf80b7eb93d0cb8e1e6936dd3ca005e60a61a4acb8b22c449d6e66940a94`, `8b976902bec580171f406fc1a994ece63126d93f740347be4a5426d67f8961ab`, `8a4c5983a8d7dca83be0fc75e0fda612905a438ff474e0855c9a00bf978866d5` |
| Runtime and compiler | Local workerd `1.20261118.1`, compatibility date `2026-11-18`, Wrangler `4.165.0`, Node `24.22.3`, Go `1.26.9`, Garble `0.17.0`, Binaryen `133` |
| Minimum uncompressed headroom below 55 MiB | Issuer 251,417 bytes, app and app bootstrap 3,724,764 bytes each. |

The release recipe rebuilt the issuer from the recorded Hydra archive. Two further clean archives in the same worktree both matched the retained and packaged Wasm byte for byte with Go dependencies offline. An earlier scratch build using a different root selector and Go/Garble caches produced a different hash. The local qualification matrix uses the worktree-built digest above. All hosted operations were excluded.

## Candidate behavior

Operator registration grants one exact issuer-local resource URI, `I/userinfo`. Consent applies that resource to a validated request and prioritizes the registered audience when the RP omits it. The pinned Hydra JWT strategy signs RS256 access tokens with explicit `at+jwt`, issuer claims, the persisted consent grant and a bounded expiry. ID tokens expose issuer, subject, client audience, issue and expiry times, and the supplied nonce. Refresh uses the original Nextgen session and expires at 24 hours from consent at the latest.

GET UserInfo verifies signed claims and Hydra requester state, matches the exact durable released mint receipt, consults live Nextgen authority and rechecks the issuer fence before responding with `sub`. The signed access and opaque refresh forms of RFC 7009 perform confidential Basic validation and close the exact scoped issuer grant. A known nonqualifying public method returns its local method policy, and enabled discovery projects only the checked canonical paths and capabilities.

Key reads are read-only. Successful authorized client provisioning creates the initial key set. An authenticated mint starts routine rotation when the latest published key has reached 90 days. The issuer uses 60 seconds of prepublication, 60 seconds of JWKS cache age and a 360-second predecessor overlap after replacement activation. A replacement signing key does not take effect before its publication window. The age trigger is a local implementation choice within the approved profile, and emergency retirement is governed separately by H19.

## Verification and evidence

The issuer source build used `bash src/workers/hydra-issuer/build.sh`, the offline two-build check used `node scripts/check-hydra-issuer-rebuild.mjs`, and package measurement used `node scripts/hydra-pair-size.mjs` and `node scripts/prepare-hydra-qualification.mjs`. The qualification command uses synthetic local binding overrides and matches exact prebuilt app and issuer module bytes. Review custody retains all full command logs and recovery observations.

The browser runner loaded the four exact app and issuer qualification modules with local HTTPS route and secret overrides. The bootstrap package was measured separately. It used `MAPI_HYDRA_TEST_PREBUILT=1`, `MAPI_HYDRA_TEST_QUALIFICATION=1`, `MAPI_HYDRA_TEST_SIGNING_WINDOWS=1`, `MAPI_HYDRA_TEST_SIGNED_BEARER=1`, and `MAPI_HYDRA_TEST_EXPIRY=1` with `node scripts/test-hydra-browser.mjs`. The revocation cases used the same manifest with `MAPI_HYDRA_PREBUILT_PAIR`, the signed-bearer and signing-window switches and `node scripts/test-hydra-revocation.mjs`. Each controlled case added only the named switch and its fixture. Raw logs, state and complete hashes stay in protected custody.

| Acceptance row | Observation and evidence scope |
| --- | --- |
| Issuance, resource audience, and privacy | The exact prebuilt browser completed Nextgen login, consent and S256. An access token verified as RS256 with `at+jwt` and the exact canonical UserInfo audience. UserInfo returned only the authenticated subject. |
| Real expiry | The exact prebuilt browser held the original credential until real expiry and observed a claim-free 401 while the retained public key still verified the RS256 signature offline. Refresh, scoped revocation and logout then passed. |
| Missing key and missing receipt | The prebuilt revocation runner observed 401 with no claims and no mutation for an unknown `kid`. Removing one synthetic access receipt withheld UserInfo and restoring the exact tuple re-enabled it. |
| Wrong issuer, foreign key, ID token, and Hydra requester/client | The prebuilt negative runner keeps the app and issuer modules exact. It denied the foreign route and foreign `kid`, independently rejected all foreign-project keys for the original signature, and denied a real ID token. It substitutes and restores one requester client in synthetic SQLite to isolate the binding check. |
| Insufficient scope | The focused bearer test supplies an authenticated, released requester with a missing required scope and verifies 403 `insufficient_scope` with an empty body. The public browser flow requires `openid` before mint, so this is a focused release-layer fixture. |
| Inactive and unavailable authority | The exact prebuilt workerd run withheld claims with 503 when real Nextgen routing was disabled. The focused authority fixture exercised inactive handling independently. Actual acknowledged form/SDK logout and scoped revoke deny the live credential. |
| Read-only discovery and public key rollover | The separate-source provisioning runner exercised empty JWKS without creating key state and the canonical discovery document. The exact prebuilt rotation runner performed controlled age adjustment of synthetic stored key creation times to initiate routine rotation. The exact release waited a real 60 seconds before replacement signing, verified active old and new tokens against published keys, observed old keys 360 seconds after the last fixture signatures, and verified subsequent retirement. |
| RFC 7009 and durable state | Exact prebuilt checks covered Basic auth, invalid forms, unknown and foreign credentials, access and refresh revocation, and empty uniform acknowledgment. Repeated revocation was uniform, transaction faults failed closed, two full runtime restarts preserved scoped revocation, and the separate 128-grant run preserved unrelated grants. |
| Uncontested refresh | Exact prebuilt request returned one 200, one mutation, one matching released attempt and zero pending. |
| Concurrent black-box refresh | Eight requests used the unmodified app and issuer bundles with the real authority directly. One returned 200 and seven returned token-free 400. Durable state recorded one mutation, one release and zero pending. A neighboring grant still rotated. |
| Reuse before release | A separate local fixture service held the second real authority reply. Exact app and issuer packages returned two token-free 400 `invalid_grant` responses, one durable mutation, zero release receipts and zero pending. |
| Reuse after release and discarded reply | The ordered run returned a sole 200 with one release. Presented and successor credentials then returned 400 `invalid_grant`. The deliberate discard control recovered the original attempt receipt and replay returned 400 without a second mutation. |
| Lifecycle races | The exact prebuilt authority relay held the real post-commit result for protected revocation and all four combinations of code/refresh and form/SDK logout. Denied replies carried no credentials and neighboring grants remained usable. |
| Focused validation and package limits | 85 Node checks passed, plus the reactor ABI and Go cookie tests. Targeted access receipt, authorization fault, private hook, preflight and schema upgrade tests passed against the exact issuer Wasm. |
| Manual cleanup fixture | The legacy fixture's manual 32-entry drain raced with an automatic startup alarm after restart. The isolated rerun pauses only that test subclass's alarm and passed four explicit cleanup batches, 128 grants, 127 distinct signed token pairs, two restarts and the surviving neighbor in 167.7 seconds. The exact prebuilt restart and 128-grant observations use the actual production alarms. |

The earlier opaque H08, signed scratch runs and wrapped test-only issuer runs retain their separate receipts. The two ordered and eight-request results in this matrix load the exact measured app and issuer bundles. Hosted conformance and workload remain separate stages.

## Retained receipt fingerprints

Durations are rounded filesystem observations from log creation to final output.

| Receipt | Elapsed seconds | SHA-256 |
| --- | --- | --- |
| Focused JS and release boundaries | 0 | `f75595b511ba1ca053d5efb32984995496437ab689c47fd94b326239234b4031` |
| Reactor ABI | 1 | `f14a42076909c8e7c38d0e554b05fd392d62cc4c83db69091ea265610008e98a` |
| Go cookie scope | 4 | `9cb046d6b8c9bf9503dff399d82a19dbf723fe93632e366a4e4061b757f9081d` |
| Two clean issuer rebuilds | 103 | `9648617217c81335639a49d746df7b95d4f50aa86a80183b56e4e254ca7c028f` |
| Exact browser, expiry and lifecycle | 432 | `5c60cb6fd4225a2723f68eededce37bbccaefcb490da311d91c30678e1408220` |
| Exact signed authority outage | 176 | `c819885c99d97542473ae89483f931715f51fd264efa076b9f51bac1d7fb44c3` |
| Exact two runtime restarts | 202 | `5260bbf03937a084e916a277ba2ca25e902e5a8960e0d948d3b3c9de67d0062e` |
| Exact post-commit authority and logout | 218 | `83eb3fa5648e9633c5b2f11cd4ccbb90590ac1fb140793b0b156df2d3bda68b9` |
| Exact 128-grant isolation | 342 | `9868891fe9fdd43424b786739be23d15e0518e2e10743b1c53e8bcb1c0140740` |
| Exact elapsed key rollover | 676 | `8357321f63d0e501723430636381fe554f6b286f169074ed1d89d5595fb37241` |
| Exact eight-request refresh race | 131 | `288d0d924260737189068bb223ba8e8db5ec369fce4d6c1ac3a97efa54b386d1` |
| Exact ordered refresh and discarded reply | 135 | `ee3440dfa4ba6e8c08ce7bed527fc39fc2be3c2545fdbd95823446d8d06e3d6e` |
| Exact issuer, key, type and requester negatives | 163 | `50d9f739616df8219928651d1278e45b08a2196aaa86b3a095d19a0e0644585d` |
| Signed Wasm with manual-cleanup subclass | 168 | `a9fa862947796a5b468fba1fe33e636e217601bf6b4cad7360c41856704da6d6` |
| Signed Wasm with issuer wrapper | 202 | `bb7d9a7bfa624f4a40c29a37f1c491f844875f2ff8db8a816b74bf7e52b86ac0` |

The exact ordered and black-box runs used the protected runner variant that adds the signed refresh helper and fingerprints that runner's own file. The exact bearer negative runner also adds the signed negative helper. The committed harness exposes these cases using `MAPI_HYDRA_EXACT_REFRESH_REUSE=1` and `MAPI_HYDRA_EXACT_BEARER_NEGATIVES=1`. Only the ordered run uses `MAPI_HYDRA_POSTCOMMIT_PROXY=1`. The additional helpers run in the local fixtures.

Sol reviewed the protected handoff at `a94dd81dfbbddb70d0ec151de8e133eaf856ac02`. Its test and report changes preserve the runtime source at `2b4435e8bf929c2af7470d1ddf630b90ae7d5391`. The reviewed handoff report hashes to `b6a766d06be0a305cc408c3a4dd034279c08b404c9778dc75bf5c137ff079b5c`. Sol matched all 15 protected receipt fingerprints to index `58ade01a0d73c6f2556889b6ca126c792d5345e17596bdcbe98f0c87161bcf7e` and verified the selected manifest in each of the nine exact runtime logs. [Independent artifact and gate review](hydra-h16-local-dispatch.md#local-signed-pair-verification)

- Normal browser runner SHA-256 `7090ad13d4f7fe399981b2b4cc2465308a0fd90ae225bef66bed72f5da5253bf`
- Runtime regression runner before the additional case wiring SHA-256 `894f4cc1be35616bd53509378821e5b5050d2712451deae4fda19cb3d28a8ec7`
- Exact refresh runner variation SHA-256 `ac45862a8c3509d7f583aa0c6ae95d491733eccd151b9a54d6e0acc2d192cd24`
- Exact bearer-negative runner variation SHA-256 `577b95c020fb3a065a1cb66f4843be8aa4569d2f3fae68a16d59a6170cfe6fda`
- Signed refresh helper SHA-256 `4c9e72e8d41d320803acd21c3ac7ee8ff6db0f9d1adbd9b70f7aea899861cd49`
- Signed bearer-negative helper SHA-256 `d2e6b419eb5f78030693900e303c43f8e255f2aa38df06c2c2623bcd6a1defe7`
- Manual cleanup test-only subclass SHA-256 `def3a5e903b86c9ba134b9a48a77f06de3290bb640620b109a6194e301b14693`
- Instrumented issuer wrapper SHA-256 `4578f99d063e7e3f3ff593d9965e358bb571f0813439a88f769f3540fee3cdca`
