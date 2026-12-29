# Demo piloto "O Nucleo do Guardiao" (gancho + twist)

Demo para aprovacao. Nao postar sem OK do Lucas.

- 26,25 s, 60 fps, 1080x1920 e 540x960. Voz: a gravacao do Lucas (`audio/voice-lucas-demo.mp3`), so com respiros editados.
- Cena 100% procedural (Three.js voxel). O tempo vem do `audio-manifest.json`; nada e sorteado, o mesmo quadro sai sempre igual.
- Reusa `fabrica_v2/engine/voxel` (Zeca e vox) sem alterar. A maldicao foi portada da v4.

| Tempo | Plano | O que acontece |
|---|---|---|
| 0,0 a 2,7 | S01a, S01b | Guardiao arma e solta o soco; o punho morre a 0,25 u do nariz |
| 2,7 a 6,6 | S02a a S02d | Curto no peito, placa TRAVOU vira de 0 para 1, Zeca olha para a camera |
| 6,6 a 11,1 | S03a, S03b | Maldicao, mini-Zeca e 4 botoes |
| 11,1 a 14,5 | S04a, S04b | Noite: a prefeita liga o guardiao de elite |
| 14,5 a 16,3 | S05 | Falta o do Zeca: peito vazio com engrenagem gravada |
| 16,3 a 20,1 | S06a, S06b | Caixa do Valdir (so o nome) e o nucleo quente |
| 20,1 a 23,5 | S07a, S07b | Macro: a tampa do raio cai e mostra a engrenagem em brasa |
| 23,5 a 26,25 | S08a, S08b | Suspense, golpe final de 0,16 s, corte seco: o guardiao do avo acorda |

## Cinetica

- Camera empurra 3,5% a cada 0,25 s em todo plano; trocas com whip-zoom de 0,22 s, menos no twist (corte seco).
- Acoes em 3 tempos (antecipa, age, passa do ponto). O soco e a excecao: freia em exponencial ate parar, sem quique.
- Depois da trava, o corpo do guardiao vibra em sin(55t) e o punho fica imovel.
- Neve em 2 profundidades, que some na frente de rosto, placa e botao.

## Refazer

```bash
bash build.sh
```

Auditoria, mix, quadros, MP4, folhas, ASR e gate. `SKIP_AUDIT=1`, `SKIP_FRAMES=1` e `TMP_FRAMES=<pasta>` pulam etapas. Precisa de Playwright com Chromium, ffmpeg e faster-whisper.

SFX: gravacoes CC0, com autor e link em `audio/sfx/creditos.json`.
