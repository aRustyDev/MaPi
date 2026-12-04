root := justfile_directory() / "../../.."

verify:
    cd "{{root}}" && node src/experiments/keto-sqlite-do/build-oracle.mjs
    cd "{{root}}" && node src/experiments/keto-postgres-oracle/verify.mjs
