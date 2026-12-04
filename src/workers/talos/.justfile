root := justfile_directory() / "../../.."
worker := justfile_directory()

build:
    cd "{{root}}" && node src/experiments/talos-poc/build.mjs

dry-run:
    cd "{{root}}" && npx wrangler deploy --config "{{worker}}/wrangler.jsonc" --env staging --dry-run

smoke:
    cd "{{root}}" && node "{{worker}}/smoke.mjs"

# Synthetic local-only fenced lifecycle, using the built pinned Talos artifact.
fence-test:
    cd "{{root}}" && node "{{worker}}/fence-test.mjs"

# Synthetic local-only machine evidence, using the built pinned Talos artifact.
machine-evidence-test:
    cd "{{root}}" && node "{{worker}}/machine-evidence-test.mjs"
