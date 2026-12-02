# Frente 2 (Wave 3 Refinado): Mineracao 5 Idiomas + Sprint Dezembro 2026 (29 Shorts: Lote 1 `ep15..ep30` + Lote 2 `ep31..ep43`) + Top 3 Roteiros v3.1

Documento empirico da **Operacao de Guerra Dezembro 2026** para o canal **Zeca (Fabrica v2 / v3.1)**, refinado integralmente na **Wave 3** conforme as prescricoes das **Falhas #1, #2, #7 e #9** de `operacao_dezembro_2026/AUDITORIA_ADVERSARIAL.md`.
Todos os URLs, contagens de views, medianas de canal, multiplicadores `outlier_score`, duracoes e datas citados abaixo existem literalmente em `operacao_dezembro_2026/data/outliers_zeca.json` (e `.csv`), `operacao_dezembro_2026/data/canais_novos.json` e `operacao_dezembro_2026/data/transcripts_top10.json`. Campos nao retornados pela coleta estao reportados literalmente como `null` ou `subtitles_found: false`.

---

## 1. Resumo Empirico dos Datasets Reais (`outliers_zeca.json` + `canais_novos.json`)

Coleta combinada a partir de duas bases reais no repositorio:
1. **`operacao_dezembro_2026/data/outliers_zeca.json`:** 4 rodadas via `miner_outliers.py` (`--shorts-only --expand-channels`, amostra de 10 a 20 Shorts por canal, limiar rigido `outlier_score >= 3.0x` acima da mediana do proprio canal), mescladas sem duplicatas por `video_id`.
2. **`operacao_dezembro_2026/data/canais_novos.json`:** 14 canais novos ou em explosao recente (`0` a `100k` inscritos, janela comprovada via Atom RSS de `20260803` a `20261202`, `426` Shorts com duracao medida) nos nichos de animacao 2D, stickman, "E se...?" e biologia bizarra (`PT`, `ES`, `EN`).

