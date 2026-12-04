# Local machine permission binding fixture

This local-only fixture composes the machine ingress `decide` RPC contract with the pinned Keto SQLite Durable Object evaluator. The service maps `project.read` to a synthetic `Project.read` OPL permission and selects a graph using the trusted tenant and project pair. It assumes the calling ingress has verified identity and resolved the target; it cannot authenticate callers itself. It is not a product policy, hosted deployment, Admin integration, or a write-owner authority.

Build the experiment reactor with `just -f src/experiments/keto-sqlite-do/.justfile reactor`, then run:

```sh
node --test src/experiments/keto-sqlite-do/machine-fixture/adapter.test.js
node src/experiments/keto-sqlite-do/machine-fixture/test-local.mjs
```

The second test starts a disposable local Worker and exercises denial, grant, allow, cross-principal and cross-scope denial, and the first check following acknowledged revoke with the actual OPL evaluator. Its HTTP fixture supplies synthetic identities; the private RPC entrypoint has no HTTP API. Product authentication, hosted service binding, policy approval, and the target owner's commit check require separate integration and qualification.
