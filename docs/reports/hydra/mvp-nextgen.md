# Hydra MVP Nextgen authority: interim local evidence

**Status: partial, December 3, 2026.** This report covers the Nextgen session-verifier seam. It does not qualify the composed Hydra issuer or close the Nextgen integration workstream. No hosted deployment or test was performed.

## Candidate and environment

The checks used a working tree based on MaPi commit `d30e245df8808ab5fa4b42cc21c4bd267ed46fab` with uncommitted authority, registry, app, adapter, and test changes. Nextgen was built from pinned commit `b0b74cd4a198428ea9b82910c217259ffc62b65c` plus the local overlay. The machine was Darwin arm64, with Go 1.26.9, Node 26.14.0, Wrangler 4.165.0 and local workerd 1.20261118.1. The test configuration runs a local fixture Worker with synthetic HTTPS project origins, an ephemeral SQLite persistence directory, and an ephemeral operator credential and master key. The fixture proxies requests to the real application and exposes test-only access to session results and the verifier; it is not a production entrypoint.

The built Nextgen Wasm used in the authority test was 52,829,343 bytes, SHA-256 `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284`; the generated SQLite baseline SHA-256 was `a149f71ce1663fc485fbaeb93c16bb76a94998b08750d70d3c11c9fb718212c8`. The Wasm hash identifies this test input and is not a measurement of the Hydra release bundle. The pre-existing ignored Wasm was restored after the test; rerunning the test requires rebuilding the candidate and regenerating its baseline.

The key test inputs at the time of the successful run were:

| File | SHA-256 |
| --- | --- |
| `worker/app.js` | `3a0a404a556a7a5f35f2df0000b1ac669d7fbedd449abb6dd28ea630b08a54de` |
| `worker/registry.js` | `48b2ce0d7919dc7e1a08d68664e5b6e2c0e073a3ed262adedb2bfcd0cced6c37` |
| `worker/hydra-session-authority.js` | `6b70ff5687ad6c6ea7d25fc9b92e78561c8b0040a97d0940c5cd12550d356b84` |
| `upstream/overlay/apps/api/cmd/mapi-wasm/hydra_session_wasip1.go` | `a81d7197afa7d56a24f7a493191654545e605bd1c3e6ac15b63d82f59ca74764` |
| `scripts/test-hydra-authority.mjs` | `622a38a7d123a1a87011eb01bf3266d10f4b4a56a87af5eea5f3e62bd559e1e7` |
| `scripts/hydra-authority-test-worker.mjs` | `645cf214abf6b873339c711f1f71e26566faa2a8877fc86c9fed18d128ef1191` |
| `scripts/hydra-authority-test.wrangler.jsonc` | `9e8e1243c0fe10693e978ae0c99b5845a98665bb9aa1903c74f3bcaad0212bbc` |
| `worker/hydra-ingress.js` | `996252d474e783165d2981284d8708a238802803ab199497e0b0875db447885b` |
| `worker/hydra-revocation.js` | `4318eadc31dc3d7264c994763f537a9206234fda697712e41aba7bf471f2d2e4` |

## Checks and results

`GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache bash scripts/build.sh` built the pinned Nextgen Wasm with the overlay. `GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache node scripts/baseline.mjs` generated the migrated baseline and checked its schema, contents, and foreign keys. Network access was needed to complete the build environment.

`node scripts/test-hydra-authority.mjs` passed in local workerd. It provisioned two real project owners and used the application's password login to create two sessions for the same user in the first project and one session in the second. The test obtained the identity from each owner's real session lookup, then exercised the verifier against the actual registry and Nextgen SQLite owner. It checked:

- active status for all three live sessions;
- inactive status for a stale route generation, a foreign issuer, a foreign user, and a missing session;
- unavailable status for injected registry and owner lookup failures;
- a 503 and an unchanged live session when managed form logout has no Hydra close binding; and
- inactive status for a deleted Nextgen session while the other same-user session and the other project's session remain active. The deletion in this case called the owner directly through the test fixture, so it does not prove ordered Hydra fence close and logout.

`node scripts/test-relocation.mjs` passed its existing workerd fencing, bounded snapshot, import rollback, cutover and eviction checks. `node scripts/test-flow-proxy.mjs` passed the existing flow-proxy tests. `git diff --check` and JavaScript syntax checks passed for the changed authority and test scripts.

## Multi-Worker private-binding check

A follow-up local workerd run used Miniflare 5.20261118.0-beta with four explicitly configured Workers in `scripts/test-hydra-multi-worker.mjs`. The Nextgen fixture exports the real `HydraSessionAuthority` named entrypoint. A test-only wrapper around the real Hydra issuer Worker calls it through a private `HYDRA_SESSION_AUTHORITY` binding, and separately calls the real `HydraIssuer` named entrypoint through its private binding. Two fault fixture Workers use that same real authority class with a missing registry and with a deliberately slow registry Durable Object. The fault fixtures are not production Workers.

`GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache node scripts/test-hydra-multi-worker.mjs` passed after building a temporary Nextgen Wasm and baseline from the pinned checkout. Across the actual service RPC it checked live sessions in two projects, stale generation, foreign issuer and missing session, a missing registry returning `unavailable`, and a slow registry returning `unavailable` at 2010 ms. It also exercised the real issuer's discovery and repeated private close, verified that closing its fence alone does not delete the Nextgen session, and then checked direct fixture session deletion leaves the other sessions active. The first independently prepared temporary run passed the same checks with a 2017 ms timeout.

For that independently prepared run, the Nextgen Wasm SHA-256 was `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284`, its generated baseline was `f8b9d88ae78ebd34f0a164bb4ec7981937570251cf022ff0c710da256478425a`, and the Hydra issuer Wasm was `dd4b8c7a19f6e62618583a3b7028bae9cee8a9bc7f16b755ad4da1069e23aa7c`. The issuer Worker, fence, and cleanup sources had SHA-256 values `6052b5f517bb832eca2f8fe7d7ea6f498fc0e20971c64ec883cd19fdea5149c7`, `2a67d021f8599a50c31e5343b2383901b42619fb5810dd6d316bdc754980e2e7`, and `36a9d3f13470ddd4f6617847bc7ca9c7e69d6c61eca06900c51efad417ff6a6f`, respectively. The baseline includes generated values and its hash may differ in a fresh run.

The test requires the pinned Nextgen checkout at `.mapi/nextgen`, the project's Node dependencies and Go 1.26.9, and a built Hydra issuer Wasm. By default it reads `.mapi/hydra-issuer/issuer.wasm`; set `MAPI_HYDRA_ISSUER_WASM` to an independently built artifact to avoid replacing an existing one. The alternate issuer-artifact override was added after the successful runs and has not yet completed validation. The command creates and removes its own temporary Nextgen checkout, Wasm, baseline, esbuild output and workerd state on normal completion. It does not overwrite `worker/generated/nextgen.wasm`. During that run the verifier call was made by the test-only wrapper. Private issuer authorization and token methods were subsequently wired to the verifier, but have not yet been exercised with the real Nextgen service; public mint routes remain disabled.

## Private-issuer journey: bounded attempts

`scripts/test-hydra-nextgen-e2e.mjs` and `scripts/hydra-nextgen-e2e-issuer-fixture.mjs` are a test fixture for a real Nextgen login followed by private Hydra authorization, S256 code exchange and managed form logout. The test subclass inherits `Issuer.authorization`, `Issuer.token` and `Issuer.verifyAuthority` unchanged, with `HYDRA_SESSION_AUTHORITY` bound to the real named Nextgen entrypoint. The synthetic client seed follows the existing hook-test fixture. The intended post-logout checks reject stale authorization and refresh without a token. The test passed syntax checks before the run.

On December 3, 2026, `GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache node scripts/test-hydra-nextgen-e2e.mjs` was run with the settled local issuer Wasm SHA-256 `dd4b8c7a19f6e62618583a3b7028bae9cee8a9bc7f16b755ad4da1069e23aa7c`. The temporary Nextgen build and verified baseline completed, both Worker bundles loaded, and a real Nextgen project and session were provisioned. Synthetic-client seeding, which invokes issuer discovery, did not complete within its 60,000 ms RPC deadline; the script exited with `issuer seed timed out after 60000ms` and stopped workerd. The cause within seed was not isolated. No assertion for the issuer's authority call, authorization, token exchange or managed logout was reached. The run did not overwrite the pre-existing `worker/generated/nextgen.wasm`.

A retry passed with a 240,000 ms seed deadline, 60,000 ms deadlines for the other Worker/RPC operations and a 480,000 ms overall budget, using the same command. It created a real Nextgen browser-form session, seeded the hook fixture's synthetic public client, performed private Hydra login and consent, obtained an S256 authorization code, and exchanged it for access and refresh tokens. The inherited `Issuer.authorization` and `Issuer.token` methods used the real named `HYDRA_SESSION_AUTHORITY` binding. Managed form logout returned 303; a subsequent private authorization using that session returned 400 without a redirect, and refresh did not return tokens. The test did not independently inspect the logout fence or prove cleanup ordering. The run exited successfully and stopped workerd.

