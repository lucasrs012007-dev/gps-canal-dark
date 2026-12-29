# Relatorio do gate: PASS

Demo "O nucleo do guardiao" v3, 34.68s. Vozes: Lucas (voice-lucas-v2.mp3 e voice-info-65n.mp3) e Fernanda como prefeita (voice-prefeita.mp3), sem regenerar.

**FPS conferido: 540 = 60.00 fps, 1080 = 60.00 fps.**

Este gate mede tecnica; nao julga gosto nem humor.

## Checklist para auditoria (Gemini)

### [x] Casting e vozes

- PASS: 3 vozes originais, sem regenerar: cada trecho bate amostra a amostra com o MP3 enviado. lucas 53cfa6e62b39, info 838435ba373d, prefeita 33f041721d0c; 14 trechos, 1232651 amostras, diferenca max 1.6/32768; resto em silencio (max 0); so o volume foi nivelado (x1 lucas, x1.2303 info, x1.0593 prefeita), sem mexer em tom nem velocidade
- PASS: CASTING: a prefeita fala com a voz da Fernanda; o narrador so diz "A prefeita ligou o guardiao dela". 11 palavras dela, de 22.85 a 25.52s, todas do arquivo voice-prefeita.mp3; as falas masculinas "Falta o meu, ela disse. O Valdir me entregou hoje. Ainda tá quente." sairam (trecho do MP3 nao usado); tom mediano: Fernanda 186 Hz, Lucas 222 Hz (na gravacao enviada a voz dela e mais grave que a dele)
- PASS: CASTING: boca da prefeita em lip-sync nas falas dela, Zeca calado, emocao propria. 11 de 11 palavras com a boca dela aberta (min 0.14u); Zeca com boca aberta em 0 de 151 quadros; rosto dela no quadro em todos: sim
- PASS: atuacao: fala da prefeita em fluxo continuo, sem ponto final seco. maior pausa entre as palavras dela 0.24s (respiracao da propria gravacao, antes de "ainda"); nenhuma pausa inserida
- PASS: lip-sync: boca abre em cada palavra e fecha no silencio. 71 de 87 palavras com quem fala em cena, 71 abrem a boca; 648 quadros de silencio, 0 com boca aberta; 0 quadros com a boca errada falando; abertura varia 0.17u em media dentro da palavra

### [x] Maldicao entre 40 e 50%

- PASS: maldicao 14/14, exata e continua. 14/14 no manifest, de 15.25s a 19.4s, maior pausa 0.10s; ASR do MP4 final: 14/14 no recorte por 2 modelos
- PASS: maldicao entre 40 e 50% da duracao. comeca em 44.0%, meio em 50.0%, termina em 55.9%: a fala dura 4.15s e 10% do video sao 3.47s, entao ela nao cabe inteira na faixa; criterio: comeco e meio dentro
- PASS: maldicao: 4 botoes acendem na palavra. COMENTA 17.000s (voz 17s, 0 ms), SEGUE 17.483s (voz 17.48s, 3 ms), COMPARTILHA 18.050s (voz 18.04s, 10 ms), CURTE 18.967s (voz 18.96s, 7 ms); todos aparecem apagados antes
- PASS: maldicao: 4 pops ascendentes. 17s x1, 17.48s x1.26, 18.04s x1.587, 18.96s x2
- PASS: maldicao: mini-Zeca pousa em "pai". presente em 237 quadros (1o em 15.68s), "pai" em 15.9s com SFX; so aparece na maldicao

### [x] Informativo 65N

- PASS: INFORMATIVO: cena de 6 a 8s, depois do recoil e antes da maldicao, whip na saida. de 9.2 a 15.25s = 6.05s em 5 planos; o recoil do 2o punho foi em 4.3s; whip-zoom para a maldicao: sim
- PASS: INFORMATIVO: anel sensor em perfil. macro do anel por 0.93s com etiqueta SENSOR; o anel fica no pulso do guardiao em todos os planos
- PASS: INFORMATIVO: forca sobe de 0 a 65 N e trava em 65, nunca passa. 0 N ate o golpe (10.65s), 65 N em 12.400s, durante a palavra "65" (11.9 a 12.64s); maximo 65.00 N; punho encostado na almofada (folga 0.012 a 0.012u)
- PASS: INFORMATIVO: placa TRAVOU 65N bate na palavra e fica legivel. cai em 12.53s e bate em 12.64s, inicio de "newtons"; inteira na tela por 0.42s, ate 62% da largura; na sequencia o 65 da coluna fica visivel desde 10.13s
- PASS: INFORMATIVO: vento de 0,5s e medo na prova de forca. ar 94 ms antes do punho; bone levantado por 0.53s seguidos; olho 1.75x, pupila 55%, nariz recua 0.15u
- PASS: INFORMATIVO: macro do nucleo com a assinatura, sem entregar a marca do avo. assinatura na tela por 2.03s: e uma rubrica sem letra; o Z do avo so acende em 31.29s

### [x] Vento antes do punho

