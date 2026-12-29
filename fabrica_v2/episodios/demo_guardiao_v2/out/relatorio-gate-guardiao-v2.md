# Relatorio do gate: PASS

Demo "O nucleo do guardiao" v2, 29.78s, voz do Lucas (voice-lucas-v2.mp3) (sem regenerar).

**FPS conferido: 540 = 60.00 fps, 1080 = 60.00 fps.**

Este gate mede tecnica; nao julga gosto nem humor.

| Gate | Resultado | Medida |
|---|---|---|
| auditoria e desta versao da cena | PASS | 1787 de 1787 quadros; hash 0ac398677636 da fonte atual x 0ac398677636 do audit (boca.js, cinema.js, guardiao.js, maldicao.js, nucleo.js, praca.js, prefeita.js, scene.js, util.js, vento.js, manifest e biblioteca) |
| 540: formato | PASS | 540x960 h264 yuv420p; aac 314k 48000 Hz 2 canais; 22.0 MB |
| 540: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 1787 quadros decodificados de 1787 / 29.783s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 540: faststart | PASS | ftyp > moov > free > mdat |
| 540: duracao de 28 a 32s e igual a da voz | PASS | arquivo 29.783s, video 29.783s, audio 29.783s; voz 29.783s |
| 1080: formato | PASS | 1080x1920 h264 yuv420p; aac 314k 48000 Hz 2 canais; 52.7 MB |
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
| PROVA: o vento chega ANTES do punho nos 3 golpes (0,08 s) | PASS | 1o punho: ar em 0.707s (83 ms antes), bone sai em 0.715s (75 ms antes), camisa 67 ms, cabelo 60 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 0.790s e ainda estava a 3.98u quando o bone saiu / 2o punho: ar em 4.217s (83 ms antes), bone sai em 4.223s (77 ms antes), camisa 79 ms, cabelo 65 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 4.300s e ainda estava a 3.25u quando o bone saiu / golpe final: ar em 28.667s (83 ms antes), bone sai em 28.677s (73 ms antes), camisa 75 ms, cabelo 65 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 28.750s e ainda estava a 3.79u quando o bone saiu |
| vento: bone inclina 25 graus e sobe; cachecol em onda com atraso entre elos | PASS | 1o punho: 27.3 graus, sobe 0.15u, atraso entre elos 40/37/35/31/31 ms; 2o punho: 28.1 graus, sobe 0.15u, atraso entre elos 25/42/38/25/44 ms; golpe final: 28.5 graus, sobe 0.15u, atraso entre elos 33/29/33/35/29 ms |
| antecipacao: olho arregala, pupila encolhe e corpo recua antes da trava; pes deslizam depois | PASS | 1o punho: olho 1.47x, pupila 52%, nariz recua 0.18u, pes deslizam 0.12u; 2o punho: olho 1.8x, pupila 52%, nariz recua 0.18u, pes deslizam 0.23u; golpe final: olho 1.83x, pupila 52%, nariz recua 0.20u, pes deslizam 0.24u |
| trava seca sem quique; golpe final 1,6x mais rapido | PASS | punho anda no maximo 0.0000u nos 0,3 s depois da trava; curso de 0,256 s no 2o punho e 0.16 s no final = 1.60x; pico medido 97.8 e 163.9 u/s = 1.68x |
| som em camadas na ordem: servo, whoosh, rajada, tecido, susto, clank, silencio | PASS | 1o punho: 0.000 > 0.270 > 0.705 > 0.717 > 0.745 > 0.790 > silencio 1.13 a 1.29s; 2o punho: 3.680 > 3.780 > 4.215 > 4.227 > 4.255 > 4.300 > silencio 4.50 a 4.70s; golpe final: 28.290 > 28.590 > 28.665 > 28.677 > 28.705 > 28.750 > silencio 28.92 a 29.09s |
| vento nos 2 punhos e no golpe final: bone, cachecol e particulas | PASS | 1o punho (0.79s): vento 0.88, bone inclina 27 graus, cachecol levanta 65 graus, choque + riscos + rasteira + suor; 2o punho (4.3s): vento 1.40, bone inclina 28 graus, cachecol levanta 83 graus, choque + riscos + rasteira + suor; golpe final (28.75s): vento 1.44, bone inclina 28 graus, cachecol levanta 81 graus, choque + riscos + rasteira + suor |
| Zeca com medo junto do soco: tremor, recuo e olho arregalado | PASS | 1o punho: cabeca anda 0.28u, treme em 85% dos quadros, olho abre 1.74x; 2o punho: cabeca anda 0.31u, treme em 100% dos quadros, olho abre 1.80x; golpe final: cabeca anda 0.33u, treme em 96% dos quadros, olho abre 1.80x |
| som de vento grave em cada punho e no golpe | PASS | 4 camadas, a mais forte a 6 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) |
| 1o punho acerta o boneco de neve, nunca o Zeca | PASS | folga minima punho e corpo do robo x Zeca 0.371u em 95 quadros; Zeca x boneco 0.021u |
| soco: motion blur ligado | PASS | 39 quadros com o punho a mais de 0,05u por quadro (pico 1.35u), subquadros de 3 a 10 |
| placa TRAVOU: vira de 0 para 1 na palavra e fica legivel | PASS | 0 de 7.90 a 9.38s, 1 a partir de 9.417s (voz 9.41s); inteira na tela com 1 por 1.00s seguidos, largura max 91% da tela |
| noite: prefeita liga o guardiao elite com a mao na alavanca | PASS | mao a no max 0.0000u da bola em 17.3s (+-0,1s); prefeita em 357 quadros, elite em 204 de 204 quadros de 17.42 a 20.82s |
| Valdir so citado: nenhum personagem alem dos listados | PASS | rostos auditados: zeca, prefeita, avo, elite; robos: avo, null, elite; mini-Zeca so na maldicao; nenhum construtor de boneco Valdir no codigo (zero) |
| continuidade: so o elite da noite ate o corte final | PASS | 809 de 809 quadros com o elite e sem o guardiao velho; cabeca, peito ou punho na tela em 477 de 477 quadros abertos e 206 de 332 nos closes do nucleo; anda sem pular (max 0.161u por quadro) |
| nucleo: as duas maos do Zeca nas alcas, da caixa ao ultimo quadro | PASS | 494 de 494 quadros medidos de 21.54s ao fim; pior distancia 0.0424u em 22.42s (limite 0,05) |
| tampa solta, cai na neve e revela a engrenagem com a marca | PASS | solta em 24.533s (alvo 24.52s); fica deitada na neve a 0.031 a 0.038u do chao ate o fim; marca apagada ate 26.7s, acesa a partir de 26.82s e em 139 de 139 quadros depois da palavra "marca" |
| misterio: nada diz nem mostra que o avo esta vivo | PASS | ultima palavra "avô."; nenhuma palavra ou legenda "vivo"; depois de 27.76s so Zeca e elite em cena |
| golpe final de 0,16s, corte seco e BOOM | PASS | punho do elite de 28.59 a 28.75s (0.16s): pico de 59.31 u/s contra 0.16 antes; S08a > S08b em 28.750s sem whip; BOOM com 5 camadas (1 dB); punho travado a 0.25u do nariz do corte ao fim (0.250 a 0.250u), nunca encosta |
| lip-sync: boca abre em cada palavra e fecha no silencio | PASS | 53 de 61 palavras com quem fala em cena, 53 abrem a boca; 757 quadros de silencio, 0 com boca aberta; 0 quadros com a boca errada falando; abertura varia 0.18u em media dentro da palavra |
| emocao separada da boca: olho e sobrancelha mudam sozinhos | PASS | com a boca fechada (831 quadros) o rosto ainda muda em 206; correlacao entre abertura da boca e do olho 0.07 (independente abaixo de 0,35) |
| clipping: nenhuma peca atravessa outra (SAT, limite 0,005 u) | PASS | zeca_elite folga 0.000u em 29.18s (602 q); nucleo_elite folga 0.000u em 28.92s (537 q); boneco_zeca folga 0.021u em 0.23s (48 q); zeca_robo folga 0.000u em 4.37s (666 q); zeca_nucleo folga 0.000u em 22.53s (537 q); zeca_caixa folga 0.000u em 21.27s (84 q); prefeita_robo folga 0.000u em 16.98s (357 q); prefeita_alavanca folga 0.000u em 20.13s (357 q); pes folga 0.000u em 0.00s (1396 q) |
| zero colisao de texto | PASS | 1787 quadros, 1056 com legenda; textos entre si, legenda x textos e legenda x rostos |
| legenda na area segura | PASS | margem esquerda 115px, direita 115px (min 60); topo 1366px, base 1512px (max 1600) |
| legenda some ate 0,08s depois da palavra, nada pendurado no silencio | PASS | legenda mais atrasada 0.077s depois do fim da palavra (22.42s); 0 palavras sem legenda (0 quadros); quadro 0 ja mostra "NENHUM"; sem tarja: so contorno |
| legenda de 1 a 2 palavras, a falada em destaque | PASS | 61 palavras conferidas; no max 2 por legenda |
| nenhum plano > 3,3s | PASS | 24 planos; o mais longo e S04b com 3.06s |
| camera sem teleporte dentro do plano | PASS | 1482 passos; mediana 0.0246u, p99 0.157u, max 0.318u (S01a, 0.83s) e 4.08 graus (S07c, 27.25s) por quadro; limites 0,35u e 5 graus; fora da conta 0,11s de cada lado dos cortes (whip-zoom, max 0.31u) |
| camera e pose nunca paradas por mais de 0,15s | PASS | camera: maior parada 0.00s; cabeca e maos do Zeca: 0.00s |
| sombra ativa e cena 3D em todos os quadros | PASS | min 514 cubos com sombra e 982 em cena |
| ANTI-ESTATICO: nenhuma janela de 0,50s congelada (frame-diff a cada 0,25s) | PASS | 0 janelas congeladas de 1757 (com a legenda: 0); serie de 0,25 em 0,25s: min 15.97 em 12.00s, mediana 31.84; em todos os 1772 quadros: min 15.11 em 13.33s, mediana 30.94; janela mais parada em 13.65s (pico 17.99, soma 103.0); limiares 1.5 e 20 |
| ANTI-ESTATICO: controle (quadro parado deste video tem de ser reprovado) | PASS | quadro de 2s parado: reprovado, como deve (diferenca max 0.014, soma max 0.05); quadro de 14s parado: reprovado, como deve (diferenca max 0.015, soma max 0.04); quadro de 26s parado com grao: reprovado, como deve (diferenca max 0.898, soma max 13.06) |
| sem quadro preto | PASS | nenhum |
| voz -14 LUFS, pico -3 dBTP | PASS | -14 LUFS, pico -3.1 dBTP; ajuste geral 0 dB; cama -27.9 LUFS |
| 540: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.7 LUFS, -1.5 dBTP |
| 1080: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.7 LUFS, -1.5 dBTP |
| som ate o fim, sem trecho mudo (> 0,3s abaixo de -50 dB) | PASS | maior trecho mudo 0.00s; nivel minimo -36.8 dB em 10.92s; cauda do BOOM: -23 dB em 29,0s, -12 em 29,4s, -24 em 29,6s |
| voz na frente dos SFX (300 a 4000 Hz, palavra a palavra) | PASS | mediana +9.3 dB; as mais disputadas: O 0.2 dB, quente. 0.6 dB, o 1.6 dB, disse. 2.2 dB, parou 2.4 dB (minimo aceito -1 dB, so em pancada no mesmo instante da palavra) |
| roteiro sonoro no tempo da acao | PASS | 35 de 35 momentos com som a ate 11 ms; whips com whoosh: 21 de 21; 234 disparos |
| SFX em todos os planos | PASS | S01a:19 S01b:4 S01c:4 S01d:6 S01e:7 S02a:23 S02b:3 S02c:8 S03a:11 S03b:8 S03c:8 S04a:9 S04b:15 S05a:13 S05b:8 S05c:4 S05d:3 S06a:10 S06b:9 S07a:22 S07b:9 S07c:16 S08a:17 S08b:17 |
| SFX: gravacoes reais CC0, todas com credito | PASS | 56 gravacoes usadas, 234 disparos; fora de proposito os 3 da biblioteca feitos em sintetizador (whoosh, plim, boing) |
| codigo sem sorteio, relogio, emoji ou travessao | PASS | 18 arquivos lidos |
| demo v1, demos antigas e biblioteca voxel intactas (commit 2290b25) | PASS | 5 pastas sem diferenca em git diff e git status (demo_guardiao, demo_voxel_linha_reta, demo_voxel_linha_reta_v4, demo_voxel_linha_reta_v4_voz_lucas, voxel) |
| folhas de contato geradas | PASS | geral a 2 fps ok; por cena 8 de 8 |