The settled issuer Wasm used for the run was SHA-256 `dd4b8c7a19f6e62618583a3b7028bae9cee8a9bc7f16b755ad4da1069e23aa7c`. The fixture removed its temporary bundle and did not capture its combined snapshot hash or the hash of the temporary Nextgen Wasm from this run; the earlier Nextgen Wasm hash above identifies a separate build, not a measured input from this attempt. The successful snapshot predates the subsequent service-boundary and cookie-name changes. It must be rerun on the final composed candidate before treating this as evidence for those changes. The test requires the pinned Nextgen checkout, Go 1.26.9, Node dependencies and a current issuer Wasm. A separately built issuer artifact can be selected using `MAPI_HYDRA_ISSUER_WASM`; that alternative artifact override has not completed validation. The test calls private fixture methods and does not establish the public browser ingress path, release races, or hosted readiness.

## Public-ingress journey: local workerd result

On December 3, 2026, `GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache node scripts/test-hydra-public-e2e.mjs` passed with both the application and issuer candidate gates enabled only in the fixture. The seed-only test Worker provisioned a synthetic public client; the actual public application routes then called the named Hydra issuer service and the real Nextgen session authority. A synthetic cookie jar retained the issuer-scoped login and consent CSRF cookies and the Nextgen session cookie. The test checked incorrect login and consent CSRF denial, real Nextgen password-form login, S256 authorization code exchange, public Admin denial, managed form logout and session-cookie clearing, and post-logout refresh returning token-free `invalid_grant`. It exited successfully and stopped workerd. The existing `worker/generated/nextgen.wasm` remained unchanged, SHA-256 `670f23d76ada79b52f009891ebe2d404b4846e276d7fa3476272a446ba548174`, matching its pre-test backup.

The first run stopped after the authorization redirect at the test's login-cookie name assertion; it did not establish whether the cookie was absent. Review of pinned Hydra `consent/strategy_default.go` and `client/client.go` showed that the configured CSRF cookie base is followed by `_` and a decimal client-specific Murmur3 suffix. The fixture assertion was corrected to require the issuer-hashed base and numeric suffix; the succeeding run printed cookie names only and passed. No cookie values are retained here.

| Captured input | First run SHA-256 | Successful run SHA-256 |
| --- | --- | --- |
| Nextgen Wasm | `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284` | `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284` |
| Generated Nextgen baseline | `67488bea91b59db81ab771c7edd4e107efe1e2fc1763288deb0c98ada26e8ac2` | `f049bd172c53fc47a63c5393eaad9f9f7f425a6b10d1e6482fb306e82205eaf6` |
| Issuer Wasm | `1ff1b13f50f1783460d082790e967cabbddb923da186e78835cf2f4bcc2e631f` | `1ff1b13f50f1783460d082790e967cabbddb923da186e78835cf2f4bcc2e631f` |
| Bundled Nextgen fixture Worker | `8a44c25037b19bd56eb03f9a88b3e61c6c8a51d4db67853bf37dc7639e6389c9` | `344e296b692a55bd9aa7dd9f7ad50fc54aaf65f0d87809a7e8bffb857227ff1d` |
| Bundled issuer fixture Worker | `991f5a42a48a9b2b02ff80d14427099c719e4f191e4172cc3bf6e21f4b08f489` | `991f5a42a48a9b2b02ff80d14427099c719e4f191e4172cc3bf6e21f4b08f489` |
| Public test script | `71e7f1a359bbe801259247de2271c82caafeb4c3aede63bed16b23d8e8ba96e9` | `0bd5bed05d72ca5ce8fe72e21c30d8bd694a45df9ff024f08d1e0e272a509789` |
| Seed-only issuer fixture | `8c85df86d544cac9f60fbcc4ee955a86969bc10fa1050da09f149f80af1084d8` | `8c85df86d544cac9f60fbcc4ee955a86969bc10fa1050da09f149f80af1084d8` |

This is a local fixture with a synthetic client and browser-like cookie handling; login used the existing password form, not the official browser SDK. It does not test refresh rotation under concurrency, logout/release barriers, uncertain outcomes, restart behavior, durable cleanup, or more than 100 grants. The 129-grant qualification and final build-size budget remain separate milestones; this success does not qualify hosted deployment.

### Recovery-enabled Worker rerun

After recovery wiring was added to the issuer Worker, the same public-ingress command passed again in local workerd on December 3, 2026. It repeated the issuer-scoped login and consent cookie checks, incorrect-CSRF rejection, real Nextgen password login, S256 code exchange, private Admin denial, managed logout, Nextgen cookie clearing and token-free `invalid_grant` refresh. The runtime stopped after the run. This pass exercises the current Worker with recovery wiring present; the journey did not trigger or prove an interrupted-attempt recovery case.

