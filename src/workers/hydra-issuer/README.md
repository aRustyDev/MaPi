# Hydra SQLite issuer Worker

This candidate runs pinned Hydra v26.2.0 in a private Worker, with one SQLite-backed Durable Object per canonical issuer. The isolated Nextgen app and issuer use reciprocal named service bindings. The Hydra gates are disabled in the committed configs.

From the repository root, build the issuer with Go 1.26.9, Garble 0.17.0 and Binaryen 133 available, then verify the local candidate:

```sh
HYDRA_SOURCE=/path/to/hydra just -f src/workers/hydra-issuer/.justfile build
just -f src/workers/hydra-issuer/.justfile verify
just -f src/workers/hydra-issuer/.justfile test-config-workerd
just -f src/workers/hydra-issuer/.justfile test-config-e2e
just -f src/workers/hydra-issuer/.justfile test-provision-e2e
just -f src/workers/hydra-issuer/.justfile pair-size
```

The local integration and size fixtures build Nextgen into temporary storage and use synthetic secrets and data. `HYDRA_SOURCE` may be omitted if the pinned source is available through the build script's normal checkout workflow. `MAPI_HYDRA_ISSUER_WASM` can select a separately built issuer artifact for the pair-size and configuration smoke checks; `MAPI_HYDRA_TEST_WASM` selects one for the client-auth fixture.

The isolated app has a gated operator operation, `POST /_mapi/admin/hydra/clients`, addressed to the registered project's origin and authenticated with `MAPI_OPERATOR_TOKEN`. Its JSON body has exactly `clientId`, `clientName`, and `redirectUris`; the resulting client is limited to confidential `client_secret_basic`, authorization code with S256, refresh, and the `openid offline_access` scopes. The response has only `clientId` and a one-time `clientSecret` and is marked `no-store`. The operator credential currently authorizes all projects, not a project-specific role. Do not log the response or its secret.

Registration uses a caller-selected ID and does not overwrite a duplicate. A lost response or a failed owner recheck can leave a client whose secret cannot be retrieved through this interface; reconcile that ID before choosing a new one, and do not assume a failed response means no write occurred. There is not yet a client deletion or credential-rotation operation. The app rechecks the registered owner and generation before and after the issuer call and withholds the secret on a detected change; those checks do not atomically fence relocation across the two Durable Objects. Keep provisioning disabled for any deployment where project relocation can race this operation until coordinated admission and drain are implemented.

To retain a local packaging fingerprint, set `MAPI_HYDRA_CANDIDATE_MANIFEST` to a new file when running `pair-size`. Compare a subsequent capture with `just -f src/workers/hydra-issuer/.justfile compare-candidate EXPECTED.json ACTUAL.json`. The comparison fails for any changed field or invalid size gate; a replacement requires new evidence. It does not prove which inputs produced a pre-existing issuer Wasm or qualify a hosted deployment. The build tool versions in this manifest are declared build requirements, not observations of that Wasm's build. The Nextgen baseline is synthetic and may change independently between captures. Treat all comparisons as local packaging evidence until build and hosted version provenance are independently established.

The isolated staging pair, its first-deployment bootstrap order, secret requirements, local evidence and public `workers.dev` exposure are described in the [service-pair report](../../../docs/src/reports/hydra-service-pair-local.md). The [settlement report](../../../docs/src/reports/hydra-mvp-settlement.md) explains the atomic mint boundary and the explicit version-drain requirement for an existing namespace. Deploy for hosted qualification only after that work is authorized; promotion and general use require the separate qualification gates.

## H13 local authority attribution

From the repository root with the locked npm dependencies installed, run
`node src/workers/hydra-issuer/h13-pair-probe.mjs /path/to/reviewed-checkout`.
Supply a separate local checkout containing `src/workers/hydra-issuer/worker.js`
and `worker/hydra-session-authority.js` at the SHA-256 values in the probe.
These sources are absent from this revision. Stop if either differs. CI runs
the missing and mismatched input checks. The positive run requires both sources.

The probe runs the pinned issuer verification method and Session entrypoint
in loopback workerd with synthetic registry, owner, transport and settlement
dependencies. It checks 29 cases, including a Session timeout and a lost or
delayed reply after an active Session decision. Only the healthy rotation may
release a credential. Output contains fixed labels, status and counters.
The serving pair and the H13 limit of one 503 still need separate evidence.

Append `--correlate` to check all nine observations across eight concurrent
lanes. The report includes both adapter digests and classifies only what the
observed calls establish. An active Session decision followed by an unavailable
Issuer result leaves the reply unconfirmed. Neither that label nor the hashes
identify a serving version. Check `withinLimit` separately from the process exit.

