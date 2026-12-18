# EP26 — Móveis toda noite (v2: correção sync + CTAs + 60 fps real)

Vídeo completo 46,733 s, **60 fps reais** (2804 quadros, cena em tempo contínuo), 1080x1920 + versão leve 540x960.
Parte da demo v3 (`../ep26_moveis_toda_noite_demo/`, intocada).

## Áudio (voz NÃO regenerada)
- Master v1 `audio/master_ep26_nikolas_atempo095.wav` tinha os silêncios do manifesto inseridos por estimativa
  proporcional, no meio de palavras ("se|gue" partido pelo silêncio de 3 s, "Às três | estalou", "a saí|da").
- `python3 realinha_audio.py` → `audio/master_ep26_nikolas_realinhado.wav` (mesmas amostras da voz):
  tira os zeros inseridos → fala contínua → palavras do ASR local (`audio/asr_fala_continua.json`, faster-whisper)
  → reinsere as pausas SÓ nos vales de energia entre frases, com âncoras exatas:
  fim de "curte" = 26,029 s, silêncio da revelação 26,029–29,029 s, "Se fosse" (S11) em 40,7 s, total 46,727 s.
- Gera também `timestamps.json` (texto do manifesto palavra a palavra; 1ª palavra após cada pausa = onset de energia)
  e `audio/audio_manifest_realinhado.json` (com `pausas_inseridas` e `fala_ini/fala_fim`).

## Timings obrigatórios
| bloco | janela |
|---|---|
| maldição S08 inteira + CTA1 (selo, ícones por palavra, aponta pra lente, luz vinho, garras, push-in) | 21,428–26,029 s |
| silêncio da revelação (invasor sobe antes da fala, sem legenda) | 26,029–29,029 s |
| voto S11: "1 OU 2?" dominante + cards na fala; "COMENTA EU QUERO!" só no fechamento; corte seco | 40,682 s → fim |

## Comandos (dentro desta pasta)
```
python3 realinha_audio.py                # (só se mudar o master) master realinhado + timestamps
node render.mjs --stills                 # stills (meio de cada segmento + beats dos CTAs) + folhas em qa/
node render.mjs --prova                  # checa os 2804 quadros → qa/prova_metricas.json (inclui SYNC, CTA1, hierarquia CTA2)
node render.mjs --frames 0 2803 1080 1920 out/frames_1080
node render.mjs --final 1080 1920        # mux + gates (ffprobe, 60fps real/movimento, versão 540x960) → qa/gate_ffprobe.json
```
Gate de sync do áudio: `qa/gate_sync_legenda.json` (ASR local no master realinhado vs timestamps).
## Emenda do fechamento ("COMENTA 1 OU 2")
Só o final foi trocado: quadros 0–2561 copiados do MP4 do commit 27a1847 (cópia de stream até o keyframe 42,700 s),
cauda reencodada a partir dos JPGs originais + 74 quadros re-renderizados (45,5 s→fim); áudio copiado sem mexer.
Prova: `qa/gate_emenda.json`, `qa/emenda/`.

Status: **não publicado** (aguarda OK do Lucas + auditoria Gemini).