| Captured input | SHA-256 |
| --- | --- |
| Issuer Wasm | `1ff1b13f50f1783460d082790e967cabbddb923da186e78835cf2f4bcc2e631f` |
| Nextgen Wasm | `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284` |
| Generated Nextgen baseline | `9e3517ecaae0baa527a2bd9efc0ab06f8146f3cd8cbec0f602aed086d918ad42` |
| Bundled Nextgen fixture Worker | `ef0ffe8d2c65e5414dfd12d55494830e39bc7aea0936b16c8598a8da931ab526` |
| Bundled issuer fixture Worker | `2c566719e3e3b858088e721843cf7bce0048187f8682f94bc8a0bc865dc450fb` |
| Application entry source | `3a0a404a556a7a5f35f2df0000b1ac669d7fbedd449abb6dd28ea630b08a54de` |
| Issuer Worker source | `ea13f67b8b103f347a38c95528716d5aa458d35f894cb1f8a391cfe7ab6aa10f` |
| Issuer service boundary source | `f505c10ae2c31a8fb5f591f8a744baa051ea4f139e93e5e531ac47387561af31` |
| Issuer fence source | `2a67d021f8599a50c31e5343b2383901b42619fb5810dd6d316bdc754980e2e7` |
| Public test script | `0bd5bed05d72ca5ce8fe72e21c30d8bd694a45df9ff024f08d1e0e272a509789` |
| Seed-only issuer fixture | `8c85df86d544cac9f60fbcc4ee955a86969bc10fa1050da09f149f80af1084d8` |

### Authorization-receipt Worker rerun

After authorization receipt wiring was added, `GOCACHE=/private/tmp/zitadel-nextgen-poc/go-cache node scripts/test-hydra-public-e2e.mjs` passed in local workerd on December 3, 2026. It repeated the real Nextgen password login, issuer-scoped login and consent cookies, incorrect-CSRF rejection, S256 exchange, private Admin denial, managed logout, session-cookie clearing and token-free `invalid_grant` refresh. The runtime exited after the test. This journey verifies the public success path with receipt wiring present; it does not inspect the receipt or exercise recovery after a lost authorization response.

| Captured input | SHA-256 |
| --- | --- |
| Issuer Wasm | `1ff1b13f50f1783460d082790e967cabbddb923da186e78835cf2f4bcc2e631f` |
| Nextgen Wasm | `4813372012a710b32b57222ad70573304be4adfd44ecc5e89053fe1cd8793284` |
| Generated Nextgen baseline | `289bdc3cc012e671e193aff542d0a6707e41c552b4bcfca403e038d5dc0778d3` |
| Bundled Nextgen fixture Worker | `54dba4cec63ff6aa538ac06d4f8da0e4dab084a6b7f0be33ff250751fc23918c` |
| Bundled issuer fixture Worker | `2ab8a169f618b7926153ed546f8ea98d816c34a0b4d5253dce84a92c2d60b9d2` |
| Application entry source | `3a0a404a556a7a5f35f2df0000b1ac669d7fbedd449abb6dd28ea630b08a54de` |
| Issuer Worker source | `5b14a88b9ea3a8df28543b14e2c39c441dfebc11d08118b636b11952576c4e13` |
| Issuer service boundary source | `f505c10ae2c31a8fb5f591f8a744baa051ea4f139e93e5e531ac47387561af31` |
| Issuer fence source | `549b8e441446e7d33ef39a54742c1e8befaa6c54418976148632fb3792ac77aa` |
| Authorization orchestration source | `3dca710e6d8dec8ceb2ab91a8116b0dbd9cf955ca5318000d1422f9a20580fba` |
| Public test script | `0bd5bed05d72ca5ce8fe72e21c30d8bd694a45df9ff024f08d1e0e272a509789` |
| Seed-only issuer fixture | `8c85df86d544cac9f60fbcc4ee955a86969bc10fa1050da09f149f80af1084d8` |

## Remaining qualification

The original single-Worker verifier harness invokes the shared verifier function directly. The subsequent multi-Worker test exercises the named binding and timeout, but its failure cases are injected and do not demonstrate an actual Nextgen outage. It does not test session expiry, owner freeze during verification, registered route movement during the call, or restart after a route change. Login used the basic application form rather than the complete browser SDK/consent journey.

The private-issuer journey exercised S256 exchange and post-logout denial, but not refresh rotation, managed bearer access, durable logout-fence inspection or asynchronous grant cleanup. It provides no evidence for the requested barriers, lost responses, concurrent logout or refresh, more than 100 grants, or the fixture-free Hydra bundle size. Those remain required on the final composed candidate before hosted qualification. The Hydra feature remains disabled by default through `MAPI_HYDRA_ENABLED`.
