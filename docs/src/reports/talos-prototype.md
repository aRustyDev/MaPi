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
