#Requires -Version 7
# Resolves the audio stream of each radio track, signed out, and reports success and time.
param(
    [string]$SeedId = 'm9SMT5ipbxk',
    [int]$Count = 20
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$tools = Join-Path $PSScriptRoot '..\..\.tools' | Resolve-Path
$env:PATH = "$tools;$env:PATH"
$ytdlp = Join-Path $tools 'yt-dlp.exe'

$ids = & $ytdlp --ignore-config --no-warnings --flat-playlist -I "1:$Count" --print id `
    "https://music.youtube.com/watch?v=$SeedId&list=RDAMVM$SeedId"

$results = foreach ($id in $ids) {
    $timer = [System.Diagnostics.Stopwatch]::StartNew()
    $line = & $ytdlp --ignore-config --no-warnings --encoding utf-8 -f bestaudio `
        --print '%(format_id)s|%(abr)s|%(view_count)s' "https://music.youtube.com/watch?v=$id" 2>&1
    [pscustomobject]@{
        Id      = $id
        Ok      = $LASTEXITCODE -eq 0
        Seconds = [math]::Round($timer.Elapsed.TotalSeconds, 1)
        Detail  = "$line"
    }
}

$results | Format-Table -AutoSize
$sorted = @($results.Seconds | Sort-Object)
"ok: $(@($results | Where-Object Ok).Count)/$($results.Count), median seconds: $($sorted[[int]($sorted.Count / 2)])"
