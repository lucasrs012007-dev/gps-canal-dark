#!/usr/bin/env bash
# Folhas de contato do MP4 final: geral a 2 fps (60 quadros) e uma por cena (S01 a S08, 12 quadros cada).
set -euo pipefail; cd "$(dirname "$0")/.."; O="${OUT:-out}"; mkdir -p "$O/qa"; V="$O/demo-guardiao-v2-540.mp4"
ffmpeg -nostdin -v error -y -i "$V" -vf "fps=2,scale=216:-1,tile=10x6:padding=6:color=white" -frames:v 1 -q:v 3 "$O/contact-sheet-demo-guardiao-v2.jpg"
node -e "const A=JSON.parse(require('fs').readFileSync('${AUDIT:-out/audit.json}')).info.shots,m={};for(const s of A){const k=s.id.slice(0,3);m[k]??=[s.t0,s.t1];m[k][1]=s.t1}for(const k in m)console.log(k,m[k][0].toFixed(3),(m[k][1]-m[k][0]-.02).toFixed(3))" | while read -r S A D; do ffmpeg -nostdin -v error -y -ss "$A" -t "$D" -i "$V" -vf "fps=12/$D,scale=270:-1,tile=6x2:padding=4:color=white" -frames:v 1 -q:v 3 "$O/qa/$S.jpg"; done
