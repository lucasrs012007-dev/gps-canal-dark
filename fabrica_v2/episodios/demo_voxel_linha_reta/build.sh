#!/usr/bin/env bash
# Render completo a 60 fps: quadros 1080 -> MP4 1080 e 540 -> folha 1fps -> ASR -> gate. Duracao vem do manifest.
set -euo pipefail; cd "$(dirname "$0")"; T="${TMP_FRAMES:-$(mktemp -d)}"; FPS=$(node -p "JSON.parse(require('fs').readFileSync('audio-manifest.json')).fps"); [ "$FPS" = 60 ] || { echo "FPS deve ser 60"; exit 1; }
[ "${SKIP_FRAMES:-0}" = 1 ] || node render.mjs --frames 1080 1920 "$T" 4
enc() { ffmpeg -v error -y -framerate "$FPS" -i "$T/%05d.jpg" -i audio/master-audio.wav -map 0:v -map 1:a -vf "$1" -c:v libx264 -preset "$3" -crf 18 -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 192k -ar 48000 -movflags +faststart "$2"; }
enc "scale=out_color_matrix=bt709:out_range=tv" out/demo-voxel-v3-1080.mp4 medium & enc "scale=540:960:flags=lanczos:out_color_matrix=bt709:out_range=tv" out/demo-voxel-v3-540.mp4 medium & wait
ffmpeg -v error -y -i out/demo-voxel-v3-1080.mp4 -vf "fps=1,scale=240:-1,tile=7x4:padding=6:color=white" -frames:v 1 -q:v 3 out/contact-sheet-voxel-v3-1fps.jpg
python3 tools/asr_final.py 2>/dev/null; node qa-gate.mjs
