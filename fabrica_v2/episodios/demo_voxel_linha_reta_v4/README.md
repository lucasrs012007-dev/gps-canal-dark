# Demo voxel v4: "E se você só pudesse andar em linha reta?" + a formiga Cataglyphis

Extensão da v3 aprovada (commit 3359959, pasta `../demo_voxel_linha_reta`, que não foi alterada). 56,35s, 1080x1920, 60 fps.

- Voz: `audio/voice-lax-v4.mp3`, enviada pelo Lucas. Não foi regenerada; só recebeu respiros (`tools/respiros.py`).
- Tempos: tudo sai do `audio-manifest.json` (Whisper com tempo por palavra + bordas reais de silêncio).
- Cena: `scene.js`. Cenários da biblioteca P1 em `../../engine/voxel/`.
- Som: `tools/mix.py`. SFX da v3 lidos da pasta da v3; os 4 novos (vento, chiado, areia, inseto) em `audio/sfx`, todos CC0, com créditos em `creditos.json`.

## Reproduzir

```bash
bash build.sh
```

Saídas em `out/`: `demo-voxel-v4-1080.mp4`, `demo-voxel-v4-540.mp4`, `contact-sheet-voxel-v4-1fps.jpg`, `qa/S01.jpg` a `qa/S12.jpg`, `relatorio-gate-v4.md`.

Variáveis: `TMP_FRAMES=pasta` guarda os quadros; `SKIP_FRAMES=1` reaproveita os quadros; `SKIP_AUDIT=1` reaproveita a auditoria.

## Observação

As specs P1 do Gemini não estavam no repositório nem no histórico disponível; as cenas seguem os beats escritos no pedido da v4.
