# Talos prototype qualification

On December 3, 2026, the combined Workers-first candidate built Talos OSS v26.2.0 from `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`. The native and Worker tests ran on macOS arm64 with Go 1.26.9, Node 26 and Wrangler 4.165.0. The tested MaPi runtime is the reviewed tree at `a177057616325dcc80f3bd60c4bb6c5b1db1cc1e`. The 64,776,824-byte Wasm digest was `ba218569c9c94df29c46f45d2a2727d6cd41f16990569d842339228a7b7584b7`. The deployment dry run reported **63,297.58 KiB** uncompressed. The harness also checked verification denial after a lost revoke response using this artifact. [Source and CI](https://github.com/aRustyDev/MaPi/pull/287)

```sh
npm ci
just -f src/experiments/talos-poc/.justfile verify
just -f src/workers/talos/.justfile dry-run
```

The recipe builds an unmodified native oracle and an independent Wasm overlay, starts both on loopback, and runs the pinned Go SDK against each. The Worker uses one SQLite Durable Object per synthetic project. Its two projects share the same test HMAC material and exercise independent request and key state.

| Case | Result |
| --- | --- |
| W-001 · Pinned upstream contract | The generated SDK passed issue, verify, rotate, revoke, list, and detail. The route matrix recorded the native doubled-slash redirect and the Worker’s 404 with no mutation. Direct verification denied immediately after rotation and acknowledged revoke, including 16 new checks after revoke. |
| W-002 · Ambiguous replies | A loopback proxy received a committed issue, rotation, or revoke response and closed the client connection before forwarding it. An identical authorized issue replay returned the existing key and Location without a secret. Changed input and different same-project owners received conflicts. Concurrent rotation left one successor, and the owner could read only a redacted receipt after losing the response. Duplicate revoke conflicted, retained detail showed the terminal state, and future verify denied. Both receipt types survived a workerd restart. |
| W-003 · Inventory | Native and Worker checks covered own detail, actor and revoked-status filters, ordered pages, and omission of secrets. The Worker also covered foreign detail, an empty project, foreign cursors, changed filters and tampering. |
| W-004 · Expiry and delayed maintenance | Verification denied at expiry while the stored status remained active. An injected scheduling failure recovered on a later verify. After restart, a held maintenance batch updated the active control. The revoked control kept its metadata, a missing key stayed absent, and the other project was unaffected. |

The private receipt fixtures authenticate distinct synthetic admin credentials and bind each operation to a named project object. MaPi’s live admin session, resource authorization, and dispatch fence remain integration work. The maintenance fixture invokes the alarm handler deterministically. Hosted automatic alarm delivery, sustained load, and the separate adoption disposition remain open. [Talos adoption](https://github.com/aRustyDev/MaPi/issues/141) · [Hosted admission](https://github.com/aRustyDev/MaPi/issues/198) · [Hosted load](https://github.com/aRustyDev/MaPi/issues/199)

## Local scoped-inventory follow-up

On December 4, 2026, the local native and Worker matrix ran at MaPi revision
`55648405a56296e87821af52cf8fea69a8d20368` with the pinned Talos OSS source
`7fd7c2131500c3ce09006672e2aef66f9a96d9c3`. The test used cached native and
SDK executables and an existing Binaryen 133-optimized Wasm; it did not rebuild
them. The optimized 56,629,608-byte Wasm SHA-256 was
`04d38996fa3cf0285ae3515bca40a5e05dff3e06976518a693e58acfe919de61`;
the native executable, SDK executable and schema SHA-256 values were
`3a608801b58e8cfb7182296cf1d2596922e82e2ee2917ac7b3b75cf2c7d6ad5f`,
`6b8831613b92d365c12b0948100341bd5755e558b21d2ee0fd7aa93d7848d0dc`, and
`cf8b67cc908d8347429e40babc193a2ccc0531c51c9e466e83fc58bf2b0b0034`,
respectively. The Talos overlay, build script and SDK source matched the cached
build checkout. The local environment was macOS arm64, Node 26.14.0, Wrangler
4.165.0 and workerd 1.20261118.1. The runner used synthetic projects and removed
its temporary databases and servers.

Both generated SDK checks passed. The native and Worker inventory tests each
traversed four records in descending key-ID order with creation times arranged
in the opposite order. The Worker also created an active foreign key for the
same actor and filter: its own project returned the foreign marker while the
two local pages returned exactly the four local IDs and no foreign marker or
secret. Foreign and unknown detail returned the same response; revoked list
and detail omitted the secret. Both project-store snapshots remained unchanged
across the scoped pagination and rejected-cursor reads. These checks establish
local fixture behavior, not hosted authorization or concurrent snapshot
pagination guarantees.

The full repeat also passed expiry, immediate denial, restart and delayed
maintenance checks. The first run had already passed both SDK checks and the
new inventory assertions but failed the existing local in-memory last-used
schedule-counter assertion; its cause is not established. The immediately
repeated full run passed. The intermittent fixture result remains tracked
separately in [#548](https://github.com/aRustyDev/MaPi/issues/548).
