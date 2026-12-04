param(
    [ValidateRange(1, 65535)][int]$Port = 8000,
    [switch]$NoBrowser
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'scripts/runtime.ps1')

function Find-ArenaNode {
    $command = Get-Command node.exe -ErrorAction SilentlyContinue
    $candidates = @($command.Source, (Join-Path $env:ProgramFiles 'nodejs/node.exe'))
    foreach ($candidate in $candidates) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) {
            $version = & $candidate --version
            if ($version -match '^v(\d+)\.' -and [int]$Matches[1] -ge 22) { return $candidate }
        }
    }
}

Open-ArenaRuntime -Root $PSScriptRoot
try {
    $instance = Read-ArenaInstance
    if ($instance) {
        $health = Get-ArenaHealth -Port $instance.port
        if ($health.service -eq 'operacao-arena' -and $health.pid -eq $instance.pid) {
            $url = "http://127.0.0.1:$($instance.port)"
            Write-Host "Operacao Arena ja esta em $url"
            if (-not $NoBrowser) { Start-Process $url }
            return
        }
        if (Get-Process -Id $instance.pid -ErrorAction SilentlyContinue) {
            throw 'Existe um processo registrado sem resposta. Confira os logs em .runtime e execute parar.ps1.'
        }
        Remove-Item -LiteralPath $ArenaState
    }

    $node = Find-ArenaNode
    if (-not $node) {
        if (-not (Get-Command winget.exe -ErrorAction SilentlyContinue)) {
            throw 'Instale o Node.js 22+ em https://nodejs.org e execute iniciar.ps1 novamente.'
        }
        Write-Host 'Instalando Node.js LTS pelo WinGet...'
        & winget.exe install --id OpenJS.NodeJS.LTS --exact --source winget --accept-package-agreements --accept-source-agreements
        if ($LASTEXITCODE -ne 0) { throw "A instalacao do Node.js falhou (codigo $LASTEXITCODE)." }
        $node = Find-ArenaNode
        if (-not $node) { throw 'Node.js instalado. Abra um novo PowerShell e execute iniciar.ps1 novamente.' }
    }

    $token = [Guid]::NewGuid().ToString('N') + [Guid]::NewGuid().ToString('N')
    $previousToken = $env:ARENA_STOP_TOKEN
    try {
        $env:ARENA_STOP_TOKEN = $token
        $process = Start-Process -FilePath $node -ArgumentList @('server.mjs', '--port', $Port) -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $ArenaRuntime 'server.log') -RedirectStandardError (Join-Path $ArenaRuntime 'server.err.log')
    } finally {
        $env:ARENA_STOP_TOKEN = $previousToken
    }

    try {
        $ready = $false
        for ($attempt = 0; $attempt -lt 15 -and -not $process.HasExited; $attempt++) {
            $health = Get-ArenaHealth -Port $Port
            if ($health.service -eq 'operacao-arena' -and $health.pid -eq $process.Id) {
                $ready = $true
                break
            }
            Start-Sleep -Milliseconds 150
        }
        if (-not $ready) {
            $details = Get-Content -LiteralPath (Join-Path $ArenaRuntime 'server.err.log') -Raw
            throw "Falha ao iniciar na porta $Port. $details"
        }
        @{ pid = $process.Id; port = $Port; token = $token } |
            ConvertTo-Json -Compress | Set-Content -LiteralPath $ArenaState -Encoding ASCII
    } catch {
        if (-not $process.HasExited) { $process.Kill() }
        throw
    } finally {
        $process.Dispose()
    }

    $url = "http://127.0.0.1:$Port"
    Write-Host "Operacao Arena em $url"
    if (-not $NoBrowser) { Start-Process $url }
} finally {
    $ArenaLock.Dispose()
}
