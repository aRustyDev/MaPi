# Pinned Kratos cookie digest prototype

This local-only prototype decodes the configured session cookie using the Gorilla cookie store pinned by Kratos v26.2.0 (`9d7085948039ffb8960160d4979f71527b5cf4d5`). It pairs each ordered session secret with its SHA-256 digest as the encryption key, retains the default decoder age for nonpersistent cookies, and applies the configured lifespan for persistent cookies. It returns only SHA-256 of the verified nonempty string token. The caller must provide the trusted project's exact name, ordered keys and persistence profile, and must independently compare the digest with current authoritative session state. A valid cookie alone does not establish a live session. Duplicate cookie names fail closed. As conservative prototype limits, empty keys and persistent lifespans outside 1 through 2,147,483,647 whole seconds are rejected; these guards are not a claim about all stock configuration profiles. Fractional lifespans are truncated to whole seconds using integer arithmetic. Direct `New` avoids Gorilla's request-local session cache reusing a different store's result.

With Docker, Go 1.26.9, a pinned Kratos checkout and its checksum-verified stock binary:

```sh
bash src/experiments/kratos-cookie-proof/test.sh /path/to/kratos-source /path/to/stock-kratos
```

The fixture uses a disposable stock-migrated local PostgreSQL database and synthetic secrets. The pinned registry's actual cookie manager creates the oracle cookies; the standalone prototype checks rotation, foreign keys, tampering, duplicate and wrong names, token types, changed-token digests, and short persistent/nonpersistent age behavior. This is not an end-to-end browser-issued cookie test, a Wasm size measurement, or a deployed authority. No route or existing authentication path is changed.
