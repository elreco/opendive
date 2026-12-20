$ErrorActionPreference = 'Stop'
$process = Start-Process -FilePath '.\src-tauri\target\release\opendive-ghost.exe' -PassThru
try {
    for ($i = 0; $i -lt 100; $i++) {
        Start-Sleep -Milliseconds 300
        $process.Refresh()
        if ($process.HasExited) { throw 'Ghost exited at startup' }
        if ($process.MainWindowHandle -ne 0 -and $process.Responding -and $process.MainWindowTitle -eq 'OpenDive Ghost') {
            Write-Output 'Ghost opened a responsive window'
            exit 0
        }
    }
    throw 'No responsive Ghost window within 30 seconds'
} finally {
    if (-not $process.HasExited) { Stop-Process -Id $process.Id }
}
