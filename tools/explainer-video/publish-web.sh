#!/usr/bin/env bash
# Copies the exported SHORT videos into the LP (web/public/assets/video/) with a real-screen poster.
#   bash tools/explainer-video/publish-web.sh
# - demo-<lang>.mp4: stream copy with +faststart (StepCut writes the moov atom at the end; the LP
#   streams it, so move it to the front). No re-encode.
# - demo-<lang>-poster.jpg: the labelled full-desktop frame of the short's "anatomy" step (not the
#   first frame — that is the title card). Rendered with the StepCut CLI so the labels are included.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${DGB_VIDEO_WORK:-$HERE/work}"
OUT="$HERE/../../web/public/assets/video"
POSTER_STEP=anatomy; POSTER_TIME=5
CLI="$(ls "$HOME"/.claude/plugins/cache/stepcut/stepcut/*/skills/edit-project/scripts/run-cli.sh 2>/dev/null | tail -1)"
DATA="$HOME/.claude/plugins/data/stepcut-stepcut"
[ -n "$CLI" ] || { echo "StepCut plugin (run-cli.sh) not found"; exit 1; }
mkdir -p "$OUT" "$WORK/frames"
for l in en ja; do
  ffmpeg -v error -y -i "$WORK/dayglassbar-short-$l.mp4" -c copy -movflags +faststart "$OUT/demo-$l.mp4"
  bash "$CLI" frame "$DATA" "$WORK/dayglassbar-short-$l.stepcut.json" --step "$POSTER_STEP" --time "$POSTER_TIME" \
    --out "$WORK/frames/poster-$l.png" >/dev/null
  ffmpeg -v error -y -i "$WORK/frames/poster-$l.png" -q:v 4 "$OUT/demo-$l-poster.jpg"
done
ls -la "$OUT"