**Filtro duro de qualidade de ancora (Wave 3, Falha #1):**
- Proibido usar como evidencia primaria qualquer URL com `views < 10.000`, `mediana_views < 500` ou `upload_date < 20250101`.
- Todas as 7 ancoras antigas (2019-2022) ou distorcidas por micro-mediana da Wave 1 foram removidas integralmente da tabela de sprint, do Top 20 editorial e das recomendacoes de roteiro.

### 1.1 Metricas Consolidadas por Idioma (`outliers_zeca.json`)

| Idioma | Shorts Coletados | Outliers Reais (`>= 3.0x`, n=10..20) | Taxa de Outliers |
|---|---:|---:|---:|
| `DE` (Alemao) | 71 | 53 | 74.6% |
| `ES` (Espanhol) | 65 | 44 | 67.7% |
| `EN` (Ingles) | 62 | 44 | 71.0% |
| `PT` (Portugues) | 58 | 42 | 72.4% |
| `FR` (Frances) | 52 | 40 | 76.9% |
| **TOTAL** | **308** | **223** | **72.4%** |

- **Canais unicos auditados em `outliers_zeca.json`:** `113`
- **Canais novos/em explosao auditados em `canais_novos.json`:** `14` (`4` PT, `7` ES, `3` EN; mediana de `4,035` inscritos; janela `20260803` a `20261202`; mediana de `35.19x` de `outlier_score`)
- **Nota de frescor em `outliers_zeca.json`:** a partir da 2a rodada, o endpoint individual de video do YouTube ativou trava anti-bot `Sign in to confirm you're not a bot` para requisicoes nao autenticadas do IP da VM; por isso campos nao retornados em `outliers_zeca.json` permanecem `null` e o frescor recente (`ago-dez/2026`) foi reforco-ancorado via Atom RSS em `canais_novos.json`.

### 1.2 Top 20 Outliers Reais Editoriais Filtrados (`outliers_zeca.json`, `views >= 10,000`, `mediana >= 500`)

Selecao filtrada para o nicho editorial do Zeca (curiosidades, biologia, corpo humano, animais e "E se..."), removendo ruido fora de nicho (DIY, musica, jogos, desenhos mudos) e removendo qualquer registro anterior a `20250101` ou com micro-mediana (`< 500`):

| # | Idioma | Canal | Titulo Coletado | Views | Mediana Canal | `outlier_score` | Duracao | Data (`upload_date`) | URL Exata |
|---:|---|---|---|---:|---:|---:|---:|---|---|
| 1 | `EN` | AumSum's Science | Why is too much Salt bad for us? / #aumsum #kids #shorts #science | 172,453,277 | 9,400 (n=15) | **18346.09x** | 31s | null | https://www.youtube.com/shorts/7bTVcbWrLb0 |
| 2 | `ES` | CLUB DE INVESTIGADORES | EL MEGALODÓN... ¿¡ES REAL?! / CLUB DE INVESTIGADORES #shorts / #education for #kids | 40,501,783 | 6,000 (n=15) | **6750.30x** | 60s | null | https://www.youtube.com/shorts/QtWZF8pFJMY |
| 3 | `DE` | AumSum's What-If | What if we were Made of Gold? / #aumsum #kids #shorts (referencia de formato; tema descartado no Sprint) | 49,242,988 | 10,000 (n=15) | **4924.30x** | 52s | null | https://www.youtube.com/shorts/4TFrfy26XeQ |
| 4 | `FR` | KIDZOKI | Learn How Our Body Processes Food #kids #learn | 182,891,670 | 76,000 (n=15) | **2406.47x** | 23s | null | https://www.youtube.com/shorts/HzvQjb-Pknk |
| 5 | `EN` | KIDZOKI | What Are Bad Habits? #kids #learn | 140,739,327 | 76,000 (n=15) | **1851.83x** | 16s | null | https://www.youtube.com/shorts/iE7-qVLbs2M |
| 6 | `ES` | CLUB DE INVESTIGADORES | EL DIENTES DE SABLE MODERNO / CLUB DE INVESTIGADORES #shorts / #education for #kids | 5,477,239 | 6,000 (n=15) | **912.87x** | 60s | null | https://www.youtube.com/shorts/T8mwRRU7b4M |
| 7 | `ES` | Happy Learning Español | ¿Por qué algunas serpientes son venenosas? / #Shorts | 640,713 | 3,000 (n=15) | **213.57x** | 51s | null | https://www.youtube.com/shorts/zyeA4KnKhGc |
| 8 | `EN` | AumSum's Science | Why do Humans Fear Snakes? / #aumsum #kids #shorts #science | 1,593,216 | 9,400 (n=15) | **169.49x** | 38s | null | https://www.youtube.com/shorts/9xBzdv35PqU |
| 9 | `EN` | Fizzle Wop | Learn This! CANDY'S JOURNEY Inside You! #shorts #funny | 5,602,739 | 41,000 (n=15) | **136.65x** | 46s | null | https://www.youtube.com/shorts/HvKSxUZT0zk |
| 10 | `PT` | Mundo da Lumi | Nem todo mundo consegue enrolar a língua assim 3 curiosidades do corpo | 276,268 | 3,000 (n=15) | **92.09x** | 49s | null | https://www.youtube.com/shorts/QqXf57lfaaI |
| 11 | `FR` | Kiri & Nova | Why Does This Lizard LICK Its Own EYEBALLS?! | 1,600,000 | 20,000 (n=15) | **80.00x** | null | null | https://www.youtube.com/shorts/8_1ay-cchxw |
| 12 | `ES` | Animals Kids | CHEETAH vs. FALCON: Who is FASTER? Fun Facts / Animals Kids #versus #shorts | 37,000 | 596 (n=15) | **62.08x** | null | null | https://www.youtube.com/shorts/Cj8CeWQA5Ck |
| 13 | `EN` | DarDar - SuperHero | How is Pee Made? #learn #kids #shorts | 156,571,659 | 3,100,000 (n=15) | **50.51x** | 17s | null | https://www.youtube.com/shorts/xiKRO1PpOWk |
| 14 | `FR` | Kiri & Nova | Where Did My Tooth Go? #kidsquestions #animation | 888,000 | 20,000 (n=15) | **44.40x** | null | null | https://www.youtube.com/shorts/XsiVnW4V1EI |
| 15 | `EN` | DarDar - SuperHero | Animal Fact Time! #shorts #learn #animals #kids | 95,659,584 | 3,100,000 (n=15) | **30.86x** | 24s | null | https://www.youtube.com/shorts/rYIw6PGb8v0 |
| 16 | `ES` | Animals Kids | ¡El GUEPARDO no ruge... hace PÍO! Datos curiosos / Animals Kids #guepardo #shorts | 13,000 | 596 (n=15) | **21.81x** | null | null | https://www.youtube.com/shorts/l6Y5PapraRo |
| 17 | `ES` | Animals Kids | The BLUE WHALE'S heart beats only 2 TIMES per minute! Fun facts #whale #shorts | 11,000 | 596 (n=15) | **18.46x** | null | null | https://www.youtube.com/shorts/0Bn-E_5ZQtE |
| 18 | `EN` | DarDar - SuperHero | Dirty Teeth! What Should We Do? #learn #kids #shorts | 56,000,000 | 3,100,000 (n=15) | **18.06x** | null | null | https://www.youtube.com/shorts/b-wdaQirO9s |
| 19 | `FR` | Kiri & Nova | Why Does This Lizard DROP Its Own TAIL?! #science #facts #shorts | 347,000 | 20,000 (n=15) | **17.35x** | null | null | https://www.youtube.com/shorts/b85v5e0Wtpk |
| 20 | `PT` | Mundo da Lumi | Feche um olho e olhe para o lado: seu nariz aparece 3 curiosidades do corpo | 45,000 | 3,000 (n=15) | **15.00x** | null | null | https://www.youtube.com/shorts/bMLHQ8apru0 |

**Sinais adicionais verificados em `outliers_zeca.json` usados no calendario (todos `>= 3.0x` e livres de ancoras antigas/micro-mediana):**
- `https://www.youtube.com/shorts/1RDSXeRgC_Q` (`EN`, DarDar - SuperHero, `38,033,338` views vs `3,100,000` med, **12.27x**, `23s`)
- `https://www.youtube.com/shorts/u0FXJljuMJA` (`DE`, Mr dhoc, `16,147` views vs `1,800` med, **8.97x**, `68s`, `20260921`)
- `https://www.youtube.com/shorts/yfXzbkaSYdU` (`FR`, MystèreDuCorps, `20,065` views vs `2,400` med, **8.36x**, `36s`, `20261115`)
- `https://www.youtube.com/shorts/GBz_8EA9clY` (`PT`, Mundo da Lumi, `14,363` views vs `3,000` med, **4.79x**, `49s`)
- `https://www.youtube.com/shorts/fZ6KibTAhpQ` (`EN`, Peekaboo Kidz, `3,900,000` views vs `1,000,000` med, **3.90x**)
- `https://www.youtube.com/shorts/U902UH2rQ3w` (`EN`, Fizzle Wop, `133,886` views vs `41,000` med, **3.27x**, `38s`)
- `https://www.youtube.com/shorts/EGQEaYndYzQ` (`FR`, MystèreDuCorps, `8,200` views vs `2,400` med, **3.42x**, usado apenas como apoio tematico secundario de `ep28` junto a ancora primaria `HvKSxUZT0zk` de `5.6M` views)

### 1.3 Ancoras Recentes Validadas (`canais_novos.json`, `upload_date` entre `20260903` e `20261120`)

Todas as URLs abaixo existem literalmente em `operacao_dezembro_2026/data/canais_novos.json`, possuem `views >= 25,000`, `mediana_views >= 658` e `upload_date` comprovado entre setembro e novembro de 2026:

| Idioma | Canal | Titulo Coletado | Views | Mediana Canal | `outlier_score` | Duracao | Data (`upload_date`) | URL Exata |
|---|---|---|---:|---:|---:|---:|---|---|
| `EN` | Anatovix | How Does a Baby's Heart Start Beating? / The First Human Heartbeat Explained | 263,609 | 658 | **400.62x** | 125s | 20261112 | https://www.youtube.com/shorts/CW03vnudWNo |
| `PT` | Biologia Oculta | Esse pássaro parece ter PERNAS DEMAIS #shorts #biologia #natureza #curiosidades #animals | 1,975,402 | 5,303 | **372.51x** | 48s | 20261031 | https://www.youtube.com/shorts/T6BQCa4riN0 |
| `ES` | Secretos del Cuerpo Humano | What happens if you sleep with your dog every day | 536,142 | 7,200 | **74.46x** | 120s | 20260903 | https://www.youtube.com/shorts/659dD4zu01g |
| `ES` | Secretos del Cuerpo Humano | What happens if you take cold showers for 30 days | 282,105 | 7,200 | **39.18x** | 121s | 20260903 | https://www.youtube.com/shorts/nUIWBs0SR10 |
| `ES` | ¿ Y si te pasa a ti ? / Stickman en Español | ¿Y si tu SANGRE fuera azul? | 101,821 | 3,697 | **27.54x** | 47s | 20261120 | https://www.youtube.com/shorts/GSIYr_Z1VQw |
| `PT` | E Se Você | Você vê 10 segundos no futuro... mas ele vê 11 #historias #historia #curiosidades | 25,543 | 2,758.5 | **9.26x** | 40s | 20261103 | https://www.youtube.com/shorts/JWwNX_YO0pg |
| `ES` | ¿ Y si te pasa a ti ? / Stickman en Español | ¿Y si tu cuerpo funcionara con energia SOLAR? | 29,984 | 3,697 | **8.11x** | 46s | 20261120 | https://www.youtube.com/shorts/Nj4BEJqOkxI |

---

## 2. Analise das Transcricoes Filtradas (`transcripts_top10.json`) e Arbitragem Oficial de Duracao

### 2.1 Relatorio Honesto de Extracao (`--subs-batch`)

Comando executado originalmente na coleta bruta:
```bash
python3 operacao_dezembro_2026/miner_outliers.py --subs-batch operacao_dezembro_2026/data/outliers_zeca.json --top-n 14 --workers 2 --subs-out operacao_dezembro_2026/data/transcripts_top10.json
```

**Resultado empirico real gravado em `operacao_dezembro_2026/data/transcripts_top10.json`:**
- `total_analyzed`: `14`
- `with_subtitles`: `0` (`subtitles_found: false` em todos os 14 itens)
- **Causa raiz verificada via diagnostico `yt-dlp --list-subs`:** o YouTube bloqueou chamadas individuais de video e legenda sem cookies a partir do IP desta VM com `ERROR: [youtube] ... Sign in to confirm you're not a bot`. Por rigor metodologico (zero contorno de gate anti-bot e zero fabricacao de dados), **nenhum valor de WPM, palavras/seg ou transcricao literal 0s-2s foi inventado**.

### 2.2 Tabela Empirica Filtrada por Nicho Editorial (Amostra Limpa de `transcripts_top10.json`)

**Filtro editorial obrigatorio (Wave 3, Falha #9):** na coleta bruta de `transcripts_top10.json` (`14` itens), **8 registros foram excluidos editorialmente** desta analise por nao pertencerem ao nicho de animacao/curiosidades/biologia/What-if do Zeca ou por falharem no criterio de qualidade:
- Excluidos por ruido fora de nicho (7 itens): DIY de artesanato (`Mukta Art & Craft`), vlog de playground (`jennyandmarco`), modelo 3D mudo de 2015 com micro-mediana de 3 views (`Master Graphics Bundle`), desenho mudo sem fala (`Monica Toy`), programa musical (`The Voice Kids`) e episodios narrativos de franquias infantis (`KATURI` e `SpongeBob Schwammkopf`).
- Excluido por antiguidade e micro-mediana (1 item): `Script da Enfermagem` (upload de `20221031`, mediana de `188` views).

Abaixo permanecem estritamente os **6 Shorts do nicho editorial** presentes em `transcripts_top10.json` (todos `views >= 5.4M`, `mediana >= 6,000`):

| # | URL | Titulo (de `outliers_zeca.json`) | `outlier_score` | Duracao Coletada | `subtitles_found` | WPM | Palavras/seg | Gancho Literal 0s-2s |
|---:|---|---|---:|---:|---|---:|---:|---|
| 1 | https://www.youtube.com/shorts/7bTVcbWrLb0 | Why is too much Salt bad for us? / #aumsum #kids #shorts #science | **18346.09x** | 31s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |
| 2 | https://www.youtube.com/shorts/QtWZF8pFJMY | EL MEGALODÓN... ¿¡ES REAL?! / CLUB DE INVESTIGADORES #shorts / #education for #kids | **6750.30x** | 60s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |
| 3 | https://www.youtube.com/shorts/4TFrfy26XeQ | What if we were Made of Gold? / #aumsum #kids #shorts (analise de formato What-if; descartado como pauta) | **4924.30x** | 52s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |
| 4 | https://www.youtube.com/shorts/HzvQjb-Pknk | Learn How Our Body Processes Food #kids #learn | **2406.47x** | 23s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |
| 5 | https://www.youtube.com/shorts/iE7-qVLbs2M | What Are Bad Habits? #kids #learn | **1851.83x** | 16s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |
| 6 | https://www.youtube.com/shorts/T8mwRRU7b4M | EL DIENTES DE SABLE MODERNO / CLUB DE INVESTIGADORES #shorts / #education for #kids | **912.87x** | 60s | `false` | nao coletado (0.0) | nao coletado (0.0) | nao coletado (bloqueio anti-bot) |

**Protocolo obrigatorio para reexecucao local de legendas VTT/WPM:** antes de rodar `--subs-batch` localmente com `yt-dlp --cookies-from-browser chrome`, pre-filtrar a entrada estritamente para os IDs editoriais do Sprint (`ep15..ep30` + 5 reservas do Lote 2) e o Top 10 de `canais_novos.json`, impedindo que DIY/musica/desenhos mudos entrem novamente na amostra.

### 2.3 Padroes Comprovados pelos Metadados Coletados + Calibracao v3.1

Os metadados reais combinados (`outliers_zeca.json` + `canais_novos.json`) revelam 4 padroes objetivos que calibram todos os roteiros do Zeca:
1. **Janela de duracao vencedora em curiosidades animadas:** no Top 20 editorial de `outliers_zeca.json` (`31s, 60s, 52s, 23s, 16s, 60s, 51s, 38s, 46s, 49s, 17s, 24s`) somado a faixa `<= 65s` de `canais_novos.json` (mediana **`48.0s`**, com `GSIYr_Z1VQw` em `47s`, `T6BQCa4riN0` em `48s`, `Nj4BEJqOkxI` em `46s` e `JWwNX_YO0pg` em `40s`), dois polos dominam sem exigir roteiros longos de 90s: o corte enxuto **`34s-38s`** e o corte padrao **`42s-48s`**.
2. **Padrao de gancho 0s-2s nos titulos vencedores:** consequencia fisica imediata no proprio corpo ou no animal (`"Why Does This Lizard LICK Its Own EYEBALLS?!"`, `80.00x`; `"¿Y si tu SANGRE fuera azul?"`, `27.54x`; `"Esse pássaro parece ter PERNAS DEMAIS"`, `372.51x`; `"Tu as avalé un pépin de pastèque ?"`, `8.36x`). No Zeca, convertemos a pergunta em **afirmacao chocante em 2a pessoa direta no segundo 0.0**, rotacionando estruturas sem repetir a muleta `"Calma, é que..."` entre episodios consecutivos.
3. **Quebra de padrao obrigatoria entre 10s e 16s (Segmentos 3-4):** em vez de listar fatos planos em tom escolar, inserimos no segundo ~12s a ~16s a **reviravolta cotidiana ou efeito colateral absurdo** (ex.: gato ou boleto fazendo a lagartixa arrancar o rabo; abraco apertado virando cena de crime; subir 3 lances de escada no verao brasileiro sem oxigenio suficiente no sangue azul), mantendo `zona_climax_seg` no segmento 4.
4. **Payoff biologico/fisico surpreendente + Enquete Visual Muda `1 vs 2`:** o segmento `payoff` sempre aplica `silencio_pre: 0.22` (silencio real antes da punchline) e `pausa_depois: 0.40` (respiro comico), entregando uma revelacao real inesperada (lagartixa come a propria cauda; pum retido sai no bafo via pulmoes; 3 coracoes do sangue azul triplicando a ansiedade do boleto), seguida por uma **pergunta provocativa seca sem ler `"1: ... ou 2: ..."` em voz alta** enquanto os cards binarios aparecem mudos no Canvas por `2.8s` a `3.2s`.

### 2.4 Arbitragem Oficial de Perfis de Duracao (Unificada para Toda a Operacao Dezembro 2026 - Falha #7)

Para eliminar qualquer contradicao entre `01_sprint_zeca_ep15_ep30.md`, `04_blindagem_algoritmo.md`, `05_guia_automacao_e_claude_code.md` e `fabrica_v2/engine/gerar_audio.py`, toda a Operacao Dezembro 2026 opera sob **exatamente 2 perfis oficiais unificados**:

| Perfil Oficial | Peso na Grade | Frequencia / Janela | Segmentos | Palavras Faladas | Duracao Final | Parametros `roteiro.json` | Regra de Audio (`gerar_audio.py`) |
|---|---|---|---:|---:|---:|---|---|
| **Perfil A (`v3.1_curto`)** | **80% da grade** | 5 a 6x/semana (seg a sab) | **7 segs** | **95 a 105 palavras** (preflight aceita `92..108`) | **34s a 38s** | `duracao_alvo: 36.0`, `duracao_max: 39.0`, `silencio_pre: 0.22`, `pausa_pos_payoff: 0.40` | `atempo = 1.0` na faixa `34s-38s` (patch relativo a `duracao_alvo` em `calcular_fator_atempo()`, eliminando a desaceleracao fixa de `0.95x` abaixo de `40s`). |
| **Perfil B (`v3_padrao`)** | **20% da grade** | 1x/semana (domingos 19h BRT: `06/12`, `13/12`, `20/12`, `27/12`) | **9 segs** | **120 a 132 palavras** | **42s a 48s** | `duracao_alvo: 44.0`, `duracao_max: 48.0`, `silencio_pre: 0.22`, `pausa_pos_payoff: 0.40` | `atempo = 1.0` na faixa `42s-48s`; testa em A/B real a mediana PT-BR de `48.0s` (`Biologia Oculta` / `E Se Você Voltasse`) contra o Perfil A. |

**Decisoes vinculantes da arbitragem:**
- **Formato longo (`80s a 92s`):** formalmente adiado para **janeiro/2027**, pois dobra a complexidade de `scenes.js` (~2.800 linhas) e ameacaria a cadencia diaria de 1 Short/dia em dezembro/2026. Canais fora do padrao brand-safe/NSFW presentes na amostra bruta de duracao longa ficam descartados como referencia de formato.
- **Preflight unificado (`05_guia_automacao_e_claude_code.md`):** aceita ambos os perfis sem `AssertionError`: `(len(segs) == 7 and 92 <= palavras <= 108 and duracao_alvo <= 39.0)` para Perfil A **OU** `(len(segs) == 9 and 120 <= palavras <= 132 and duracao_alvo <= 48.0)` para Perfil B.
- **Criterio de promocao A/B:** se apos os 2 primeiros domingos (`06/12` e `13/12`) o Perfil B bater o Perfil A em `Retencao Media (s)` e `Views 48h`, o mix do Lote 2 (`19/12` a `31/12`) pode subir de 20% para 30% de Perfil B; caso contrario, mantem-se 80/20 ate 31/12.

---

## 3. Calendario Unificado Dezembro 2026 (Meta Oficial: 29 Shorts = Lote 1 + Lote 2)

### 3.1 Lote 1: Grade Fechada (`ep15` a `ep30`, 16 Episodios, `03/12` a `18/12/2026`)

**Auditoria Anti-Manada e Filtro de Qualidade (100% cumpridos na Wave 3):**
- Zero temas saturados descartados ("buraco na Terra", "sem dormir", "ficar rico / corpo de ouro", "cafe/cafeina", "sem agua", "sem gravidade generico").
- Zero repeticao dos temas de `fabrica_v2/BACKLOG.md` (`ja to indo`, `espirro idade`, `passo peso`, `mentira tamanho`, `cura 100x`, `espirro teletransporte`, `5 estrelas procurado`, `fone 1 ano`, `buraco terra`, `rola bosta`, `pulmao golfinho`, `sem mosquitos`).
- Zero ancoras antigas (`< 20250101`) ou distorcidas por micro-mediana (`< 500`): todos os 16 episodios abaixo estao ancorados em URLs literais de alta tracao existentes em `outliers_zeca.json` ou `canais_novos.json`, cobrindo os 5 idiomas (`PT, EN, ES, DE, FR`) e sem concentracao tripla em canal unico.

| Data | Perfil | Ep | Slug | Titulo Gancho | Referencia Empirica (`outliers_zeca.json` / `canais_novos.json`) | Justificativa Anti-Manada | Enquete Binaria (`1 vs 2` - Cards Mudos + Descricao) |
|---|---|---|---|---|---|---|---|
| `03/12` (Qui) | `A (7s)` | `ep15` | `ep15_lagartixa_olho` | Voce acabou de lamber o proprio olho! (E se virasse uma lagartixa?) | https://www.youtube.com/shorts/8_1ay-cchxw (**80.00x**, FR, 1.6M) + https://www.youtube.com/shorts/b85v5e0Wtpk (**17.35x**, FR, 347k) | Subverte o bicho mais comum da casa brasileira com 3 fatos reais bizarros (sem palpebra, pelos microscopicos no teto e jantar o proprio rabo descartado). | `1 (Sim, ando no teto)` vs `2 (Nem ferrando)` |
| `04/12` (Sex) | `A (7s)` | `ep16` | `ep16_segurar_puns` | Voce travou o pum no elevador! (E se segurasse todos da sua vida?) | https://www.youtube.com/shorts/fZ6KibTAhpQ (**3.90x**, EN, 3.9M) + https://www.youtube.com/shorts/HzvQjb-Pknk (**2406.47x**, FR, 182.8M) | Biologia constrangedora 100% real (reabsorcao intestinal de gas pelo sangue saindo na respiracao), alta taxa de compartilhamento e zero cliche de sobrevivencia. | `1 (Solto no sigilo)` vs `2 (Seguro pro bafo)` |
| `05/12` (Sab) | `A (7s)` | `ep17` | `ep17_sangue_azul` | Voce ralou o joelho... e saiu SANGUE AZUL de polvo! | https://www.youtube.com/shorts/GSIYr_Z1VQw (**27.54x**, ES, 101.8k, med 3,697, `47s`, `20261120`, `canais_novos.json`) | Substitui o cliche de riqueza por bioquimica real de hemocianina a base de cobre: imunidade ao frio extremo, falta de oxigenio no verao brasileiro e 3 coracoes triplicando a ansiedade do boleto. | `1 (Sim, viro o polvo)` vs `2 (Nem ferrando)` |
| `06/12` (Dom 19h) | `B (9s)` | `ep18` | `ep18_semente_melancia` | Voce engoliu uma semente de melancia... e ela realmente brotou! | https://www.youtube.com/shorts/yfXzbkaSYdU (**8.36x**, FR, 20.0k, med 2,400, `36s`, `20261115`) | Pega um medo universal de infancia e cruza acido estomacal real com escalada visual comica de uma horta dentro do Zeca (estreia A/B do Perfil B dominical). | `1 (Ja tive medo disso)` vs `2 (Nunca acreditei)` |
| `07/12` (Seg) | `A (7s)` | `ep19` | `ep19_dentes_infinitos` | Seus dentes nunca mais pararam de crescer (igual castor)! | https://www.youtube.com/shorts/XsiVnW4V1EI (**44.40x**, FR, 888k) + https://www.youtube.com/shorts/b-wdaQirO9s (**18.06x**, EN, 56M) | Foge de higiene bucal generica: aplica incisivos de crescimento continuo de roedores na rotina humana (roer a mesa do escritorio senao o dente fura o queixo). | `1 (Roia tudo por dente gratis)` vs `2 (Prefiro dentista)` |
| `08/12` (Ter) | `A (7s)` | `ep20` | `ep20_cerebro_nariz` | Seu cerebro parou de apagar o proprio nariz da sua visao! | https://www.youtube.com/shorts/bMLHQ8apru0 (**15.00x**, PT, 45k) | Bug sensorial imediato (o espectador testa no proprio olho durante o Short) somado a desligar o filtro auditivo do sangue correndo no ouvido. | `1 (Agora to vendo meu nariz)` vs `2 (Ainda ignoro de boa)` |
| `09/12` (Qua) | `A (7s)` | `ep21` | `ep21_segurar_xixi_72h` | Voce segurou o xixi no transito... por 72 horas! | https://www.youtube.com/shorts/xiKRO1PpOWk (**50.51x**, EN, 156.5M) + https://www.youtube.com/shorts/U902UH2rQ3w (**3.27x**, EN, 133.8k) | Oposto total do tema banido "sem agua": foca na fisiologia real da bexiga (400-500 ml, reflexo autonomo de defesa e esfincter abrindo sozinho). | `1 (Ja quase explodi no busao)` vs `2 (Nunca passo de 10 min)` |
| `10/12` (Qui) | `A (7s)` | `ep22` | `ep22_lingua_superpoder` | Sua lingua destravou o modo turbo (90% do sabor nem e na boca)! | https://www.youtube.com/shorts/QqXf57lfaaI (**92.09x**, PT, 276.2k, med 3,000, `49s`) + https://www.youtube.com/shorts/u0FXJljuMJA (**8.97x**, DE, 16.1k, med 1,800, `68s`, `20260921`) | Curiosidade sensorial testavel na hora: genetica de enrolar a lingua, 10 mil papilas gustativas e dependencia do olfato (sem cheiro, maca e cebola tem o mesmo sabor). | `1 (Consigo enrolar a lingua)` vs `2 (Nem com reza braba)` |
| `11/12` (Sex) | `A (7s)` | `ep23` | `ep23_sal_demais_corpo` | Voce virou um saleiro humano (1 pacote de sal por dentro)! | https://www.youtube.com/shorts/7bTVcbWrLb0 (**18346.09x**, EN, 172.4M, `31s`) | Ancorado no maior outlier do dataset, traduz osmose celular para comedia visual direta (celulas virando uva-passa com alarme de pressao). | `1 (Taco sal em tudo)` vs `2 (Comida leve e melhor)` |
| `12/12` (Sab) | `A (7s)` | `ep24` | `ep24_baleia_azul_fusca` | Voce virou uma baleia azul: seu coracao e um Fusca! | https://www.youtube.com/shorts/0Bn-E_5ZQtE (**18.46x**, ES, 11k) + https://www.youtube.com/shorts/rYIw6PGb8v0 (**30.86x**, EN, 95.6M) + https://www.youtube.com/shorts/CW03vnudWNo (**400.62x**, EN, 263.6k, `20261112`, `canais_novos.json`) | Escala anatomica concreta (coracao batendo 2 vezes por minuto, lingua do peso de um elefante e dormir com meio cerebro), agora com ancoragem independente tripla. | `1 (Toparia ser gigante no mar)` vs `2 (Prefiro terra firme)` |
| `13/12` (Dom 19h) | `B (9s)` | `ep25` | `ep25_guepardo_piu_piu` | Voce corre a 110 km/h... mas ruge igual passarinho! | https://www.youtube.com/shorts/l6Y5PapraRo (**21.81x**, ES, 13k) + https://www.youtube.com/shorts/Cj8CeWQA5Ck (**62.08x**, ES, 37k) + https://www.youtube.com/shorts/rYIw6PGb8v0 (**30.86x**, EN, 95.6M) | Subversao pura de expectativa animal: Zeca-guepardo intimida a savana, solta um "piu-piu" real, superaquece em 20s e perde o almoco pra hiena (2o teste A/B Perfil B). | `1 (Correr a 110 km/h piando)` vs `2 (Lento mas com rugido)` |
| `14/12` (Seg) | `A (7s)` | `ep26` | `ep26_dedos_pneu_chuva` | Voce ficou 48 horas na banheira e seus dedos viraram pneu! | https://www.youtube.com/shorts/GBz_8EA9clY (**4.79x**, PT, 14.3k, `49s`) | Derruba o mito da "pele encharcada": e o sistema nervoso encolhendo vasos para criar ranhuras antiderrapantes (quem tem lesao nervosa nao enruga). | `1 (Achava que era agua entrando)` vs `2 (Ja sabia do truque)` |
| `15/12` (Ter) | `A (7s)` | `ep27` | `ep27_passaro_8_pernas` | Esse passaro parece ter 8 PERNAS... ate voce levantar a asa! (E se virasse um jacana?) | https://www.youtube.com/shorts/T6BQCa4riN0 (**372.51x**, PT, 1,975,402 views, med 5,303, `48s`, `20261031`, `canais_novos.json`) | Quebra a concentracao em `Animals Kids` usando o maior viral PT-BR recente do dataset: a ilusao assustadora de 8 pernas sao filhotes pendurados sob as asas do pai jacana. | `1 (Carregava os filhotes na asa)` vs `2 (Corria dessa aranha voadora)` |
| `16/12` (Qua) | `A (7s)` | `ep28` | `ep28_engolir_moeda` | Voce engoliu uma moeda de 1 real (a viagem no seu estomago)! | https://www.youtube.com/shorts/HvKSxUZT0zk (**136.65x**, EN, 5.6M, `46s`) + https://www.youtube.com/shorts/EGQEaYndYzQ (**3.42x**, FR, 8.2k, apoio secundario) | Tour em 1a pessoa no acido cloridrico estomacal + peristaltismo esmagador + detector de metais do aeroporto apitando na barriga (limpo de micro-mediana). | `1 (Ja engoli moeda crianca)` vs `2 (Nunca passei por isso)` |
| `17/12` (Qui) | `A (7s)` | `ep29` | `ep29_banho_gelado_30d` | Voce tomou banho a 4 graus... por 30 dias seguidos! | https://www.youtube.com/shorts/nUIWBs0SR10 (**39.18x**, ES, 282,105 views, med 7,200, `121s`, `20260903`, `canais_novos.json`) | Substitui ancora antiga de 2022 por fisiologia extrema de choque termico no segundo 1, vasoconstricao, pico de noradrenalina e gordura marrom no calor de dezembro. | `1 (Aguento 30 dias no gelo)` vs `2 (Desisto no segundo 3)` |
| `18/12` (Sex) | `A (7s)` | `ep30` | `ep30_visao_calor_cobra` | Voce ganhou a visao termica de uma cobra venenosa por 24 horas! | https://www.youtube.com/shorts/9xBzdv35PqU (**169.49x**, EN, 1.59M, `38s`) + https://www.youtube.com/shorts/zyeA4KnKhGc (**213.57x**, ES, 640.7k, `51s`) | Substitui o cliche de cafeina por superpoder biologico real da fosseta loreal (detectar calor a 0.003 graus no breu total) com caos cotidiano no onibus e no trabalho. | `1 (Quero visao de calor)` vs `2 (Prefiro nao ver tudo)` |

*Nota de reserva imediata para `ep30` (ancora recente comprovada):* caso o operador queira priorizar data `20261120` ja no fechamento do Lote 1, `ep30_corpo_energia_solar` (`https://www.youtube.com/shorts/Nj4BEJqOkxI`, **8.11x**, ES, `29,984` views, med `3,697`, `46s`, `20261120`, `canais_novos.json`) entra como substituto direto e puxa `ep30_visao_calor_cobra` para o Lote 2.

### 3.2 Fechamento da Lacuna de Dezembro (`19/12` a `31/12/2026`): Lote 2 (`ep31..ep43`, 13 Slots - Falha #9)

Para unificar a meta mensal de **29 Shorts publicados em dezembro/2026** (1/dia inegociavel de `03/12` a `31/12`, alinhando `01`, `03`, `04` e `05`) sem deixar a janela de pico comercial de Natal e Ano Novo (`19/12` a `31/12`) sem pauta, os **13 slots do Lote 2 (`ep31..ep43`)** seguem uma regra hibrida de alta tracao:

1. **8 slots dinamicos reservados para a Regra da Trinca de Ouro (`04_blindagem_algoritmo.md`):**
   - Sempre que qualquer episodio do Lote 1 (`ep15..ep30`) romper **`>= 5.0x` a mediana recente do proprio canal Zeca** em 48h, o algoritmo sinalizou interesse ativo da audiencia naquela familia tematica (ex.: anatomia bizarra de animais, corpo humano constrangedor ou superpoderes biologicos).
   - Em vez de pular para um assunto frio, o episodio vencedor dispara imediatamente **2 continuacoes/variacoes irmas** (trinca completa) nos proximos slots livres do Lote 2, multiplicando a taxa de retorno de espectadores e o alcance organico durante a semana de Natal (`21/12` a `27/12`).
   - Distribuicao de perfis no Lote 2: `11` episodios em **Perfil A (`v3.1_curto`)** + `2` episodios dominicais (`20/12` e `27/12`, 19h BRT) em **Perfil B (`v3_padrao`, 9 segs / 42-48s)**.

2. **5 pautas reserva ja ancoradas em URLs literais verificadas (`ep31..ep35`):**
   Entram automaticamente nos dias sem disparo da Trinca de Ouro (ou abrem o Lote 2 a partir de `19/12` caso a Trinca dispare apenas na ultima semana):

| Slot | Slug Reserva | Titulo Gancho | Referencia Empirica Verificada (`outliers_zeca.json` / `canais_novos.json`) | Enquete Binaria (`1 vs 2` - Cards Mudos) |
|---|---|---|---|---|
| `ep31` | `ep31_corpo_energia_solar` | Voce parou de comer e passou a viver de luz solar (fotossintese humana)! | https://www.youtube.com/shorts/Nj4BEJqOkxI (**8.11x**, ES, `29,984` views, med `3,697`, `46s`, `20261120`, `canais_novos.json`) | `1 (Virava verde sem gastar mercado)` vs `2 (Nunca largo meu almoco)` |
| `ep32` | `ep32_dormir_com_cachorro` | Voce dormiu com seu cachorro na cama... por 365 dias seguidos! | https://www.youtube.com/shorts/659dD4zu01g (**74.46x**, ES, `536,142` views, med `7,200`, `120s`, `20260903`, `canais_novos.json`) | `1 (Dorme comigo na cama sim)` vs `2 (Cachorro na caminha dele)` |
| `ep33` | `ep33_dentes_de_sabre` | Voce ganhou presas de tigre dente-de-sabre na vida moderna! | https://www.youtube.com/shorts/T8mwRRU7b4M (**912.87x**, ES, `5,477,239` views, med `6,000`, `60s`, `outliers_zeca.json`) | `1 (Ostentava as presas gigantes)` vs `2 (Nao dava nem pra comer pao)` |
| `ep34` | `ep34_olhos_aranha` | Voce acordou com 8 olhos de aranha (enxergando em 360 graus)! | https://www.youtube.com/shorts/1RDSXeRgC_Q (**12.27x**, EN, `38,033,338` views, med `3,100,000`, `23s`, `outliers_zeca.json`) | `1 (Quero visao 360 graus)` vs `2 (Dois olhos ja dao trabalho)` |
| `ep35` | `ep35_ver_10s_futuro` | Voce enxerga 10 segundos no futuro... mas alguem na sala enxerga 11! | https://www.youtube.com/shorts/JWwNX_YO0pg (**9.26x**, PT, `25,543` views, med `2,758.5`, `40s`, `20261103`, `canais_novos.json`) | `1 (Usava pra ficar invencivel)` vs `2 (Ficava paranoico no dia 1)` |

**Resumo da capacidade mensal fechada:** `16` episodios do Lote 1 (`03/12` a `18/12`) + `13` episodios do Lote 2 (`19/12` a `31/12`: 5 reservas ancoradas + 8 slots de Trinca de Ouro) = **29 Shorts em dezembro/2026** (`25` Perfil A + `4` domingos Perfil B).

---

## 4. Top 3 Candidatos Definitivos para o `ep15` (Especificacao Canvas 2D v3.1 - Falha #2 Corrigida)

Os 3 roteiros JSON estao prontos no schema exato de `fabrica_v2/episodios/ep14_rola_bosta/roteiro.json` (**Perfil A `v3.1_curto`**: `7 segmentos`, `95 a 105 palavras`, `duracao_alvo: 36.0`, `duracao_max: 39.0`, `rate: "+18%"`, `silencio_pre: 0.22`, `pausa_pos_payoff: 0.40`, `cauda_final: 0.24`, zero muleta `"Calma, é que..."`, zero emojis e zero travessoes).

Regras visuais e de retencao v3.1 aplicadas aos 3 candidatos:
- **HUD TV-First limpo sem colisao:** `HUD.drawTopBarTV` centralizado (rotulo `>= 38px`, valor `72px`, barra de 10 blocos); proibido usar regua lateral `x=1012`; toda tarja ou titulo grande fica estritamente abaixo de `y >= 332` (`HUD.SAFE_TV.belowTopBarY`), sem redundancia tripla.
- **Censura segura de texto grande em tela:** nenhuma palavra de baixo calao em tipografia gigante; termos comicos seguros (`"LAMBEU O OLHO"`, `"RODO DE OLHO"`, `"SOLTOU O RABO"`, `"PUM TRAVADO"`, `"GAS NO BAFO"`, `"SANGUE AZUL"`, `"3 CORACOES"`) preservam monetizacao e alcance.
- **Enquete Visual Muda (regra obrigatoria Wave 3):** a narracao do segmento `fecho_enquete` faz apenas a pergunta provocativa/dilema polarizado (SEM ditar `"1: ... ou 2: ..."` para o TTS), enquanto os cards binarios `1:` vs `2:` ficam mudos e legiveis no Canvas dentro da zona segura (`x=54..900`, `y=420..820`) por `2.8s` a `3.2s` e escritos explicitamente em `youtube.descricao`.

---

### Candidato 1 (RECOMENDADO #1 -> `ep15_lagartixa_olho`): `operacao_dezembro_2026/ep15_candidato_1.json`
**Titulo:** `E se você virasse uma lagartixa?` | **Palavras faladas:** `99` (validado em Python, faixa `92..105`) | **Ancora empirica:** https://www.youtube.com/shorts/8_1ay-cchxw (**80.00x**, FR, 1.6M) + https://www.youtube.com/shorts/b85v5e0Wtpk (**17.35x**, FR, 347k)

**Correcoes Wave 3 aplicadas:**
- Gancho sem repetir `"Calma, é que..."`: `"Você acabou de lamber o próprio olho! Bem-vindo ao seu novo corpo de lagartixa."` (`record_scratch` em `"Bem-vindo"`, `pop` em `"corpo"`).
- `fecho_enquete` com enquete visual muda (sem ler `1:`/`2:` em voz alta): `"Toparia jantar o próprio rabo só pra andar no teto?"` (`pop` em `"teto"`).
- `youtube.descricao` com enquete binaria explicita: `1 (Sim, ando no teto)` vs `2 (Nem ferrando)`.

**Trocadilhos / Quebras Comicas (4 no total):**
1. Lingua virando `"rodo de vidro"` no proprio olho (`superpoder`).
2. Dormir colado no teto de cabeca pra baixo (`teto`).
3. `"Apareceu gato ou boleto na cola?"` com o rabo `"sambando no chao"` (`fuga`).
4. Rabo como `"poupanca de gordura"` que voce volta pra jantar (`fatos_insanos` -> `payoff`).

**Decupagem Cena a Cena (Canvas 2D v3.1):**
1. **`gancho` (`0.0s-4.5s`) - Frame 0.0s no Caos:** Close dramatico do Zeca-lagartixa verde com moletom vermelho passando a lingua gigante direto no proprio globo ocular (`expression: bug_eyes`, `FX.punchCam`). HUD superior: `MODO LAGARTIXA` / `NV 1`. Titulo grande em `y=350`: `LAMBEU O OLHO!`.
2. **`superpoder` (`4.5s-9.5s`):** Olho seco com poeira; lingua entra como um rodo de borracha com espuma limpa-vidros fazendo movimento de vai-e-vem sincronizado com `boing` e `ding`. HUD: `PISCADAS` / `0 / DIA`.
3. **`teto` (`9.5s-14.5s`):** Zoom-in microscopico na pata mostrando micro-pelos estilo ventosa quantica; `whip_up` revelando o Zeca de ponta-cabeca dormindo tranquilo no teto do quarto com travesseiro colado. HUD: `ADERENCIA` / `100%`.
4. **`fuga` (`14.5s-20.0s`, `zona_climax_seg`):** Alarme vermelho; de um lado um gato gigante, do outro um boleto gigante com dentes (`record_scratch` em `"boleto"`). Zeca ejeta a cauda (`boom`), o rabo fica sambando com notas musicais no chao (`boing`) enquanto o Zeca foge em `smearTrail` pela parede.
5. **`fatos_insanos` (`20.0s-25.5s`, `zona_suspense_seg`):** Luz apaga (cenario breu total) e o Zeca liga visao noturna colorida em neon (`cristal`); corte para raio-X da cauda desenhada como cofrinho porquinho escrito `GORDURA` enquanto `riser` sobe ate o corte.
6. **`payoff` (`25.5s-32.5s`, `silencio_pre: 0.22`, `pausa_depois: 0.40`):** Silencio real de `0.22s` (cama e `riser` mutados). `impactFrame` no `drop`: Zeca volta de mansinho de madrugada, coloca guardanapo no pescoco, garfo e faca ancorados nas maos, olha pro proprio rabo no prato (`jaw_drop` + `vine_boom` em `"rabo"`). Texto seguro abaixo do HUD: `JANTAR: PROPRIO RABO`.
7. **`fecho_enquete` (`32.5s-36.0s`, `2.8s-3.2s` de cards mudos visiveis):** Zeca pendurado no teto segurando 2 placas mudas ancoradas na zona segura (`x=54..900`, `y=420..820`): Card `1: SIM, ANDO NO TETO` (verde/dourado) vs Card `2: NEM FERRANDO` (vermelho), enquanto a voz pergunta apenas `"Toparia jantar o próprio rabo só pra andar no teto?"`.

---

### Candidato 2 (RESERVA #2 -> `ep16_segurar_puns`): `operacao_dezembro_2026/ep15_candidato_2.json`
**Titulo:** `E se você segurasse todos os puns da sua vida?` | **Palavras faladas:** `97` (validado em Python, faixa `92..105`) | **Ancora empirica:** https://www.youtube.com/shorts/fZ6KibTAhpQ (**3.90x**, EN, 3.9M) + https://www.youtube.com/shorts/HzvQjb-Pknk (**2406.47x**, FR, 182.8M)

**Correcoes Wave 3 aplicadas:**
- Eliminada a inversao logica do fechamento e removida a leitura em voz alta de `1:`/`2:`.
- `fecho_enquete` com dilema polarizado coerente e enquete muda: `"No elevador lotado: você solta no sigilo ou segura pro bafo?"` (`pop` em `"bafo"`).
- `youtube.descricao` coerente: `1 (Solto no sigilo)` vs `2 (Seguro pro bafo)`.

**Trocadilhos / Quebras Comicas (4 no total):**
1. Intestino fabricando `"um balao de festa silencioso"` por dia (`fabrica_gas`).
2. Gas dando `"meia volta"` e virando `"panela de pressao"` (`pressao`).
3. Barriga rugindo `"igual moto velha"` e `"abraco apertado vira cena de crime"` (`caos_social`).
4. Payoff cientifico real: dar `"bom dia"` e soltar `"o pum no seu bafo"` (`payoff`).

**Decupagem Cena a Cena (Canvas 2D v3.1):**
1. **`gancho` (`0.0s-4.5s`) - Frame 0.0s no Caos:** Elevador lotado de silhuetas olhando pro Zeca, que esta roxo de esforco segurando as pernas fechadas (`expression: bug_eyes`, tremor de camera). HUD superior: `PRESSAO INTERNA` / `40 PSI`. Titulo seguro em `y=350`: `PUM TRAVADO!`.
2. **`fabrica_gas` (`4.5s-9.5s`):** Raio-X limpo da barriga do Zeca enchendo um balao de festa colorido de `0.5 L` por dia (`boing` em `"balão"`). HUD: `GAS / DIA` / `0,5 LITRO`.
3. **`pressao` (`9.5s-14.5s`):** Valvula vermelha trancada com cadeado; seta do gas faz curva em U voltando para cima, barriga vira uma panela de pressao com pino chiando vapor (`fogo` + `boom`). HUD: `PRESSAO` / `95 PSI`.
4. **`caos_social` (`14.5s-20.0s`, `zona_climax_seg`):** Zeca no escritorio com barriga roncando igual escapamento de moto (`boing`); amigo chega abrindo os bracos pro abraco (`record_scratch` em `"abraço"`), fita amarela de `CENA DE CRIME` cruza o quadro em `y >= 340` (`vine_boom`).
5. **`fatos_insanos` (`20.0s-25.5s`, `zona_suspense_seg`):** Diagrama anatomico estilizado em 2D: bolhas verdes passam do intestino pro sangue vermelho e sobem de elevador interno direto pros pulmoes (`whoosh` + `riser` ate o fim).
6. **`payoff` (`25.5s-32.5s`, `silencio_pre: 0.22`, `pausa_depois: 0.40`):** Silencio real de `0.22s`. Zeca sorri educado dizendo `"BOM DIA!"`, sai uma nuvem verde com som de buzina comica da boca (`impactFrame` + `vine_boom` em `"bafo"`), colegas caem desmaiados em `dizzy`. Texto seguro em tela: `SAIU NO BAFO!`.
7. **`fecho_enquete` (`32.5s-36.0s`, `2.8s-3.2s` de cards mudos visiveis):** Cards binarios mudos na zona segura (`x=54..900`, `y=420..820`): Card `1: SOLTO NO SIGILO` vs Card `2: SEGURO PRO BAFO`, enquanto a voz pergunta apenas `"No elevador lotado: você solta no sigilo ou segura pro bafo?"`.

---

### Candidato 3 (RESERVA #3 -> `ep17_sangue_azul`, SUBSTITUICAO INTEGRAL do antigo ouro macico): `operacao_dezembro_2026/ep15_candidato_3.json`
**Titulo:** `E se o seu sangue virasse azul igual ao de um polvo?` | **Palavras faladas:** `104` (validado em Python, faixa `92..105`) | **Ancora empirica:** https://www.youtube.com/shorts/GSIYr_Z1VQw (**27.54x**, ES, `101,821` views, med `3,697`, `47s`, `20261120`, `canais_novos.json`)

**Correcoes Wave 3 aplicadas:**
- Substituicao total do antigo roteiro de ouro macico (cliche de riqueza + tom escolar + contradicao fisica).
- Abertura em 2a pessoa direta sem `"Calma, é que..."`: `"Você ralou o joelho na calçada e escorreu tinta azul! Seu sangue virou o de um polvo."`
- `fecho_enquete` com enquete visual muda (sem ler `1:`/`2:` em voz alta): `"Trocaria seu sangue por três corações sem sentir frio?"` (`pop` em `"frio"`).
- `youtube.descricao` com enquete binaria explicita: `1 (Sim, viro o polvo)` vs `2 (Nem ferrando)`.

**Trocadilhos / Quebras Comicas (4 no total):**
1. Joelho ralado na calcada escorrendo `"tinta azul"` de polvo (`gancho`).
2. Amigos batendo queixo no inverno enquanto voce anda `"de regata na neve sorrindo"` (`vantagem_frio`).
3. Quebra no `"verao brasileiro"` cansando ja em `"tres lances de escada"` (`quebra_calor` -> `fatos_insanos`).
4. Payoff biologico-comico: ganhar `"tres coracoes... e triplica a ansiedade do boleto"` (`payoff`).

**Decupagem Cena a Cena (Canvas 2D v3.1):**
1. **`gancho` (`0.0s-4.5s`) - Frame 0.0s no Caos:** Close dramatico do Zeca tropeçando na calcada; do joelho ralado escorre uma gota brilhante de tinta azul-eletrico (`expression: bug_eyes`, `FX.punchCam`, `record_scratch` em `"tinta"`), enquanto silhueta de polvo surge no fundo (`vine_boom` em `"polvo"`). HUD superior: `SANGUE AZUL` / `MODO POLVO`. Titulo seguro em `y=350`: `SANGUE AZUL!`.
2. **`superpoder` (`4.5s-9.5s`):** Esquema 2D limpo de duas moleculas: um iman vermelho (`FERRO`) e expulso da tela e entra um cristal azul brilhante (`COBRE` / hemocianina, `cristal` + `ding`). Termometro congela em `-15 C` com Zeca tranquilo (`pop` em `"perrengue"`). HUD: `METAL` / `COBRE`.
3. **`vantagem_frio` (`9.5s-14.5s`):** Cenario nevado: dois amigos encasacados tremendo com dentes batendo (`boing` em `"tremem"`), enquanto o Zeca passa desfilando de regata, bermuda e oculos escuros sorrindo na neve (`whoosh_curto` + `cristal`). HUD: `FRIO EXTREMO` / `0% PERRENGUE`.
4. **`quebra_calor` (`14.5s-20.0s`, `zona_climax_seg`):** Corte brusco para sol escaldante de `40 C` no verao brasileiro (`alarme_curto` + `fogo` em `"verão"`): barra de `OXIGENIO` no HUD despenca rapidamente (`record_scratch` em `"oxigênio"`), Zeca abana a camisa ofegante (`boom` em `"rápido"`). HUD: `OXIGENIO` / `25%`.
5. **`fatos_insanos` (`20.0s-25.5s`, `zona_suspense_seg`):** Escada curta de 3 lances; Zeca chega no degrau 3 suando em bicas (`boing` em `"escada"`), raio-X do torax acende sinal vermelho piscante no peito (`alarme_curto` em `"alerta"`) enquanto `riser` sobe ate o corte seco.
6. **`payoff` (`25.5s-32.5s`, `silencio_pre: 0.22`, `pausa_depois: 0.40`):** Silencio real de `0.22s` (cama e `riser` mutados). `impactFrame` no `drop`: raio-X do peito do Zeca abre mostrando **3 coracoes pulsando freneticamente** (`pop` em `"corações"`) quando chega uma notificacao de boleto gigante no celular (`jaw_drop` + `vine_boom` em `"boleto"`). Texto seguro abaixo do HUD: `3 CORACOES NO BOLETO`.
7. **`fecho_enquete` (`32.5s-36.0s`, `2.8s-3.2s` de cards mudos visiveis):** Zeca segurando 2 placas mudas na zona segura (`x=54..900`, `y=420..820`): Card `1: SIM, VIRO O POLVO` (azul/dourado) vs Card `2: NEM FERRANDO` (vermelho), enquanto a voz pergunta apenas `"Trocaria seu sangue por três corações sem sentir frio?"`.

---

## 5. Resumo de Higiene e Validacao Automatica (Wave 3)

- **Arquivos refinados exclusivamente dentro de `operacao_dezembro_2026/`:**
  - `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`
  - `operacao_dezembro_2026/ep15_candidato_1.json` (`99` palavras, `ep15_lagartixa_olho`)
  - `operacao_dezembro_2026/ep15_candidato_2.json` (`97` palavras, `ep16_segurar_puns`)
  - `operacao_dezembro_2026/ep15_candidato_3.json` (`104` palavras, `ep17_sangue_azul`)
- **Zero alucinacao:** 100% das URLs, views, medianas, datas e multiplicadores existem literalmente em `operacao_dezembro_2026/data/outliers_zeca.json` ou `operacao_dezembro_2026/data/canais_novos.json`, com zero ancoras antigas (`< 20250101`) ou micro-medianas (`< 500`) como evidencia primaria.
- **Zero emojis, zero travessoes (`U+2013` / `U+2014`), zero placeholders e zero codigo nao-deterministico.**
