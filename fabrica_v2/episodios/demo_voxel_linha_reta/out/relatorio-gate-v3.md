# Relatorio do gate: PASS

V3 cirurgica da demo voxel, sobre a movimentacao aprovada da v2 (commit a3b9aea). Duracao guiada pela voz real com respiros (26.131021s).

**FPS conferido: 540 = 60 fps, 1080 = 60 fps.**

**Regra de volta: se a cirurgia degradar uma cena, ela volta para a v2** (out/demo-voxel-v2-1080.mp4, commit a3b9aea, intacta). Este gate mede tecnica; nao julga gosto nem humor.

| Gate | Resultado | Medida |
|---|---|---|
| 540: formato | PASS | 540x960 h264 60/1fps, aac 208k 48000Hz |
| 540: FPS = 60 constante | PASS | declarado 60/1, medio 60/1, contado 1568 quadros / 26.133s = 60.00 fps |
| 540: video x audio <= 0,2s | PASS | video 26.133s, audio 26.133s, dif 0.000s |
| 540: duracao = voz real (+-0,2s) | PASS | arquivo 26.133s, voz 26.131s |
| 540: todos os quadros | PASS | 1568 de 1568 |
| 1080: formato | PASS | 1080x1920 h264 60/1fps, aac 208k 48000Hz |
| 1080: FPS = 60 constante | PASS | declarado 60/1, medio 60/1, contado 1568 quadros / 26.133s = 60.00 fps |
| 1080: video x audio <= 0,2s | PASS | video 26.133s, audio 26.133s, dif 0.000s |
| 1080: duracao = voz real (+-0,2s) | PASS | arquivo 26.133s, voz 26.131s |
| 1080: todos os quadros | PASS | 1568 de 1568 |
| nenhum trecho > 2,5s sem voz | PASS | maior intervalo 1.09s (em 17.32s) |
| voz do 0 ao fim | PASS | 1a palavra 0s, ultima termina 25.88s de 26.131021s |
| voz inteligivel no MP4 final (Whisper) | PASS | 88/88 palavras iguais ao roteiro |
| maldicao: 14 palavras continuas | PASS | 11.55s a 15.21s, maior pausa 0.38s |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 13.45s (voz 13.45s), SEGUE 13.88s (voz 13.87s), COMPARTILHA 14.40s (voz 14.39s), CURTE 14.88s (voz 14.87s) |
| maldicao: 4 pops ascendentes | PASS | 13.45s x1, 13.87s x1.26, 14.39s x1.587, 14.87s x2 |
| zero colisao de texto | PASS | 1568 quadros auditados (textos entre si e legenda x rosto) |
| numero nunca solto na legenda | PASS | 1 ANDAVA | OU 2 | COMENTA 1 | OU 2! |
| legenda na zona segura | PASS | margem lateral min 115px, inferior min 409px |
| legenda ativa = palavra falada; 1-2 palavras | PASS | 88 palavras conferidas |
| voto: cards 1 e 2 legiveis >= 2,5s | PASS | 4.60s inteiros na tela |
| voto: banner COMENTA 1 OU 2 legivel >= 2,5s | PASS | 3.28s inteiro na tela |
| shadowMap ativo em todos os quadros | PASS | min 425 cubos com cast+receive |
| camera move em todos os beats/planos | PASS | 1:8.0u 2a:3.1u 2b:5.1u 3a:1.2u 3b:1.9u 4a:1.4u 4b:6.5u 5a:3.1u 5b:3.1u 6:6.0u 7:11.5u 8:3.8u |
| cenario novo a cada beat | PASS | trilha > quarto > cafe > ideia > faixa > alerta > escada > mundo > voto |
| nenhum quadro 2D chapado | PASS | maior area de cor unica 15% (18.7s), min 1197 tons, min 488 cubos em cena |
| sem quadro preto/congelado | PASS | nenhum |
| bone/corpo x poste: zero interpenetracao | PASS | 120 quadros com poste, 55+ pecas do Zeca testadas (SAT); menor folga 0.0000u |
| bone amassa no BONK e volta com overshoot | PASS | copa 34% mais baixa e aba dobrada 101 graus em 6.46s; rebote: copa -40%, aba -46 graus |
| Zeca recua do poste, camera lateral | PASS | recuo 1.03u; camera a 17 graus do perfil no impacto |
| cabeca fora do edredom | PASS | 138 quadros; menor folga 0.080u |
| sem teleporte (cama, escada e todas as acoes) | PASS | maior passo por quadro 0.39u (maoD, 8.38s); cama 0.25u, escada 0.31u; limite 0,45u |
| levanta: senta, depois pes no chao | PASS | sentado em 2.78s, pes no chao em 3.47s |
| sem T-pose no giro do mundo | PASS | 0 quadros em T (na altura do ombro e abertura > 110 graus; maior abertura no giro 56); bracos variam 0.25u |
| personagem nunca congela (respiracao) | PASS | maior pausa 0 quadros (0.00s) |
| risada humana curta apos o tombo da escada | PASS | 17.66s, 0.92s, no respiro entre "escada" (17.32s) e "No fim" (18.41s) |
| punch +2,5 dB em poste/escada/cone | PASS | 25 disparos com +2,5 dB |
| voz Lax original, sem regenerar (so respiros) | PASS | amostra a amostra igual ao MP3 enviado (dif max 1/32768); 10 respiros, +3.30s, nenhum dentro da maldicao |
| trava: voz, manifest e rig identicos a v2 | PASS | SHA-256 igual ao commit a3b9aea: audio-manifest.json, audio/voice-lax.mp3, audio/voice-lax-respiros.wav, vox.js |
| trava: cama e maldicao iguais a v2 (pose, camera e pixel) | PASS | desvio max 0.0009u; pior quadro no MP4: cama 44.0 dB, maldicao 44.0 dB (PSNR) |
| trava: movimento aprovado em cafe, lampada, cone e voto | PASS | poses quadro a quadro contra a v2: desvio max 0.0009u (so a camera mudou) |
| gancho: sem pancada de poste; BOING/BEEP 0,55s, whoosh 1,35s | PASS | sons ate 2,3s: whoosh_curto, passo, toc, boing, bip_re, whoosh |
| gancho: ombro bate na barreira e volta ao trilho | PASS | encosta em 0.48s sem atravessar (-0.001u); saiu 0.30u do eixo e voltou (max 0.004u apos 1,15s) |
| escada: calcanhar no vazio e 3 degraus inteiros ate a calcada | PASS | suspense 0.28s; assentos em 1.15 > 0.78 > 0.42 > 0.02u (degraus de 0.38u, fixos, nada explode); contato max 0.035u |
| escada: tum-tum-tum-PA no quadro; bone segue amassado | PASS | tum 16.781s, 16.994s, 17.207s, PA 17.42s; copa 17% mais baixa no fim da cena |
| camera: FOV 46 e eixo <= 40 graus nas cenas novas | PASS | 1:23 6:6 7:38 8:5 3a:1 3b:2 4a:2 4b:1 graus; mantidas da v2 com FOV 40: cama 41, maldicao 10 |
| camera: um movimento por cena, no eixo pedido | PASS | gancho abre 7.0>11.0u; cafe 3/4 a 26 graus; poste contra-plongee a 0.84u; lampada push-in; cone a 0.54u do chao; escada perfil 79-84 graus; grua ate 61 graus; voto -3 a 2 graus |
| poste: contato .18 mais atras, aba encosta | PASS | corpo 0.180u mais longe que na v2; folga da aba no impacto 0.0005u |
| +2 dB no cafe e na risadinha pos-poste | PASS | xicara 4.62s +2 dB, gole 5.32s +2 dB, risada 7.24s +2 dB |
| voz -14 LUFS, picos -3 | PASS | -14 LUFS, pico -3.1 dBTP |
| teto do MP4 <= -1 dBTP | PASS | -1.5 dBTP, master -13.7 LUFS |
| cama de rua sem buraco | PASS | sem silencio; cama -28.9 LUFS apos ducking |
| SFX todos CC0 | PASS | 28 gravacoes, 170 disparos |
| SFX em todos os planos | PASS | 1:18 2a:7 2b:9 3a:9 3b:22 4a:5 4b:22 5a:9 5b:13 6:19 7:25 8:15 |

SHA-256 demo-voxel-v3-1080.mp4: `8e9d6b89cbf255901436884e6ac11a4e54012fc00fb60fb5595707e768bea4b2`
