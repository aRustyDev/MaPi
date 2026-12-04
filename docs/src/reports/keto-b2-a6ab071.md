# Keto B2 delete receipt qualification

Starting revision `a6ab0711f485c6d32c0460705c1cac71b22da028`, branch `codex/keto-b2-delete-receipts`, isolated worktree `mapi-keto-b2-delete-receipts`. Stage B1 supplied the shared receipt schema and local fixture. Select disposable local workerd with `scripts/admin-grant-receipts-test.wrangler.jsonc` and add the direct evaluator in `scripts/admin-grant-receipts-evaluator-test.wrangler.jsonc` for the split run. The B2 cases use two separate synthetic owners, each with its own session, and known grant targets.

Pending at setup are the DELETE wrapper and local seed, revoke, restart and replay observations. Preserve the B1 results in the same harness.
