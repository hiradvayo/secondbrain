#!/bin/sh
# Checks a freshly started stack: the first invitation, registration and a signed-in request.
set -eu
base="${1:-http://localhost:8080}"
compose="${COMPOSE:-docker compose}"

token=$($compose exec -T backend python -m app.cli invite --admin | sed -n 's/.*#invite=//p')
test -n "$token"

jar=$(mktemp)
trap 'rm -f "$jar"' EXIT
email="smoke-$(date +%s)@example.com"
password=$(openssl rand -hex 16)

curl --fail --silent --show-error --cookie-jar "$jar" -H "Origin: $base" \
  -H 'Content-Type: application/json' -o /dev/null "$base/api/v1/auth/register" \
  -d "{\"invite\":\"$token\",\"email\":\"$email\",\"password\":\"$password\",\"display_name\":\"Smoke\"}"
curl --fail --silent --show-error --cookie "$jar" "$base/api/v1/auth/me" | grep -q "$email"
echo "Smoke test passed."