- PASS: PROVA: o vento chega ANTES do punho nos 4 golpes (0,08 s). 1o punho: ar em 0.707s (83 ms antes), bone sai em 0.715s (75 ms antes), camisa 67 ms, cabelo 60 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 0.790s e ainda estava a 3.98u quando o bone saiu | 2o punho: ar em 4.217s (83 ms antes), bone sai em 4.223s (77 ms antes), camisa 79 ms, cabelo 65 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 4.300s e ainda estava a 3.25u quando o bone saiu | prova dos 65 N: ar em 10.567s (94 ms antes), bone sai em 10.575s (85 ms antes), camisa 85 ms, cabelo 75 ms, 1o elo do cachecol 87 ms antes; PUNHO para em 10.660s e ainda estava a 3.12u quando o bone saiu | golpe final: ar em 33.467s (83 ms antes), bone sai em 33.475s (75 ms antes), camisa 83 ms, cabelo 65 ms, 1o elo do cachecol 77 ms antes; PUNHO para em 33.550s e ainda estava a 3.80u quando o bone saiu
- PASS: vento: bone inclina 25 graus e sobe; cachecol em onda com atraso entre elos. 1o punho: 27.3 graus, sobe 0.15u, atraso entre elos 40/37/35/31/31 ms; 2o punho: 28.1 graus, sobe 0.15u, atraso entre elos 25/42/38/25/44 ms; prova dos 65 N: 27.9 graus, sobe 0.15u, atraso entre elos 33/40/29/37/29 ms; golpe final: 28.1 graus, sobe 0.15u, atraso entre elos 29/29/33/42/33 ms
- PASS: antecipacao: olho arregala, pupila encolhe e corpo recua antes da trava; pes deslizam depois. 1o punho: olho 1.47x, pupila 52%, nariz recua 0.18u, pes deslizam 0.12u; 2o punho: olho 1.8x, pupila 52%, nariz recua 0.18u, pes deslizam 0.23u; prova dos 65 N: olho 1.75x, pupila 55%, nariz recua 0.15u, pes deslizam 0.14u; golpe final: olho 1.83x, pupila 52%, nariz recua 0.21u, pes deslizam 0.25u
- PASS: som em camadas na ordem: servo, whoosh, rajada, tecido, susto, clank, silencio. 1o punho: 0.000 > 0.270 > 0.705 > 0.717 > 0.745 > 0.790 > silencio 1.13 a 1.29s; 2o punho: 3.680 > 3.780 > 4.215 > 4.227 > 4.255 > 4.300 > silencio 4.50 a 4.70s; golpe final: 33.090 > 33.390 > 33.465 > 33.477 > 33.505 > 33.550 > silencio 33.72 a 33.89s
- PASS: vento nos 4 golpes: bone, cachecol e particulas. 1o punho (0.79s): vento 0.88, bone inclina 27 graus, cachecol levanta 65 graus, choque + riscos + rasteira + suor; 2o punho (4.3s): vento 1.40, bone inclina 28 graus, cachecol levanta 83 graus, choque + riscos + rasteira + suor; prova dos 65 N (10.65s): vento 1.20, bone inclina 28 graus, cachecol levanta 85 graus, choque + riscos + rasteira + suor; golpe final (33.55s): vento 1.44, bone inclina 28 graus, cachecol levanta 86 graus, choque + riscos + rasteira + suor
- PASS: som de vento grave em cada punho e no golpe. 4 camadas, a mais forte a 6 dB (vento, vento_neve, corta_ar, canhao) | 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) | 4 camadas, a mais forte a -4 dB (vento, vento_neve, corta_ar, canhao) | 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao)

### [x] Twist intacto (marca do avo, golpe de 0,16s, corte seco)

- PASS: trava seca sem quique; golpe final 1,6x mais rapido. punho anda no maximo 0.0000u nos 0,3 s depois da trava; curso de 0,256 s no 2o punho e 0.16 s no final = 1.60x; pico medido 97.8 e 163.9 u/s = 1.68x; na prova dos 65 N o punho afunda 0.046u de proposito: e a mola
- PASS: tampa solta, cai na neve e revela a engrenagem com a marca. solta em 27.800s (alvo 27.8s); fica deitada na neve a 0.031 a 0.040u do chao ate o fim; marca apagada ate 31.29s, acesa a partir de 31.42s e em 145 de 145 quadros depois da palavra "marca"
- PASS: misterio: nada diz nem mostra que o avo esta vivo. ultima palavra "avô."; nenhuma palavra ou legenda "vivo"; depois de 32.56s so Zeca e elite em cena
- PASS: golpe final de 0,16s, corte seco e BOOM. punho do elite de 33.39 a 33.55s (0.16s): pico de 59.31 u/s contra 0.16 antes; S08a > S08b em 33.550s sem whip; BOOM com 5 camadas (1 dB); punho travado a 0.25u do nariz do corte ao fim (0.250 a 0.250u), nunca encosta

### [x] Anti-estatico

- PASS: camera e pose nunca paradas por mais de 0,15s. camera: maior parada 0.00s; cabeca e maos do Zeca: 0.00s
- PASS: ANTI-ESTATICO: nenhuma janela de 0,50s congelada (frame-diff a cada 0,25s). 0 janelas congeladas de 2051 (com a legenda: 0); serie de 0,25 em 0,25s: min 17.02 em 17.50s, mediana 31.81; em todos os 2066 quadros: min 15.68 em 16.73s, mediana 32.85; janela mais parada em 17.48s (pico 18.27, soma 108.8); limiares 1.5 e 20
- PASS: ANTI-ESTATICO: controle (quadro parado deste video tem de ser reprovado). quadro de 2s parado: reprovado, como deve (diferenca max 0.014, soma max 0.07); quadro de 14s parado: reprovado, como deve (diferenca max 0.017, soma max 0.05); quadro de 26s parado com grao: reprovado, como deve (diferenca max 0.948, soma max 12.21)

