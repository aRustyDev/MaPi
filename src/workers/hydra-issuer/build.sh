#!/usr/bin/env bash
set -euo pipefail
root=$(git rev-parse --show-toplevel)
pin=0b84568fffccf151dc5e6c7955fdfb738555bf4b
source_repo=${HYDRA_SOURCE:-$root/.mapi/hydra-source}
output_dir=${HYDRA_BUILD_DIR:-$root/.mapi/hydra-issuer}
optimizer=${MAPI_HYDRA_WASM_OPT:-wasm-opt}
garble=${MAPI_HYDRA_GARBLE:-garble}
[[ $("$optimizer" --version) == *"version 133"* ]] || { echo "Binaryen 133 is required" >&2; exit 1; }
[[ $("$garble" version) == *"mvdan.cc/garble v0.17.0"* ]] || { echo "Garble 0.17.0 is required" >&2; exit 1; }
if [[ ! -d "$source_repo/.git" ]]; then
  mkdir -p "$(dirname "$source_repo")"
  git clone --no-checkout https://github.com/ory/hydra.git "$source_repo"
fi
git -C "$source_repo" cat-file -e "$pin^{commit}"
mkdir -p "$output_dir" "$root/.mapi/hydra-sqlite-do/go-cache"
source_dir=$(mktemp -d "$output_dir/source.XXXXXXXX")
trap 'rm -rf "$source_dir"' EXIT
git -C "$source_repo" archive "$pin" | tar -x -C "$source_dir"
mkdir -p "$source_dir/cmd/mapi-issuer" "$source_dir/internal/cloudflarewasm"
cp "$root/src/workers/hydra-issuer/main.go" "$source_dir/cmd/mapi-issuer/main.go"
cp "$root/src/workers/hydra-issuer/cookie_names.go" "$source_dir/cmd/mapi-issuer/cookie_names.go"
cp "$root/upstream/overlay/apps/api/internal/cloudflarewasm/bridge_wasip1.go" "$source_dir/internal/cloudflarewasm/"
cp "$root/upstream/overlay/apps/api/internal/cloudflarewasm/driver_wasip1.go" "$source_dir/internal/cloudflarewasm/"
for item in sql-driver timestamps; do
  cp "$root/src/experiments/hydra-sqlite-do/$item.go" "$source_dir/internal/cloudflarewasm/${item//-/_}_wasip1.go"
done
cp "$root/src/experiments/hydra-sqlite-do/revoke.go" "$source_dir/persistence/sql/mapi_revoke_wasip1.go"
cp "$root/src/workers/hydra-issuer/client-routes.go" "$source_dir/client/mapi_routes_wasip1.go"
for item in oauth consent jwks; do
  target=$item
  [[ $item != jwks ]] || target=jwk
  [[ $item != oauth ]] || target=oauth2
  cp "$root/src/experiments/hydra-sqlite-do/$item-routes.go" "$source_dir/$target/mapi_routes_wasip1.go"
done
export GOTOOLCHAIN=go1.26.9 GOWORK=off GOCACHE="$root/.mapi/hydra-sqlite-do/go-cache"
export GARBLE_CACHE="$root/.mapi/hydra-issuer-garble-cache"
go_root=$(go env GOROOT)
go_mod_cache=$(go env GOMODCACHE)
if [[ "$go_root" == "$go_mod_cache"/* ]]; then
  cp -R "$go_root" "$source_dir/go-toolchain"
  chmod -R u+w "$source_dir/go-toolchain"
  go_root="$source_dir/go-toolchain"
fi
export PATH="$go_root/bin:$PATH" GOTOOLCHAIN=local
for module in github.com/docker/go-connections github.com/sirupsen/logrus github.com/lib/pq; do
  module_dir=$(go -C "$source_dir" list -mod=readonly -m -f '{{.Dir}}' "$module")
  name=${module##*/}
  mkdir -p "$source_dir/.mapi-deps/$name"
  cp -R "$module_dir/." "$source_dir/.mapi-deps/$name/"
  chmod -R u+w "$source_dir/.mapi-deps/$name"
  go -C "$source_dir" mod edit -replace "$module=./.mapi-deps/$name"
done
python3 "$root/src/experiments/hydra-sqlite-do/patch-build.py" "$source_dir"
cp "$root/src/workers/hydra-issuer/oauth-fence.go" "$source_dir/oauth2/mapi_fence_wasip1.go"
cp "$root/src/workers/hydra-issuer/oauth-preflight.go" "$source_dir/oauth2/mapi_preflight_wasip1.go"
cp "$root/src/workers/hydra-issuer/oauth-revocation-preflight.go" "$source_dir/oauth2/mapi_revocation_preflight_wasip1.go"
cp "$root/src/workers/hydra-issuer/access-signature.go" "$source_dir/driver/mapi_access_signature_wasip1.go"
python3 "$root/src/workers/hydra-issuer/patch-oauth-fence.py" "$source_dir"
cp "$root/src/workers/hydra-issuer/migration.go" "$source_dir/persistence/sql/persister_migration.go"
(
  cd "$source_dir"
  GOOS=wasip1 GOARCH=wasm CGO_ENABLED=0 "$garble" -tiny build -mod=readonly -trimpath -gcflags=all=-l -ldflags='-s -w -buildid=' -buildmode=c-shared -o "$output_dir/issuer.raw.wasm" ./cmd/mapi-issuer
)
"$optimizer" --enable-bulk-memory --enable-sign-ext --enable-nontrapping-float-to-int -Oz "$output_dir/issuer.raw.wasm" -o "$output_dir/issuer.wasm"
shasum -a 256 "$output_dir/issuer.wasm"
wc -c "$output_dir/issuer.wasm"
