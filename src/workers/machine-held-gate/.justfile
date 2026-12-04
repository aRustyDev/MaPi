root := justfile_directory() / "../../.."

# Ephemeral loopback workerd; no hosted services or persisted data.
verify:
    cd "{{root}}" && node --test src/workers/machine-held-gate/loopback.test.mjs && node src/workers/machine-held-gate/test.mjs

# Package only; does not deploy.
dry-run:
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-held-gate/wrangler.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-held-gate/wrangler.loopback.jsonc --dry-run
