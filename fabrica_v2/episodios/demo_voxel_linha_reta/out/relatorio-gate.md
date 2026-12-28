# Relatorio do gate: PASS

Duracao guiada pela voz real (22.831s), por decisao do Lucas; demais gates sem alteracao.

| Gate | Resultado | Medida |
|---|---|---|
| 540: formato | PASS | 540x960 h264 30/1fps, aac 210k 48000Hz |
| 540: video x audio <= 0,2s | PASS | video 22.833s, audio 22.833s, dif 0.000s |
| 540: duracao = voz real (+-0,2s) | PASS | arquivo 22.833s, voz 22.831s |
| 540: todos os quadros | PASS | 685 de 685 |
| 1080: formato | PASS | 1080x1920 h264 30/1fps, aac 210k 48000Hz |
| 1080: video x audio <= 0,2s | PASS | video 22.833s, audio 22.833s, dif 0.000s |
| 1080: duracao = voz real (+-0,2s) | PASS | arquivo 22.833s, voz 22.831s |
| 1080: todos os quadros | PASS | 685 de 685 |
| nenhum trecho > 2,5s sem voz | PASS | maior intervalo 0.50s (em 9.70s) |
| voz do 0 ao fim | PASS | 1a palavra 0s, ultima termina 22.58s de 22.831s |
| voz inteligivel no MP4 final (Whisper) | PASS | 88/88 palavras iguais ao roteiro |
| maldicao: 14 palavras continuas | PASS | 10.2s a 13.86s, maior pausa 0.38s |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 12.10s (voz 12.1s), SEGUE 12.53s (voz 12.52s), COMPARTILHA 13.07s (voz 13.04s), CURTE 13.53s (voz 13.52s) |
| maldicao: 4 pops ascendentes | PASS | 12.1s x1, 12.52s x1.26, 13.04s x1.587, 13.52s x2 |
| zero colisao de texto | PASS | 685 quadros auditados (textos entre si e legenda x rosto) |
| legenda na zona segura | PASS | margem lateral min 115px, inferior min 417px |
| legenda ativa = palavra falada; 1-2 palavras | PASS | 88 palavras conferidas |
| voto: cards 1 e 2 legiveis >= 2,5s | PASS | 4.33s inteiros na tela |
| voto: banner COMENTA 1 OU 2 legivel >= 2,5s | PASS | 3.03s inteiro na tela |
| shadowMap ativo em todos os quadros | PASS | min 426 cubos com cast+receive |
| camera move em todos os beats/planos | PASS | 1a:1.7u 1b:2.0u 2a:3.7u 2b:4.8u 3a:1.0u 3b:3.3u 4a:2.6u 4b:5.6u 5a:2.8u 5b:2.7u 6a:1.6u 6b:2.2u 7a:3.1u 7b:20.9u 8:4.0u |
| cenario novo a cada beat | PASS | poste > quarto > cafe > ideia > faixa > alerta > escada > mundo > voto |
| nenhum quadro 2D chapado | PASS | maior area de cor unica 23% (16.9s), min 1167 tons, min 495 cubos em cena |
| sem quadro preto/congelado | PASS | nenhum |
| voz -14 LUFS, picos -3 | PASS | -14 LUFS, pico -3.1 dBTP |
| teto do MP4 <= -1 dBTP | PASS | -1.5 dBTP, master -13.5 LUFS |
| cama de rua sem buraco | PASS | sem silencio; cama -29.5 LUFS apos ducking |
| SFX reais CC0 | PASS | 27 gravacoes, 161 disparos |
| SFX em todos os planos | PASS | 1a:13 1b:13 2a:4 2b:13 3a:15 3b:16 4a:3 4b:26 5a:8 5b:13 6a:11 6b:14 7a:5 7b:5 8:13 |

SHA-256 demo-voxel-1080.mp4: `1ae8799c77e018472c923b6ce207af1be72dfe19e6c737f80eaab8269c2aaed2`
