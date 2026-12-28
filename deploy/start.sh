#!/bin/sh
# Starts SecondBrain. Safe to run again. Options: --ai (include the local AI), --no-ai.
set -eu
cd "$(dirname "$0")"

if ! docker compose version >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  echo "Docker is not installed or not running. Install Docker Desktop, start it, then run this again."
  exit 1
fi

if [ ! -f .env ]; then
  ai="${1:-}"
  if [ -z "$ai" ]; then
    printf 'Include the local AI? It downloads about 5 GB and needs 8 GB of memory. [y/N] '
    read -r answer || answer=n
    case "$answer" in [yY]*) ai=--ai ;; esac
  fi
  secret() { od -An -N24 -tx1 /dev/urandom | tr -d ' \n'; }
  umask 077
  {
    echo "POSTGRES_PASSWORD=$(secret)"
    echo "APP_DB_PASSWORD=$(secret)"
    echo "APP_PORT=8080"
    echo "# 127.0.0.1 = this computer only. 0.0.0.0 = also phones on your network."
    echo "BIND_ADDRESS=127.0.0.1"
    echo "PUBLIC_URL=http://localhost:8080"
    echo "OLLAMA_MODEL=qwen2.5:3b"
    if [ "$ai" = "--ai" ]; then echo "COMPOSE_PROFILES=ai"; fi
  } > .env
fi

docker compose up --detach --wait
if grep -q '^COMPOSE_PROFILES=ai' .env; then
  model=$(sed -n 's/^OLLAMA_MODEL=//p' .env)
  echo "Downloading the AI model $model (only the first time takes long)..."
  docker compose exec -T ollama ollama pull "$model"
fi

echo
docker compose exec -T backend python -m app.cli bootstrap
echo
echo "SecondBrain is running: $(sed -n 's/^PUBLIC_URL=//p' .env)"
echo "Stop it with: docker compose down"
