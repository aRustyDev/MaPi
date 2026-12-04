# Hydra H17 offline relying parties

Two independent RP implementations should complete the same confidential S256 authorization-code journey against two synthetic issuers. The test uses identical public client and subject IDs, separate ephemeral keys and confidential client secrets, and distinct userinfo data and resource audiences. Both implementations must reject the other issuer's ID token and receive a denial when submitting its access token to userinfo. This exercises fixture and RP behavior with no MaPi, Wrangler or provider dependency.

## Reproduce

Use Node 24 or later, Go 1.26.9 or later, and Just. The JavaScript RP uses Node's standard library. The Go RP uses the dependencies pinned in [go.mod](go.mod) and [go.sum](go.sum). Seed an isolated module cache once using the usual Go module proxy and checksum verification. Then invoke the offline recipe from the repository root with an existing, writable absolute output path.

```sh
cd src/experiments/hydra-rp-offline
GOWORK=off go mod download
cd ../../..
just -f src/experiments/hydra-rp-offline/.justfile test /absolute/path/to/build
```

Use separate `GOMODCACHE` and `GOCACHE` directories when reproducing in an isolated worktree. The recipe disables the Go module proxy during the test. The Node process starts two servers bound to ephemeral IPv4 loopback ports; the Go RP refuses other origins and receives only synthetic inputs over stdin. Pass results identify the RP and each fixture project. Keys, authorization codes and tokens remain in process memory.

The fixture checks discovery, a manual callback, state and nonce, S256 exchange with Basic client authentication, signed tokens, and GET userinfo. Its route names, scope, claims and errors are synthetic test inputs. The production browser and consent journey, approved signed profile and hosted evidence joins are tracked in the [H17 handoff](../../../docs/src/reports/hydra-h17-offline-rps.md).
