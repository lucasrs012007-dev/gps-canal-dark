# Relatorio do gate: PASS

Demo "O nucleo do guardiao" v2, 29.78s, voz do Lucas (voice-lucas-v2.mp3) (sem regenerar).

**FPS conferido: 540 = 60.00 fps, 1080 = 60.00 fps.**

Este gate mede tecnica; nao julga gosto nem humor.

| Gate | Resultado | Medida |
|---|---|---|
| auditoria e desta versao da cena | PASS | 1787 de 1787 quadros; hash 2e24bb16764b da fonte atual x 2e24bb16764b do audit (boca.js, cinema.js, guardiao.js, maldicao.js, nucleo.js, praca.js, prefeita.js, scene.js, util.js, vento.js, manifest e biblioteca) |
| 540: formato | PASS | 540x960 h264 yuv420p; aac 313k 48000 Hz 2 canais; 21.3 MB |
| 540: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 1787 quadros decodificados de 1787 / 29.783s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 540: faststart | PASS | ftyp > moov > free > mdat |
| 540: duracao de 28 a 32s e igual a da voz | PASS | arquivo 29.783s, video 29.783s, audio 29.783s; voz 29.783s |
| 1080: formato | PASS | 1080x1920 h264 yuv420p; aac 313k 48000 Hz 2 canais; 50.9 MB |
| 1080: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 1787 quadros decodificados de 1787 / 29.783s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 1080: faststart | PASS | ftyp > moov > free > mdat |
| 1080: duracao de 28 a 32s e igual a da voz | PASS | arquivo 29.783s, video 29.783s, audio 29.783s; voz 29.783s |
| voz ate o fim | PASS | 1a palavra em 0.09s, "avo" termina em 28.34s de 29.78s (1.44s de golpe e BOOM); o ASR do MP4 final termina em "marca do meu avo" |
| voz inteligivel no MP4 final (Whisper): 61 palavras | PASS | 61/61 iguais ao roteiro na passada longa; "" saiu "assim", recorte por 2 modelos: silaba engolida que ja vem assim no MP3 original (ressalva) ({"medium":"a prefeita ligou assim o guardiao dela","turbo":"a prefeita ligou a ser guardiao dela"}) |
| voz do Lucas original, sem regenerar (so respiros) | PASS | sha256 53cfa6e62b39; 1087928 amostras comparadas, diferenca max 1/32768; 6 respiros (+6.00s) e cauda em silencio (max 0); fora da conta so 6 ms de fade em cada corte |
| respiros so em silencio, nenhum na maldicao | PASS | dele. +1.5s (corte a -73.4 dB), nariz. +1.7s (corte a -78 dB), TRAVOU: +0.5s (corte a -92.7 dB), um! +1.7s (corte a -92.7 dB), soltou. +0.3s (corte a -72.6 dB), Engrenagem. +0.3s (corte a -75.3 dB) |
| som do MP4 em sincronia com a mix | PASS | atraso medido 0.00 ms |
| maldicao 14/14, exata e continua | PASS | 14/14 no manifest, de 11.93s a 16.08s, maior pausa 0.10s; ASR do MP4 final: 14/14 seguidas na passada longa |
| maldicao entre 40 e 50% da duracao | PASS | comeca em 40.1%, meio em 47.0%, termina em 54.0%: a fala dura 4.15s e 10% do video sao 2.98s, entao ela nao cabe inteira na faixa; criterio: comeco e meio dentro |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 13.683s (voz 13.68s, 3 ms), SEGUE 14.167s (voz 14.16s, 7 ms), COMPARTILHA 14.733s (voz 14.72s, 13 ms), CURTE 15.650s (voz 15.64s, 10 ms); todos aparecem apagados antes |
| maldicao: 4 pops ascendentes | PASS | 13.68s x1, 14.16s x1.26, 14.72s x1.587, 15.64s x2 |
| maldicao: mini-Zeca pousa em "pai" | PASS | presente em 235 quadros (1o em 12.37s), "pai" em 12.58s com SFX; so aparece na maldicao |
| soco: punho nunca toca o nariz (vao de um dedo, 0,22 a 0,28 u) | PASS | 716 quadros medidos; menor folga 0.250u em 4.30s; de 4.3s a 7.77s fica entre 0.250 e 0.250u, final 0.250u; menor folga no soco 0.250u (minimo aceito 0.245u, sem quique) |
| soco: punho parado de fato depois da trava | PASS | 208 passos; maior variacao 0.0000u por quadro (limite 0,002) |
| soco: guardiao vibra fazendo forca com o punho imovel | PASS | peito varia em 100% dos 121 passos (media 0.0104u, max 0.0241u por quadro); punho max 0.0000u |
| vento nos 2 punhos e no golpe final: bone, cachecol e particulas | PASS | 1o punho (0.79s): vento 0.82, bone inclina 14 graus, cachecol levanta 63 graus, choque + riscos + rasteira + suor; 2o punho (4.3s): vento 1.50, bone inclina 21 graus, cachecol levanta 82 graus, choque + riscos + rasteira + suor; golpe final (28.75s): vento 1.42, bone inclina 22 graus, cachecol levanta 81 graus, choque + riscos + rasteira + suor |
| Zeca com medo junto do soco: tremor, recuo e olho arregalado | PASS | 1o punho: cabeca anda 0.11u, treme em 81% dos quadros, olho abre 1.74x; 2o punho: cabeca anda 0.27u, treme em 100% dos quadros, olho abre 1.65x; golpe final: cabeca anda 0.43u, treme em 96% dos quadros, olho abre 1.70x |
| som de vento grave em cada punho e no golpe | PASS | 4 camadas, a mais forte a 6 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) |
| 1o punho acerta o boneco de neve, nunca o Zeca | PASS | folga minima punho e corpo do robo x Zeca 0.166u em 143 quadros; Zeca x boneco 0.021u |
| soco: motion blur ligado | PASS | 43 quadros com o punho a mais de 0,05u por quadro (pico 0.73u), subquadros de 4 a 10 |
| placa TRAVOU: vira de 0 para 1 na palavra e fica legivel | PASS | 0 de 7.90 a 9.38s, 1 a partir de 9.417s (voz 9.41s); inteira na tela com 1 por 1.00s seguidos, largura max 91% da tela |
| noite: prefeita liga o guardiao elite com a mao na alavanca | PASS | mao a no max 0.0000u da bola em 17.3s (+-0,1s); prefeita em 357 quadros, elite em 204 de 204 quadros de 17.42 a 20.82s |
| Valdir so citado: nenhum personagem alem dos listados | PASS | rostos auditados: zeca, prefeita, avo, elite; robos: avo, null, elite; mini-Zeca so na maldicao; nenhum construtor de boneco Valdir no codigo (zero) |
| continuidade: so o elite da noite ate o corte final | PASS | 809 de 809 quadros com o elite e sem o guardiao velho; cabeca, peito ou punho na tela em 477 de 477 quadros abertos e 206 de 332 nos closes do nucleo; anda sem pular (max 0.161u por quadro) |
| nucleo: as duas maos do Zeca nas alcas, da caixa ao ultimo quadro | PASS | 494 de 494 quadros medidos de 21.54s ao fim; pior distancia 0.0424u em 22.42s (limite 0,05) |
| tampa solta, cai na neve e revela a engrenagem com a marca | PASS | solta em 24.533s (alvo 24.52s); fica deitada na neve a 0.031 a 0.038u do chao ate o fim; marca apagada ate 26.7s, acesa a partir de 26.82s e em 139 de 139 quadros depois da palavra "marca" |
| misterio: nada diz nem mostra que o avo esta vivo | PASS | ultima palavra "avô."; nenhuma palavra ou legenda "vivo"; depois de 27.76s so Zeca e elite em cena |
| golpe final de 0,16s, corte seco e BOOM | PASS | punho do elite de 28.59 a 28.75s (0.16s): pico de 40.02 u/s contra 0.16 antes; S08a > S08b em 28.750s sem whip; BOOM com 5 camadas (1 dB); no corte final o punho esta a 0.72u do nariz e nunca encosta (min 0.72u) |
| lip-sync: boca abre em cada palavra e fecha no silencio | PASS | 55 de 61 palavras com quem fala em cena, 55 abrem a boca; 757 quadros de silencio, 0 com boca aberta; 0 quadros com a boca errada falando; abertura varia 0.18u em media dentro da palavra |
| emocao separada da boca: olho e sobrancelha mudam sozinhos | PASS | com a boca fechada (850 quadros) o rosto ainda muda em 200; correlacao entre abertura da boca e do olho 0.05 (independente abaixo de 0,35) |
| clipping: nenhuma peca atravessa outra (SAT, limite 0,005 u) | PASS | zeca_elite folga 0.086u em 29.72s (602 q); nucleo_elite folga 0.021u em 29.58s (537 q); boneco_zeca folga 0.021u em 0.23s (48 q); zeca_robo folga 0.000u em 4.72s (716 q); zeca_nucleo folga 0.000u em 22.53s (537 q); zeca_caixa folga 0.000u em 21.27s (84 q); prefeita_robo folga 0.000u em 16.98s (357 q); prefeita_alavanca folga 0.000u em 20.13s (357 q); pes folga 0.000u em 0.00s (1396 q) |
| zero colisao de texto | PASS | 1787 quadros, 1056 com legenda; textos entre si, legenda x textos e legenda x rostos |
| legenda na area segura | PASS | margem esquerda 115px, direita 115px (min 60); topo 1366px, base 1512px (max 1600) |
| legenda some ate 0,08s depois da palavra, nada pendurado no silencio | PASS | legenda mais atrasada 0.077s depois do fim da palavra (22.42s); 0 palavras sem legenda (0 quadros); quadro 0 ja mostra "NENHUM"; sem tarja: so contorno |
| legenda de 1 a 2 palavras, a falada em destaque | PASS | 61 palavras conferidas; no max 2 por legenda |
| nenhum plano > 3,3s | PASS | 23 planos; o mais longo e S04b com 3.06s |
| camera sem teleporte dentro do plano | PASS | 1496 passos; mediana 0.0233u, p99 0.133u, max 0.292u (S01a, 0.83s) e 4.08 graus (S07c, 27.25s) por quadro; limites 0,35u e 5 graus; fora da conta 0,11s de cada lado dos cortes (whip-zoom, max 0.25u) |
| camera e pose nunca paradas por mais de 0,15s | PASS | camera: maior parada 0.00s; cabeca e maos do Zeca: 0.00s |
| sombra ativa e cena 3D em todos os quadros | PASS | min 508 cubos com sombra e 976 em cena |
| ANTI-ESTATICO: nenhuma janela de 0,50s congelada (frame-diff a cada 0,25s) | PASS | 0 janelas congeladas de 1757 (com a legenda: 0); serie de 0,25 em 0,25s: min 15.13 em 12.00s, mediana 30.10; em todos os 1772 quadros: min 15.07 em 13.33s, mediana 30.07; janela mais parada em 13.65s (pico 18.24, soma 106.2); limiares 1.5 e 20 |
| ANTI-ESTATICO: controle (quadro parado deste video tem de ser reprovado) | PASS | quadro de 2s parado: reprovado, como deve (diferenca max 0.014, soma max 0.08); quadro de 14s parado: reprovado, como deve (diferenca max 0.014, soma max 0.07); quadro de 26s parado com grao: reprovado, como deve (diferenca max 0.890, soma max 13.04) |
| sem quadro preto | PASS | nenhum |
| voz -14 LUFS, pico -3 dBTP | PASS | -14 LUFS, pico -3.1 dBTP; ajuste geral 0 dB; cama -27.9 LUFS |
| 540: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.8 LUFS, -1.6 dBTP |
| 1080: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.8 LUFS, -1.6 dBTP |
| som ate o fim, sem trecho mudo (> 0,3s abaixo de -50 dB) | PASS | maior trecho mudo 0.00s; nivel minimo -36.8 dB em 10.92s; cauda do BOOM: -11 dB em 29,0s, -12 em 29,4s, -24 em 29,6s |
| voz na frente dos SFX (300 a 4000 Hz, palavra a palavra) | PASS | mediana +9.3 dB; as mais disputadas: quente. 0.6 dB, o 1.6 dB, O 2.2 dB, disse. 2.2 dB, soltou. 2.4 dB (minimo aceito -1 dB, so em pancada no mesmo instante da palavra) |
| roteiro sonoro no tempo da acao | PASS | 35 de 35 momentos com som a ate 11 ms; whips com whoosh: 21 de 21; 217 disparos |
| SFX em todos os planos | PASS | S01a:15 S01b:4 S01c:4 S01d:8 S02a:20 S02b:3 S02c:8 S03a:11 S03b:8 S03c:8 S04a:9 S04b:15 S05a:13 S05b:8 S05c:4 S05d:3 S06a:10 S06b:9 S07a:22 S07b:9 S07c:16 S08a:11 S08b:12 |
| SFX: gravacoes reais CC0, todas com credito | PASS | 54 gravacoes usadas, 217 disparos; fora de proposito os 3 da biblioteca feitos em sintetizador (whoosh, plim, boing) |
| codigo sem sorteio, relogio, emoji ou travessao | PASS | 18 arquivos lidos |
| demo v1, demos antigas e biblioteca voxel intactas (commit 2290b25) | PASS | 5 pastas sem diferenca em git diff e git status (demo_guardiao, demo_voxel_linha_reta, demo_voxel_linha_reta_v4, demo_voxel_linha_reta_v4_voz_lucas, voxel) |
| folhas de contato geradas | PASS | geral a 2 fps ok; por cena 8 de 8 |

