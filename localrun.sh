#!/bin/bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "$SCRIPT_DIR/.env" ]]; then
    set -a
    . "$SCRIPT_DIR/.env"
    set +a
fi
cd "$SCRIPT_DIR"
mkdir -p "$SCRIPT_DIR/data" "$SCRIPT_DIR/public-files"

if ! command -v node >/dev/null; then
    echo "Install Node.js to run the Vite development server." >&2
    exit 1
fi

# Il PTY di Bash richiede Bun.Terminal, assente nelle vecchie versioni di Bun.
if ! command -v bun >/dev/null || ! bun -e 'process.exit(typeof Bun.Terminal === "function" ? 0 : 1)'; then
    echo "Avvio il terminale con Bun 1.3.8 tramite npm."
    bun_path="$(npm exec --yes --package=bun@1.3.8 -- which bun)"
    export PATH="$(dirname "$bun_path"):$PATH"
fi

export CONSOLE_OIDC_ISSUER="${CONSOLE_OIDC_ISSUER:-https://belle.iliadboxos.it/oauth-server}"
export CONSOLE_OIDC_INTERNAL="http://127.0.0.1:5173/auth"
if [[ -z "${CONSOLE_PROXY_TARGET:-}" ]]; then
    if (exec 3<>/dev/tcp/127.0.0.1/8443) 2>/dev/null; then
        export CONSOLE_PROXY_TARGET="https://127.0.0.1:8443"
    else
        export CONSOLE_PROXY_TARGET="${CONSOLE_OIDC_ISSUER%/oauth-server}"
    fi
fi
export CONSOLE_PORT="${CONSOLE_DEV_API_PORT:-${CONSOLE_HOST_PORT:-8092}}"
export CONSOLE_BIND=127.0.0.1
export CONSOLE_BASE_PATH="${CONSOLE_BASE_PATH:-console}"
export CONSOLE_DATA_DIR="${CONSOLE_DATA_DIR:-$SCRIPT_DIR/data}"
export CONSOLE_PUBLIC_DIR="${CONSOLE_PUBLIC_DIR:-$SCRIPT_DIR/public-files}"

bun install --frozen-lockfile
bun --watch src/backend/index.ts &
api_pid=$!
node node_modules/vite/bin/vite.js --host 127.0.0.1 --strictPort &
vite_pid=$!
trap 'kill "$api_pid" "$vite_pid" 2>/dev/null || true' EXIT

wait -n "$api_pid" "$vite_pid"
