# Demo voxel v4 com a voz do Lucas

Mesma animação da v4 (commit c65c9fe): `player.html` carrega o `scene.js` de `../demo_voxel_linha_reta_v4`, sem cópia e sem edição. Aqui só mudam voz, tempos, legenda e mix.

- Voz: `audio/voice-lucas-v4.mp3` (46,21s), enviada pelo Lucas, sem regenerar.
- Respiros: 0,15 / 0,4 / 0,7s (`tools/respiros.py`), sempre fora da maldição.
- A voz diz "sai até 200 metros" e "copiou na hora"; a legenda segue a voz (147 palavras). A v4 com voz Lax dizia "sai a até" e "copiou o truque".
- O `audio-manifest.json` tem um marcador mudo depois de "caminho.": a cena lê algumas palavras por posição e o roteiro anterior tinha 148. Ele não aparece na legenda.

## Reproduzir

```bash
bash build.sh
```

Saídas em `out/`: `demo-voxel-v4-voz-lucas-1080.mp4`, `demo-voxel-v4-voz-lucas-540.mp4`, `contact-sheet-voxel-v4-voz-lucas-1fps.jpg`, `qa/S01.jpg` a `qa/S12.jpg`, `relatorio-gate-v4-voz-lucas.md`.
