root := justfile_directory() / "../../.."

# Local synthetic checks; the RPC and bootstrap checks use loopback only.
verify:
    cd "{{root}}" && node --test src/workers/machine-stage/test-local.mjs && node src/workers/machine-stage/test-tenant-rpc.mjs && node src/workers/machine-stage/test-bootstrap.mjs

# Package the private Workers and local caller without deployment.
dry-run:
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-stage/wrangler.tenant.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-stage/wrangler.app.jsonc --dry-run
    cd "{{root}}" && npx wrangler deploy --config src/workers/machine-stage/wrangler.loopback.jsonc --dry-run
