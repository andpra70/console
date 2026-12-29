#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

REGISTRY="${REGISTRY:-docker.io/andpra70}"
IMAGE_NAME="${IMAGE_NAME:-front-controller-console}"
TAG="${TAG:-latest}"
IMAGE_REF="${REGISTRY}/${IMAGE_NAME}:${TAG}"

echo "Building ${IMAGE_REF}"
docker build --pull -t "$IMAGE_REF" .
echo "Image ready: ${IMAGE_REF}"
