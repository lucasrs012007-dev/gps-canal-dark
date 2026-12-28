# Relatorio do gate: PASS

V2 da demo voxel (v1 aprovada na direcao: commit 12b77ad). Duracao guiada pela voz real com respiros (26.131021s).

**FPS conferido: 540 = 60 fps, 1080 = 60 fps.**

**Regra de volta: se ficar grotesco, o Gemini reprova e voltamos a v1** (out/demo-voxel-1080.mp4, commit 12b77ad, intacta). Este gate mede tecnica; nao julga gosto nem humor.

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
| camera move em todos os beats/planos | PASS | 1a:1.9u 1b:1.5u 2a:3.1u 2b:5.1u 3a:1.0u 3b:3.9u 4a:2.6u 4b:5.8u 5a:3.1u 5b:3.1u 6a:2.5u 6b:5.8u 7a:3.1u 7b:18.8u 8:4.4u |
| cenario novo a cada beat | PASS | poste > quarto > cafe > ideia > faixa > alerta > escada > mundo > voto |
| nenhum quadro 2D chapado | PASS | maior area de cor unica 21% (19.6s), min 1197 tons, min 488 cubos em cena |
| sem quadro preto/congelado | PASS | nenhum |
| bone/corpo x poste: zero interpenetracao | PASS | 261 quadros com poste, 55+ pecas do Zeca testadas (SAT); menor folga 0.0000u |
| bone amassa no BONK e volta com overshoot | PASS | copa 34% mais baixa e aba dobrada 117 graus em 6.46s; rebote: copa -40%, aba -46 graus |
| Zeca recua do poste, camera lateral | PASS | recuo 1.03u; camera a 18 graus do perfil no impacto |
| cabeca fora do edredom | PASS | 138 quadros; menor folga 0.080u |
| sem teleporte (cama, escada e todas as acoes) | PASS | maior passo por quadro 0.43u (peD, 16.12s); cama 0.25u, escada 0.43u; limite 0,45u |
| levanta: senta, depois pes no chao | PASS | sentado em 2.78s, pes no chao em 3.47s |
| sem T-pose no giro do mundo | PASS | 0 quadros em T (na altura do ombro e abertura > 110 graus; maior abertura no giro 56); bracos variam 0.25u |
| personagem nunca congela (respiracao) | PASS | maior pausa 0 quadros (0.00s) |
| risada humana curta apos o tombo da escada | PASS | 17.66s, 0.92s, no respiro entre "escada" (17.32s) e "No fim" (18.41s) |
| punch +2,5 dB em poste/escada/cone | PASS | 40 disparos com +2,5 dB |
| voz Lax original, sem regenerar (so respiros) | PASS | amostra a amostra igual ao MP3 enviado (dif max 1/32768); 10 respiros, +3.30s, nenhum dentro da maldicao |
| voz -14 LUFS, picos -3 | PASS | -14 LUFS, pico -3.1 dBTP |
| teto do MP4 <= -1 dBTP | PASS | -1.6 dBTP, master -13.6 LUFS |
| cama de rua sem buraco | PASS | sem silencio; cama -28.9 LUFS apos ducking |
| SFX reais CC0 | PASS | 28 gravacoes, 189 disparos |
| SFX em todos os planos | PASS | 1a:17 1b:15 2a:7 2b:9 3a:9 3b:22 4a:5 4b:22 5a:9 5b:13 6a:9 6b:19 7a:5 7b:21 8:15 |

SHA-256 demo-voxel-v2-1080.mp4: `6c93a2244fdd21417e63e96dfeceae8306440c3ad0dba554c44fd0127660d90d`
