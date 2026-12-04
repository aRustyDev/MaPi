root := justfile_directory() / "../../.."

# Package private supporting Workers; fixture client is local-only.
dry-run:
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-held-support/wrangler.tenant.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-held-support/wrangler.keto.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-held-support/wrangler.fixture-client.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/talos/staging-keys/wrangler.held.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/talos/staging-keys/wrangler.held-loopback.jsonc --dry-run