## Anti-estatico: frame-diff a cada 0,25s

Media de |f(t+0,25) - f(t)| em niveis de 0 a 255, no MP4 de 540 reduzido a 135x240 em cinza.

Calibracao (3 quadros reais da v4 em cada caso, 4s a 60 fps, H.264 crf 18 medium, sem a faixa da legenda): quadro parado: diferenca de 0,25s ate 0,015 e soma em 0,5s ate 0,04; quadro parado com grao de filme em movimento: ate 0,81 e ate 14,4; quadro empurrado bem devagar (0,75% de zoom a cada 0,25s): nunca menos de 2,2 e 14,8. Limiares: diferenca de 0,25s < 1,5 em TODA a janela de 0,50s (quase 2x o pior parado, abaixo do movimento mais lento) E soma quadro a quadro < 20 na mesma janela (acima do pior parado). As duas juntas = congelado.

| t (s) | sem a faixa da legenda | com a legenda |
|---|---|---|
| 0.00 | 22.40 | 24.56 |
| 0.25 | 21.37 | 22.65 |
| 0.50 | 31.84 | 33.29 |
| 0.75 | 53.51 | 52.54 |
| 1.00 | 66.51 | 67.43 |
| 1.25 | 43.84 | 43.71 |
| 1.50 | 75.75 | 77.63 |
| 1.75 | 29.45 | 28.40 |
| 2.00 | 30.27 | 32.09 |
| 2.25 | 68.46 | 65.90 |
| 2.50 | 30.05 | 29.32 |
| 2.75 | 28.37 | 27.87 |
| 3.00 | 32.68 | 32.13 |
| 3.25 | 61.28 | 61.92 |
| 3.50 | 55.38 | 54.35 |
| 3.75 | 76.88 | 75.60 |
| 4.00 | 48.47 | 46.27 |
| 4.25 | 44.44 | 46.54 |
| 4.50 | 41.17 | 43.50 |
| 4.75 | 34.92 | 35.35 |
| 5.00 | 63.98 | 64.42 |
| 5.25 | 31.05 | 29.75 |
| 5.50 | 26.50 | 24.76 |
| 5.75 | 24.87 | 25.85 |
| 6.00 | 22.92 | 23.29 |
| 6.25 | 65.12 | 66.78 |
| 6.50 | 20.67 | 22.11 |
| 6.75 | 25.50 | 26.38 |
| 7.00 | 25.93 | 26.78 |
| 7.25 | 19.29 | 20.01 |
| 7.50 | 28.34 | 28.62 |
| 7.75 | 66.55 | 67.76 |
| 8.00 | 22.07 | 22.22 |
| 8.25 | 25.59 | 27.54 |
| 8.50 | 26.99 | 26.47 |
| 8.75 | 26.33 | 25.83 |
| 9.00 | 36.31 | 36.60 |
| 9.25 | 63.49 | 64.51 |
| 9.50 | 28.34 | 28.60 |
| 9.75 | 26.69 | 27.87 |
| 10.00 | 25.70 | 26.24 |
| 10.25 | 69.64 | 67.89 |
| 10.50 | 35.38 | 34.66 |
| 10.75 | 24.86 | 23.77 |
| 11.00 | 32.20 | 30.43 |
| 11.25 | 27.48 | 26.98 |
| 11.50 | 26.59 | 25.52 |
| 11.75 | 79.94 | 81.01 |
| 12.00 | 15.97 | 16.42 |
| 12.25 | 16.92 | 18.37 |
| 12.50 | 21.09 | 21.14 |
| 12.75 | 25.46 | 27.55 |
| 13.00 | 33.01 | 33.00 |
| 13.25 | 24.60 | 27.10 |
| 13.50 | 18.83 | 19.21 |
| 13.75 | 16.69 | 16.23 |
| 14.00 | 18.64 | 21.24 |
| 14.25 | 17.94 | 17.37 |
| 14.50 | 24.61 | 26.52 |
| 14.75 | 18.28 | 20.32 |
| 15.00 | 17.85 | 17.23 |
| 15.25 | 18.47 | 21.62 |
| 15.50 | 21.96 | 23.35 |
| 15.75 | 21.86 | 21.33 |
| 16.00 | 34.14 | 34.48 |
| 16.25 | 67.53 | 65.66 |
| 16.50 | 29.49 | 28.63 |
| 16.75 | 30.96 | 31.65 |
| 17.00 | 32.98 | 31.55 |
| 17.25 | 41.05 | 41.97 |
| 17.50 | 54.80 | 52.73 |
| 17.75 | 65.37 | 64.11 |
| 18.00 | 25.15 | 26.76 |
| 18.25 | 31.92 | 33.37 |
| 18.50 | 28.48 | 31.64 |
| 18.75 | 65.57 | 65.07 |
| 19.00 | 34.43 | 34.84 |
| 19.25 | 32.84 | 33.58 |
| 19.50 | 74.25 | 72.62 |
| 19.75 | 52.73 | 53.11 |
| 20.00 | 27.93 | 26.68 |
| 20.25 | 33.85 | 33.74 |
| 20.50 | 34.35 | 33.81 |
| 20.75 | 51.29 | 50.13 |
| 21.00 | 33.64 | 33.72 |
| 21.25 | 31.03 | 32.92 |
| 21.50 | 42.79 | 42.26 |
| 21.75 | 33.07 | 33.75 |
| 22.00 | 45.22 | 43.22 |
| 22.25 | 42.16 | 41.56 |
| 22.50 | 29.23 | 28.19 |
| 22.75 | 25.90 | 26.68 |
| 23.00 | 30.51 | 29.21 |
| 23.25 | 31.49 | 32.58 |
| 23.50 | 30.25 | 28.84 |
| 23.75 | 48.71 | 49.48 |
| 24.00 | 28.83 | 29.90 |
| 24.25 | 34.35 | 34.54 |
| 24.50 | 37.59 | 36.68 |
| 24.75 | 30.49 | 31.30 |
| 25.00 | 32.07 | 31.51 |
| 25.25 | 30.24 | 31.07 |
| 25.50 | 58.99 | 59.56 |
| 25.75 | 36.01 | 35.50 |
| 26.00 | 30.13 | 29.39 |
| 26.25 | 36.56 | 38.60 |
| 26.50 | 44.58 | 44.22 |
| 26.75 | 42.34 | 40.58 |
| 27.00 | 33.00 | 30.93 |
| 27.25 | 30.97 | 31.66 |
| 27.50 | 47.53 | 45.76 |
| 27.75 | 63.78 | 62.79 |
| 28.00 | 25.84 | 26.55 |
| 28.25 | 20.58 | 22.09 |
| 28.50 | 71.46 | 73.50 |
| 28.75 | 53.77 | 54.16 |
| 29.00 | 48.65 | 48.40 |
| 29.25 | 33.12 | 32.37 |
| 29.50 | 24.77 | 24.52 |

SHA-256 demo-guardiao-v2-1080.mp4: `71ba582ece81879bd48beb26d6fde15aa7ad391fa4e4f4cdd1f79c6769d9487b`
