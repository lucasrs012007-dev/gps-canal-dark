# Demo voxel 3D: "E se você só pudesse andar em linha reta?"

**V2, 60 fps**, guiada pela voz real (Lax, a mesma gravação da v1, com respiros). Não postar antes da auditoria (Gemini) e do OK do Lucas.
Se a v2 ficar grotesca, o Gemini reprova e voltamos à v1: `out/demo-voxel-1080.mp4`, intacta (código no commit 12b77ad).

| Arquivo | Função |
|---|---|
| `audio/voice-lax.mp3` | Voz oficial enviada pelo Lucas. Não regenerar. |
| `audio/alinhamento-base.json` | Tempos por palavra da voz original (`tools/alinhar.py`). |
| `audio/voice-lax-respiros.wav`, `audio-manifest.json` | Voz com pausas entre frases e tempos atualizados (`tools/respiros.py`). Única fonte de tempo da cena, dos SFX e do gate. |
| `audio/master-audio.wav`, `sfx-map.json` | Mix 48 kHz e lista de disparos (`tools/mix.py`). As pisadas vêm da animação. |
| `audio/sfx/creditos.json` | Origem e licença (CC0) de cada gravação. |
| `vox.js`, `scene.js`, `player.html` | Biblioteca voxel, Zeca articulado (IK nas pernas, boné amassável, colisor) e cenas. |
| `render.mjs`, `build.sh` | Render determinístico quadro a quadro, encode, folha 1 fps e gate. |
| `qa-gate.mjs` | Gate PASS/FAIL; grava `out/relatorio-gate-v2.md`. |

Refazer tudo (requer ffmpeg, Playwright, numpy e faster-whisper):
`python3 tools/alinhar.py && python3 tools/respiros.py && node render.mjs --audit out/audit.json && python3 tools/mix.py && ./build.sh`

Exceções autorizadas só para esta demo: voz Lax no lugar da Nikolas e visual voxel 3D no lugar do contorno 2D.
