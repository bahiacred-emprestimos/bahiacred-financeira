# Inicialização gratuita do serviço Crefaz central na máquina Windows.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js não encontrado. Instale a versão LTS gratuita em https://nodejs.org/ e execute este arquivo novamente." -ForegroundColor Yellow
  Read-Host "Pressione Enter para sair"; exit 1
}

$configPath = Join-Path $PSScriptRoot "..\js\config.js"
if (-not (Test-Path $configPath)) { throw "Não encontrei js/config.js da BahiaCred." }
$config = Get-Content $configPath -Raw
$url = [regex]::Match($config, "supabaseUrl\s*:\s*'([^']+)'").Groups[1].Value
$key = [regex]::Match($config, "supabaseAnonKey\s*:\s*'([^']+)'").Groups[1].Value
if (-not $url -or -not $key) { throw "Não consegui ler a configuração pública do Supabase." }
@"
SUPABASE_URL=$url
SUPABASE_ANON_KEY=$key
PORT=8787
"@ | Set-Content -Encoding ascii ".env"

if (-not (Test-Path "cloudflared.exe")) {
  Write-Host "Baixando Cloudflare Tunnel gratuito..." -ForegroundColor Cyan
  Invoke-WebRequest "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe" -OutFile "cloudflared.exe"
}
if (-not (Test-Path "node_modules")) {
  Write-Host "Instalando dependências gratuitas..." -ForegroundColor Cyan
  npm install
}
Write-Host "Verificando Chromium..." -ForegroundColor Cyan
npx playwright install chromium

Write-Host "Iniciando a sessão central Crefaz..." -ForegroundColor Cyan
$server = Start-Process -FilePath "node" -ArgumentList "server.js" -WorkingDirectory $PSScriptRoot -PassThru -WindowStyle Normal
Start-Sleep -Seconds 4
if ($server.HasExited) { throw "O serviço não iniciou. Verifique a janela do Node." }
Write-Host ""
Write-Host "Abrindo túnel HTTPS gratuito. Copie o endereço https://....trycloudflare.com exibido abaixo." -ForegroundColor Green
Write-Host "Mantenha esta janela e a janela do Node abertas. Para encerrar, pressione Ctrl+C e feche a janela do Node."
& ".\cloudflared.exe" tunnel --url "http://127.0.0.1:8787" --no-autoupdate