### [x] 60 fps e arquivos

- PASS: 540: formato. 540x960 h264 yuv420p; aac 313k 48000 Hz 2 canais; 26.5 MB
- PASS: 540: 60,00 fps constante, quadros contados. declarado 60/1, medio 60/1; 2081 quadros decodificados de 2081 / 34.683s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms
- PASS: 540: faststart. ftyp > moov > free > mdat
- PASS: 540: duracao de 32 a 35s e igual a da voz. arquivo 34.683s, video 34.683s, audio 34.683s; voz 34.683s
- PASS: 1080: formato. 1080x1920 h264 yuv420p; aac 313k 48000 Hz 2 canais; 63.4 MB
- PASS: 1080: 60,00 fps constante, quadros contados. declarado 60/1, medio 60/1; 2081 quadros decodificados de 2081 / 34.683s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms
- PASS: 1080: faststart. ftyp > moov > free > mdat
- PASS: 1080: duracao de 32 a 35s e igual a da voz. arquivo 34.683s, video 34.683s, audio 34.683s; voz 34.683s
- PASS: maldicao entre 40 e 50% da duracao. comeca em 44.0%, meio em 50.0%, termina em 55.9%: a fala dura 4.15s e 10% do video sao 3.47s, entao ela nao cabe inteira na faixa; criterio: comeco e meio dentro

### [x] Legenda (fim da palavra + 0,08s)

- PASS: zero colisao de texto. 2081 quadros, 1463 com legenda; textos entre si, legenda x textos e legenda x rostos
- PASS: legenda na area segura. margem esquerda 115px, direita 115px (min 60); topo 1366px, base 1512px (max 1600)
- PASS: legenda some ate 0,08s depois da palavra, nada pendurado no silencio. legenda mais atrasada 0.077s depois do fim da palavra (33.22s); 0 palavras sem legenda (0 quadros); quadro 0 ja mostra "NENHUM"; sem tarja: so contorno
- PASS: legenda de 1 a 2 palavras, a falada em destaque. 87 palavras conferidas; no max 2 por legenda

O que o gate nao ve e precisa de olho e ouvido: se a atuacao convence, se o ritmo do informativo cansa, se a troca do nucleo da prefeita para o Zeca fica clara em movimento.

## Todos os gates

