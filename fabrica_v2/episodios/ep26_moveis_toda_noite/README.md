# EP26 — Móveis toda noite (completo, sincronizado)

Vídeo completo 46,733 s (1402 quadros @30fps, 1080x1920) dirigido pelo manifesto de áudio S01–S11.
Parte da demo v3 (`../ep26_moveis_toda_noite_demo/`, intocada).

- Áudio: `audio/master_ep26_nikolas_atempo095.wav` (master fornecido pelo Lucas, 46,727 s, atempo 0.95 — **voz não regenerada**).
- Manifesto: `audio/audio_manifest.json` (texto real da voz).
- Legendas: `timestamps.json` ← `python3 gera_timestamps.py` (texto do manifesto + pausas reais do master, sem Whisper).
- Cena: `scene_ep26.js` (uma sala `roomGroup`, worldState em função de t, flashback S10 é o único salto declarado).

## Timings obrigatórios
| bloco | janela |
|---|---|
| maldição S08 (push-in) | 21,428–26,029 s |
| silêncio da revelação (invasor antes da fala, sem legenda) | 26,029–29,029 s |
| votação S11 POLÍCIA vs CÂMERA + COMENTA EU QUERO + corte seco | 40,682 s → fim |

## Comandos (dentro desta pasta)
```
node render.mjs --stills                 # 40 stills + folhas em qa/
node render.mjs --prova                  # checa os 1402 quadros → qa/prova_metricas.json
node render.mjs --frames 0 1401 1080 1920 out/frames_1080
node render.mjs --final 1080 1920        # mux com o master + gate ffprobe/freezedetect → qa/gate_ffprobe.json
```
Status: **não publicado** (aguarda OK do Lucas).
