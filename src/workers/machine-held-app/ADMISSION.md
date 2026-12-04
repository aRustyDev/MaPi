# Held machine admission check

Use this fixture on the reviewed private synthetic profile after [#195](https://github.com/aRustyDev/MaPi/issues/195) and [#205](https://github.com/aRustyDev/MaPi/issues/205). Prepare the scoped app and support services with the [app runbook](README.md) and [support runbook](../machine-held-support/README.md). Check the live versions, private bindings, two synthetic scopes and Oathkeeper-disabled configuration against the staging ledger. Run this fixture alone against its two disposable projects so unrelated requests cannot change the observed counters.

Start the four authenticated private service-binding relays on `127.0.0.1` from the repository root. The app uses port 8788, the hold relay 8794, Talos fixture control 8795, and Keto fixture control 8796. The runner reads their tokens directly from the mode-0600 relay env files under `.mapi/machine-held-private/` and reports aggregate counts only.

```sh
node src/workers/machine-held-app/run-admission.mjs --private-held-staging
```

The run checks two allows and twelve ordinary denials. In each project it holds a request before the live Talos credential generation check, waits for a real revoke acknowledgment, observes the first fresh 401, releases the held request and observes its 401, then checks three more fresh denials. It compares the owner and registry SQLite connection counters and schema digests with consistent boot IDs, owner audit counts, and actual handler starts. Setup, hold coordination, key retirement and grant cleanup are deliberate fixture operations outside the measured request effects. If the runner reports incomplete cleanup, reconcile the private fixture state before reusing the two projects.

This covers the held machine lane of #198. It observes the MaPi owner and registry stores. Authority-store changes and outages, and Admin, OAuth, and signed-webhook credentials require separate evidence in the complete gate.

Each run creates an exclusive mode-0600 `admission-recovery-<uuid>.jsonl` in `.mapi/machine-held-private/` and retains it, including after failure. Entries contain fixture indexes, issue kinds and request IDs, returned key IDs, and grant/revocation progress; they contain no key secrets or relay tokens. Records are flushed before each issue or grant is dispatched. Keep the journal protected: identifiers are sensitive. A partial final line after an interruption must be treated as unresolved, not success.

Before reusing the fixtures after any interruption or incomplete cleanup, inspect the journal privately in sequence. For every `issue-request` without a corresponding `issued`, replay **the exact same** `{fixture, kind, requestId}` via the authenticated Talos loopback `/issue` endpoint; its redacted replay recovers the key ID without returning the key secret. Then revoke each recovered or recorded key via `/revoke` with `{fixture, keyId}`; 204 or terminal 409 confirms retirement. Clear each `grant-pending` or `grant-set` without a later `grant-cleared` via the authenticated Keto loopback `/fixture/grant` with `{index: fixture, grant: false}`. Reconcile any ambiguous relay failure against the authoritative fixture state before proceeding. Use a protected local program or interactive client, never put IDs or tokens in shell arguments or logs. Only start relays after the authorization and scope checks above; retain the journal until reconciliation is complete.

For bounded injected Talos and Keto RPC failures, use the separately reviewed [outage fixture](../machine-held-outage/README.md) and `--private-held-outage`. This is an additional private binding profile and a fault injection, not evidence of an actual platform outage.