| Gate | Resultado | Medida |
|---|---|---|
| auditoria e desta versao da cena | PASS | 2081 de 2081 quadros; hash 96b030e286b3 da fonte atual x 96b030e286b3 do audit (boca.js, cinema.js, guardiao.js, informativo.js, maldicao.js, nucleo.js, praca.js, prefeita.js, scene.js, util.js, vento.js, manifest e biblioteca) |
| 540: formato | PASS | 540x960 h264 yuv420p; aac 313k 48000 Hz 2 canais; 26.5 MB |
| 540: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 2081 quadros decodificados de 2081 / 34.683s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 540: faststart | PASS | ftyp > moov > free > mdat |
| 540: duracao de 32 a 35s e igual a da voz | PASS | arquivo 34.683s, video 34.683s, audio 34.683s; voz 34.683s |
| 1080: formato | PASS | 1080x1920 h264 yuv420p; aac 313k 48000 Hz 2 canais; 63.4 MB |
| 1080: 60,00 fps constante, quadros contados | PASS | declarado 60/1, medio 60/1; 2081 quadros decodificados de 2081 / 34.683s = 60.00 fps; intervalo entre quadros de 16.67 a 16.67 ms |
| 1080: faststart | PASS | ftyp > moov > free > mdat |
| 1080: duracao de 32 a 35s e igual a da voz | PASS | arquivo 34.683s, video 34.683s, audio 34.683s; voz 34.683s |
| voz ate o fim | PASS | 1a palavra em 0.09s, "avo" termina em 33.14s de 34.68s (1.54s de golpe e BOOM); o ASR do MP4 final termina em "marca do meu avo" |
| voz inteligivel no MP4 final (Whisper): 87 palavras | PASS | 85/87 iguais ao roteiro na passada longa; "" saiu "o", recorte por 2 modelos: certo ({"medium":"robo colaborativo de verdade para a nafusa","turbo":"robo colaborativo de verdade para na forca"}; com 0,6s de contexto {"medium":"um robo colaborativo de verdade para na forca"}); "virar" saiu "vir a", recorte por 2 modelos: certo ({"medium":"voce vai virar pai esse ano se nao quer comenta segue compartilha e curte","turbo":"voce vai virar pai esse ano se nao quer comenta segue compartilha e curte"}); "" saiu "assim", recorte por 2 modelos: silaba engolida que ja vem assim no MP3 original (ressalva) ({"medium":"a prefeita ligou assim o guardiao dela","turbo":"a prefeita ligou assim o guardiao dela"}; com 0,6s de contexto {"medium":"a prefeita ligou assim o guardiao dela","turbo":"a prefeita ligou assim o guardiao dela faltou o guardiao"}); "falta" saiu "faltou", recorte por 2 modelos: certo ({"medium":"faltam o meu o valdir me entregou","turbo":"falta o meu o valdir me entregou hoje"}; com 0,6s de contexto {"medium":"falta o meu o valdir me entregou hoje ainda ta quente"}) |
| 3 vozes originais, sem regenerar: cada trecho bate amostra a amostra com o MP3 enviado | PASS | lucas 53cfa6e62b39, info 838435ba373d, prefeita 33f041721d0c; 14 trechos, 1232651 amostras, diferenca max 1.6/32768; resto em silencio (max 0); so o volume foi nivelado (x1 lucas, x1.2303 info, x1.0593 prefeita), sem mexer em tom nem velocidade |
| cortes de voz so em silencio, nenhum dentro da maldicao nem da fala da prefeita | PASS | 23 cortes, o mais alto a -65.9 dB; maldicao em 1 trecho, prefeita em 1 trecho continuo de 3,1s como a Fernanda gravou |
| CASTING: a prefeita fala com a voz da Fernanda; o narrador so diz "A prefeita ligou o guardiao dela" | PASS | 11 palavras dela, de 22.85 a 25.52s, todas do arquivo voice-prefeita.mp3; as falas masculinas "Falta o meu, ela disse. O Valdir me entregou hoje. Ainda tá quente." sairam (trecho do MP3 nao usado); tom mediano: Fernanda 186 Hz, Lucas 222 Hz (na gravacao enviada a voz dela e mais grave que a dele) |
| CASTING: boca da prefeita em lip-sync nas falas dela, Zeca calado, emocao propria | PASS | 11 de 11 palavras com a boca dela aberta (min 0.14u); Zeca com boca aberta em 0 de 151 quadros; rosto dela no quadro em todos: sim |
| atuacao: fala da prefeita em fluxo continuo, sem ponto final seco | PASS | maior pausa entre as palavras dela 0.24s (respiracao da propria gravacao, antes de "ainda"); nenhuma pausa inserida |
| som do MP4 em sincronia com a mix | PASS | atraso medido 0.00 ms |
| maldicao 14/14, exata e continua | PASS | 14/14 no manifest, de 15.25s a 19.4s, maior pausa 0.10s; ASR do MP4 final: 14/14 no recorte por 2 modelos |
| maldicao entre 40 e 50% da duracao | PASS | comeca em 44.0%, meio em 50.0%, termina em 55.9%: a fala dura 4.15s e 10% do video sao 3.47s, entao ela nao cabe inteira na faixa; criterio: comeco e meio dentro |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 17.000s (voz 17s, 0 ms), SEGUE 17.483s (voz 17.48s, 3 ms), COMPARTILHA 18.050s (voz 18.04s, 10 ms), CURTE 18.967s (voz 18.96s, 7 ms); todos aparecem apagados antes |
| maldicao: 4 pops ascendentes | PASS | 17s x1, 17.48s x1.26, 18.04s x1.587, 18.96s x2 |
| maldicao: mini-Zeca pousa em "pai" | PASS | presente em 237 quadros (1o em 15.68s), "pai" em 15.9s com SFX; so aparece na maldicao |
| soco: punho nunca toca o nariz (vao de um dedo, 0,22 a 0,28 u) | PASS | 552 quadros medidos; menor folga 0.250u em 4.30s; de 4.3s a 7.27s fica entre 0.250 e 0.250u, final 0.250u; menor folga no soco 0.250u (minimo aceito 0.245u, sem quique) |
| soco: punho parado de fato depois da trava | PASS | 178 passos; maior variacao 0.0000u por quadro (limite 0,002) |
| soco: guardiao vibra fazendo forca com o punho imovel | PASS | peito varia em 100% dos 117 passos (media 0.0104u, max 0.0241u por quadro); punho max 0.0000u |
| PROVA: o vento chega ANTES do punho nos 4 golpes (0,08 s) | PASS | 1o punho: ar em 0.707s (83 ms antes), bone sai em 0.715s (75 ms antes), camisa 67 ms, cabelo 60 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 0.790s e ainda estava a 3.98u quando o bone saiu / 2o punho: ar em 4.217s (83 ms antes), bone sai em 4.223s (77 ms antes), camisa 79 ms, cabelo 65 ms, 1o elo do cachecol 75 ms antes; PUNHO para em 4.300s e ainda estava a 3.25u quando o bone saiu / prova dos 65 N: ar em 10.567s (94 ms antes), bone sai em 10.575s (85 ms antes), camisa 85 ms, cabelo 75 ms, 1o elo do cachecol 87 ms antes; PUNHO para em 10.660s e ainda estava a 3.12u quando o bone saiu / golpe final: ar em 33.467s (83 ms antes), bone sai em 33.475s (75 ms antes), camisa 83 ms, cabelo 65 ms, 1o elo do cachecol 77 ms antes; PUNHO para em 33.550s e ainda estava a 3.80u quando o bone saiu |
| vento: bone inclina 25 graus e sobe; cachecol em onda com atraso entre elos | PASS | 1o punho: 27.3 graus, sobe 0.15u, atraso entre elos 40/37/35/31/31 ms; 2o punho: 28.1 graus, sobe 0.15u, atraso entre elos 25/42/38/25/44 ms; prova dos 65 N: 27.9 graus, sobe 0.15u, atraso entre elos 33/40/29/37/29 ms; golpe final: 28.1 graus, sobe 0.15u, atraso entre elos 29/29/33/42/33 ms |
| antecipacao: olho arregala, pupila encolhe e corpo recua antes da trava; pes deslizam depois | PASS | 1o punho: olho 1.47x, pupila 52%, nariz recua 0.18u, pes deslizam 0.12u; 2o punho: olho 1.8x, pupila 52%, nariz recua 0.18u, pes deslizam 0.23u; prova dos 65 N: olho 1.75x, pupila 55%, nariz recua 0.15u, pes deslizam 0.14u; golpe final: olho 1.83x, pupila 52%, nariz recua 0.21u, pes deslizam 0.25u |
| trava seca sem quique; golpe final 1,6x mais rapido | PASS | punho anda no maximo 0.0000u nos 0,3 s depois da trava; curso de 0,256 s no 2o punho e 0.16 s no final = 1.60x; pico medido 97.8 e 163.9 u/s = 1.68x; na prova dos 65 N o punho afunda 0.046u de proposito: e a mola |
| som em camadas na ordem: servo, whoosh, rajada, tecido, susto, clank, silencio | PASS | 1o punho: 0.000 > 0.270 > 0.705 > 0.717 > 0.745 > 0.790 > silencio 1.13 a 1.29s; 2o punho: 3.680 > 3.780 > 4.215 > 4.227 > 4.255 > 4.300 > silencio 4.50 a 4.70s; golpe final: 33.090 > 33.390 > 33.465 > 33.477 > 33.505 > 33.550 > silencio 33.72 a 33.89s |
| vento nos 4 golpes: bone, cachecol e particulas | PASS | 1o punho (0.79s): vento 0.88, bone inclina 27 graus, cachecol levanta 65 graus, choque + riscos + rasteira + suor; 2o punho (4.3s): vento 1.40, bone inclina 28 graus, cachecol levanta 83 graus, choque + riscos + rasteira + suor; prova dos 65 N (10.65s): vento 1.20, bone inclina 28 graus, cachecol levanta 85 graus, choque + riscos + rasteira + suor; golpe final (33.55s): vento 1.44, bone inclina 28 graus, cachecol levanta 86 graus, choque + riscos + rasteira + suor |
| Zeca com medo junto do soco: tremor, recuo e olho arregalado | PASS | 1o punho: cabeca anda 0.28u, treme em 85% dos quadros, olho abre 1.74x; 2o punho: cabeca anda 0.31u, treme em 100% dos quadros, olho abre 1.80x; prova dos 65 N: cabeca anda 0.26u, treme em 93% dos quadros, olho abre 1.85x; golpe final: cabeca anda 0.34u, treme em 96% dos quadros, olho abre 1.80x |
| som de vento grave em cada punho e no golpe | PASS | 4 camadas, a mais forte a 6 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a -4 dB (vento, vento_neve, corta_ar, canhao) / 4 camadas, a mais forte a 8 dB (vento, vento_neve, corta_ar, canhao) |
| 1o punho acerta o boneco de neve, nunca o Zeca | PASS | folga minima punho e corpo do robo x Zeca 0.371u em 95 quadros; Zeca x boneco 0.021u |
| soco: motion blur ligado | PASS | 39 quadros com o punho a mais de 0,05u por quadro (pico 1.35u), subquadros de 3 a 10 |
| placa TRAVOU: vira de 0 para 1 na palavra e fica legivel | PASS | 0 de 7.40 a 8.13s, 1 a partir de 8.167s (voz 8.16s); inteira na tela com 1 por 1.02s seguidos, largura max 96% da tela |
| noite: prefeita liga o guardiao elite com a mao na alavanca | PASS | mao a no max 0.0000u da bola em 20.91s (+-0,1s); prefeita em 454 quadros, elite em 140 de 140 quadros de 21.03 a 23.35s |
| Valdir so citado: nenhum personagem alem dos listados | PASS | rostos auditados: zeca, prefeita, avo, elite; robos: avo, null, elite; mini-Zeca so na maldicao; nenhum construtor de boneco Valdir no codigo (zero) |
| continuidade: so o elite da noite ate o corte final | PASS | 902 de 902 quadros com o elite e sem o guardiao velho; cabeca, peito ou punho na tela em 442 de 442 quadros abertos e 288 de 460 nos closes do nucleo; anda sem pular (max 0.161u por quadro) |
| nucleo: duas maos nas alcas (prefeita, depois Zeca), da caixa ao ultimo quadro | PASS | prefeita segura de 23.35 a 25.94s, nucleo voa 0.50s, Zeca pega em 26.44s e nao larga mais; 650 de 650 quadros medidos com alguem segurando; pior distancia 0.0052u em 33.63s (limite 0,05) |
| tampa solta, cai na neve e revela a engrenagem com a marca | PASS | solta em 27.800s (alvo 27.8s); fica deitada na neve a 0.031 a 0.040u do chao ate o fim; marca apagada ate 31.29s, acesa a partir de 31.42s e em 145 de 145 quadros depois da palavra "marca" |
| misterio: nada diz nem mostra que o avo esta vivo | PASS | ultima palavra "avô."; nenhuma palavra ou legenda "vivo"; depois de 32.56s so Zeca e elite em cena |
| golpe final de 0,16s, corte seco e BOOM | PASS | punho do elite de 33.39 a 33.55s (0.16s): pico de 59.31 u/s contra 0.16 antes; S08a > S08b em 33.550s sem whip; BOOM com 5 camadas (1 dB); punho travado a 0.25u do nariz do corte ao fim (0.250 a 0.250u), nunca encosta |
| lip-sync: boca abre em cada palavra e fecha no silencio | PASS | 71 de 87 palavras com quem fala em cena, 71 abrem a boca; 648 quadros de silencio, 0 com boca aberta; 0 quadros com a boca errada falando; abertura varia 0.17u em media dentro da palavra |
| emocao separada da boca: olho e sobrancelha mudam sozinhos | PASS | com a boca fechada (827 quadros) o rosto ainda muda em 180; correlacao entre abertura da boca e do olho 0.11 (independente abaixo de 0,35) |
| INFORMATIVO: cena de 6 a 8s, depois do recoil e antes da maldicao, whip na saida | PASS | de 9.2 a 15.25s = 6.05s em 5 planos; o recoil do 2o punho foi em 4.3s; whip-zoom para a maldicao: sim |
| INFORMATIVO: anel sensor em perfil | PASS | macro do anel por 0.93s com etiqueta SENSOR; o anel fica no pulso do guardiao em todos os planos |
| INFORMATIVO: forca sobe de 0 a 65 N e trava em 65, nunca passa | PASS | 0 N ate o golpe (10.65s), 65 N em 12.400s, durante a palavra "65" (11.9 a 12.64s); maximo 65.00 N; punho encostado na almofada (folga 0.012 a 0.012u) |
| INFORMATIVO: placa TRAVOU 65N bate na palavra e fica legivel | PASS | cai em 12.53s e bate em 12.64s, inicio de "newtons"; inteira na tela por 0.42s, ate 62% da largura; na sequencia o 65 da coluna fica visivel desde 10.13s |
| INFORMATIVO: vento de 0,5s e medo na prova de forca | PASS | ar 94 ms antes do punho; bone levantado por 0.53s seguidos; olho 1.75x, pupila 55%, nariz recua 0.15u |
| INFORMATIVO: macro do nucleo com a assinatura, sem entregar a marca do avo | PASS | assinatura na tela por 2.03s: e uma rubrica sem letra; o Z do avo so acende em 31.29s |
| clipping: nenhuma peca atravessa outra (SAT, limite 0,005 u) | PASS | zeca_elite folga 0.000u em 33.58s (680 q); nucleo_elite folga 0.000u em 33.97s (680 q); boneco_zeca folga 0.021u em 0.23s (48 q); zeca_robo folga 0.000u em 4.37s (678 q); zeca_nucleo folga 0.000u em 30.23s (680 q); zeca_caixa folga 0.451u em 24.18s (78 q); zeca_medidor folga 0.000u em 10.98s (176 q); robo_medidor folga 0.000u em 10.25s (176 q); prefeita_zeca folga 0.002u em 23.45s (231 q); prefeita_nucleo folga 0.000u em 24.13s (231 q); prefeita_caixa folga 0.000u em 23.83s (78 q); prefeita_robo folga 0.001u em 20.47s (454 q); prefeita_alavanca folga 0.000u em 21.42s (181 q); pes folga 0.000u em 0.00s (1673 q) |
| zero colisao de texto | PASS | 2081 quadros, 1463 com legenda; textos entre si, legenda x textos e legenda x rostos |
| legenda na area segura | PASS | margem esquerda 115px, direita 115px (min 60); topo 1366px, base 1512px (max 1600) |
| legenda some ate 0,08s depois da palavra, nada pendurado no silencio | PASS | legenda mais atrasada 0.077s depois do fim da palavra (33.22s); 0 palavras sem legenda (0 quadros); quadro 0 ja mostra "NENHUM"; sem tarja: so contorno |
| legenda de 1 a 2 palavras, a falada em destaque | PASS | 87 palavras conferidas; no max 2 por legenda |
| nenhum plano > 3,3s | PASS | 28 planos; o mais longo e S04b com 3.08s |
| camera sem teleporte dentro do plano | PASS | 1720 passos; mediana 0.0257u, p99 0.166u, max 0.318u (S01a, 0.83s) e 3.71 graus (S01a, 0.82s) por quadro; limites 0,35u e 5 graus; fora da conta 0,11s de cada lado dos cortes (whip-zoom, max 0.24u) |
| camera e pose nunca paradas por mais de 0,15s | PASS | camera: maior parada 0.00s; cabeca e maos do Zeca: 0.00s |
| sombra ativa e cena 3D em todos os quadros | PASS | min 514 cubos com sombra e 982 em cena |
| ANTI-ESTATICO: nenhuma janela de 0,50s congelada (frame-diff a cada 0,25s) | PASS | 0 janelas congeladas de 2051 (com a legenda: 0); serie de 0,25 em 0,25s: min 17.02 em 17.50s, mediana 31.81; em todos os 2066 quadros: min 15.68 em 16.73s, mediana 32.85; janela mais parada em 17.48s (pico 18.27, soma 108.8); limiares 1.5 e 20 |
| ANTI-ESTATICO: controle (quadro parado deste video tem de ser reprovado) | PASS | quadro de 2s parado: reprovado, como deve (diferenca max 0.014, soma max 0.07); quadro de 14s parado: reprovado, como deve (diferenca max 0.017, soma max 0.05); quadro de 26s parado com grao: reprovado, como deve (diferenca max 0.948, soma max 12.21) |
| sem quadro preto | PASS | nenhum |
| voz -14 LUFS, pico -3 dBTP | PASS | -14 LUFS, pico -3.1 dBTP; ajuste geral 0 dB; cama -28.8 LUFS |
| 540: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.5 LUFS, -1.1 dBTP |
| 1080: loudness -14 +-1 LUFS e pico <= -1 dBTP no MP4 | PASS | -13.5 LUFS, -1.1 dBTP |
| som ate o fim, sem trecho mudo (> 0,3s abaixo de -50 dB) | PASS | maior trecho mudo 0.00s; nivel minimo -39.0 dB em 10.94s; cauda do BOOM: -19 dB a 0,8s do fim, -11 a 0,4s, -24 a 0,2s |
| voz na frente dos SFX (300 a 4000 Hz, palavra a palavra) | PASS | mediana +9 dB; as mais disputadas: O -0.2 dB, de 0.3 dB, mim. 0.3 dB, o 1 dB, parou 2.1 dB (minimo aceito -1 dB, so em pancada no mesmo instante da palavra) |
| roteiro sonoro no tempo da acao | PASS | 41 de 41 momentos com som a ate 11 ms; whips com whoosh: 25 de 25; 285 disparos |
| SFX em todos os planos | PASS | S01a:19 S01b:4 S01c:4 S01d:6 S01e:7 S02a:23 S02b:3 S02c:8 S03a:11 S03b:8 INFa:4 INFb:15 INFc:8 INFd:16 INFe:11 S04a:9 S04b:15 S05a:13 S05b:9 S05c:4 S06a:10 S06b:8 S06c:10 S07a:21 S07b:4 S07c:15 S08a:17 S08b:17 |
| SFX: gravacoes reais CC0, todas com credito | PASS | 56 gravacoes usadas, 285 disparos; fora de proposito os 3 da biblioteca feitos em sintetizador (whoosh, plim, boing) |
| codigo sem sorteio, relogio, emoji ou travessao | PASS | 19 arquivos lidos |
| demos v1 e v2, demos antigas e biblioteca voxel intactas (commit abe216e) | PASS | 6 pastas sem diferenca em git diff e git status (demo_guardiao, demo_guardiao_v2, demo_voxel_linha_reta, demo_voxel_linha_reta_v4, demo_voxel_linha_reta_v4_voz_lucas, voxel) |
| folhas de contato geradas | PASS | geral a 2 fps ok; por cena 9 de 9 |

