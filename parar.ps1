$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts/runtime.ps1')

$node = Find-ArenaNode
if (-not $node) { throw 'Node.js 22+ nao encontrado. Execute iniciar.ps1 para instalar o runtime.' }
& $node (Join-Path $PSScriptRoot 'scripts/arena.mjs') down
exit $LASTEXITCODE
