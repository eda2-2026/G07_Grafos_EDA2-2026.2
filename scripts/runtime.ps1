function Open-ArenaRuntime {
    param([string]$Root)
    $directory = Join-Path $Root '.runtime'
    [void][System.IO.Directory]::CreateDirectory($directory)
    $lockFile = Join-Path $directory 'instance.lock'
    try {
        $script:ArenaLock = [System.IO.File]::Open($lockFile, 'OpenOrCreate', 'ReadWrite', 'None')
    } catch [System.IO.IOException] {
        throw 'Ja existe uma operacao de inicio ou encerramento em curso.'
    }
    $script:ArenaRuntime = $directory
    $script:ArenaState = Join-Path $directory 'instance.json'
}

function Read-ArenaInstance {
    if (Test-Path -LiteralPath $script:ArenaState) {
        Get-Content -LiteralPath $script:ArenaState -Raw | ConvertFrom-Json
    }
}

function Get-ArenaHealth {
    param([int]$Port)
    try {
        Invoke-RestMethod -Uri "http://127.0.0.1:$Port/health" -TimeoutSec 1
    } catch {
        $null
    }
}
