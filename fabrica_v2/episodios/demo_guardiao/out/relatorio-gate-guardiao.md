# Relatorio do gate: PASS

Demo "O nucleo do guardiao", 26.25s, voz do Lucas enviada em MP3 (sem regenerar).

**FPS conferido: 540 = 60.00 fps, 1080 = 60.00 fps.**

Este gate mede tecnica; nao julga gosto nem humor.

| Gate | Resultado | Medida |
|---|---|---|
| auditoria e desta versao da cena | PASS | 1575 de 1575 quadros; hash ff10efaab054 da fonte atual x ff10efaab054 do audit (cinema.js, guardiao.js, maldicao.js, nucleo.js, praca.js, prefeita.js, scene.js, util.js, manifest e biblioteca) |
| 540: formato | PASS | 540x960 h264 yuv420p; aac 198k 48000 Hz 2 canais; 16.3 MB |
| 540: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 1575 quadros decodificados de 1575 / 26.250s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 540: faststart | PASS | ftyp > moov > free > mdat |
| 540: duracao de 25 a 28s e igual a da voz | PASS | arquivo 26.250s, video 26.250s, audio 26.250s; voz 26.250s |
| 1080: formato | PASS | 1080x1920 h264 yuv420p; aac 198k 48000 Hz 2 canais; 40.1 MB |
| 1080: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 1575 quadros decodificados de 1575 / 26.250s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 1080: faststart | PASS | ftyp > moov > free > mdat |
| 1080: duracao de 25 a 28s e igual a da voz | PASS | arquivo 26.250s, video 26.250s, audio 26.250s; voz 26.250s |
| voz ate o fim | PASS | 1a palavra em 0.06s, "vivo!" termina em 25.02s de 26.25s (1.23s de cauda do BOOM); o ASR do MP4 final termina em "meu avo ta vivo" |
| voz inteligivel no MP4 final (Whisper): 51 palavras | PASS | 51/51 iguais ao roteiro na passada longa |
| voz do Lucas original, sem regenerar (so respiros) | PASS | sha256 71ecb925eb02; 977040 amostras comparadas, diferenca max 1/32768; 9 respiros (+4.85s) e cauda em silencio (max 0); fora da conta so 6 ms de fade em cada corte |
| respiros so de 0,15 / 0,4 / 0,7s, nenhum na maldicao | PASS | 0.15s: TRAVOU: / 0.4s: dela. meu. hoje... / 0.7s: nariz... um! curte. quente. brilhava.; corte mais alto a -72.8 dB |
| som do MP4 em sincronia com a mix | PASS | atraso medido 0.00 ms |
| maldicao 14/14, exata e continua | PASS | 14/14 no manifest, de 6.557s a 10.87s, maior pausa 0.08s; ASR do MP4 final: 14/14 seguidas na passada longa |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 8.400s (voz 8.39s, 10 ms), SEGUE 8.867s (voz 8.86s, 7 ms), COMPARTILHA 9.350s (voz 9.34s, 10 ms), CURTE 10.450s (voz 10.44s, 10 ms); todos aparecem apagados antes |
| maldicao: 4 pops ascendentes | PASS | 8.39s x1, 8.86s x1.26, 9.34s x1.587, 10.44s x2 |
| maldicao: mini-Zeca pousa em "pai" | PASS | presente em 246 quadros (1o em 6.98s), "pai" em 7.19s com SFX; so aparece na maldicao |
| soco: punho nunca toca o nariz (vao de um dedo, 0,22 a 0,28 u) | PASS | 394 quadros medidos; menor folga 0.219u em 4.48s; de 1s a 2.68s fica entre 0.250 e 0.250u, final 0.250u; menor folga no soco 0.250u (minimo aceito 0.245u, sem quique) |
| soco: punho parado de fato depois da trava | PASS | 100 passos; maior variacao 0.0000u por quadro (limite 0,002) |
| soco: guardiao vibra fazendo forca com o punho imovel | PASS | peito varia em 100% dos 93 passos (media 0.0052u, max 0.0136u por quadro); punho max 0.0000u |
| soco: motion blur ligado | PASS | 29 quadros com o punho a mais de 0,05u por quadro (pico 0.72u), subquadros de 8 a 10 |
| placa TRAVOU: vira de 0 para 1 na palavra e fica legivel | PASS | 0 de 3.78 a 5.00s, 1 a partir de 5.033s (voz 5.02s); inteira na tela com 1 por 1.02s seguidos, largura max 96% da tela |
| noite: prefeita liga o guardiao elite com a mao na alavanca | PASS | mao a no max 0.0000u da bola em 12.69s (+-0,1s); prefeita em 312 quadros, elite em 100 de 100 quadros de 12.81 a 14.49s |
| Valdir so citado: nenhum personagem alem dos listados | PASS | rostos auditados: zeca, prefeita, avo, elite; robos: avo, null, elite; mini-Zeca so na maldicao; nenhum construtor de boneco Valdir no codigo (zero) |
| nucleo: as duas maos do Zeca encostam nas alcas | PASS | 182 de 182 quadros medidos de 17.03s a 20.07s; pior distancia 0.0460u em 18.38s (limite 0,05) |
| macro: tampa solta e engrenagem em brasa | PASS | tampa solta em 20.600s (alvo 20.59s); brasa 0.80 em 21.87s, de 0.86 a 1.00 ate 23.46s (limite 0,8) |
| twist: golpe final de 0,16s, corte seco e BOOM | PASS | S08a > S08b em 24.517s (alvo 24.51s); BOOM com 5 camadas em 24.51s (1 dB); golpe final de 24.35 a 24.51s; 0 whips no corte |
| clipping: nenhuma peca atravessa outra (SAT, limite 0,005 u) | PASS | zeca_robo folga 0.000u em 1.30s (668 q); zeca_nucleo folga 0.000u em 16.80s (598 q); zeca_caixa folga 0.000u em 16.48s (115 q); prefeita_robo folga 0.000u em 12.07s (312 q); prefeita_alavanca folga 0.000u em 11.70s (312 q); pes folga 0.000u em 0.00s (1178 q); zeca_bancada folga 0.068u em 25.80s (370 q) |
| zero colisao de texto | PASS | 1575 quadros, 1223 com legenda; textos entre si, legenda x textos e legenda x rostos |
| legenda na area segura | PASS | margem esquerda 115px, direita 115px (min 60); topo 1366px, base 1512px (max 1600) |
| legenda de 1 a 2 palavras, a falada em destaque | PASS | 51 palavras conferidas; no max 2 por legenda |
| nenhum plano > 3,3s | PASS | 17 planos; o mais longo e S03b com 3.20s |
| camera sem teleporte dentro do plano | PASS | 1360 passos; mediana 0.0213u, p99 0.105u, max 0.238u (S04b, 13.47s) e 2.44 graus (S07a, 21.03s) por quadro; limites 0,35u e 5 graus; fora da conta 0,11s de cada lado dos cortes (whip-zoom, max 0.22u) |
| camera e pose nunca paradas por mais de 0,15s | PASS | camera: maior parada 0.00s; cabeca e maos do Zeca: 0.00s |
| sombra ativa e cena 3D em todos os quadros | PASS | min 487 cubos com sombra e 955 em cena |
| ANTI-ESTATICO: nenhuma janela de 0,50s congelada (frame-diff a cada 0,25s) | PASS | 0 janelas congeladas de 1545 (com a legenda: 0); serie de 0,25 em 0,25s: min 14.41 em 6.75s, mediana 28.10; em todos os 1560 quadros: min 12.16 em 6.68s, mediana 28.10; janela mais parada em 9.47s (pico 17.82, soma 81.2); limiares 1.5 e 20 |
| ANTI-ESTATICO: controle (quadro parado deste video tem de ser reprovado) | PASS | quadro de 2s parado: reprovado, como deve (diferenca max 0.009, soma max 0.03); quadro de 14s parado: reprovado, como deve (diferenca max 0.014, soma max 0.02); quadro de 23s parado com grao: reprovado, como deve (diferenca max 0.855, soma max 12.94) |
| sem quadro preto | PASS | nenhum |
| voz -14 LUFS, pico -3 dBTP | PASS | -14 LUFS, pico -3.7 dBTP; ajuste geral 0 dB; cama -27.8 LUFS |
| 540: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.7 LUFS, -1.3 dBTP |
| 1080: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.7 LUFS, -1.3 dBTP |
| som ate o fim, sem trecho mudo (> 0,3s abaixo de -50 dB) | PASS | maior trecho mudo 0.00s; nivel minimo -35.6 dB em 4.53s; cauda do BOOM: -9 dB em 25,2s, -17 em 25,7s, -28 em 26,1s |
| voz na frente dos SFX (300 a 4000 Hz, palavra a palavra) | PASS | mediana +9.7 dB; as mais disputadas: vivo! -0.5 dB, curte. 0.7 dB, um! 2.5 dB, dela. 2.9 dB, meu. 2.9 dB (minimo aceito -1 dB, so em pancada no mesmo instante da palavra) |
| roteiro sonoro no tempo da acao | PASS | 28 de 28 momentos com som a ate 11 ms; whips com whoosh: 15 de 15; 164 disparos |
| SFX em todos os planos | PASS | S01a:6 S01b:20 S02a:9 S02b:11 S02c:8 S02d:3 S03a:9 S03b:15 S04a:11 S04b:12 S05:8 S06a:11 S06b:8 S07a:17 S07b:8 S08a:5 S08b:9 |
| SFX: gravacoes reais CC0, todas com credito | PASS | 54 gravacoes usadas, 164 disparos; fora de proposito os 3 da biblioteca feitos em sintetizador (whoosh, plim, boing) |
| codigo sem sorteio, relogio, emoji ou travessao | PASS | 17 arquivos lidos |
| demos antigas e biblioteca voxel intactas (commit 87df409) | PASS | 4 pastas sem diferenca em git diff e git status (demo_voxel_linha_reta, demo_voxel_linha_reta_v4, demo_voxel_linha_reta_v4_voz_lucas, voxel) |
| folhas de contato geradas | PASS | geral a 2 fps ok; por cena 8 de 8 |

