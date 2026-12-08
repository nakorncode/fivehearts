#Requires -Version 7
# Starts the app, measures the private memory of the app and its child processes (mpv, yt-dlp),
# saves a screenshot of the app window, then stops those processes.
# -PlayFirst plays audio; the app runs at volume 0.
param(
    [string]$Search,
    [switch]$PlayFirst,
    [switch]$Library,
    # Clicks before the screenshot, as 'x,y' points of an earlier screenshot, joined by ';'.
    [string]$Click,
    [int]$Seconds = 40,
    [string]$Out = 'target/screenshot.png'
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$exe = Join-Path $repo 'target/release/fivehearts.exe'
if (-not (Test-Path $exe)) { throw "Missing $exe. Run cargo build --release first." }
$png = if ([IO.Path]::IsPathRooted($Out)) { $Out } else { Join-Path $repo $Out }
New-Item -ItemType Directory -Force -Path (Split-Path -Parent $png) | Out-Null

Add-Type -AssemblyName System.Drawing

# Only the Win32 calls go through Add-Type; bitmap work uses System.Drawing from PowerShell.
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class Win32Window
{
    [StructLayout(LayoutKind.Sequential)]
    public struct RECT { public int Left, Top, Right, Bottom; }

    [DllImport("user32.dll")]
    public static extern bool PrintWindow(IntPtr hwnd, IntPtr hdc, uint flags);

    [DllImport("user32.dll")]
    public static extern bool GetWindowRect(IntPtr hwnd, out RECT rect);

    [DllImport("user32.dll")]
    public static extern bool SetProcessDPIAware();

    [StructLayout(LayoutKind.Sequential)]
    public struct POINT { public int X, Y; }

    [DllImport("user32.dll")]
    public static extern bool ClientToScreen(IntPtr hwnd, ref POINT point);

    [DllImport("user32.dll")]
    public static extern bool PostMessage(IntPtr hwnd, uint message, IntPtr wparam, IntPtr lparam);
}
'@
# Without this, the window rectangle is scaled down and the capture is cut off.
[void][Win32Window]::SetProcessDPIAware()

# Posts a left click to the app window only; the user's mouse pointer does not move.
function Send-Click {
    param([IntPtr]$Hwnd, [int]$X, [int]$Y)
    $rect = New-Object Win32Window+RECT
    [void][Win32Window]::GetWindowRect($Hwnd, [ref]$rect)
    $origin = New-Object Win32Window+POINT
    [void][Win32Window]::ClientToScreen($Hwnd, [ref]$origin)
    $clientX = $X - ($origin.X - $rect.Left)
    $clientY = $Y - ($origin.Y - $rect.Top)
    $at = [IntPtr](($clientY -shl 16) -bor ($clientX -band 0xFFFF))
    foreach ($message in 0x200, 0x201, 0x202) {
        $button = if ($message -eq 0x201) { 1 } else { 0 }
        [void][Win32Window]::PostMessage($Hwnd, $message, [IntPtr]$button, $at)
        Start-Sleep -Milliseconds 100
    }
    Start-Sleep -Milliseconds 700
}

function Save-WindowShot {
    param([IntPtr]$Hwnd, [string]$Path)
    $rect = New-Object Win32Window+RECT
    if (-not [Win32Window]::GetWindowRect($Hwnd, [ref]$rect)) { throw "GetWindowRect failed" }
    $w = $rect.Right - $rect.Left
    $h = $rect.Bottom - $rect.Top
    if ($w -le 0 -or $h -le 0) { throw "Window has no size: ${w}x${h}" }
    $bmp = [System.Drawing.Bitmap]::new($w, $h, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    try {
        $g = [System.Drawing.Graphics]::FromImage($bmp)
        try {
            $hdc = $g.GetHdc()
            try { $ok = [Win32Window]::PrintWindow($Hwnd, $hdc, 2) }
            finally { $g.ReleaseHdc($hdc) }
        }
        finally { $g.Dispose() }
        $bmp.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
        return $ok
    }
    finally { $bmp.Dispose() }
}

function Get-TreeIds([int]$RootId) {
    $all = Get-CimInstance Win32_Process -Property ProcessId, ParentProcessId, CreationDate
    $tree = @($all | Where-Object ProcessId -EQ $RootId)
    for ($i = 0; $i -lt $tree.Count; $i++) {
        $parent = $tree[$i]
        # A child older than its parent is an orphan whose parent id was reused.
        $tree += @($all | Where-Object {
                $_.ParentProcessId -eq $parent.ProcessId -and $_.CreationDate -ge $parent.CreationDate
            })
    }
    @($tree | ForEach-Object { [int]$_.ProcessId })
}

$arguments = @('--volume', '0')
if ($Search) { $arguments += '--search', "`"$Search`"" }
if ($PlayFirst) { $arguments += '--play-first' }

$env:FIVEHEARTS_DATA = Join-Path $repo 'target/measure-data'
if ($Library) { $arguments += '--library' }
$proc = Start-Process -FilePath $exe -ArgumentList $arguments -PassThru
$ids = @($proc.Id)
try {
    Start-Sleep -Seconds $Seconds
    $proc.Refresh()
    $ids = @(Get-TreeIds $proc.Id) + $ids | Select-Object -Unique

    $rows = @(Get-CimInstance -ClassName Win32_PerfRawData_PerfProc_Process -Property IDProcess, Name, WorkingSetPrivate |
        Where-Object { $ids -contains [int]$_.IDProcess })
    foreach ($row in $rows) {
        "{0}: {1} MB" -f $row.Name, [math]::Round($row.WorkingSetPrivate / 1MB, 1)
    }
    "total: {0} MB in {1} processes" -f [math]::Round((($rows | Measure-Object WorkingSetPrivate -Sum).Sum) / 1MB, 1), $rows.Count

    if (-not $proc.MainWindowHandle) { throw "The app has no window handle" }
    foreach ($point in @($Click -split ';' | Where-Object { $_ })) {
        $x, $y = $point -split ','
        Send-Click -Hwnd ([IntPtr]$proc.MainWindowHandle) -X $x -Y $y
    }
    $printed = Save-WindowShot -Hwnd ([IntPtr]$proc.MainWindowHandle) -Path $png
    "screenshot: $png (PrintWindow: $printed)"
}
finally {
    # Only the app is stopped, by force. Its job object must take mpv with it.
    $children = @($ids | Where-Object { $_ -ne $proc.Id })
    Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
    $left = @($children | ForEach-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue } |
        Where-Object ProcessName -In "mpv", "yt-dlp", "deno")
    "helpers left running: $($left.Count) $($left.ProcessName -join ', ')"
}
