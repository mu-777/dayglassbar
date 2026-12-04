# Records the explainer scenes for one language. Hands off the mouse/keyboard while it runs
# (~5 min for all scenes): it moves the real cursor, opens the tray menu and the settings window.
#   powershell -ExecutionPolicy Bypass -File tools\explainer-video\record.ps1 -lang en
#   powershell -ExecutionPolicy Bypass -File tools\explainer-video\record.ps1 -lang ja -scenes settings
# Output: <work>\rec\<lang>-<scene>.mp4 and check stills in <work>\frames\. See README.md.
param(
  [ValidateSet('en', 'ja')][string]$lang = 'en',
  [ValidateSet('hook', 'timelapse', 'hover', 'settings', 'hide')][string[]]$scenes = @('hook', 'timelapse', 'hover', 'settings', 'hide')
)
$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'lib.ps1')

# Simulated day: Monday 2026-12-07 (any Monday works; the settings template enables Mon–Fri 9–18).
$DAY = '2026-12-07'
$events = @{
  en = '11:00-11:30 Standup;14:00-15:00 Design review;16:00-16:30 1:1 with Alex'
  ja = '11:00-11:30 朝会;14:00-15:00 デザインレビュー;16:00-16:30 1on1'
}[$lang]
$L = Get-Content (Join-Path $HERE "config\layout-$lang.json") -Raw | ConvertFrom-Json

function Reset-Settings {
  $ud = Join-Path $WORK "ud-$lang"
  New-Item -ItemType Directory -Force $ud | Out-Null
  Copy-Item (Join-Path $HERE "config\settings-$lang.json") (Join-Path $ud 'settings.json') -Force
  Remove-Item (Join-Path $ud 'hidden-until') -ErrorAction SilentlyContinue
  # Not a first run: skip the onboarding settings window.
  Set-Content -Path (Join-Path $ud 'onboarded') -Value '1' -Encoding ascii
}
function Park { [void][W32]::SetCursorPos(750, 410) }
function Open-TrayMenu {
  Glide-Click $L.overflow[0] $L.overflow[1] 900; Start-Sleep -Milliseconds 900   # taskbar "^" (hidden icons)
  Glide-Click $L.trayIcon[0] $L.trayIcon[1] 600; Start-Sleep -Milliseconds 1100  # DayGlassBar icon in the flyout
}

# --- prepare: installed app off, autostart entry saved, desktop clear ---
$runKey = Save-RunKey
$installed = Get-Process -Name 'DayGlassBar' -ErrorAction SilentlyContinue | Select-Object -First 1
$installedPath = if ($installed) { $installed.Path } else { $null }
if ($installed) { Get-Process -Name 'DayGlassBar' | Stop-Process -Force; Start-Sleep 1 }
$shell = New-Object -ComObject Shell.Application
$shell.MinimizeAll(); Start-Sleep 1

try {
  Start-Bg $lang
  foreach ($sc in $scenes) {
    Reset-Settings
    switch ($sc) {
      'hook' {
        Start-App $lang "$DAY 10:40" 1 $events; Park
        Start-Rec "$lang-hook"
        Start-Sleep 2; Move-Smooth 590 320 2500; Start-Sleep 2; Move-Smooth 675 380 2500; Start-Sleep 3; Move-Smooth 625 450 2000; Start-Sleep 3
        Stop-Rec
      }
      'timelapse' {
        # 240x: 140 s of recording ≈ 9.3 h of simulated time (08:57 → ~18:17).
        Start-App $lang "$DAY 08:57" 240 $events; [void][W32]::SetCursorPos(850, 600)
        Start-Rec "$lang-timelapse"
        Start-Sleep 140
        Stop-Rec
      }
      'hover' {
        Start-App $lang "$DAY 10:40" 1 $events; Park
        Start-Rec "$lang-hover"
        Start-Sleep 2
        Move-Smooth 1272 160 1400; Start-Sleep 3
        Move-Smooth 1272 410 2200; Start-Sleep 2
        Move-Smooth 1272 540 1300; Start-Sleep 2
        for ($i = 0; $i -lt 8; $i++) { Scroll-Wheel -120; Start-Sleep -Milliseconds 250 }  # click-through: the note behind scrolls
        Start-Sleep 2
        Move-Smooth 850 400 1200; Start-Sleep 3
        Stop-Rec
      }
      'settings' {
        Start-App $lang "$DAY 10:40" 1 $events; Park
        Start-Rec "$lang-settings"
        Start-Sleep 2
        Open-TrayMenu; Shot "$lang-chk-traymenu"
        Glide-Click $L.menuSettings[0] $L.menuSettings[1] 600; Start-Sleep 2.5
        Shot "$lang-chk-settings"
        Glide-Click $L.monEndHour[0] $L.monEndHour[1] 1000; Start-Sleep -Milliseconds 600
        Send-Keys '17'; Start-Sleep 1.5                                                  # Monday end 18:00 → 17:00
        Glide-Click $L.save[0] $L.save[1] 900; Start-Sleep 4
        Move-Smooth 640 400 700; Start-Sleep -Milliseconds 400
        for ($i = 0; $i -lt $L.scrollToAppearance; $i++) { Scroll-Wheel -120; Start-Sleep -Milliseconds 120 }
        Start-Sleep 1.5; Shot "$lang-chk-appearance"
        Glide-Click $L.edgeSelect[0] $L.edgeSelect[1] 800; Start-Sleep 1
        Send-Keys '{UP}'; Start-Sleep -Milliseconds 400; Send-Keys '{UP}'; Start-Sleep -Milliseconds 500; Send-Keys '{ENTER}'; Start-Sleep 1.2  # Edge: Right → Bottom
        Glide-Click $L.save[0] $L.save[1] 900; Start-Sleep 4
        Move-Smooth 650 625 900; Start-Sleep 3
        Stop-Rec
      }
      'hide' {
        Start-App $lang "$DAY 10:40" 1 $events; Park
        Start-Rec "$lang-hide"
        Start-Sleep 2
        Open-TrayMenu
        Glide-Click $L.menuHide[0] $L.menuHide[1] 600; Start-Sleep 4                     # hide until tomorrow
        Open-TrayMenu; Shot "$lang-chk-hidden-menu"
        Glide-Click $L.menuHide[0] $L.menuHide[1] 600; Start-Sleep 3                     # show again
        Move-Smooth 750 410 900; Start-Sleep 2
        Stop-Rec
      }
    }
  }
}
finally {
  Stop-Rec
  Stop-App
  Stop-Bg
  Restore-RunKey $runKey
  if ($installedPath) { Start-Process -FilePath $installedPath | Out-Null }
  $shell.UndoMinimizeALL()
  Remove-Item Env:DAYGLASSBAR_FAKE_NOW, Env:DAYGLASSBAR_TIME_SCALE, Env:DAYGLASSBAR_FAKE_EVENTS -ErrorAction SilentlyContinue
}