The local wrapper also samples the transport promise when the Issuer returns.
The injected lanes must show two rejected replies and one still pending.
The count comes from settlement handlers and excludes injected labels.
A pending promise alone cannot identify a deployed deadline or root cause.

### Shared grant receipt experiment

Run `node --test src/workers/hydra-issuer/h13-shared-fence.test.mjs` from
the repository root. The local issuer can opt into `claimRefreshReuse`
and `confirmRefreshClosure` for authenticated inactive refresh tokens.
The first claim closes the exact grant and queues cleanup in one transaction.
The scheduler must confirm a wakeup for pending work. A lost reply permits
one read of the matching closed grant and cleanup epoch. That read cannot
mint, invoke a reuse handler or create a missing receipt. Keep the existing
path for hosts without this integration.

Append `--shared-fence` to the pinned adapter probe above to rotate all
seven first contenders against a lost post-commit reply. It emits actual
authority calls, suppresses duplicate work only after durable closure and
exits 1 if any case exceeds the H13 budget. Keep `--correlate` as the
original independent-transport control. The shared path captures overlap with
a committed refresh in the transaction closing the exact grant, then checks
the durable closure again after scheduling. Only that collision or completed
cleanup can end the first claim as a denial before Session dispatch. A separate
code-mint control still exercises the independent reuse call. Its injected
double failures must remain visible. Neither control establishes serving
parity. The shared test uses a real SQLite
Durable Object and simulated wakeups. Serving deployment, alarm execution
and hosted attribution require their own evidence.

Use `--concurrent-fence` with the same pinned sources to exercise
`claimConcurrentRefreshReuse`. After the authenticated claim and wakeup,
this local option reads the closed binding, same-epoch cleanup and any
committed refresh awaiting a final decision. An exact overlap can terminate
the reuse as a denial before another Session dispatch. The committed caller
still needs its own final decision. An unavailable reply already in flight
stays unavailable. Check the observed call slots separately from the seven
configured fault orderings. Retain the original probes as controls.

### H13 local Wasm collision

From the repository root with locked dependencies installed, point
`MAPI_H13_WASM_REFERENCE` at the private checkout containing the exact
[harness inputs](h13-reference.json). Run both modes serially.

```sh
for mode in reference candidate; do
  MAPI_H13_WASM_CONTROL="$mode" MAPI_H13_WASM_REFERENCE="$REFERENCE" \
    WRANGLER_SEND_METRICS=false node src/workers/hydra-issuer/access-receipt-hydra.test.mjs || exit 1
done
```

The test copies only pinned reference dependencies into fresh local storage.
The candidate adds both closure callbacks to the disposable issuer and
confirms the scheduled alarm by reading it back. The reference should
produce two unavailable replies. The candidate should produce one
unavailable reply and one invalid grant, with no token disclosure, a durable
denial and a usable neighboring grant. A separate invalid S256 verifier
must fail. The Session decisions and alarm handler are controlled fixtures.
Only candidate mode calls the manual drain, including rollback, cold retry and a duplicate.
The reference run establishes the collision and restart controls.

### H13 automatic cleanup

Use Node 26.14.0 and the repository lock with a populated offline npm cache.
Set `MAPI_H13_WASM_REFERENCE` to the private root described above. Keep it
outside the checkout, use an empty credential environment and run from the root.

```sh
npm ci --offline --ignore-scripts --no-audit --no-fund
just -f src/workers/hydra-issuer/.justfile test-h13-automatic
just -f src/workers/hydra-issuer/.justfile test-h13-backlog
```

Both commands require the candidate control and all 17 pinned files. The local
Worker entry exists only in the temporary config. The fixture removes the empty
override from the throwaway class and observes the inherited issuer handler.
There is no RPC to invoke it. The short run checks runtime retries, loss of an
acknowledgment, competing closures, late release and a missed wakeup. The last
case uses a read to activate a cold constructor. The second command creates 130
grants, quarantines one, then interrupts the remaining 128-grant session after
32 completions. It delays just the first continuation by eight seconds to make
shutdown deterministic. The ready probe bypasses the DO. Successful unattended
recovery requires the original persisted deadline and full settlement before
the first DO read. A late completion after activation cannot earn that result.

Inspect the redacted JSON events, including runtime retry numbers, invocation
times, queue age, completion counts and the independent admission traces.
A missing, mismatched or ambiguous witness fails the command. Do not deploy
the test entry point or transfer its private scratch files. See the
[local qualification report](../../../docs/src/reports/hydra-h13-automatic-recovery.md).
