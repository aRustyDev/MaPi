#!/bin/sh
# Local engine control only. No host mounts, ports, registry pulls or serving DSN.
set -eu
case "$#:${1:-}" in
  0:) mode=cancel ;;
  1:--disconnect) mode=disconnect ;;
  1:--timeout) mode=timeout ;;
  *) echo "usage: $0 [--disconnect|--timeout]" >&2; exit 2 ;;
esac
image=$(docker image inspect postgres:17-alpine --format '{{.Id}}')
name="kratos-pg-cancel-$(node -p 'crypto.randomUUID()')"
printf 'PostgreSQL control image %s\n' "$image"
docker run --pull=never --rm -i --network=none --name "$name" --user postgres \
  --tmpfs /tmp:rw,nosuid,nodev,mode=1777 --tmpfs /var/lib/postgresql/data:rw,mode=1777 \
  --entrypoint sh "$image" -eu -c "$(cat "$(dirname "$0")/postgres-statement.sh")" fixture "$mode"
attempt=0
while :; do
  remaining=$(docker ps -aq --filter "name=^/${name}$")
  [ -n "$remaining" ] || break
  attempt=$((attempt+1))
  [ "$attempt" -lt 20 ] || exit 1
  sleep 0.1
done
echo 'PASS disposable container absent'
