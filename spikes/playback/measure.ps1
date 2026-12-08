# Compares private memory of mpv and of a clean Edge app window while each plays the same radio.
param(
    [string]$SeedId = 'm9SMT5ipbxk',
    [int]$WarmupSeconds = 60,
    [int]$Samples = 6,
    [ValidateSet('mpv', 'edge')]
    [string]$Target = 'mpv'
)

$ErrorActionPreference = 'Stop'
$tools = Join-Path $PSScriptRoot '..\..\.tools' | Resolve-Path
$env:PATH = "$tools;$env:PATH"
$url = "https://music.youtube.com/watch?v=$SeedId&list=RDAMVM$SeedId"

function Get-TreeIds([int]$RootId) {
    $all = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId
    $ids = @($RootId)
    for ($i = 0; $i -lt $ids.Count; $i++) {
        $ids += @($all | Where-Object ParentProcessId -EQ $ids[$i] | ForEach-Object { [int]$_.ProcessId })
    }
    $ids
}

function Get-TreeMemory([int]$RootId) {
    $ids = Get-TreeIds $RootId
    $rows = Get-CimInstance Win32_PerfRawData_PerfProc_Process -Property IDProcess, WorkingSetPrivate |
        Where-Object { $ids -contains [int]$_.IDProcess }
    [pscustomobject]@{
        Processes = @($rows).Count
        PrivateMB = [math]::Round((($rows | Measure-Object WorkingSetPrivate -Sum).Sum) / 1MB, 1)
    }
}

if ($Target -eq 'mpv') {
    $log = Join-Path $tools 'mpv.log'
    $process = Start-Process (Join-Path $tools 'mpv\mpv.exe') -PassThru -WindowStyle Hidden -ArgumentList @(
        '--no-config', '--no-video', '--mute=yes', '--ytdl-format=bestaudio',
        "--script-opts=ytdl_hook-ytdl_path=$tools\yt-dlp.exe",
        "--log-file=$log", '--input-ipc-server=\\.\pipe\fivehearts-spike', "`"$url`""
    )
}
else {
    $edge = "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe"
    $profileDir = Join-Path $tools 'edge-profile'
    $process = Start-Process $edge -PassThru -ArgumentList @(
        "--user-data-dir=`"$profileDir`"", '--no-first-run', '--mute-audio',
        '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9333', "--app=`"$url`""
    )
}

try {
    $peak = 0
    $until = (Get-Date).AddSeconds($WarmupSeconds)
    while ((Get-Date) -lt $until) {
        $peak = [math]::Max($peak, (Get-TreeMemory $process.Id).PrivateMB)
        Start-Sleep -Seconds 2
    }
    $steady = foreach ($i in 1..$Samples) {
        Get-TreeMemory $process.Id
        Start-Sleep -Seconds 5
    }
    "target: $Target"
    "peak during warmup MB: $peak"
    "steady processes: $($steady[-1].Processes)"
    "steady average MB: $([math]::Round(($steady.PrivateMB | Measure-Object -Average).Average, 1))"
    node (Join-Path $PSScriptRoot 'position.mjs') $Target
}
finally {
    foreach ($id in (Get-TreeIds $process.Id)) {
        Stop-Process -Id $id -Force -ErrorAction SilentlyContinue
    }
}
