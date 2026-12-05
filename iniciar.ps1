param(
    [ValidateRange(1, 65535)][int]$Port = 8000,
    [switch]$NoBrowser
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts/runtime.ps1')

$node = Find-ArenaNode
if (-not $node) {
    if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
        throw 'Instale o Node.js 22+ em https://nodejs.org e execute iniciar.ps1 novamente.'
    }
    Write-Host 'Instalando Node.js LTS pelo WinGet...'
    & winget.exe install --id OpenJS.NodeJS.LTS --exact --source winget --accept-package-agreements --accept-source-agreements
    if ($LASTEXITCODE -ne 0) { throw "A instalacao do Node.js falhou (codigo $LASTEXITCODE)." }
    $node = Find-ArenaNode
    if (-not $node) { throw 'Abra um novo PowerShell e execute iniciar.ps1 novamente.' }
}

$url = & $node (Join-Path $PSScriptRoot 'scripts/arena.mjs') up --port $Port
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Operacao Arena em $url"
if (-not $NoBrowser) { Start-Process $url }
