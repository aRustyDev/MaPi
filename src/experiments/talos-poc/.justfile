root := justfile_directory() / "../../.."
experiment := justfile_directory()

build:
    cd "{{root}}" && node "{{experiment}}/build.mjs"

verify:
    cd "{{root}}" && node "{{experiment}}/build.mjs" && node "{{experiment}}/verify.mjs"
