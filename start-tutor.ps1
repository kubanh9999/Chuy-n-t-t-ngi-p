$ErrorActionPreference = 'Stop'
$runtime = Join-Path $PSScriptRoot '.runtime'
$server = Join-Path $runtime 'llama/llama-server.exe'
$model = Join-Path $runtime 'tutor.gguf'
if (!(Test-Path $server) -or !(Test-Path $model)) {throw 'Missing llama-server or tutor.gguf in .runtime'}
if (Get-NetTCPConnection -LocalPort 18081 -State Listen -ErrorAction SilentlyContinue) {throw 'Port 18081 is already in use'}
$proc = Start-Process -FilePath $server -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -ArgumentList '-m tutor.gguf --alias eduspace-tutor --host 127.0.0.1 --port 18081 -c 4096 -t 3 -np 1 --jinja --no-webui --no-warmup --log-disable'
for ($i=0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    if ($proc.HasExited) {throw "Tutor exited with code $($proc.ExitCode)"}
    try {
        $health = Invoke-RestMethod http://127.0.0.1:18081/health -TimeoutSec 2
        if ($health.status -eq 'ok') {Write-Output "EduSpace tutor ready, PID $($proc.Id)"; return}
    } catch {continue}
}
throw 'Local tutor is still loading'
