#!/usr/bin/env bash
# Render completo a 60 fps: auditoria -> mix -> quadros 1080 -> MP4 1080 e 540 -> folhas de QA -> ASR -> gate. Duracao vem do manifest.
set -euo pipefail; cd "$(dirname "$0")"; T="${TMP_FRAMES:-$(mktemp -d)}"; FPS=$(node -p "JSON.parse(require('fs').readFileSync('audio-manifest.json')).fps"); [ "$FPS" = 60 ] || { echo "FPS deve ser 60"; exit 1; }
[ "${SKIP_AUDIT:-0}" = 1 ] || node render.mjs --audit out/audit.json; python3 tools/mix.py
[ "${SKIP_FRAMES:-0}" = 1 ] || node render.mjs --frames 1080 1920 "$T" 4
enc() { ffmpeg -v error -y -framerate "$FPS" -i "$T/%05d.jpg" -i audio/master-audio.wav -map 0:v -map 1:a -vf "$1" -c:v libx264 -preset medium -crf "$3" -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$2"; }
enc "scale=out_color_matrix=bt709:out_range=tv" out/demo-voxel-v4-voz-lucas-1080.mp4 19 & enc "scale=540:960:flags=lanczos:out_color_matrix=bt709:out_range=tv" out/demo-voxel-v4-voz-lucas-540.mp4 18 & wait
bash tools/folhas.sh & python3 tools/asr_final.py 2>/dev/null & wait; node qa-gate.mjs
