# Relatorio do gate: PASS

V4 com a voz do Lucas: mesma animacao da v4 (commit c65c9fe), so voz, tempos, legenda e mix mudam (55.410625s).

**FPS conferido: 540 = 60 fps, 1080 = 60 fps.**

**Referencia: a v4 com voz Lax continua intacta** (../demo_voxel_linha_reta_v4/out/demo-voxel-v4-1080.mp4). Este gate mede tecnica; nao julga gosto nem humor.

| Gate | Resultado | Medida |
|---|---|---|
| auditoria e desta versao da cena | PASS | 3325 de 3325 quadros auditados; hash da cena, da biblioteca e do manifest confere |
| 540: formato | PASS | 540x960 h264 60/1fps, aac 199k 48000Hz |
| 540: FPS = 60 constante | PASS | declarado 60/1, medio 60/1, contado 3325 quadros / 55.417s = 60.00 fps |
| duracao entre 50 e 59,8s | PASS | 55.411s (voz enviada de 46,21s + 22 respiros) |
| 540: video x audio <= 0,2s | PASS | video 55.417s, audio 55.416s, dif 0.001s |
| 540: duracao = voz real (+-0,2s) | PASS | arquivo 55.417s, voz 55.411s |
| 540: todos os quadros | PASS | 3325 de 3325 |
| 1080: formato | PASS | 1080x1920 h264 60/1fps, aac 199k 48000Hz |
| 1080: FPS = 60 constante | PASS | declarado 60/1, medio 60/1, contado 3325 quadros / 55.417s = 60.00 fps |
| duracao entre 50 e 59,8s | PASS | 55.411s (voz enviada de 46,21s + 22 respiros) |
| 1080: video x audio <= 0,2s | PASS | video 55.417s, audio 55.416s, dif 0.001s |
| 1080: duracao = voz real (+-0,2s) | PASS | arquivo 55.417s, voz 55.411s |
| 1080: todos os quadros | PASS | 3325 de 3325 |
| nenhum trecho > 2,5s sem voz | PASS | maior intervalo 1.08s (em 8.36s) |
| voz do 0 ao fim | PASS | 1a palavra 0s, ultima termina 55.29s de 55.410625s |
| voz inteligivel no MP4 final (Whisper) | PASS | 145/147 palavras iguais ao roteiro na passada longa; "por" saiu "pro" e foi reconferido em recorte do MP4 por 2 modelos: certo (ate a escada derrubar zeca degrau por degrau); "pai" saiu "pa" e foi reconferido em recorte do MP4 por 2 modelos: certo (voce vai virar pai esse ano se nao quer comenta segue compartilha e curte) |
| maldicao: 14 palavras continuas | PASS | 23.136s a 26.893s, maior pausa 0.105s |
| maldicao: 4 botoes acendem na palavra | PASS | COMENTA 24.80s (voz 24.795s), SEGUE 25.20s (voz 25.19s), COMPARTILHA 25.68s (voz 25.675s), CURTE 26.60s (voz 26.585s) |
| maldicao: 4 pops ascendentes | PASS | 24.795s x1, 25.19s x1.26, 25.675s x1.587, 26.585s x2 |
| maldicao entre 23 e 28s, com mini-Zeca | PASS | 23.136s a 26.893s; mini-Zeca em 50 quadros, pousa em 23.75s ("pai") |
| zero colisao de texto | PASS | 3325 quadros auditados (textos entre si e legenda x rosto) |
| numero nunca solto na legenda | PASS | 200 METROS | 1 ANDAVA | OU 2 | COMENTA 1 | OU 2! |
| legenda na zona segura | PASS | margem lateral min 115px, inferior min 409px |
| legenda x rosto da formiga (so passagem rapida) | PASS | S06c: 0.03s, S09a: 0.17s, S09c: 0.07s, S10a: 0.07s (camera ou formiga cruzando a faixa da legenda). Fora da conta, declarado: S10b (formiga de costas, sem rosto visivel) e S06c ate 21.88s (rosto ainda atras da duna) |
| legenda ativa = palavra falada; 1-2 palavras | PASS | 147 palavras conferidas |
| voto: cards 1 e 2 legiveis >= 2,5s | PASS | 6.27s inteiros na tela |
| voto: banner COMENTA 1 OU 2 legivel >= 2,5s | PASS | 4.03s inteiro na tela |
| cena do voto com cerca de 6s | PASS | 6.37s |
| shadowMap ativo em todos os quadros | PASS | min 425 cubos com cast+receive |
| camera move em todos os beats/planos | PASS | S01:7.6u S02a:3.1u S02b:5.0u S02c:1.2u S03a:1.8u S03b:0.6u S04a:1.4u S04b:7.3u S04c:3.0u S05:6.2u S06a:0.7u S06b:2.9u S06c:1.7u S07a:3.0u S07b:3.1u S08a:1.8u S08b:1.1u S08c:9.7u S09a:1.0u S09b:1.4u S09c:3.4u S10a:0.9u S10b:0.9u S10c:8.7u S11a:3.6u S11b:1.2u S11c:11.4u S12:3.9u |
| 12 cenas S01 a S12, cenario novo a cada beat | PASS | S01 trilha, S02 quarto+cafe, S03 cafe, S04 ideia+faixa, S05 escada, S06 virada+duna, S07 alerta, S08 formiga+busca, S09 calor+busca, S10 placa+bussola+marcha, S11 marcha+mundo, S12 voto |
| nenhum plano parado: corte a cada ~3s | PASS | 28 planos; o mais longo tem 3.16s (fora o voto) |
| nenhum quadro 2D chapado | PASS | maior area de cor unica 20% (33.5s), min 380 tons, min 488 cubos em cena |
| sem quadro preto/congelado | PASS | nenhum |
| clipping: bone/corpo x poste | PASS | 208 quadros com poste, 55+ pecas do Zeca testadas (SAT); menor folga 0.0001u |
| bone amassa no BONK e volta com overshoot | PASS | copa 34% mais baixa e aba dobrada 101 graus em 6.594s; rebote: copa -40%, aba -46 graus |
| clipping: cabeca x edredom | PASS | 154 quadros por SAT; menor folga 0.074u |
| clipping: corpo x barreira | PASS | 129 quadros por SAT; menor folga 0.001u |
| clipping: corpo x cone | PASS | 239 quadros por SAT; menor folga 0.111u |
| clipping: Zeca x formiga | PASS | 470 quadros por SAT; menor folga 0.021u |
| clipping: personagens x placa | PASS | 119 quadros por SAT; menor folga 0.731u |
| apoio: pes e assento na cama e nos degraus | PASS | contato max cama 0.035u, degrau 0.037u (Zeca tem 2,2u; poses aprovadas na v3) |
| formiga: patas nunca abaixo da areia | PASS | 999 quadros; pata mais baixa a 0.034u (fora entrar e sair do ninho) |
| sem teleporte em nenhuma acao | PASS | maior passo por quadro 0.40u (S04a, 9.93s), dentro dos planos e nos cortes de acao continua (S02a>S02b 0.09u, S03a>S03b 0.04u, S04b>S04c 0.13u, S06a>S06b 0.19u, S11a>S11b 0.20u); limite 0,45u. Fora da conta, como na v3: cortes que mudam de lugar no mesmo cenario (S02c>S03a 2.30u, S07a>S07b 1.01u) e trocas de cenario |
| sem T-pose no giro do mundo | PASS | 0 quadros em T (na altura do ombro e abertura > 110 graus; maior abertura no giro 56); bracos variam 0.22u |
| personagem nunca congela (respiracao) | PASS | maior pausa 2 quadros (0.03s) |
| risada humana apos o poste e apos a escada | PASS | poste 8.405s (1s), escada 17.388s (0.92s), nos respiros da voz |
| punch +2,5 dB em poste/escada/cone | PASS | 23 disparos com +2,5 dB |
| voz do Lucas original, sem regenerar (so respiros) | PASS | amostra a amostra igual ao voice-lucas-v4.mp3 enviado (dif max 1/32768); 22 respiros, +9.20s, nenhum dentro da maldicao; cortes em vale da voz, o mais alto a -39.7 dB (limite -38; esta voz emenda mais as palavras que a Lax) |
| S01: gancho da v3 (barreira em 0,55s, sem pancada de poste) | PASS | volta ao trilho; sons: whoosh_curto, passo, toc, boing, bip_re, whoosh |
| S03: impacto na palavra PA | PASS | 6.594s |
| S04: pula o cone de costas, na linha | PASS | pes a 1.47u sobre um cone de 0,66u; nao sai do eixo |
| S05: 3 degraus inteiros + calcada, em perfil | PASS | batidas em 16.46s, 16.72s, 16.96s, 17.218s, nas palavras "degrau por degrau"; assentos em 1.16 > 0.78 > 0.40 > 0.01u |
| S06: praca vira areia antes da maldicao | PASS | onda em 19.54s, formiga surge em 21.88s |
| S08/S10: placas e bussola inteiras e legiveis >= 1s | PASS | 200 METROS 1.40s, INTEGRACAO DE CAMINHO 1.10s, bussola 1.45s |
| S08/S09: vai em zigue-zague, volta em linha reta | PASS | ida: 4 viradas, 3.5u de largura; volta: desvio max 0.000u |
| S09: calor apaga o rastro na palavra | PASS | some de 34.46s a 35.48s ("apaga" em 34.38s), com chiado real |
| S10/S11: contador anda de 1 em 1 | PASS | formiga 194 a 202 (200 em "passos"), Zeca 1 a 3 |
| camera: eixo <= 40 graus por plano | PASS | S01:23 S02a:20 S02b:41 S02c:1 S03a:2 S03b:1 S04a:2 S04b:1 S04c:5 S05:6 S06a:2 S06b:8 S06c:4 S07a:9 S07b:4 S08a:2 S08b:1 S08c:12 S09a:31 S09b:4 S09c:1 S10a:2 S10b:2 S10c:2 S11a:8 S11b:2 S11c:38 S12:5 (S02b = cama da v3, mantida) |
| biblioteca P1 exportada e usada na cena | PASS | buildRua, buildQuarto, buildCafe, buildEscadaria, buildDeserto em fabrica_v2/engine/voxel/cenarios.js; sem Math.random/Date.now |
| v4 com voz Lax intacta; cena, rig, cameras e cenarios sem nenhuma edicao | PASS | pasta da v4 e biblioteca identicas ao commit c65c9fe; esta versao carrega o mesmo scene.js |
| v3 intacta | PASS | identica ao commit 3359959 |
| respiros so de 0,15 / 0,4 / 0,7s | PASS | 0.15s: reta? PÁ, poste. genial, costas. cone, deserto, você, | 0.4s: né? natureza, dia. curte. passos. mundo? | 0.7s: degrau. Cataglyphis. ninho. cheiro, reta. caminho. hora, inteiro. |
| voz -14 LUFS, picos -3 | PASS | -14 LUFS, pico -3.1 dBTP |
| teto do MP4 <= -1 dBTP | PASS | -1.3 dBTP, master -14 LUFS |
| cama continua (rua e vento) sem buraco | PASS | sem silencio; cama -28.4 LUFS apos ducking |
| SFX todos CC0 | PASS | 32 gravacoes, 381 disparos |
| SFX em todos os planos | PASS | S01:16 S02a:7 S02b:11 S02c:9 S03a:19 S03b:5 S04a:5 S04b:19 S04c:18 S05:21 S06a:3 S06b:6 S06c:11 S07a:9 S07b:13 S08a:15 S08b:6 S08c:34 S09a:5 S09b:20 S09c:24 S10a:11 S10b:4 S10c:32 S11a:22 S11b:10 S11c:23 S12:15 |

SHA-256 demo-voxel-v4-voz-lucas-1080.mp4: `ae99f93a68778e91163a136c83b301c05851cc189f6fb765c94bb66cdee2c34d`
