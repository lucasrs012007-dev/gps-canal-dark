#!/usr/bin/env bash
# Folhas de contato do MP4 final: geral (1 fps) e uma por cena (S01 a S12, 12 quadros cada).
set -euo pipefail; cd "$(dirname "$0")/.."; mkdir -p out/qa; V=out/demo-voxel-v4-voz-lucas-1080.mp4
ffmpeg -v error -y -i out/demo-voxel-v4-voz-lucas-540.mp4 -vf "fps=1,scale=216:-1,tile=10x6:padding=6:color=white" -frames:v 1 -q:v 3 out/contact-sheet-voxel-v4-voz-lucas-1fps.jpg
node -e "const A=JSON.parse(require('fs').readFileSync('out/audit.json')).info.shots,m={};for(const s of A){const k=s.id.slice(0,3);m[k]??=[s.t0,s.t1];m[k][1]=s.t1}for(const k in m)console.log(k,m[k][0].toFixed(3),(m[k][1]-m[k][0]-.02).toFixed(3))" | while read -r S A D; do ffmpeg -nostdin -v error -y -ss "$A" -t "$D" -i out/demo-voxel-v4-voz-lucas-540.mp4 -vf "fps=12/$D,scale=270:-1,tile=6x2:padding=4:color=white" -frames:v 1 -q:v 3 "out/qa/$S.jpg"; done
