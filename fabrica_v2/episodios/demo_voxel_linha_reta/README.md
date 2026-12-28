# Demo voxel 3D: "E se você só pudesse andar em linha reta?"

**V3, 60 fps**: começo novo (trilha amarela e barreira), escada nova e câmeras novas (FOV 46), sobre a movimentação aprovada da v2. Voz e manifest não mudaram. Não postar antes da auditoria (Gemini) e do OK do Lucas.
Se uma cena degradar, ela volta para a v2: `out/demo-voxel-v2-1080.mp4`, intacta (código no commit a3b9aea). A v1 está no commit 12b77ad.

| Arquivo | Função |
|---|---|
| `audio/voice-lax.mp3` | Voz oficial enviada pelo Lucas. Não regenerar. |
| `audio/alinhamento-base.json` | Tempos por palavra da voz original (`tools/alinhar.py`). |
| `audio/voice-lax-respiros.wav`, `audio-manifest.json` | Voz com pausas entre frases e tempos atualizados (`tools/respiros.py`). Única fonte de tempo da cena, dos SFX e do gate. |
| `audio/master-audio.wav`, `sfx-map.json` | Mix 48 kHz e lista de disparos (`tools/mix.py`). As pisadas vêm da animação. |
| `audio/sfx/creditos.json` | Origem e licença (CC0) de cada gravação. |
| `vox.js`, `scene.js`, `player.html` | Biblioteca voxel, Zeca articulado (IK nas pernas, boné amassável, colisor) e cenas. |
| `render.mjs`, `build.sh` | Render determinístico quadro a quadro, encode, folha 1 fps e gate. |
| `qa-gate.mjs` | Gate PASS/FAIL; grava `out/relatorio-gate-v3.md`. |
| `tools/ref-v2-poses.json` | Poses e câmeras da v2; o gate prova que cama, maldição e movimentos aprovados não mudaram. |

Refazer tudo (requer ffmpeg, Playwright, numpy e faster-whisper):
`python3 tools/alinhar.py && python3 tools/respiros.py && node render.mjs --audit out/audit.json && python3 tools/mix.py && ./build.sh`

Exceções autorizadas só para esta demo: voz Lax no lugar da Nikolas e visual voxel 3D no lugar do contorno 2D.
