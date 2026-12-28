# Demo voxel 3D: "E se você só pudesse andar em linha reta?"

Demo curta guiada pela voz real (Lax, 22,831 s). Não postar antes da auditoria (Gemini) e do OK do Lucas.

| Arquivo | Função |
|---|---|
| `audio/voice-lax.mp3` | Voz oficial enviada pelo Lucas. Não regenerar. |
| `audio-manifest.json` | Tempos por palavra e cue points (`tools/alinhar.py`). Única fonte de tempo da cena, dos SFX e do gate. |
| `audio/master-audio.wav`, `sfx-map.json` | Mix 48 kHz e lista de disparos (`tools/mix.py`). |
| `audio/sfx/creditos.json` | Origem e licença (CC0) de cada gravação. |
| `vox.js`, `scene.js`, `player.html` | Biblioteca voxel, Zeca articulado, 8 cenários e 15 planos. |
| `render.mjs`, `build.sh` | Render determinístico quadro a quadro, encode, folha 1 fps e gate. |
| `qa-gate.mjs` | Gate PASS/FAIL; grava `out/relatorio-gate.md`. |

Refazer tudo a partir da voz: `python3 tools/alinhar.py && python3 tools/mix.py && ./build.sh` (requer ffmpeg, Playwright, numpy e faster-whisper).

Exceções autorizadas só para esta demo: voz Lax no lugar da Nikolas e visual voxel 3D no lugar do contorno 2D.
