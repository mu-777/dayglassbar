#!/usr/bin/env bash
# Contact sheet (2x3 grid of 640px stills) from a recording, for finding cut points / mask windows.
#   bash tools/explainer-video/sheet.sh <out-name> <clip> "t1 t2 t3 t4 t5 t6"
#   e.g. sheet.sh en-settings-menu en-settings "6.5 7 7.5 9 9.5 10"   → <work>/frames/en-settings-menu.png
# <clip> is a basename in rec/ (or clean/ with CLIPDIR=clean). No drawtext: ffmpeg's fontconfig crashes on Windows.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
WORK="${DGB_VIDEO_WORK:-$HERE/work}"
SRC="$WORK/${CLIPDIR:-rec}"; F="$WORK/frames"; mkdir -p "$F"
i=0; ins=""
for t in $3; do
  ffmpeg -v error -y -ss "$t" -i "$SRC/$2.mp4" -frames:v 1 -vf "scale=640:-1" "$F/_s$i.png"
  ins="$ins -i $F/_s$i.png"; i=$((i+1))
done
# shellcheck disable=SC2086
ffmpeg -v error -y $ins -filter_complex "xstack=inputs=$i:layout=0_0|w0_0|w0+w1_0|0_h0|w0_h0|w0+w1_h0" "$F/$1.png"
echo "$F/$1.png"