## Anti-estatico: frame-diff a cada 0,25s

Media de |f(t+0,25) - f(t)| em niveis de 0 a 255, no MP4 de 540 reduzido a 135x240 em cinza.

Calibracao (3 quadros reais da v4 em cada caso, 4s a 60 fps, H.264 crf 18 medium, sem a faixa da legenda): quadro parado: diferenca de 0,25s ate 0,015 e soma em 0,5s ate 0,04; quadro parado com grao de filme em movimento: ate 0,81 e ate 14,4; quadro empurrado bem devagar (0,75% de zoom a cada 0,25s): nunca menos de 2,2 e 14,8. Limiares: diferenca de 0,25s < 1,5 em TODA a janela de 0,50s (quase 2x o pior parado, abaixo do movimento mais lento) E soma quadro a quadro < 20 na mesma janela (acima do pior parado). As duas juntas = congelado.

| t (s) | sem a faixa da legenda | com a legenda |
|---|---|---|
| 0.00 | 22.46 | 24.61 |
| 0.25 | 21.36 | 22.63 |
| 0.50 | 25.05 | 27.06 |
| 0.75 | 53.91 | 52.72 |
| 1.00 | 75.07 | 75.16 |
| 1.25 | 45.74 | 46.09 |
| 1.50 | 74.41 | 76.23 |
| 1.75 | 28.32 | 27.37 |
| 2.00 | 28.88 | 30.70 |
| 2.25 | 73.40 | 70.13 |
| 2.50 | 26.63 | 26.59 |
| 2.75 | 24.58 | 24.49 |
| 3.00 | 29.91 | 29.37 |
| 3.25 | 26.68 | 25.63 |
| 3.50 | 25.15 | 23.76 |
| 3.75 | 65.65 | 66.23 |
| 4.00 | 29.60 | 28.69 |
| 4.25 | 35.49 | 36.51 |
| 4.50 | 35.81 | 37.03 |
| 4.75 | 31.40 | 31.92 |
| 5.00 | 58.49 | 59.61 |
| 5.25 | 27.46 | 26.40 |
| 5.50 | 25.80 | 24.29 |
| 5.75 | 25.03 | 26.07 |
| 6.00 | 22.09 | 22.53 |
| 6.25 | 63.54 | 65.37 |
| 6.50 | 19.97 | 21.42 |
| 6.75 | 24.38 | 25.29 |
| 7.00 | 25.48 | 26.37 |
| 7.25 | 19.69 | 20.53 |
| 7.50 | 28.52 | 28.89 |
| 7.75 | 66.63 | 67.73 |
| 8.00 | 22.10 | 22.18 |
| 8.25 | 25.46 | 27.26 |
| 8.50 | 26.28 | 25.79 |
| 8.75 | 25.75 | 25.32 |
| 9.00 | 36.43 | 36.81 |
| 9.25 | 62.80 | 63.85 |
| 9.50 | 28.01 | 28.24 |
| 9.75 | 26.49 | 27.72 |
| 10.00 | 25.57 | 26.15 |
| 10.25 | 69.54 | 67.77 |
| 10.50 | 35.73 | 35.01 |
| 10.75 | 24.82 | 23.76 |
| 11.00 | 31.71 | 29.97 |
| 11.25 | 26.57 | 26.16 |
| 11.50 | 26.19 | 25.28 |
| 11.75 | 80.19 | 81.00 |
| 12.00 | 15.13 | 15.65 |
| 12.25 | 17.09 | 18.53 |
| 12.50 | 24.22 | 23.43 |
| 12.75 | 28.72 | 30.00 |
| 13.00 | 33.46 | 33.45 |
| 13.25 | 24.14 | 26.43 |
| 13.50 | 18.69 | 18.80 |
| 13.75 | 16.67 | 16.19 |
| 14.00 | 18.65 | 21.23 |
| 14.25 | 18.38 | 17.76 |
| 14.50 | 25.04 | 26.96 |
| 14.75 | 18.28 | 20.28 |
| 15.00 | 17.56 | 16.93 |
| 15.25 | 18.13 | 21.35 |
| 15.50 | 21.99 | 23.56 |
| 15.75 | 21.92 | 21.41 |
| 16.00 | 34.44 | 34.77 |
| 16.25 | 68.09 | 66.20 |
| 16.50 | 30.12 | 29.18 |
| 16.75 | 30.61 | 31.25 |
| 17.00 | 31.85 | 30.56 |
| 17.25 | 40.61 | 41.72 |
| 17.50 | 55.21 | 53.19 |
| 17.75 | 64.84 | 63.57 |
| 18.00 | 25.69 | 27.28 |
| 18.25 | 32.13 | 33.63 |
| 18.50 | 28.50 | 31.64 |
| 18.75 | 65.10 | 64.60 |
| 19.00 | 35.80 | 36.09 |
| 19.25 | 33.76 | 34.41 |
| 19.50 | 74.70 | 73.00 |
| 19.75 | 52.14 | 52.49 |
| 20.00 | 28.33 | 27.07 |
| 20.25 | 33.86 | 33.74 |
| 20.50 | 35.16 | 34.52 |
| 20.75 | 51.21 | 50.07 |
| 21.00 | 33.87 | 33.91 |
| 21.25 | 30.73 | 32.43 |
| 21.50 | 43.66 | 42.87 |
| 21.75 | 32.89 | 33.59 |
| 22.00 | 45.53 | 43.59 |
| 22.25 | 42.02 | 41.55 |
| 22.50 | 29.19 | 28.15 |
| 22.75 | 26.80 | 27.80 |
| 23.00 | 30.71 | 29.74 |
| 23.25 | 28.65 | 29.84 |
| 23.50 | 27.87 | 26.48 |
| 23.75 | 49.26 | 49.94 |
| 24.00 | 28.70 | 29.82 |
| 24.25 | 34.30 | 34.49 |
| 24.50 | 36.89 | 36.23 |
| 24.75 | 30.07 | 31.01 |
| 25.00 | 31.40 | 30.84 |
| 25.25 | 30.10 | 30.83 |
| 25.50 | 59.61 | 60.06 |
| 25.75 | 36.09 | 35.46 |
| 26.00 | 29.67 | 28.52 |
| 26.25 | 35.87 | 37.51 |
| 26.50 | 43.65 | 43.42 |
| 26.75 | 41.53 | 39.84 |
| 27.00 | 33.01 | 30.94 |
| 27.25 | 30.99 | 31.68 |
| 27.50 | 47.52 | 45.76 |
| 27.75 | 63.65 | 62.69 |
| 28.00 | 25.05 | 25.88 |
| 28.25 | 21.00 | 22.53 |
| 28.50 | 54.78 | 55.76 |
| 28.75 | 42.81 | 43.13 |
| 29.00 | 45.42 | 44.28 |
| 29.25 | 29.46 | 29.05 |
| 29.50 | 23.33 | 23.34 |

SHA-256 demo-guardiao-v2-1080.mp4: `684d237551d504c5bb054eccca1b22190bb00d8ef26f0b705ad2958208c05e12`
