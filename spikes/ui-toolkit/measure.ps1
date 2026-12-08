#Requires -Version 7
# Starts each prototype, measures private memory and exe size, and captures its window.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$shots = Join-Path $root 'shots'
New-Item -ItemType Directory -Force -Path $shots | Out-Null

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
}
'@
# Without this, the window rectangle is scaled down and the capture is cut off.
[void][Win32Window]::SetProcessDPIAware()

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

$names = 'egui', 'slint', 'iced'
$results = foreach ($name in $names) {
    $exe = Join-Path $root "$name/target/release/ui-$name.exe"
    if (-not (Test-Path $exe)) { throw "Missing $exe. Run cargo build --release in $name first." }

    $proc = Start-Process -FilePath $exe -PassThru
    try {
        Start-Sleep -Seconds 12
        $proc.Refresh()
        $counter = Get-CimInstance -ClassName Win32_PerfRawData_PerfProc_Process -Filter "IDProcess=$($proc.Id)"
        $memMB = [math]::Round($counter.WorkingSetPrivate / 1MB, 1)

        $png = Join-Path $shots "$name.png"
        $printed = Save-WindowShot -Hwnd ([IntPtr]$proc.MainWindowHandle) -Path $png

        [pscustomobject]@{
            Name      = $name
            PrivateMB = $memMB
            ExeMB     = [math]::Round((Get-Item $exe).Length / 1MB, 2)
            Printed   = $printed
            Png       = $png
        }
    }
    finally {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 1
    }
}

$results | Format-Table Name, PrivateMB, ExeMB, Printed -AutoSize
$results | ForEach-Object { Write-Output "$($_.Name): private $($_.PrivateMB) MB, exe $($_.ExeMB) MB, $($_.Png)" }
