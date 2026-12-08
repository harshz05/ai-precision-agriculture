#!/usr/bin/env bash
set -euo pipefail

PORT="${PORT:-8088}"
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID:-}"

if [ -z "${GOOGLE_CLIENT_ID}" ]; then
  echo "ERROR: GOOGLE_CLIENT_ID is not set."
  echo "Run:"
  echo "GOOGLE_CLIENT_ID=\"your_client_id.apps.googleusercontent.com\" PORT=${PORT} ./share-link.sh"
  exit 1
fi

echo "Starting Krishi AI server on port ${PORT}..."
GOOGLE_CLIENT_ID="${GOOGLE_CLIENT_ID}" PORT="${PORT}" node server.js >/tmp/krishi_server_share.log 2>&1 &
SERVER_PID=$!

cleanup() {
  if ps -p "${SERVER_PID}" >/dev/null 2>&1; then
    kill "${SERVER_PID}" >/dev/null 2>&1 || true
  fi
}
trap cleanup EXIT INT TERM

sleep 1
if ! ps -p "${SERVER_PID}" >/dev/null 2>&1; then
  echo "Server failed to start. Log:"
  cat /tmp/krishi_server_share.log
  exit 1
fi

echo "Server started. Creating public tunnel..."
echo "Share the HTTPS URL shown below with users."
echo "Press Ctrl+C to stop."

npx localtunnel --port "${PORT}"
