#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REGISTRY="${REGISTRY:-docker.io/andpra70}"
IMAGE_NAME="${IMAGE_NAME:-front-controller-console}"
TAG="${TAG:-latest}"
IMAGE_REF="${REGISTRY}/${IMAGE_NAME}:${TAG}"

"$SCRIPT_DIR/deploy.sh"
docker push "$IMAGE_REF"
echo "Published: ${IMAGE_REF}"