## Anti-estatico: frame-diff a cada 0,25s

Media de |f(t+0,25) - f(t)| em niveis de 0 a 255, no MP4 de 540 reduzido a 135x240 em cinza.

Calibracao (3 quadros reais da v4 em cada caso, 4s a 60 fps, H.264 crf 18 medium, sem a faixa da legenda): quadro parado: diferenca de 0,25s ate 0,015 e soma em 0,5s ate 0,04; quadro parado com grao de filme em movimento: ate 0,81 e ate 14,4; quadro empurrado bem devagar (0,75% de zoom a cada 0,25s): nunca menos de 2,2 e 14,8. Limiares: diferenca de 0,25s < 1,5 em TODA a janela de 0,50s (quase 2x o pior parado, abaixo do movimento mais lento) E soma quadro a quadro < 20 na mesma janela (acima do pior parado). As duas juntas = congelado.

| t (s) | sem a faixa da legenda | com a legenda |
|---|---|---|
| 0.00 | 37.89 | 38.69 |
| 0.25 | 40.74 | 43.06 |
| 0.50 | 62.99 | 62.74 |
| 0.75 | 25.78 | 28.92 |
| 1.00 | 26.43 | 28.57 |
| 1.25 | 28.20 | 29.02 |
| 1.50 | 26.92 | 26.09 |
| 1.75 | 26.83 | 27.34 |
| 2.00 | 25.04 | 25.71 |
| 2.25 | 18.30 | 17.79 |
| 2.50 | 66.17 | 67.05 |
| 2.75 | 18.92 | 19.86 |
| 3.00 | 24.14 | 25.85 |
| 3.25 | 25.74 | 26.67 |
| 3.50 | 60.82 | 62.51 |
| 3.75 | 32.11 | 33.59 |
| 4.00 | 25.96 | 25.32 |
| 4.25 | 25.75 | 25.00 |
| 4.50 | 26.48 | 25.58 |
| 4.75 | 63.66 | 64.42 |
| 5.00 | 35.07 | 35.41 |
| 5.25 | 24.14 | 24.23 |
| 5.50 | 25.60 | 25.47 |
| 5.75 | 26.66 | 27.19 |
| 6.00 | 71.52 | 69.72 |
| 6.25 | 33.69 | 33.27 |
| 6.50 | 77.59 | 79.41 |
| 6.75 | 14.41 | 16.12 |
| 7.00 | 19.14 | 18.89 |
| 7.25 | 19.51 | 21.25 |
| 7.50 | 19.49 | 19.87 |
| 7.75 | 27.43 | 29.80 |
| 8.00 | 15.24 | 18.42 |
| 8.25 | 18.92 | 18.93 |
| 8.50 | 16.51 | 16.30 |
| 8.75 | 19.00 | 21.85 |
| 9.00 | 17.58 | 17.06 |
| 9.25 | 22.10 | 23.91 |
| 9.50 | 16.96 | 16.43 |
| 9.75 | 18.05 | 17.31 |
| 10.00 | 18.33 | 21.61 |
| 10.25 | 23.30 | 24.56 |
| 10.50 | 22.56 | 21.55 |
| 10.75 | 23.21 | 22.34 |
| 11.00 | 67.95 | 65.03 |
| 11.25 | 27.50 | 28.47 |
| 11.50 | 27.81 | 27.60 |
| 11.75 | 28.74 | 28.43 |
| 12.00 | 29.55 | 30.89 |
| 12.25 | 28.63 | 28.55 |
| 12.50 | 32.78 | 33.47 |
| 12.75 | 58.87 | 57.17 |
| 13.00 | 29.60 | 31.38 |
| 13.25 | 30.40 | 32.09 |
| 13.50 | 27.77 | 29.20 |
| 13.75 | 25.95 | 26.68 |
| 14.00 | 25.21 | 26.14 |
| 14.25 | 51.37 | 55.95 |
| 14.50 | 41.57 | 45.85 |
| 14.75 | 22.07 | 22.01 |
| 15.00 | 22.33 | 23.52 |
| 15.25 | 23.82 | 23.18 |
| 15.50 | 27.74 | 27.35 |
| 15.75 | 23.84 | 24.29 |
| 16.00 | 42.52 | 41.50 |
| 16.25 | 47.30 | 48.40 |
| 16.50 | 30.31 | 30.35 |
| 16.75 | 30.00 | 31.79 |
| 17.00 | 39.38 | 38.28 |
| 17.25 | 31.09 | 31.87 |
| 17.50 | 28.32 | 26.81 |
| 17.75 | 28.31 | 26.84 |
| 18.00 | 47.98 | 46.33 |
| 18.25 | 31.78 | 31.57 |
| 18.50 | 25.64 | 25.13 |
| 18.75 | 29.38 | 30.09 |
| 19.00 | 28.10 | 27.29 |
| 19.25 | 28.20 | 29.21 |
| 19.50 | 26.04 | 25.33 |
| 19.75 | 39.43 | 37.62 |
| 20.00 | 52.43 | 50.78 |
| 20.25 | 26.77 | 26.66 |
| 20.50 | 31.32 | 29.27 |
| 20.75 | 42.47 | 40.22 |
| 21.00 | 40.08 | 41.87 |
| 21.25 | 36.62 | 36.65 |
| 21.50 | 28.29 | 26.71 |
| 21.75 | 78.19 | 75.17 |
| 22.00 | 60.92 | 57.58 |
| 22.25 | 33.89 | 33.87 |
| 22.50 | 27.57 | 27.91 |
| 22.75 | 27.09 | 28.18 |
| 23.00 | 25.85 | 25.25 |
| 23.25 | 65.17 | 64.22 |
| 23.50 | 33.29 | 34.13 |
| 23.75 | 28.42 | 29.39 |
| 24.00 | 28.65 | 28.56 |
| 24.25 | 57.63 | 58.64 |
| 24.50 | 52.80 | 51.02 |
| 24.75 | 28.92 | 27.85 |
| 25.00 | 17.91 | 18.06 |
| 25.25 | 16.99 | 17.03 |
| 25.50 | 18.20 | 18.02 |
| 25.75 | 18.19 | 18.05 |

SHA-256 demo-guardiao-1080.mp4: `deb9dc358a78b7d9564503c785ae53b57b09843b746ca52c2041666eb437469e`
