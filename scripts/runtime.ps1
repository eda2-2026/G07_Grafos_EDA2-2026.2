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