## Anti-estatico: frame-diff a cada 0,25s

Media de |f(t+0,25) - f(t)| em niveis de 0 a 255, no MP4 de 540 reduzido a 135x240 em cinza.

Calibracao (3 quadros reais da v4 em cada caso, 4s a 60 fps, H.264 crf 18 medium, sem a faixa da legenda): quadro parado: diferenca de 0,25s ate 0,015 e soma em 0,5s ate 0,04; quadro parado com grao de filme em movimento: ate 0,81 e ate 14,4; quadro empurrado bem devagar (0,75% de zoom a cada 0,25s): nunca menos de 2,2 e 14,8. Limiares: diferenca de 0,25s < 1,5 em TODA a janela de 0,50s (quase 2x o pior parado, abaixo do movimento mais lento) E soma quadro a quadro < 20 na mesma janela (acima do pior parado). As duas juntas = congelado.

| t (s) | sem a faixa da legenda | com a legenda |
|---|---|---|
| 0.00 | 22.45 | 24.60 |
| 0.25 | 21.46 | 22.73 |
| 0.50 | 31.90 | 33.34 |
| 0.75 | 53.51 | 52.54 |
| 1.00 | 66.49 | 67.42 |
| 1.25 | 43.85 | 43.73 |
| 1.50 | 75.76 | 77.63 |
| 1.75 | 29.45 | 28.39 |
| 2.00 | 30.27 | 32.09 |
| 2.25 | 68.46 | 65.90 |
| 2.50 | 30.05 | 29.33 |
| 2.75 | 28.35 | 27.86 |
| 3.00 | 32.72 | 32.16 |
| 3.25 | 61.31 | 61.94 |
| 3.50 | 55.38 | 54.35 |
| 3.75 | 76.88 | 75.60 |
| 4.00 | 48.48 | 46.28 |
| 4.25 | 44.60 | 46.66 |
| 4.50 | 41.30 | 43.70 |
| 4.75 | 35.29 | 35.65 |
| 5.00 | 64.45 | 64.99 |
| 5.25 | 31.24 | 29.93 |
| 5.50 | 27.04 | 25.28 |
| 5.75 | 25.45 | 26.59 |
| 6.00 | 23.08 | 25.25 |
| 6.25 | 63.68 | 62.84 |
| 6.50 | 20.28 | 23.71 |
| 6.75 | 26.03 | 26.72 |
| 7.00 | 33.18 | 37.46 |
| 7.25 | 62.71 | 64.18 |
| 7.50 | 26.77 | 26.58 |
| 7.75 | 37.07 | 39.44 |
| 8.00 | 62.64 | 63.62 |
| 8.25 | 26.53 | 26.84 |
| 8.50 | 25.83 | 27.22 |
| 8.75 | 25.71 | 26.01 |
| 9.00 | 59.30 | 61.83 |
| 9.25 | 45.40 | 43.59 |
| 9.50 | 40.07 | 42.28 |
| 9.75 | 33.84 | 35.39 |
| 10.00 | 55.57 | 57.53 |
| 10.25 | 34.17 | 35.77 |
| 10.50 | 45.71 | 47.80 |
| 10.75 | 64.44 | 64.56 |
| 11.00 | 53.10 | 54.99 |
| 11.25 | 34.87 | 36.30 |
| 11.50 | 30.92 | 31.93 |
| 11.75 | 64.45 | 66.57 |
| 12.00 | 30.66 | 29.77 |
| 12.25 | 34.12 | 32.60 |
| 12.50 | 36.59 | 37.04 |
| 12.75 | 27.65 | 27.03 |
| 13.00 | 71.44 | 72.05 |
| 13.25 | 32.08 | 33.35 |
| 13.50 | 30.60 | 30.64 |
| 13.75 | 29.95 | 31.98 |
| 14.00 | 30.01 | 29.96 |
| 14.25 | 31.15 | 33.41 |
| 14.50 | 26.04 | 27.97 |
| 14.75 | 26.02 | 26.67 |
| 15.00 | 43.91 | 45.59 |
| 15.25 | 22.98 | 25.20 |
| 15.50 | 17.62 | 19.56 |
| 15.75 | 20.77 | 20.30 |
| 16.00 | 26.02 | 27.58 |
| 16.25 | 24.68 | 24.78 |
| 16.50 | 28.66 | 30.97 |
| 16.75 | 21.24 | 23.77 |
| 17.00 | 17.31 | 17.01 |
| 17.25 | 20.11 | 22.95 |
| 17.50 | 17.02 | 17.28 |
| 17.75 | 18.37 | 17.62 |
| 18.00 | 22.56 | 24.32 |
| 18.25 | 17.58 | 16.74 |
| 18.50 | 17.77 | 17.17 |
| 18.75 | 23.79 | 26.00 |
| 19.00 | 23.67 | 23.09 |
| 19.25 | 20.22 | 21.43 |
| 19.50 | 67.14 | 65.41 |
| 19.75 | 27.15 | 26.62 |
| 20.00 | 29.66 | 28.75 |
| 20.25 | 29.77 | 30.81 |
| 20.50 | 31.81 | 31.47 |
| 20.75 | 33.69 | 34.48 |
| 21.00 | 38.50 | 37.99 |
| 21.25 | 59.90 | 58.89 |
| 21.50 | 27.95 | 27.75 |
| 21.75 | 28.18 | 30.83 |
| 22.00 | 26.69 | 28.68 |
| 22.25 | 28.83 | 31.60 |
| 22.50 | 61.34 | 60.57 |
| 22.75 | 33.71 | 34.78 |
| 23.00 | 26.15 | 27.74 |
| 23.25 | 59.52 | 59.81 |
| 23.50 | 37.28 | 35.35 |
| 23.75 | 36.09 | 36.89 |
| 24.00 | 36.51 | 34.34 |
| 24.25 | 36.14 | 36.64 |
| 24.50 | 62.68 | 62.16 |
| 24.75 | 24.71 | 26.59 |
| 25.00 | 27.71 | 29.62 |
| 25.25 | 26.91 | 26.85 |
| 25.50 | 60.33 | 59.95 |
| 25.75 | 29.12 | 28.55 |
| 26.00 | 51.31 | 51.18 |
| 26.25 | 50.46 | 50.29 |
| 26.50 | 41.00 | 41.41 |
| 26.75 | 41.70 | 40.56 |
| 27.00 | 49.32 | 48.69 |
| 27.25 | 32.10 | 32.69 |
| 27.50 | 29.04 | 29.37 |
| 27.75 | 34.30 | 34.78 |
| 28.00 | 31.61 | 31.84 |
| 28.25 | 28.34 | 29.29 |
| 28.50 | 23.85 | 23.92 |
| 28.75 | 30.71 | 29.73 |
| 29.00 | 22.20 | 22.73 |
| 29.25 | 19.45 | 20.01 |
| 29.50 | 57.06 | 57.86 |
| 29.75 | 37.14 | 37.05 |
| 30.00 | 31.79 | 29.72 |
| 30.25 | 26.13 | 24.96 |
| 30.50 | 51.93 | 52.53 |
| 30.75 | 43.39 | 42.28 |
| 31.00 | 28.81 | 28.53 |
| 31.25 | 36.93 | 35.44 |
| 31.50 | 29.13 | 27.81 |
| 31.75 | 20.54 | 20.02 |
| 32.00 | 50.88 | 49.51 |
| 32.25 | 46.17 | 44.24 |
| 32.50 | 52.92 | 52.68 |
| 32.75 | 23.69 | 25.64 |
| 33.00 | 25.99 | 27.01 |
| 33.25 | 45.73 | 46.02 |
| 33.50 | 64.32 | 65.97 |
| 33.75 | 49.75 | 49.13 |
| 34.00 | 37.18 | 36.36 |
| 34.25 | 27.19 | 26.97 |

SHA-256 demo-guardiao-v3-1080.mp4: `c14d6c11f0e9891599cc40a1c203fb444a1a3e0abfab6178ef6e6c15a5ff12f1`
