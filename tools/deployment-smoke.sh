#!/usr/bin/env bash
# Run only on an isolated GitHub-hosted CI runner, never on the VPS.
set -euo pipefail

if [[ "${GITHUB_ACTIONS:-}" != true || "${RUNNER_ENVIRONMENT:-}" != github-hosted ]]; then
  echo "Deployment smoke test requires an isolated GitHub-hosted runner." >&2
  exit 1
fi

image="${1:?Pass the locally built candidate image}"
docker image inspect "$image" >/dev/null
export SMOKE_IMAGE="$image"
override="$(mktemp)"
cat > "$override" <<'YAML'
services:
  web-prod:
    image: ${SMOKE_IMAGE:?}
    ports:
      - "127.0.0.1:18080:8080"
  web-staging:
    image: ${SMOKE_IMAGE:?}
    ports:
      - "127.0.0.1:18081:8080"
  caddy:
    # Exercise service networking without binding public host ports or requesting TLS certs.
    ports: !reset []
    entrypoint: ["/bin/sh", "-ec"]
    command: ["exec sleep 300"]
YAML

compose=(docker compose -p paperwork-deploy-smoke -f compose.deploy.yaml -f "$override")
network_created=false
cleanup() {
  local rc=$?
  trap - EXIT
  if (( rc != 0 )); then
    "${compose[@]}" ps -a || true
    "${compose[@]}" logs --no-color || true
  fi
  "${compose[@]}" down --volumes --remove-orphans || true
  if [[ "$network_created" == true ]]; then
    docker network rm nextcloud_proxy || true
  fi
  rm -f "$override"
  exit "$rc"
}
trap cleanup EXIT

docker network create --subnet 172.21.0.0/16 --gateway 172.21.0.1 --ip-range 172.21.128.0/17 nextcloud_proxy
network_created=true
# The production port contract remains intact; only the CI override removes it.
docker compose -f compose.deploy.yaml config --format json | jq -e '
  [.services.caddy.ports[] | select(.protocol == "tcp") |
    {target, published: (.published | tostring)}] |
    any(.target == 80 and .published == "80") and
    any(.target == 443 and .published == "443")
' >/dev/null
"${compose[@]}" config --format json |
  jq -e '(.services.caddy.ports // []) | length == 0' >/dev/null
"${compose[@]}" up -d --no-deps --pull never web-prod web-staging

for port in 18080 18081; do
  ready=false
  for attempt in {1..20}; do
    if [[ "$(curl -fsS --max-time 3 "http://127.0.0.1:$port/health" 2>/dev/null)" == OK ]]; then
      ready=true
      break
    fi
    sleep 2
  done
  [[ "$ready" == true ]]
  for path in / /formpacks /some/deep/link; do
    curl -fsS --max-time 5 -o /dev/null "http://127.0.0.1:$port$path"
  done
done

# Start and recreate the actual Caddy service; verify the reserved IP each time.
for attempt in 1 2; do
  "${compose[@]}" up -d --no-deps --force-recreate caddy
  id="$("${compose[@]}" ps -q caddy)"
  [[ "$(docker inspect --format '{{len .HostConfig.PortBindings}}' "$id")" == 0 ]]
  [[ "$(docker inspect --format '{{(index .NetworkSettings.Networks "nextcloud_proxy").IPAddress}}' "$id")" == 172.21.0.2 ]]
done
"${compose[@]}" exec -T caddy caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile

# A successful request alone must not hide a restart loop.
for service in web-prod web-staging; do
  id="$("${compose[@]}" ps -q "$service")"
  [[ "$(docker inspect --format '{{.State.Running}} {{.RestartCount}}' "$id")" == 'true 0' ]]
done
