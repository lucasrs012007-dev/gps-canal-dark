# Frente 5: Autopsia de Canais Novos (0 a 100k em <= 4 Meses) e Blindagem de Algoritmo

Documento tecnico da **Operacao de Guerra Dezembro 2026** para o canal do **Zeca (`fabrica_v2`)**. Todos os canais, URLs, inscritos, visualizacoes, medianas, outliers, datas e duracoes abaixo foram coletados ao vivo em `2026-12-02T17:54:29Z` via `yt-dlp --js-runtimes node` e YouTube Atom RSS oficial, e estao auditados em `operacao_dezembro_2026/data/canais_novos.json`.

**Nota metodologica obrigatoria sobre datas:** o YouTube nao expoe a data exata de criacao da conta via `yt-dlp`. Por esse motivo, nenhuma data de criacao foi estimada ou inventada: cada linha reporta estritamente a data do upload mais antigo observado na amostra (`oldest_sample_upload_date`), a data mais recente (`newest_sample_upload_date`), a quantidade de Shorts amostrados (`total_shorts_sampled`) e a contagem total de uploads publicos do canal (`total_channel_uploads`, via playlist oficial `UU`). Em 13 dos 14 canais, a amostragem alcancou o Short mais antigo do catalogo inteiro (`reached_channel_oldest_short: true`), todos estritamente dentro da janela de agosto a dezembro de 2026 (`20260803` a `20261202`).

---

## Secao 1 - Tabela Empirica dos 14 Canais Novos / Em Explosao Recente (Agosto a Dezembro de 2026)

A varredura ao vivo reuniu **14 canais reais** (4 em PT, 7 em ES, 3 em EN), todos na faixa de **294 a 59.500 inscritos** (0 a 100k) e com janela amostral integralmente entre **03/08/2026 e 02/12/2026**, atuando nos nichos de animacao 2D, stickman, cenarios hipoteticos ("E se?" / "What if" / "Que pasaria si"), curiosidades rapidas e biologia bizarra.

### 1.1 Panorama Consolidado dos 14 Canais (Ordenado por Max Views)

| # | Canal e URL | Idioma | Inscritos | Shorts Amostrados / Uploads Totais | Janela Amostral (`oldest` a `newest`) | Posts/Sem (Est.) | Mediana Views | Media Views | Top Video Views e URL | Outlier Score | Duracao Media (Mediana) |
|---|---|---|---:|---:|---|---:|---:|---:|---|---:|---:|
| 1 | **Biologia Oculta** (`https://www.youtube.com/channel/UCJNRvK6qaSVdqa5rSVU06lQ`) | PT | 7.290 | 20 / 20 (integral) | `20261020` a `20261107` (18d) | 7,78 | 5.303 | 169.643,65 | 1.975.402 (`https://www.youtube.com/shorts/T6BQCa4riN0`) | 372,51x | 68,89s (67,0s) |
| 2 | **¿Qué pasaría si...?** (`https://www.youtube.com/channel/UCMhaB-EtTryPUYo96m3WwvA`) | ES | 9.090 | 15 / 15 (integral) | `20261123` a `20261202` (9d) | 11,67 | 142.742 | 373.167,80 | 1.733.592 (`https://www.youtube.com/shorts/XJtBZyHmuC8`) | 12,14x | 87,69s (89,0s) |
| 3 | **Pelis Rotas - Que pasaria si...?** (`https://www.youtube.com/channel/UCyks8fLEYgQQlE4ehcc5kgw`) | ES | 43.000 | 40 / 50 (integral) | `20261103` a `20261202` (29d) | 9,66 | 77.144,5 | 280.479,38 | 1.680.760 (`https://www.youtube.com/shorts/pw1jCeFThSQ`) | 21,79x | 64,50s (61,5s) |
| 4 | **Datos+Curiosos** (`https://www.youtube.com/channel/UCYLsTzzoE5pOCWcesflQEeg`) | ES | 13.700 | 55 / 55 (integral) | `20261103` a `20261129` (26d) | 14,81 | 43.109 | 150.114,18 | 1.547.970 (`https://www.youtube.com/shorts/4kx3wI80MRg`) | 35,91x | 127,82s (134,0s) |
| 5 | **E Se Você Voltasse** (`https://www.youtube.com/channel/UCe49fd4DoWfowad-gl-EzxQ`) | PT | 6.840 | 21 / 21 (integral) | `20261112` a `20261201` (19d) | 7,74 | 61.065 | 132.719,33 | 1.401.220 (`https://www.youtube.com/shorts/kazZC2LcGOw`) | 22,95x | 54,52s (52,0s) |
| 6 | **Curiously Stickman** (`https://www.youtube.com/channel/UC4_i19a3i-QUbqSbO6drJYg`) | EN | 1.210 | 39 / 40 (integral) | `20261112` a `20261201` (19d) | 14,37 | 3.522 | 31.081,97 | 797.816 (`https://www.youtube.com/shorts/rRHJ9w_4IZ4`) | 226,52x | 91,50s (88,5s) |
| 7 | **Secretos del Cuerpo Humano** (`https://www.youtube.com/channel/UC-q6327ilQs-akSNpE_30eg`) | ES | 59.500 | 150 / 498 (amostra recente) | `20260803` a `20261202` (121d) | 8,68 | 7.200 | 33.439,70 | 536.142 (`https://www.youtube.com/shorts/659dD4zu01g`) | 74,46x | 109,58s (111,0s) |
| 8 | **Anatovix** (`https://www.youtube.com/channel/UC-xvUM6rz1felycc4xMTsjw`) | EN | 1.230 | 63 / 71 (integral) | `20261103` a `20261201` (28d) | 15,75 | 658 | 5.191,33 | 263.609 (`https://www.youtube.com/shorts/CW03vnudWNo`) | 400,62x | 77,00s (82,0s) |
| 9 | **MED. ED** (`https://www.youtube.com/channel/UCDLrC_1PotuVeUMF_t1Er-Q`) | EN | 6.930 | 119 / 136 (integral) | `20260803` a `20261201` (120d) | 6,94 | 1.100 | 5.279,55 | 176.208 (`https://www.youtube.com/shorts/x_4rFsN2RaM`) | 160,19x | 120,69s (130,0s) |
| 10 | **Palistorico** (`https://www.youtube.com/channel/UCgkp76iN0Qs7u20daVNzQsg`) | ES | 623 | 19 / 22 (integral) | `20261105` a `20261109` (4d) | 33,25 | 4.876 | 17.381,32 | 102.612 (`https://www.youtube.com/shorts/c9ABD1ll0G8`) | 21,04x | 74,00s (72,5s) |
| 11 | **¿ Y si te pasa a ti ? \| Stickman en Español** (`https://www.youtube.com/channel/UC2FgecJb7F8QotxbTMpKPEA`) | ES | 695 | 32 / 52 (integral) | `20261112` a `20261201` (19d) | 11,79 | 3.697 | 13.089,97 | 101.821 (`https://www.youtube.com/shorts/GSIYr_Z1VQw`) | 27,54x | 51,96s (51,0s) |
| 12 | **GalaxyKnowledge** (`https://www.youtube.com/channel/UCmgUCJ2yTWFdwX5ZaGl_T0g`) | ES | 294 | 55 / 71 (integral) | `20261112` a `20261202` (20d) | 19,25 | 1.200 | 4.200,96 | 100.056 (`https://www.youtube.com/shorts/sUyJmd3RAYo`) | 83,38x | 51,69s (48,0s) |
| 13 | **E Se Você Soubesse?** (`https://www.youtube.com/channel/UC80lD7kMzy6xUkmqHSVEEQA`) | PT | 313 | 129 / 145 (integral) | `20260803` a `20261027` (85d) | 10,62 | 978 | 1.107,13 | 33.721 (`https://www.youtube.com/shorts/HdwB2EbNHIM`) | 34,48x | 34,56s (32,0s) |
| 14 | **E Se Você** (`https://www.youtube.com/channel/UC4ghp10z9KIUcll97FKL4Ww`) | PT | 876 | 14 / 21 (integral) | `20261022` a `20261130` (39d) | 2,51 | 2.758,5 | 4.220,29 | 25.543 (`https://www.youtube.com/shorts/JWwNX_YO0pg`) | 9,26x | 43,86s (43,5s) |

