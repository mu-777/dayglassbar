# Helpers for automated screen recording of DayGlassBar (dot-sourced by record.ps1).
# Coordinates passed to the cursor helpers are LOGICAL (Windows scaling applied: 200% → 1280x720 on a
# 2560x1440 panel); ffmpeg gdigrab records PHYSICAL pixels (2560x1440). physical = logical x scale.
$HERE  = $PSScriptRoot
$REPO  = (Resolve-Path (Join-Path $HERE '..\..')).Path
$WORK  = if ($env:DGB_VIDEO_WORK) { $env:DGB_VIDEO_WORK } else { Join-Path $HERE 'work' }
$RECDIR = Join-Path $WORK 'rec'
$FRAMES = Join-Path $WORK 'frames'
$ELECTRON = Join-Path $REPO 'node_modules\electron\dist\electron.exe'
New-Item -ItemType Directory -Force $RECDIR, $FRAMES | Out-Null

if (-not ('W32' -as [type])) {
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class W32 {
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(uint f, uint dx, uint dy, int d, UIntPtr e);
  [DllImport("user32.dll")] public static extern bool GetCursorPos(out POINT p);
  [StructLayout(LayoutKind.Sequential)] public struct POINT { public int X; public int Y; }
}
'@
}
Add-Type -AssemblyName System.Windows.Forms

function Get-Cursor { $p = New-Object W32+POINT; [void][W32]::GetCursorPos([ref]$p); return $p }

# Ease-in-out cursor glide (looks like a human hand in the recording).
function Move-Smooth([int]$x, [int]$y, [int]$ms = 700) {
  $p = Get-Cursor; $x0 = $p.X; $y0 = $p.Y
  $steps = [Math]::Max(1, [int]($ms / 12))
  for ($i = 1; $i -le $steps; $i++) {
    $t = $i / $steps; $e = 0.5 - 0.5 * [Math]::Cos([Math]::PI * $t)
    [void][W32]::SetCursorPos([int]($x0 + ($x - $x0) * $e), [int]($y0 + ($y - $y0) * $e))
    Start-Sleep -Milliseconds 12
  }
}
function Click-Left { [W32]::mouse_event(0x02,0,0,0,[UIntPtr]::Zero); Start-Sleep -Milliseconds 60; [W32]::mouse_event(0x04,0,0,0,[UIntPtr]::Zero) }
# Wheel delta must be a signed int (a uint signature fails on negative deltas).
function Scroll-Wheel([int]$delta) { [W32]::mouse_event(0x0800,0,0,$delta,[UIntPtr]::Zero) }
function Glide-Click([int]$x, [int]$y, [int]$ms = 700, [int]$pause = 250) { Move-Smooth $x $y $ms; Start-Sleep -Milliseconds $pause; Click-Left }
function Send-Keys([string]$k) { [System.Windows.Forms.SendKeys]::SendWait($k) }

# Full-screen still for checking coordinates (frames/<name>.png, physical pixels).
function Shot([string]$name) {
  & ffmpeg -v error -y -f gdigrab -draw_mouse 1 -i desktop -frames:v 1 (Join-Path $FRAMES "$name.png")
}

# gdigrab only manages ~19 fps at 2560x1440; mask.sh re-times to 30 fps CFR afterwards.
$script:recProc = $null
function Start-Rec([string]$name) {
  $psi = New-Object System.Diagnostics.ProcessStartInfo
  $psi.FileName = 'ffmpeg'
  $psi.Arguments = "-v error -y -f gdigrab -framerate 30 -draw_mouse 1 -i desktop -c:v libx264 -preset ultrafast -crf 14 -pix_fmt yuv420p `"$(Join-Path $RECDIR "$name.mp4")`""
  $psi.UseShellExecute = $false; $psi.RedirectStandardInput = $true; $psi.CreateNoWindow = $true
  $script:recProc = [System.Diagnostics.Process]::Start($psi)
  Start-Sleep -Milliseconds 1200
}
function Stop-Rec {
  if ($script:recProc) { $script:recProc.StandardInput.Write('q'); $script:recProc.StandardInput.Flush(); [void]$script:recProc.WaitForExit(20000); $script:recProc = $null }
}

# Dev app from repo source against an isolated userData (work\ud-<lang>) with simulated time/events.
# DAYGLASSBAR_FAKE_NOW needs a zero-padded hour ("08:57"); "8:57" silently falls back to real time.
function Start-App([string]$lang, [string]$fakeNow, [double]$scale = 1, [string]$events = '') {
  Stop-App
  $env:DAYGLASSBAR_FAKE_NOW = $fakeNow
  $env:DAYGLASSBAR_TIME_SCALE = "$scale"
  $env:DAYGLASSBAR_FAKE_EVENTS = $events
  Start-Process -FilePath $ELECTRON -ArgumentList '.', "--user-data-dir=$(Join-Path $WORK "ud-$lang")" -WorkingDirectory $REPO | Out-Null
  Start-Sleep -Seconds 4
}
function Stop-App {
  Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object { $_.CommandLine -match 'ud-(en|ja)' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 800
}

# Neutral "Notes" window behind the bar (no personal data on screen). Never use a real browser with a
# temp profile for this: Edge auto-signs into the Windows account and syncs bookmarks/extensions.
function Start-Bg([string]$lang) {
  Stop-Bg
  Start-Process -FilePath $ELECTRON -ArgumentList (Join-Path $HERE 'bg\main.cjs'), "--doc=$lang", "--user-data-dir=$(Join-Path $WORK 'ud-bg')" | Out-Null
  Start-Sleep -Seconds 3
}
function Stop-Bg {
  Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object { $_.CommandLine -like '*explainer-video\bg\main.cjs*' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

# The dev app and the installed app share the autostart entry (HKCU Run "electron.app.DayGlassBar"),
# and the dev app rewrites it on launch. Save it before recording and put it back afterwards.
$RUNKEY = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$RUNNAME = 'electron.app.DayGlassBar'
function Save-RunKey { try { (Get-ItemProperty -Path $RUNKEY -Name $RUNNAME -ErrorAction Stop).$RUNNAME } catch { $null } }
function Restore-RunKey($value) {
  if ($null -eq $value) { Remove-ItemProperty -Path $RUNKEY -Name $RUNNAME -ErrorAction SilentlyContinue }
  else { Set-ItemProperty -Path $RUNKEY -Name $RUNNAME -Value $value }
}
