# Hydra SQLite Durable Object PoC

**Local acceptance passed on December 2, 2026.** The experiment runs pinned Ory Hydra OSS v26.2.0, commit `0b84568fffccf151dc5e6c7955fdfb738555bf4b`, in workerd. A SQLite-backed Durable Object owns each issuer's Hydra registry, keys, clients, flows, and tokens. Public OAuth requests pass through the Worker and the pinned Hydra and Fosite handlers. A separate local fixture invokes the private Admin handlers.

## Reproduction and artifact

The passing run used macOS arm64, Node 24.22.3, Go 1.26.9, Wrangler 4.165.0, and MaPi revision `d30e245df8808ab5fa4b42cc21c4bd267ed46fab` with the experiment and other local changes present. With Node 24 or newer, a C compiler, `just`, and repository npm dependencies installed, run the following from the repository root. Set `HYDRA_SOURCE` to a local Git checkout containing the pinned commit, or omit it to clone Hydra into the ignored build directory.

```sh
HYDRA_SOURCE=/path/to/hydra just -f src/experiments/hydra-sqlite-do/.justfile verify
```

The successful run built the reactor, executed the local workerd acceptance suite, restarted workerd using the same DO storage, and compared the checked schema against 223 native Hydra migrations. The SHA-256 fingerprints are listed below.

| Artifact | SHA-256 |
| --- | --- |
| WASI reactor | `289a9e68c567d974426e557037e5342a712b4e24d9928f54468d37ad906718ae` |
| Schema | `3d55335aab3171b19d004c96ffc216c714ec634cd45c965bf11ba3056f8f169a` |
| Worker source | `9057a282550d51bf3536d67c58d33573e0623f8512417d2b0b95f3908ec70230` |
| SQLite bridge source | `112a10b8012b1f2bf873eb7c826da4699aad3981ce61bd563058c487013999d0` |
| WASI host source | `46cf39c04eaf642447d6dbc7a8e334e663a86a15cb36a5d5d7ed85e182734187` |
| Acceptance harness | `854eeb3ba8492eeff72a88df2a175d4139372f2afd9b5ad98220128473dc89b5` |

## Results

- The real S256 authorization flow completed login and consent, returned access and refresh tokens, and produced an ID token whose signature, issuer, audience, nonce, and expiry verified. Replay and an incorrect verifier returned token-free `invalid_grant` responses. SQLite showed the authorization code and PKCE state before and after each exchange.
- Eight concurrent requests used one refresh token. One produced replacement credentials and seven returned token-free `invalid_grant`. Reuse invalidated the winning access and refresh tokens. An independent grant for the same subject and client remained usable, and a separate ordinary refresh rotated successfully.
- The fixture completed 128 distinct grants for one subject and client. Both token types were active before revocation. An injected failure before the refresh delete rolled back the prior access delete and preserved all 128 token pairs. The retry removed all 128 consent, access, and refresh rows with at most four bind parameters per delete. All access tokens became inactive and all refresh tokens were rejected. Repeated revocation returned `204`.
- Three controls survived and refreshed successfully. They covered another client for the subject, another subject for the client, and the same identifiers under a second issuer. After restarting workerd against the same storage, revoked credentials remained invalid and each control remained active and refreshed. The two issuer signing-key sets also survived and remained distinct.
- The native schema's generated-column `IF` expression required an equivalent `CASE` expression for DO SQLite. The SQL bridge encodes returned columns individually so Hydra's 55-column client table stays below the DO 100-column limit. Hydra's nested persister transactions use the DO synchronous transaction callback.

## Observations and limits

One earlier acceptance run reported an inactive access token before bulk revocation. It did not capture enough detail to identify the cause. The subsequent diagnostic run and the final run passed the full suite. Another run completed bulk revocation but could not restart because the host Node 26 installation lost a `simdjson` shared library. Node 24 completed the restart checks.

This is a local PoC with synthetic clients and deterministically derived fixture secrets. It does not qualify production key management, hosted capacity, deployment limits, recovery, or the full Hydra API. The uncompressed reactor in this run was 69,846,992 bytes. The experiment's WASI compatibility patches and timestamp conversion cover the exercised profile and require further validation for additional Hydra paths.

The [archived implementation plan](../../../.agents/plans/.archive/mapi/hydra/phase/00-poc/postgresql-free-issuer.md) records the original scope and exit criteria.
