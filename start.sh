#!/usr/bin/env bash
# Start Halfstep locally: backend on :8787, frontend on :5173.
# Ctrl+C stops both.
set -e
cd "$(dirname "$0")"

cleanup() {
  trap - EXIT INT TERM
  kill 0 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "→ backend  http://localhost:8787"
(cd backend && npm run dev) &

echo "→ frontend http://localhost:5173"
(cd frontend && npm run dev) &

wait
