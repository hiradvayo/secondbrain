#!/bin/sh
# Starts SecondBrain and downloads everything it needs, the AI model included. Safe to run again.
# Option: --no-ai skips the AI.
set -eu
cd "$(dirname "$0")"

if ! docker compose version >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  echo "Docker is not installed or not running. Install Docker Desktop, start it, then run this again."
  exit 1
fi

if [ ! -f .env ]; then
  # A new .env gets new passwords, which an existing database would refuse.
  if docker volume inspect secondbrain_postgres-data >/dev/null 2>&1; then
    echo "SecondBrain data from an earlier install was found, but there is no .env file here."
    echo "Copy the .env file from your old SecondBrain folder into this one, then run this again."
    exit 1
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
    echo "OLLAMA_MODEL=qwen3.5:4b"
    if [ "${1:-}" != "--no-ai" ]; then echo "COMPOSE_PROFILES=ai"; fi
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
