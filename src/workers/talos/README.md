# Talos isolated staging

This synthetic-only staging Worker runs Talos OSS v26.2.0 (commit `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`) as a Go WASI reactor. Two separately authenticated synthetic projects use separate SQLite Durable Objects in a new staging namespace. Issue, direct verify, rotate, revoke, and issued-key list and detail are mounted. List cursors are encrypted and authenticated, bound to the authenticated project and parsed actor/status filter; they are opaque to clients and are not interchangeable with native Talos cursors. The admin-shaped routes require the project bearer token; there is no unauthenticated administration or test fault injection. The Worker has no public routes, workers.dev hostname, or preview URLs. Project tokens provide an additional admission boundary; this is not production authentication or a general management API. Use synthetic data only.

Prerequisites: Node 24+, `npm ci`, Go 1.26.9, and source/module network access. The build clones the pinned source to `.mapi/talos-upstream`; alternatively set `TALOS_SOURCE` to a checkout containing the pinned commit. Run from the repository root:

```sh
just -f src/workers/talos/.justfile build
just -f src/workers/talos/.justfile dry-run
```

For Woven staging, set `CLOUDFLARE_ACCOUNT_ID=4d90c2d31b480584f8f878d2f62848ab`. Generate the three independent random secrets once with `node src/workers/talos/secrets.mjs`. The command creates `.mapi/talos-staging-secrets.json` with mode 0600 and refuses to overwrite it. Protect and back up this file, especially `TALOS_HMAC`; changing it invalidates previously issued keys. Never commit it or pass its contents on the command line. Deploy the Worker and upload the secrets together using the existing staging convention:

```sh
npx wrangler deploy --config src/workers/talos/wrangler.jsonc --env staging --secrets-file .mapi/talos-staging-secrets.json
# In a separate terminal, run the local-only remote service proxy:
npx wrangler dev --config src/workers/talos/wrangler.smoke.jsonc --ip 127.0.0.1 --port 8788
# Then, from the first terminal:
TALOS_URL=http://127.0.0.1:8788 just -f src/workers/talos/.justfile smoke
```

The smoke creates and revokes synthetic keys in both projects and checks invalid authentication, cross-project denial, rotation, and 16 verifications after each acknowledged revoke. It does not print credentials. It writes persistent synthetic records; use only this isolated namespace. It accepts `TALOS_SECRETS_FILE` to select a protected JSON file. A successful dry run validates packaging only, not hosted behavior. The Worker inherits the local PoC limitations: no licensed cache, derived token verification or broad SDK parity. The approximately 62 MiB Wasm artifact is near platform size limits. No final resource-admission fence or hosted failover guarantee is claimed.

`TALOS_LAST_USED=1` enables optional last-used observations from successful direct verification. Each named project object holds at most 128 observations and schedules a 30-second batch. An update requires the same lifecycle generation and a currently active, unexpired row. A batch writes only `last_used_at`. The local parity recipe enables and checks this option with deterministic alarm delivery across restart. Staging leaves the option disabled pending hosted measurements.

The smoke proxy uses a remote service binding and must only run locally; do not deploy it. Wrangler authentication, a workers.dev subdomain, and applicable Cloudflare Access credentials may be required for the remote binding.

## Private issuance RPC

`TalosProject.handleAuthorizedIssue(request, principal)` is a Durable Object binding RPC for an already authenticated and project-authorized caller. The RPC verifies that the supplied project matches the selected named object. The caller must select the project object and supply a stable principal from its authentication context; request fields, headers and the staging project bearer token are not administrator identities. The production ingress adapter is not implemented. The loopback experiment maps distinct synthetic bearer secrets to principals and exercises this RPC.

For requests with an ID, the object retains a versioned normalized request digest, principal and key ID in the same SQLite transaction as issuance. Receipts have no expiry in this prototype, including after the key expires. Matching retries return Talos metadata without the secret; changed requests, different owners, missing legacy receipts and inconsistent records conflict. Existing staging requests remain a separate compatibility surface and cannot replay an RPC-owned receipt. Production recovery guarantees remain open.

`TalosProject.handleAuthorizedRotation(request, principal)` commits the Talos rotation and a project- and principal-scoped predecessor-to-successor receipt in one SQLite transaction. `getAuthorizedRotationReceipt(project, principal, predecessor)` returns only those two key IDs to the same authorized principal; other principals and projects receive no receipt. Rotation retries are terminal and never return a secret. Receipts are retained without expiry in this prototype. These methods have the same private-caller authentication requirement as issuance; no staging or production HTTP endpoint exposes them.

## Private machine verification

Use a service binding to the named `TalosMachine` entrypoint. The caller resolves a globally unique project ID through the trusted registry, then calls `verifyMachine({project, credential})`. An allow carries the selected project, key ID, actor ID, scopes, and opaque per-key generation. Other outcomes carry only `deny` or `unavailable`. The private methods have no HTTP route and perform zero durable writes, even if last-used tracking is enabled for the separate direct verification route.

The operation owner calls `checkMachineGeneration({project, keyId, generation})` at its final dispatch gate, after scope and resource authorization. A fresh read of the project's SQLite row must find the same generation and a currently active, unexpired key. A revoke or rotation invalidates a held predecessor. The generation is a live row version and does not cover point-in-time restore. The binding does not authorize resource access or serialize Talos revocations with another object's writes.

## Private lifecycle audit

Authorized issuance, rotation and revocation binding RPCs append a project-local SQLite audit row in the same transaction as the lifecycle mutation. The row contains the operation, caller-supplied trusted principal, key ID, optional rotation successor, and timestamp. Issue retries with an existing receipt do not add a row. An audit write failure rolls back the mutation. These records contain no key material, scopes, request bodies, or bearer credentials. The compatibility staging HTTP routes do not use the authorized RPCs and are not covered by this audit.

The private authorized revoke RPC has the same caller authentication and project authorization requirements as issuance and rotation. No audit retrieval or export API is provided. Retention, access policy, product ingress, owner authority and hosted qualification remain open; this local record is not evidence that W-006 has passed.
