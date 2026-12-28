# Starts SecondBrain on Windows and downloads everything it needs, the AI model included.
# Safe to run again. Option: -NoAi skips the AI.
param([switch]$NoAi)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

docker info *> $null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Docker is not installed or not running. Install Docker Desktop, start it, then run this again."
    exit 1
}

function New-Secret {
    $bytes = New-Object byte[] 24
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    -join ($bytes | ForEach-Object { $_.ToString("x2") })
}

if (-not (Test-Path .env)) {
    # A new .env gets new passwords, which an existing database would refuse.
    if (docker volume ls --quiet --filter "name=^secondbrain_postgres-data$") {
        Write-Host "SecondBrain data from an earlier install was found, but there is no .env file here."
        Write-Host "Copy the .env file from your old SecondBrain folder into this one, then run this again."
        exit 1
    }
    $lines = @(
        "POSTGRES_PASSWORD=$(New-Secret)",
        "APP_DB_PASSWORD=$(New-Secret)",
        "APP_PORT=8080",
        "# 127.0.0.1 = this computer only. 0.0.0.0 = also phones on your network.",
        "BIND_ADDRESS=127.0.0.1",
        "PUBLIC_URL=http://localhost:8080",
        "OLLAMA_MODEL=qwen3.5:4b"
    )
    if (-not $NoAi) { $lines += "COMPOSE_PROFILES=ai" }
    $lines | Set-Content -Encoding ascii .env
}

docker compose up --detach --wait
if ($LASTEXITCODE -ne 0) { exit 1 }
if (Select-String -Quiet -Pattern "^COMPOSE_PROFILES=ai" .env) {
    $model = (Select-String -Pattern "^OLLAMA_MODEL=(.*)$" .env).Matches[0].Groups[1].Value
    Write-Host "Downloading the AI model $model (only the first time takes long)..."
    docker compose exec -T ollama ollama pull $model
}

docker compose exec -T backend python -m app.cli bootstrap
$url = (Select-String -Pattern "^PUBLIC_URL=(.*)$" .env).Matches[0].Groups[1].Value
Write-Host "`nSecondBrain is running: $url`nStop it with: docker compose down"
