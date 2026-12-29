#!/usr/bin/env bash
set -euo pipefail

exec ssh server 'cd ~/podmans/front-controller && ./update-service.sh front-controller-console'