**Nota editorial obrigatoria sobre `Curiously Stickman` (linha #6):** este canal consta na tabela empirica apenas por atender aos criterios quantitativos da varredura (stickman 2D recente, 0 a 100k inscritos), mas seus videos de maior alcance exploram temas NSFW e clickbait adulto/brainrot completamente fora do padrao familiar do Zeca (e de alto risco para anunciantes e YPP). **Regra dura:** usar esse caso exclusivamente como observacao tecnica de estrutura de ritmo e leitura de silhueta 2D; **jamais copiar topicos NSFW, duplo sentido adulto ou clickbait apelativo**.

### 1.2 Evidencia de Explosao por Agrupamento Tematico (Top 3 Videos dos Principais Casos)

Os dados de `top_3_videos` em `data/canais_novos.json` comprovam que canais que ultrapassam 1 milhao de views nos primeiros 30 dias nao acertam por sorte isolada: assim que um angulo estoura, eles dobram a aposta na mesma familia tematica em poucos dias.

| Canal | Rank | Video URL | Views | Duracao | Upload | Titulo Literal (Limpo) |
|---|---:|---|---:|---:|---|---|
| **Biologia Oculta** (PT) | #1 | `https://www.youtube.com/shorts/T6BQCa4riN0` | 1.975.402 | 48,0s | `20261031` | Esse pássaro parece ter PERNAS DEMAIS #shorts #biologia #natureza #curiosidades #animals |
| **Biologia Oculta** (PT) | #2 | `https://www.youtube.com/shorts/xxy7SVoMAkM` | 1.147.225 | 59,0s | `20261026` | Filhotes saem das COSTAS da própria mãe #shorts #natureza #sapos #curiosidades |
| **Biologia Oculta** (PT) | #3 | `https://www.youtube.com/shorts/wSZhe4OygKo` | 141.223 | 55,0s | `20261102` | Os filhotes desse sapo SAEM PELA BOCA do pai #shorts #biologia #natureza #curiosidades #animals |
| **¿Qué pasaría si...?** (ES) | #1 | `https://www.youtube.com/shorts/XJtBZyHmuC8` | 1.733.592 | 92,0s | `20261201` | En casa hablamos... #humor #madre #terror |
| **¿Qué pasaría si...?** (ES) | #2 | `https://www.youtube.com/shorts/epAKGPc0yxM` | 1.064.119 | 91,0s | `20261127` | ¿Y si tu madre, por una vez, llegara al tres? #mama #humor #casa |
| **¿Qué pasaría si...?** (ES) | #3 | `https://www.youtube.com/shorts/vMMuFFBmTMU` | 670.346 | 89,0s | `20261128` | ¿Y si tu madre te llamara por tu nombre completo? #madre #humor #whatif |
| **Pelis Rotas - Que pasaria si...?** (ES) | #1 | `https://www.youtube.com/shorts/pw1jCeFThSQ` | 1.680.760 | 62,0s | `20261119` | ¿Y si en Five Night's At Freddy's la batería no se acabara? #fnaf #fivenightsatfreddys #animatronics |
| **Pelis Rotas - Que pasaria si...?** (ES) | #2 | `https://www.youtube.com/shorts/G1OtXv7wzB0` | 1.358.847 | 59,0s | `20261103` | ¡HISTORIA COMPLETA en el PERFIL! Harry en Slytherin |
| **Pelis Rotas - Que pasaria si...?** (ES) | #3 | `https://www.youtube.com/shorts/4hrTmezddts` | 1.060.685 | 60,0s | `20261103` | ¿Y si Dumbledore se lo contara todo a Harry desde el primer día? |
| **Datos+Curiosos** (ES) | #1 | `https://www.youtube.com/shorts/4kx3wI80MRg` | 1.547.970 | 135,0s | `20261112` | De México a Argentina ¿En COCHE? ? #mapas #geografia #argentina #mexico #ruta #viajes #pais |
| **Datos+Curiosos** (ES) | #2 | `https://www.youtube.com/shorts/FwXTNu2C1TQ` | 1.089.276 | 133,0s | `20261119` | What is the most common surname in every province of Argentina? #argentina #history #animation #c... |
| **Datos+Curiosos** (ES) | #3 | `https://www.youtube.com/shorts/0YoM2c8xqr4` | 1.033.862 | 148,0s | `20261112` | México vs Europa: el tamaño real te va a sorprender #mapas #geografia #map #animation #mexico |
| **E Se Você Voltasse** (PT) | #1 | `https://www.youtube.com/shorts/kazZC2LcGOw` | 1.401.220 | 47,0s | `20261119` | E se você levasse Pelé, Ronaldo, Romário e Ronaldinho pro 7 a 1? \| EP 4 #whatif #futebol #copa2014 |
| **E Se Você Voltasse** (PT) | #2 | `https://www.youtube.com/shorts/Tv1T2lk7-Co` | 191.218 | 48,0s | `20261119` | What if you brought 1970 Pelé to the 7-1? \| EP 3 |
| **E Se Você Voltasse** (PT) | #3 | `https://www.youtube.com/shorts/Pn1l2uq8JUs` | 139.138 | 54,0s | `20261123` | E se você FINALMENTE vencesse o 7 a 1 com Pelé, Ronaldo e Ronaldinho?\| EP 9 #copa2014 #whatif |
| **¿ Y si te pasa a ti ? \| Stickman en Español** (ES) | #1 | `https://www.youtube.com/shorts/GSIYr_Z1VQw` | 101.821 | 47,0s | `20261120` | ¿Y si tu SANGRE fuera azul? |
| **¿ Y si te pasa a ti ? \| Stickman en Español** (ES) | #2 | `https://www.youtube.com/shorts/KmL0Buw_WM8` | 36.240 | 57,0s | `20261119` | ¿Y si se inventara el TELETRANSPORTE? |
| **¿ Y si te pasa a ti ? \| Stickman en Español** (ES) | #3 | `https://www.youtube.com/shorts/Nj4BEJqOkxI` | 29.984 | 46,0s | `20261120` | ¿Y si tu cuerpo funcionara con energia SOLAR? |

**Metricas agregadas reais da amostra (`resumo_agregado` em `data/canais_novos.json`):**
- **Total de canais validados:** 14 (4 PT, 7 ES, 3 EN); 13 com catalogo integral amostrado.
- **Inscritos:** minimo 294, P25 740,25, mediana 4.035, P75 8.640, maximo 59.500 (`Secretos del Cuerpo Humano`).
- **Maior outlier relativo:** `Anatovix` com **400,62x** (263.609 views vs mediana de 658 em `https://www.youtube.com/shorts/CW03vnudWNo`), seguido por `Biologia Oculta` com **372,51x** (1.975.402 views vs mediana de 5.303 em `https://www.youtube.com/shorts/T6BQCa4riN0`) e `Curiously Stickman` com **226,52x** (797.816 views vs mediana de 3.522 em `https://www.youtube.com/shorts/rRHJ9w_4IZ4`, registro estatistico com descarte tematico obrigatorio por conteudo NSFW).
- **Outlier mediano do grupo:** **35,19x** (P75 em **140,99x**; media em **107,34x**). A distribuicao prova uma lei de potencia extrema: canais novos raramente crescem de forma linear; 1 ou 2 outliers de 20x a 400x acima da mediana rompem a bolha inicial e puxam a base de inscritos.

---

## Secao 2 - Anatomia Empirica de Quem Fura a Bolha nos Primeiros 30 Dias

### 2.1 Duracao Exata: Percentis Reais e Arbitragem Oficial dos 2 Perfis da Operacao Dezembro 2026

Foram medidas **426 duracoes exatas** de Shorts enriquecidos nos 14 canais, alem das **42 duracoes** dos videos Top 3 (`3` por canal):

| Recorte Empirico | N | Min | P10 | P25 | Mediana (P50) | Media | P75 | P90 | Max |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Todos os Shorts enriquecidos | 426 | n/a | 33,0s | 49,0s | **70,5s** | 78,16s | 100,75s | 135,5s | n/a |
| Media por canal (`avg_duration_sec`) | 14 | 34,56s | n/a | 52,60s | **71,44s** | 75,59s | 90,55s | 117,36s | 127,82s |
| Videos campeoes (`top_3_videos`) | 42 | 18,0s | n/a | 48,0s | **63,5s** | 80,33s | 99,5s | 134,8s | 171,0s |

Ao segmentar os **42 videos campeoes (`top_3_videos`)** em tres faixas de duracao e por idioma, emerge o achado estrategico mais importante desta frente:

1. **Faixa <= 65s (22 videos, 52,4% dos Top 3):** mediana de **48,0s** e mediana de **69.660 views**. E a faixa dominante absoluta no **Brasil (PT-BR)**, onde a mediana das duracoes medias de canal e **49,19s**:
   - `Biologia Oculta` (PT) atingiu **1.975.402 views** em **48,0s** (`https://www.youtube.com/shorts/T6BQCa4riN0`), **1.147.225 views** em **59,0s** (`https://www.youtube.com/shorts/xxy7SVoMAkM`) e **141.223 views** em **55,0s** (`https://www.youtube.com/shorts/wSZhe4OygKo`).
   - `E Se Você Voltasse` (PT) atingiu **1.401.220 views** em **47,0s** (`https://www.youtube.com/shorts/kazZC2LcGOw`), **191.218 views** em **48,0s** (`https://www.youtube.com/shorts/Tv1T2lk7-Co`) e **139.138 views** em **54,0s** (`https://www.youtube.com/shorts/Pn1l2uq8JUs`).
   - `¿ Y si te pasa a ti ? | Stickman en Español` (ES) atingiu **101.821 views** em **47,0s** (`https://www.youtube.com/shorts/GSIYr_Z1VQw`).
   - `E Se Você` (PT) opera em **43,86s** medios (top video de 25.543 views em **40,0s**: `https://www.youtube.com/shorts/JWwNX_YO0pg`).
2. **Faixa 66s a 100s (9 videos, 21,4% dos Top 3):** mediana de **89,0s** e mediana de **102.612 views**. Destaque editorial em ES para `¿Qué pasaría si...?`, que em apenas **9 dias** (`20261123` a `20261202`, 15/15 uploads) construiu mediana de **142.742 views** e pico de **1.733.592 views** com episodios de **89,0s a 92,0s** (`XJtBZyHmuC8`, `epAKGPc0yxM`, `vMMuFFBmTMU`). *(Nota de descarte: `Curiously Stickman` tambem entra nessa estatistica bruta com 797.816 views em 83,0s via `rRHJ9w_4IZ4`, mas e descartado de recomendacoes de formato e pauta por depender de clickbait NSFW fora do padrao familiar do Zeca; observar apenas o ritmo de cortes e a silhueta 2D.)*
3. **Faixa > 100s (11 videos, 26,2% dos Top 3):** mediana de **133,0s** e mediana de **282.105 views**. Canais como `Datos+Curiosos` (**133,0s a 148,0s** -> 1.547.970 views), `Secretos del Cuerpo Humano` (**102,0s a 121,0s** -> 536.142 views), `Anatovix` (**125,0s** -> 263.609 views) e `MED. ED` (**166,0s a 171,0s** -> 176.208 views) aproveitam o teto de 3 minutos dos Shorts para capturar alto tempo total de exibicao.

**Arbitragem oficial unificada na `fabrica_v2` (alinhada em `01`, `04` e `05`):**
- **Perfil A (`v3.1_curto`, 80% da grade = segunda a sabado):** **`7 segmentos`**, **`95 a 105 palavras`** (tolerancia tecnica de preflight `92 a 108`), **`34s a 38s`** (`duracao_alvo: 36.0`, `duracao_max: 39.0`). Preserva o DNA vencedor validado no `ep14_rola_bosta` (`1.200` views em `1h39m`) e garante velocidade real de producao para sustentar a cadencia diaria sem quebra com um unico operador.
- **Perfil B (`v3_padrao`, 20% da grade = domingo 19h BRT):** **`9 segmentos`**, **`120 a 132 palavras`**, **`42s a 48s`** (`duracao_alvo: 44.0`, `duracao_max: 48.0`), alinhado diretamente ao ponto doce PT-BR de **47s-48s** observado nos campeoes `E Se Você Voltasse` (47,0s) e `Biologia Oculta` (48,0s). Funciona como teste A/B semanal controlado contra o Perfil A em AVD e rewatch.
- **Formato longo (`80s a 92s`) oficialmente adiado para janeiro/2027:** produzir episodios de ~90s em HTML5 Canvas dobraria o tamanho de `scenes.js` (~2.800 linhas) e dividiria o foco operacional em dezembro. Em dezembro/2026, foco total nos Perfis A e B.

### 2.2 Cadencia Semanal Real (`estimated_posts_per_week`)

Os 14 canais mostram uma cadencia substancialmente acima da media amadora de 2 a 3 videos por semana:
- **Percentis globais:** minimo **2,51**, P25 **8,01**, **mediana 11,14**, media **12,49**, P75 **14,70**, maximo **33,25** posts/semana.
- **Por idioma (mediana):** PT **7,76 posts/semana** (~1,1 Short/dia), ES **11,79 posts/semana** (~1,7 Short/dia), EN **14,37 posts/semana** (~2,0 Shorts/dia).
- **Licao critica de consistencia vs sprint de queima:**
  - `Palistorico` (ES) publicou **19 Shorts em 4 dias** (`20261105` a `20261109`, ritmo equivalente a **33,25/semana**), alcancou um pico inicial de **102.612 views**, mas estacionou em **623 inscritos** ao interromper a cadencia.
  - Em contraste, os canais que converteram views em base real de inscritos sustentaram **1 a 2 Shorts diarios sem buracos**: `Biologia Oculta` (**7,78/sem**, 7.290 inscritos em 18d), `E Se Você Voltasse` (**7,74/sem**, 6.840 inscritos em 19d), `Pelis Rotas - Que pasaria si...?` (**9,66/sem**, 43.000 inscritos em 29d), `¿Qué pasaría si...?` (**11,67/sem**, 9.090 inscritos em 9d) e `Datos+Curiosos` (**14,81/sem**, 13.700 inscritos em 26d).
  - Na extremidade baixa, `E Se Você` (PT), com apenas **2,51 posts/semana** (14 Shorts em 39 dias), ficou limitado a **25.543 views** de pico e **876 inscritos**.

**Meta operacional unificada para o Zeca em Dezembro 2026:** **1 Short/dia inegociavel (7 Shorts/semana = 29 Shorts no ciclo de 02/12 a 31/12)**, dividido em **Lote 1 (`ep15..ep30`, 16 episodios)** e **Lote 2 (`ep31..ep43`, 13 episodios reservados para a Regra da Trinca de Ouro e pautas reserva)**. Essa meta casa diretamente com a mediana empirica do Brasil (**7,76 posts/semana**) e garante consistencia sem queda de acabamento visual. A aceleracao para **10 a 12 Shorts/semana** (adicionando 3 dias com 2 episodios espacados em >= 6 horas) fica programada exclusivamente para **apos estabilizar o Lote 1** sem atrasos nem perda de retencao.

### 2.3 Janelas de Horario Recomendadas para o Brasil (BRT / UTC-3)

O canal do Zeca possui dois marcadores demograficos decisivos que invalidam horarios genericos de madrugada: **37,9% do publico assiste na Smart TV** e **30,4% tem entre 13 e 17 anos**. **Esclarecimento de arquitetura:** o arquivo `config_canal.json` da raiz (com os horarios `14:20`, `15:00`, `21:40`, `23:18`) pertence exclusivamente ao pipeline legado **`fabrica_dark`** e **nao governa a `fabrica_v2`**. Na **`fabrica_v2`**, as regras de formato, duracao e metricas do Zeca sao governadas por **`fabrica_v2/REGRAS_EPISODIO.md`**, e os horarios de renderizacao e publicacao sao controlados no disparo do workflow **`.github/workflows/fabrica_v2_render.yml`**. As janelas abaixo orientam o disparo diario em dezembro para capturar o pico escolar/ferias e o prime time familiar na sala de estar:

| Janela (BRT / UTC-3) | Publico-Alvo Dominante | Racional de Distribuicao | Uso Recomendado na Grade |
|---|---|---|---|
| **11:00 a 12:15 BRT** | 13-17 anos (saida do turno da manha + almoco mobile) + ferias escolares de dezembro | O Short entra em indexacao 30 a 60 minutos antes do pico de 12:00-13:30, acumulando testes iniciais rapidos no celular antes da tarde | **Slot matinal alternativo (ou Slot 1 nos dias de 2 posts apos estabilizar o Lote 1)** |
| **16:45 a 17:45 BRT** | 13-17 anos (pos-escola turno da tarde) + transicao para Smart TV | Ponte entre o pico adolescente mobile e o inicio da audiencia de sala/TV a partir das 18:00 | **Slot diario de segunda a sabado (Perfil A `v3.1_curto`: 34s-38s)** |
| **19:00 a 20:30 BRT** | **Prime Time Smart TV (37,9%)** + familia/adolescentes juntos na sala | Maior volume simultaneo de sessoes em TV conectada no Brasil, onde o HUD TV-First (`y >= 332`, valor `72px`) e a comedia visual do Zeca elevam retencao e rewatch coletivo | **Slot nobre (episodios carro-chefe Perfil A na semana e Perfil B `v3_padrao` 42s-48s no domingo 19h BRT)** |
| **Sabado e Domingo: 10:30-11:30 BRT e 18:30-20:00 BRT** | Audiencia mista TV + 13-17 anos em lazer de fim de semana | Manha de fim de semana concentra uso intenso de TV na sala por jovens; noite de domingo gera sessoes longas de maratona | **Grade de fim de semana (sabado Perfil A; domingo 19h BRT Perfil B; dobradinha espacada em 8h apenas apos estabilizar o Lote 1)** |

**O que cortar imediatamente:** evitar publicacao fria entre **22:30 e 08:30 BRT** (jamais replicar na `fabrica_v2` o antigo slot noturno `23:18` herdado do `config_canal.json` da `fabrica_dark` legada), faixa em que o publico de 13-17 anos e a audiencia de TV familiar despencam, reduzindo a velocidade de sinais na primeira hora critica de teste do feed.

### 2.4 Estrutura de Gancho `0s-2s` e Titulos Empiricos

A auditoria quantitativa dos **42 titulos campeoes (`top_3_videos`)** em `data/canais_novos.json` revela 5 componentes recorrentes de alta conversao:
- **59,5% (25/42)** usam 2 a 4 hashtags enxutas diretamente no titulo (`#shorts` + nicho).
- **47,6% (20/42)** abrem com **interrogacao direta (`?`)**, criando lacuna cognitiva imediata.
- **35,7% (15/42)** formulam explicitamente uma **premissa hipotetica ("E se..." / "Y si..." / "What if / What happens...")**.
- **35,7% (15/42)** destacam **1 unica expressao-gatilho em CAIXA ALTA** (`PERNAS DEMAIS`, `COSTAS`, `SAEM PELA BOCA`, `SANGRE`, `TELETRANSPORTE`, `FINALMENTE`, `OVNI GIGANTE`).
- **31,0% (13/42)** ancoram a promessa em um **numero concreto** (`7 a 1`, `1970`, `30 days`, `10 segundos`, `11`, `1 ano`, `9 Months`, `3 dias`).

**Protocolo de Gancho `0s-2s` para a `fabrica_v2`:**
1. **Frame `0.0s` ja no meio do absurdo (zero introducao):** nenhum cumprimento, nenhuma apresentacao de canal, nenhuma pergunta generica ("Voce ja parou para pensar..."). A primeira imagem ja mostra o Zeca sofrendo a consequencia fisica da regra.
2. **Primeira frase falada `<= 2,2s` (7 a 11 palavras):** combina **situacao cotidiana + quebra fisica/numerica** (exemplos alinhados ao padrao empirico: "Cada espirro do Zeca encolhe ele 1 ano!" ou "O fone do Zeca travou no ouvido por 365 dias!").
3. **Titulo visual curto na tela abaixo do HUD (`y >= 332`):** maximo de 4 a 6 palavras com 1 termo em destaque, legivel em Smart TV a 3 metros de distancia.
4. **Regra da Trinca de Ouro (48h-72h):** sempre que um episodio do Zeca superar **5x a mediana do canal**, a proxima pauta da fila e interrompida para produzir **2 variacoes diretas ou continuacoes** do mesmo universo tematico em ate 72 horas (replicando o padrao observado em `¿Qué pasaría si...?`, `E Se Você Voltasse`, `Pelis Rotas` e `Biologia Oculta`).

### 2.5 Padrao de Comentarios e Enquetes que Dispara o Segundo Empurrao do Algoritmo

Em canais novos (0 a 100k), o YouTube Shorts distribui cada video em ondas sucessivas (teste inicial de centenas a poucos milhares de impressoes -> onda secundaria de 10k-50k -> onda aberta de 100k-1M+). O salto entre a Onda 1 e a Onda 2 depende de tres sinais simultaneos: **taxa de nao-deslize (`Viewed vs Swiped Away` >= 75%-80%)**, **retencao/rewatch (`>= 100%-115%` no Perfil A de 34s-38s e `>= 95%-105%` no Perfil B de 42s-48s)** e **velocidade de interacao (comentarios + compartilhamentos por 1.000 views)** nos primeiros 60 a 180 minutos.

**Engenharia de engajamento compativel com TV (37,9%) e celular (13-17 anos):**
1. **Enquete Visual Muda no Fecho (Formula 1 da `fabrica_v2`):** exibir dois cards binarios (`1:` vs `2:`) por **2,8s a 3,2s** dentro da zona segura (`x=54..900`, `y=332..880`) sem desperdicar narracao anunciando a enquete. Quem assiste no celular comenta apenas `"1"` ou `"2"` em menos de 2 segundos (friccao minima, explosao de volume de comentarios); quem assiste na TV pausa ou reassiste o loop para ler as duas opcoes (explosao de rewatch!).
2. **Dilema Binario ou Zoeira Social no Comentario Fixado (apos liberar Recursos Avancados):** publicar nos primeiros 5 minutos um comentario fixado de 1 linha com polarizacao limpa (ex.: `"Voce escolhia 1 ou 2? Quem escolher 2 tem coragem demais"` ou `"Manda pro amigo que sobreviveria 3 segundos nisso"`). Evitar pedidos vazios como "comenta o que achou".
3. **Efeito Bola de Neve nos Primeiros 30 Minutos:** responder os primeiros 5 a 10 comentarios com uma micro-pergunta bem-humorada na voz do Zeca (gerando threads de 2 a 3 respostas por usuario, o que dobra a contagem de comentarios e prolonga o tempo de tela parada no Short em loop).
4. **Enquete Real de Pauta na Aba Posts (Comunidade) + Episodio Resposta:** transformar a opcao vencedora da enquete muda do episodio anterior no tema do episodio seguinte (`"Voces escolheram a opcao 1, entao o Zeca pulou no buraco..."`), criando retorno organico de espectadores recorrentes.

---

## Secao 3 - Checklist Tecnico Anti-Desmonetizacao (Animacao por Codigo + Voz Sintetica no YPP 2026)

### 3.1 Separacao Obrigatoria Entre Duas Politicas Distintas do YouTube em 2026

Grande parte dos canais automatizados perde monetizacao por confundir duas regras independentes do YouTube:

1. **Regra de Monetizacao YPP (Conteudo Reutilizado + Conteudo Inautentico):**
   - Em **15 de julho de 2025**, o YouTube renomeou oficialmente sua politica de **"Conteudo Repetitivo" (Repetitious Content)** para **"Conteudo Inautentico" (Inauthentic Content)** dentro das Politicas de Monetizacao do Programa de Parcerias do YouTube (`support.google.com/youtube/answer/1311392`).
   - A regra **nao proibe animacao por codigo nem uso de ferramentas de IA/TTS**. O que ela **bloqueia** e o padrao de producao em massa sem valor criativo original: historias de template onde personagens enfrentam sempre a mesma situacao com o mesmo desfecho, slideshows de imagens estaticas com texto rolando, clipes desconexos sem narrativa autoral e reutilizacao de midia de terceiros sem transformacao substancial.
2. **Regra de Transparencia (Disclosure de Conteudo Alterado ou Sintetico / "Uso de IA"):**
   - Ativa desde marco de 2024 no YouTube Studio (campo **Conteudo alterado ou sintetico / Uso de IA** em `Atributos` no envio; `support.google.com/youtube/answer/14328491`).
   - **Quando e obrigatorio marcar "Sim":** quando o video contem midia gerada/alterada por IA que **parece realista** e pode induzir o espectador a achar que uma pessoa real disse/fez algo, que uma filmagem de evento/lugar real aconteceu de fato ou que uma cena fotorrealista e real.
   - **Quando NAO e obrigatorio marcar:** conteudo **claramente irrealista ou animado** (como a animacao 2D minimalista do Zeca desenhada em HTML5 Canvas), efeitos especiais estilizados e uso de IA apenas como apoio produtivo (roteiro, ideias, legendas).
   - **Ponto critico sobre voz sintetica (`--engine gemini --mode batch`, voz `Mako`):** NUNCA clonar ou imitar a voz de uma pessoa real identificavel (celebridade, politico, jornalista, outro youtuber). Usando uma voz sintetica estilizada/generica para narrar animacao 2D claramente ficticia, a recomendacao de seguranca maxima e: manter 100% de clareza artistica de desenho animado (zero fotorrealismo enganoso) e, caso algum episodio futuro utilize qualquer cena realista gerada por IA ou audio realista de evento ficticio, ativar o rotulo de disclosure sem medo (o YouTube declara explicitamente que o rotulo de transparencia **nao reduz alcance nem penaliza monetizacao**, ao passo que omitir disclosure em midia realista pode gerar remocao do video ou suspensao do YPP).

### 3.2 Checklist Tecnico Obrigatorio para Cada Episodio da `fabrica_v2`

Marcar todos os 6 blocos abaixo antes de aprovar o envio em `fabrica_v2/engine/enviar_youtube.py`:

#### Bloco A - Variacao Visual Real no Canvas (Anti-Template e Anti-Slideshow)
- [ ] **Zero cenario reciclado identico:** cada episodio deve introduzir cenarios, paleta ambiente e props proprios da premissa em `player.html` / codigo de cenas, nunca reaproveitando o mesmo fundo estatico de episodios anteriores.
- [ ] **Coerencia objeto-fala 100%:** todo objeto concreto mencionado na narracao (ex.: fone, microfone, placa, balanca, lupa, buraco, sirene) aparece efetivamente desenhado e fisicamente ancorado ao Zeca ou ao cenario (regra permanente de `fabrica_v2/REGRAS_EPISODIO.md`).
- [ ] **Auditoria obrigatoria de dinamica visual (`render.py --auditoria --estrito`):** garantir **maior gap visual `<= 2,0s`** medido exclusivamente por eventos visuais reais (sem contar troca de legendas), combinando `window.FX` (`punchIn`, `punchCam`, `impactFrame`, `smearTrail`, `whip_left`, `whip_up`, `zoom_through`), `Beto.squashPop`, variacao de poses/expressoes (`bug_eyes`, `jaw_drop`, `dizzy`) e lip-sync nas falas diretas do Zeca.
- [ ] **Zero slideshow ou texto corrido passivo:** nunca segurar um quadro estatico com apenas legenda passando por mais de 2 segundos; usar montagem rapida de micro-cortes (~2s cada) no miolo (`montagem`).

#### Bloco B - Sincronizacao de Audio, Voz Atuada e Ritmo Nao-Robotico
- [ ] **Voz atuada e pausas comicas preservadas (`fabrica_v2/engine/gerar_audio.py`):** gerar audio em lote via `--engine gemini --mode batch` (voz `Mako`), preservando **margem de ataque de `0,06s`** (zero corte de silaba), pausas comicas reais de **`0,16s` a `0,22s`** nas trocas de segmento e **`0,40s` de respiro** apos a punchline do payoff.
- [ ] **Trava anti-metralhadora e calibragem relativa de `atempo`:** nunca comprimir o audio em ritmo mecanico continuo (`atempo > 1.0` proibido dentro da janela do perfil ativo: `34s-38s` no Perfil A `v3.1_curto` e `42s-48s` no Perfil B `v3_padrao`), e calibrar `calcular_fator_atempo` relativamente a `alvo_f` (`duracao_alvo` do roteiro) para nao forcar desaceleracao `0.95` em episodios do Perfil A abaixo de `40s`.
- [ ] **Silencio dramatico e SFX diegeticos sincronizados ao frame:** aplicar `silencio_pre: 0.22` real antes do payoff (mutando cama e caudas de `whoosh`/`riser`) e pontuar gagues visuais com SFX exatos (`vine_boom`, `record_scratch`, `boing`, `pop`, `sneeze`), mixagem final padronizada em **`-14 LUFS`** e **True Peak `<= -1,5 dBTP`**.

#### Bloco C - Roteiro Autoral e Personalidade Recorrente do Zeca
- [ ] **Protagonista consistente com arco unico:** o Zeca (moletom vermelho, personalidade propria) reage com solucoes criativas diferentes em cada episodio (`falsa_saida` inedita), quebrando o padrao "personagem na mesma situacao com o mesmo desfecho" que o YouTube lista como exemplo direto de `Inauthentic Content`.
- [ ] **Rotacao obrigatoria de ganchos e estruturas:** proibida qualquer abertura repetida de template (como `"Voce! E, voce mesmo!"` ou repetir `"Calma, e que..."` em episodios consecutivos); alternar entre os 5 modelos de gancho de `REGRAS_EPISODIO.md` e inserir obrigatoriamente a quebra de ritmo no meio do episodio (`zona_climax_seg` no Perfil A `v3.1_curto` de 7 segmentos; `quebra_15s` no Perfil B `v3_padrao` de 9 segmentos).
- [ ] **Zero copia literal de roteiros de terceiros:** referencias mineradas de canais EN/ES servem apenas para identificar mecanicas de retencao ou temas universais; toda piada, escalada, dialeto PT-BR e payoff do Zeca e escrito originalmente.

#### Bloco D - Politica de Assets Proprios, Fontes e Licencas (Zero Risco de Content ID / Reused Content)
- [ ] **Visual 100% autoral programado em HTML5 Canvas:** zero clipes de filmes, animes, series, jogos ou videos de outros criadores; todo frame sai da engine propria (`character.js`, `hud.js`, `player.html`).
- [ ] **SFX auditados e livres de reivindicacao:** utilizar apenas arquivos em `assets/sfx/` com licenca CC0 documentada em `assets/sfx/catalogo.json`, geracao comercial licenciada (ElevenLabs) ou sintese acustica procedural local (`audio/sound_design.py`).
- [ ] **Trilha / cama sonora segura:** zero musicas comerciais protegidas por Content ID; usar exclusivamente camas instrumentais proprias/CC0/YouTube Audio Library livres de atribuicao ou com atribuicao correta na descricao.
- [ ] **Fontes licenciadas localmente:** usar apenas fontes abertas embarcadas em `fabrica_v2/engine/fonts/`.
- [ ] **Zero reupload duplicado:** nunca subir o mesmo episodio duas vezes (nem mesmo mudando apenas titulo ou cor de fundo).

#### Bloco E - Metadados Limpos e Disclosure Correto no Upload
- [ ] **Metadados originais por episodio (`enviar_youtube.py`):** titulo, descricao e tags especificos da historia de cada video (nunca copiar exatamente a mesma descricao em bloco para todos os videos sem resumo unico do episodio).
- [ ] **Disclosure de IA aplicado corretamente:** para episodios 100% em animacao 2D estilizada do Zeca sem cenas fotorrealistas e sem imitacao de pessoa real, nao ha obrigacao de rotulo de midia realista; se qualquer episodio futuro usar imagem/video fotorrealista gerado por IA ou som realista de evento simulado, ativar `Conteudo alterado ou sintetico = Sim` no YouTube Studio (ou campo equivalente `containsSyntheticMedia` via API quando suportado).

#### Bloco F - Dossie de Prova de Autoria para a Revisao Humana do YPP
- [ ] **Descricao "Sobre" do canal clara e autoral:** declarar explicitamente que o canal e um estudio independente de animacao 2D programada em codigo (HTML5 Canvas) com roteiros originais de humor e ciencia protagonizados pelo personagem Zeca.
- [ ] **Video "Bastidores / Como o Zeca e Animado" pronto antes de aplicar ao YPP:** manter 1 Short ou video curto (45s-90s) mostrando a tela do codigo da `fabrica_v2`, desenho do personagem no Canvas e sincronizacao da timeline de audio. Na revisao manual (e eventual apelacao em video do YPP), essa evidencia elimina qualquer suspeita de automacao generica em massa.

---

## Secao 4 - Passo a Passo Direto para Liberar Recursos Avancados (Advanced Features) no YouTube Studio

O YouTube opera em tres niveis de qualificacao de canal (`Padrao` -> `Intermediarios` -> `Avancados`; referencia oficial `support.google.com/youtube/answer/9891124` e `answer/9890437`). Para um canal novo na Operacao Dezembro 2026, liberar os **Recursos Avancados** na primeira semana e obrigatorio para nao perder ferramentas de retencao e conversao.

### 4.1 Pre-Requisito (Etapa 0): Liberar Recursos Intermediarios (2 minutos)

Antes de liberar os Recursos Avancados, a conta precisa ter o telefone verificado:
1. Acesse **`https://m.youtube.com/verify`** (ou no desktop: **YouTube Studio -> Configuracoes -> Canal -> Qualificacao para recursos -> Recursos intermediarios -> Verificar numero de telefone**).
2. Informe seu numero de celular (cada numero pode verificar no maximo **2 canais por ano**), escolha SMS ou chamada de voz e digite o codigo de 6 digitos.
3. Efeito imediato: destrava videos acima de 15 minutos, miniaturas personalizadas, transmissoes ao vivo e libera o botao de acesso aos **Recursos Avancados**.

### 4.2 Caminho Mais Rapido (Recomendado): Verificacao por Video de ~6 a 30 Segundos pelo Celular

**Esclarecimento de privacidade (essencial para canal dark):**
- O video de verificacao e **100% privado ao Google** apenas para validar que existe um criador humano real por tras do canal e coibir spam automatizado.
- Ele **NAO aparece no seu canal**, **NAO fica publico**, **NAO e vinculado ao rosto dos videos do Zeca** e nenhum inscrito jamais vera esse video.
- Por politica oficial de privacidade do Google, o video (ou documento) e **excluido automaticamente** assim que o canal consolida historico suficiente (ou apos 1 ano sem uso dos recursos avancados). Voce tambem pode exclui-lo manualmente em **Conta do Google -> Informacoes pessoais -> Verificacao por video -> Excluir** (atencao: nao exclua manualmente antes de o canal ter historico consolidado, pois isso revoga o acesso aos Recursos Avancados ate nova verificacao).

**Passo a passo exato:**
1. No computador, entre no **YouTube Studio** logado como **proprietario principal** da conta do canal (nao funciona em conta supervisionada por responsavel ou perfil sem permissao de proprietario principal).
2. No menu lateral esquerdo, clique em **Configuracoes** (engrenagem) -> **Canal** -> aba **Qualificacao para recursos**.
3. Expanda **3. Recursos avancados** e clique em **Acessar recursos**.
4. Selecione **Usar verificacao por video** -> clique em **Proximo** -> clique em **Receber e-mail** (ou escaneie o **QR Code** diretamente na tela com o celular).
   - Atalho direto no celular (logado na mesma conta Google do canal): **`https://myaccount.google.com/video-verification/submit`**.
5. No celular, abra o link recebido por e-mail (use Chrome ou Safari atualizado) e toque em **Iniciar verificacao**.
6. Permita acesso a camera frontal, posicione o rosto em ambiente bem iluminado (sem bone, sem oculos escuros, sem contraluz forte e com outros apps de camera fechados).
7. Siga a acao guiada na tela por cerca de **6 a 30 segundos** (olhar para a camera, acompanhar um ponto com o olhar ou virar lentamente a cabeca conforme a seta).
8. Envie o video e aguarde o e-mail de confirmacao.
- **Prazo real de aprovacao:** normalmente **ate 24 horas** (frequentemente aprovado em poucas horas).

### 4.3 Alternativas Oficiais (Caso Prefira Nao Gravar Video)

| Metodo Alternativo | Como Fazer | Privacidade e Retencao | Prazo Real |
|---|---|---|---|
| **Documento de identidade valido (RG, CNH ou Passaporte)** | Em **Recursos avancados -> Acessar recursos**, selecione **Usar documento de identidade valido** (ou acesse `https://myaccount.google.com/identity-document/submit` no celular com camera traseira Full HD) e fotografe o documento fisico sem reflexos | Privado ao Google, nunca exibido no canal; excluido automaticamente apos historico suficiente do canal (ou em 1 ano de inatividade) | **Ate 24 horas** |
| **Historico do canal (sem video e sem documento)** | Selecionar **Criar historico do canal** e manter rotina regular de uploads 100% dentro das Diretrizes da Comunidade, sem strikes, sem spam e sem metadados enganosos | Nenhum envio biometrico ou documental necessario | **Tipicamente ate 2 meses** de atividade consistente e limpa |

*Nota importante:* a verificacao por video ou documento pode nao aparecer imediatamente para algumas contas recem-criadas; se aparecer apenas "Criar historico do canal", mantenha a rotina diaria limpa e verifique novamente a aba apos as primeiras semanas de atividade. Tambem e fundamental manter a **verificacao em 2 etapas (2FA)** ativa na Conta Google (exigencia obrigatoria para o YPP).

### 4.4 O Que Destrava Imediatamente Apos a Aprovacao (Impacto Direto na Operacao Dezembro 2026)

Assim que o status em **Qualificacao para recursos -> Recursos avancados** mudar para **Ativado (verde)**, o canal do Zeca ganha 6 alavancas imediatas:

1. **Video Relacionado em Shorts (`Related Video`):** no YouTube Studio (**Conteudo -> Shorts -> Detalhes -> Video relacionado**), permite colocar um link clicavel nativo diretamente sobre o player do Short apontando para outro video do proprio canal. Uso tatico imediato: ligar cada episodio a **Parte 2** (ou ao proximo episodio do mesmo universo tematico, como no padrao de `E Se Você Voltasse` e `Pelis Rotas`) e, futuramente, a compilacoes longas do Zeca para gerar horas de exibicao e elevar a conversao de espectadores em inscritos.
2. **Fixar Comentarios (`Pin comments`) em Shorts e videos:** destrava a mecanica da Secao 2.5 de fixar a pergunta/enquete polarizadora nos primeiros 5 minutos apos o upload para acelerar a velocidade de comentarios da Onda 1 para a Onda 2.
3. **Links clicaveis na descricao de videos longos e posts da comunidade** (e links externos na bio/perfil conforme elegibilidade), viabilizando funis futuros de produto ou redes paralelas.
4. **Limites diarios ampliados de uploads e criacao de Shorts:** essencial para rodar com folga a cadencia de **1 Short/dia (7/semana = 29 Shorts em dezembro)** e absorver a futura escalada para **10 a 12 Shorts/semana** apos estabilizar o Lote 1 sem bater em travas de conta nova.
5. **Contestacao de reivindicacoes de Content ID e incorporacao de transmissoes ao vivo:** camada defensiva caso algum SFX ou trilha sofra reivindicacao indevida.
6. **Pre-requisito obrigatorio para solicitar o Programa de Parcerias do YouTube (YPP) e alerta do corte de 01/02/2027:** sem Recursos Avancados ativos, nao e possivel aplicar para o YPP. Ate **31/01/2027**, a barra vigente exige: nivel inicial de financiamento de fas/Shopping (**500 inscritos + 3 milhoes de views publicas validas em Shorts em 90 dias** ou 3.000h em 12 meses) e nivel completo de receita de anuncios no Feed de Shorts (**1.000 inscritos + 10 milhoes de views publicas validas em Shorts em 90 dias** ou 4.000h em 12 meses). **Corte oficial de 01/02/2027:** a partir dessa data, a barra de entrada no YPP para novos canais de Shorts sobe para **20 milhoes de views publicas validas em 90 dias** (ou **8.000 horas** assistidas em videos longos nos ultimos 365 dias), somada a exigencia de manter **10 milhoes de views/90 dias continuos** para permanecer elegivel a divisao de receita do pool de Shorts. Por isso, em dezembro/2026 o canal precisa construir receita paralela (afiliados/micro-oferta) e preparar futuras compilacoes horizontais conectadas por Video Relacionado.
