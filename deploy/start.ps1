# Starts SecondBrain on Windows. Safe to run again. Options: -Ai, -NoAi.
param([switch]$Ai, [switch]$NoAi)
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
    if (-not $Ai -and -not $NoAi) {
        $Ai = (Read-Host "Include the local AI? It downloads about 5 GB and needs 8 GB of memory. [y/N]") -match "^[yY]"
    }
    $lines = @(
        "POSTGRES_PASSWORD=$(New-Secret)",
        "APP_DB_PASSWORD=$(New-Secret)",
        "APP_PORT=8080",
        "# 127.0.0.1 = this computer only. 0.0.0.0 = also phones on your network.",
        "BIND_ADDRESS=127.0.0.1",
        "PUBLIC_URL=http://localhost:8080",
        "OLLAMA_MODEL=qwen2.5:3b"
    )
    if ($Ai) { $lines += "COMPOSE_PROFILES=ai" }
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
