$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts/runtime.ps1')

Open-ArenaRuntime -Root $PSScriptRoot
try {
    $instance = Read-ArenaInstance
    if (-not $instance) {
        Write-Host 'Nenhuma instancia gerenciada esta ativa.'
        return
    }
    $process = Get-Process -Id $instance.pid -ErrorAction SilentlyContinue
    if ($process) {
        try {
            $health = Get-ArenaHealth -Port $instance.port
            if ($health.service -ne 'operacao-arena' -or $health.pid -ne $instance.pid) {
                throw 'O servidor registrado nao respondeu. Confira os logs em .runtime.'
            }
            $url = "http://127.0.0.1:$($instance.port)/__stop"
            [void](Invoke-RestMethod -Uri $url -Method Post -Headers @{ 'x-arena-token' = $instance.token } -TimeoutSec 3)
            if (-not $process.WaitForExit(5000)) { throw 'O servidor ainda esta encerrando. Tente novamente.' }
        } finally {
            $process.Dispose()
        }
    }
    Remove-Item -LiteralPath $ArenaState
    Write-Host 'Operacao Arena encerrada.'
} finally {
    $ArenaLock.Dispose()
}
