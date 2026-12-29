#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")"
export REGISTRY="${REGISTRY:-docker.io/andpra70}"
export IMAGE_NAME="${IMAGE_NAME:-front-controller-console}"
export TAG="${TAG:-latest}"
export CONSOLE_CONTAINER_NAME="${CONSOLE_CONTAINER_NAME:-front-controller-console}"
if [[ -z "${CONSOLE_HOST_PORT:-}" && -f .env ]]; then
    CONSOLE_HOST_PORT="$(sed -n 's/^CONSOLE_HOST_PORT=//p' .env)"
fi
export CONSOLE_HOST_PORT="${CONSOLE_HOST_PORT:-8092}"
service=front-controller-console
docker compose pull "$service"
if docker container inspect "$CONSOLE_CONTAINER_NAME" >/dev/null 2>&1; then
    docker stop "$CONSOLE_CONTAINER_NAME"
    docker rm "$CONSOLE_CONTAINER_NAME"
fi
mkdir -p data public-files
docker compose up -d --no-build --pull never --wait "$service"
echo "$CONSOLE_CONTAINER_NAME: $REGISTRY/$IMAGE_NAME:$TAG su http://127.0.0.1:$CONSOLE_HOST_PORT/console/"
