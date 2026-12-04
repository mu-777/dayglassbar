#!/usr/bin/env bash
# rec/<lang>-<scene>.mp4 → clean/<lang>-<scene>.mp4: hide what must not appear, re-time to 30 fps CFR.
#   bash tools/explainer-video/mask.sh            (work dir: $DGB_VIDEO_WORK or tools/explainer-video/work)
#
# Two things are painted over (ffmpeg drawbox; coordinates are PHYSICAL pixels of the 2560x1440 capture):
#  1. The taskbar clock — it shows the real time, not the simulated one. Whole clip, every scene.
#  2. The tray menu's "[time simulation]" line (tray.simNotice) — only while that menu is open.
#     Its time window depends on the recording, so re-check SIM_* after re-recording: look at
#     rec/<lang>-settings.mp4 and rec/<lang>-hide.mp4 around 6–10 s (sheet.sh helps) and note when the
#     menu opens/closes. In the hide scene only the FIRST menu has the line (the "hidden" header doesn't).
# Colours: taskbar 0x23292F, menu background 0xFDFDFD (Windows 11 dark taskbar / light menu).
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${DGB_VIDEO_WORK:-$HERE/work}"
mkdir -p "$WORK/clean"

CLOCK="drawbox=x=2385:y=1352:w=165:h=84:color=0x23292F@1:t=fill"
SIMBOX_en="drawbox=x=2072:y=768:w=200:h=38:color=0xFDFDFD@1:t=fill"
SIMBOX_ja="drawbox=x=2078:y=766:w=265:h=42:color=0xFDFDFD@1:t=fill"
# When the tray menu with the "[time simulation]" line is on screen (seconds in rec/*.mp4, 2026-12-04 take).
SIM_en_settings="between(t,6.9,9.5)";  SIM_en_hide="between(t,6.9,9.3)"
SIM_ja_settings="between(t,6.9,9.45)"; SIM_ja_hide="between(t,6.9,9.35)"

enc() { # enc <clip> <filter>
  [ -f "$WORK/rec/$1.mp4" ] || { echo "skip $1 (no rec/$1.mp4)"; return 0; }
  ffmpeg -v error -y -i "$WORK/rec/$1.mp4" -vf "$2,fps=30" -c:v libx264 -preset fast -crf 16 -pix_fmt yuv420p "$WORK/clean/$1.mp4"
  echo "done $1"
}

for l in en ja; do
  for c in hook timelapse hover; do enc "$l-$c" "$CLOCK" & done
  box="SIMBOX_$l"; s="SIM_${l}_settings"; h="SIM_${l}_hide"
  enc "$l-settings" "$CLOCK,${!box}:enable='${!s}'" &
  enc "$l-hide" "$CLOCK,${!box}:enable='${!h}'" &
done
wait
ls -la "$WORK/clean"
