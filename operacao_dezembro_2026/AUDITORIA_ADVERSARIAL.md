# Frente 7 (Wave 2): Auditoria Adversarial dos Artefatos da Wave 1

Data da auditoria: 02/12/2026
Escopo auditado: 100% dos artefatos da Wave 1 em `operacao_dezembro_2026/` cruzados contra o codigo real de `.github/workflows/fabrica_v2_render.yml`, `fabrica_v2/engine/`, `fabrica_v2/REGRAS_EPISODIO.md`, `fabrica_v2/BACKLOG.md`, `fabrica_v2/episodios/ep14_rola_bosta/` e `config_canal.json`.
Protocolo aplicado: Revisa 10x (Auditoria Adversarial, zero aprovacao passiva, zero alucinacao).

---

## 1. Resumo Executivo da Reprovacao

- **Veredicto formal:** `REPROVADO PARA WAVE 3 - CORRECOES OBRIGATORIAS`
- **Total de falhas reais reprovadas:** **9 falhas concretas e verificaveis**
  - **6 falhas `BLOQUEANTE`** (impedem execucao imediata, geram upload no canal errado, quebram o preflight/audio ou inflam receita em +61,03%)
  - **2 falhas `ALTA`** (erros de censura/idioma nativo EN/DE e armadilhas praticas de OAuth/Brand Account)
  - **1 falha `MEDIA`** (lacuna de 13 dias sem pauta em dezembro e tabela de transcricoes poluida por ruido fora de nicho)

| ID | Severidade | Area / Arquivos Afetados | Sintese da Falha Comprovada |
|---|---|---|---|
| **FALHA #1** | `BLOQUEANTE` | `01_sprint_zeca_ep15_ep30.md`, `data/outliers_zeca.json` | 22 de 24 URLs do Sprint nao comprovam frescor recente (`<= 4` meses), 3 URLs sao de 2019-2022, 4 ancoras tem micro-mediana artificial (14 e 56 views!) e 2 temas sao cliches de manada disfarcados (`ep17_corpo_de_ouro`, `ep30_cafe_crash_cerebro`). |
| **FALHA #2** | `BLOQUEANTE` | `ep15_candidato_1.json`, `ep15_candidato_2.json`, `ep15_candidato_3.json`, `01_sprint_zeca_ep15_ep30.md` | Enquete invertida/ilogica no `candidato_2`, violacao da regra de enquete muda nos 3 candidatos, repeticao de template `"Calma, e que..."` do `ep14`, e `candidato_3` (ouro) com cliche, tom escolar e contradicao fisica interna. |
| **FALHA #3** | `BLOQUEANTE` | `03_monetizacao_vendas_dez2026.md` vs `01_sprint_zeca_ep15_ep30.md` | Alinhamento `0/5` nos pares de Afiliados: colisao direta de numeracao (`ep15_sem_mosquitos` vs `ep15_lagartixa_olho`) e promocao de tema explicitamente proibido (`7 dias sem dormir`) na tabela e no Template 3. |
| **FALHA #4** | `BLOQUEANTE` | `03_monetizacao_vendas_dez2026.md` | Modelagem financeira superestima cliques e receita em **+61,03%** por aplicar CTR sobre 100% das views ignorando os **37,9% de Smart TV (`CTR = 0%`)**, alem de nao descontar o baixo poder de compra dos **30,4% adolescentes (13-17)** na Oferta 1 (PDF R$ 19,90). |
| **FALHA #5** | `BLOQUEANTE` | `02_escala_alto_rpm_en_de.md`, `.github/workflows/fabrica_v2_render.yml`, `enviar_youtube.py`, `character.js` | Workflow atual nao instala `edge-tts`, chumba `--engine gemini` (PT) e 1 unico `YOUTUBE_REFRESH_TOKEN` com `episodio=auto` alfabetico (risco real de subir Short EN no canal PT-BR); `roteiro.json` EN/DE omite `defaultLanguage`; `character.js` nao aceita paleta dinamica; risco de Reused Content e ponto cego da regra YPP 01/02/2027 (20M views). |
| **FALHA #6** | `ALTA` | `02_escala_alto_rpm_en_de.md` | Metadados alemaes sem umlauts (`waere`, `Mistkaefer`, `fuer`) com cara de bot; censura invertida em DE (fala `Scheissjob` sem filtro no audio enquanto censura `M*ST` que e livre); censura absurda de `D*NG`/`D*MP` em EN; dupla desaceleracao vocal em EN (`-4%` + `atempo=0.95` = `-8,8%`). |
| **FALHA #7** | `BLOQUEANTE` | `01_sprint...`, `04_blindagem...`, `05_guia...`, `gerar_audio.py`, `REGRAS_EPISODIO.md` | Contradicao frontal de arquitetura e duracao (`36s / 7 segs / 97-102w` em `01` vs `41-48s + 89s / 9 segs / 120-132w` em `04` e `05`). Preflight de `05` da `AssertionError` no `ep14` e `ep15`, e `gerar_audio.py` desacelera videos `< 40s` com `atempo=0.95`. |
| **FALHA #8** | `ALTA` | `renovar_token_yt.py`, `05_guia_automacao_e_claude_code.md` | Descasamento IPv6/IPv4 (`localhost` vs bind `127.0.0.1`), cegueira de canal/Brand Account (nao confirma `channels.list(mine=true)`), falha silenciosa em cliente `web` no modo interativo, ausencia de suporte multi-canal e impressao desnecessaria de JSON/Base64 com segredos em stdout. |
| **FALHA #9** | `MEDIA` | `01_sprint...`, `03_monetizacao...`, `04_blindagem...` | Lacuna de capacidade mensal (`16` eps em `01` vs `29` em `03` vs `45` em `04`, deixando `18/12` a `31/12` sem pauta) e Secao 2.2 de `01` desperdicando 6/10 slots em ruido fora de nicho (DIY, The Voice Kids, Monica Toy). |

---

## 2. Lista Detalhada das Falhas Reprovadas e Prescricoes Exatas para a Wave 3

### FALHA #1 (`BLOQUEANTE`): Contaminacao Empirica, Outliers Distorcidos por Micro-Mediana, Ancoras de 2019-2022 e Temas de Manada Disfarcados no Sprint `ep15..ep30`

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`: linhas 36, 48, 55-64, 110-132.
- `operacao_dezembro_2026/data/outliers_zeca.json`: registros `kwzLD6Y6nU0`, `tFzvW9UVzfQ`, `AXmeT0BC8Ac`, `L9htK89qoEk`, `UZYHk9W57Ac`, `mpHTMEW4c7U`, `ycU383gUMz4`, `0Bn-E_5ZQtE`, `l6Y5PapraRo`, `SXVhPU5DIOg`, `4TFrfy26XeQ`, `KZk8crBYDcY`.

**Evidencia empirica e matematica verificada via Python sobre `outliers_zeca.json`:**
1. **Falencia do criterio de frescor (`<= 4 meses`):** das **24 URLs unicas** citadas na tabela do Sprint `ep15..ep30` (linhas 117-132), **apenas 2** possuem `upload_date` comprovado a partir de agosto/2026 (`yfXzbkaSYdU` em `20261115` no `ep18` e `tFzvW9UVzfQ` em `20261123` no `ep22`, este com ridiculas **56 views**). **19 URLs** possuem `upload_date: null` (varias sao animacoes infantis antigas de `AumSum`, `DarDar` e `Peekaboo Kidz`), e **3 URLs sao fosseis com 4 a 7,8 anos de idade**:
   - `https://www.youtube.com/shorts/L9htK89qoEk` (`ep30_cafe_crash_cerebro`, L132): `upload_date: "20190213"` (**7 anos e 9 meses atras**), e o titulo literal no JSON e `"How Stress Affects the Body Animation - Function of Epinephrine and Cortisol Video"` (**nem sequer trata de cafe ou cafeina!**).
   - `https://www.youtube.com/shorts/UZYHk9W57Ac` (`ep22_ataque_cocegas`, L124): `upload_date: "20220930"` (**4 anos e 2 meses atras**).
   - `https://www.youtube.com/shorts/mpHTMEW4c7U` (`ep29_tatuagem_macrofagos`, L131): `upload_date: "20221112"` (**4 anos e 1 mes atras**), e o titulo literal `"Les pires endroits où se faire tatouer ! #Shorts"` e ranking de dor, nao imunologia de macrofagos.
   - No Top 20 (L36), `KZk8crBYDcY` tambem e antigo (`20221031`) com micro-mediana (`188` views).
2. **Multiplicadores artificialmente inflados por micro-medianas:**
   - `https://www.youtube.com/shorts/kwzLD6Y6nU0` (`ep16_segurar_pum`, L62 e L118): **`views = 14`**, **`mediana_views = 4.0`** (`channel_sample_size = 14`), citado como outlier `3.50x`. Quatorze visualizacoes nao validam absolutamente nada.
   - `https://www.youtube.com/shorts/tFzvW9UVzfQ` (`ep22_ataque_cocegas`, L58 e L124): **`views = 56`**, **`mediana_views = 10.0`** (`channel_sample_size = 14`), citado como outlier `5.60x`.
   - `https://www.youtube.com/shorts/ycU383gUMz4` (`ep28_engolir_moeda`, L41 e L130): `mediana_views = 153.0` distorcendo `19.507` views para `127.50x`.
   - `https://www.youtube.com/shorts/AXmeT0BC8Ac` (`ep30_cafe_crash_cerebro`, L59 e L132): **`views = 1.500`**, **`mediana_views = 276.0`** (`channel_sample_size = 11`), `upload_date: null`.
   - **Concentracao fragil em 1 unico micro-canal:** `ep24_baleia_azul_fusca` (`0Bn-E_5ZQtE`, 11k), `ep25_guepardo_piu_piu` (`l6Y5PapraRo`, 13k) e `ep27_50_patinhos_mae` (`SXVhPU5DIOg`, 25k) dependem 100% do mesmo canal pequeno `Animals Kids` (`mediana_views = 596.0`, `upload_date: null`, `duracao_seg: null`), sem segunda ancora independente.
3. **Temas de manada disfarcados violando a propria linha 111:**
   - `ep17_corpo_de_ouro` (L119: `"Voce acordou bilionario... feito de ouro macico!"`): e um disfarce direto do cliche banido `"ficar rico"` / Toque de Midas (e o canal ja produziu `ep04_dinheiro` sobre riqueza).
   - `ep30_cafe_crash_cerebro` (L132: `"Voce tomou cafe demais e hackeou o alarme do seu cerebro!"`): e o cliche saturado de `"cafe / cafeina / adenosina"`, ligado ao tema proibido de sono/cansaco e sustentado por um video de 1.500 views + um video de 2019 sobre cortisol.

**Substituicao exata prescrita para a Wave 3:**
1. **Impor filtro duro de qualidade de ancora em `01_sprint_zeca_ep15_ep30.md`:** proibido usar qualquer URL com `views < 10.000`, `mediana_views < 500` ou `upload_date < 20250101` como evidencia primaria. Remover imediatamente `kwzLD6Y6nU0`, `tFzvW9UVzfQ`, `AXmeT0BC8Ac`, `L9htK89qoEk`, `UZYHk9W57Ac`, `mpHTMEW4c7U` e `ycU383gUMz4`.
2. **Substituir 5 episodios frageis/cliches na tabela `ep15..ep30`** por temas com URLs literais de alta tracao existentes em `operacao_dezembro_2026/data/outliers_zeca.json` e `operacao_dezembro_2026/data/canais_novos.json` (com `upload_date` recente de ago-dez/2026):
   - **`ep17_corpo_de_ouro` -> `ep17_sangue_azul`:** `"Voce ralou o joelho... e saiu SANGUE AZUL de polvo!"` | Ancora literal: `https://www.youtube.com/shorts/GSIYr_Z1VQw` (`data/canais_novos.json`, `¿ Y si te pasa a ti ?`, `101.821` views, med `3.697`, **27,54x**, `47s`, **`upload_date: 20261120`**).
   - **`ep22_ataque_cocegas` -> `ep22_lingua_superpoder`:** `"Sua lingua destravou o modo turbo (90% do sabor nem e na boca)!"` | Ancoras literais de `data/outliers_zeca.json`: `https://www.youtube.com/shorts/QqXf57lfaaI` (`Mundo da Lumi`, `276.268` views, med `3.000`, **92,09x**, `49s`) + `https://www.youtube.com/shorts/u0FXJljuMJA` (`Mr dhoc`, `16.147` views, med `1.800`, **8,97x**, `68s`, **`upload_date: 20260921`**).
   - **`ep27_50_patinhos_mae` (quebrando a concentracao tripla em `Animals Kids`) -> `ep27_passaro_8_pernas`:** `"Esse passaro parece ter 8 PERNAS... ate voce levantar a asa!"` (E se voce virasse um passaro jacana?) | Ancora literal: `https://www.youtube.com/shorts/T6BQCa4riN0` (`data/canais_novos.json`, `Biologia Oculta`, PT-BR, **`1.975.402` views**, med `5.303`, **372,51x**, `48s`, **`upload_date: 20261031`**).
   - **`ep29_tatuagem_macrofagos` -> `ep29_banho_gelado_30d`:** `"Voce tomou banho a 4 graus... por 30 dias seguidos!"` | Ancora literal: `https://www.youtube.com/shorts/nUIWBs0SR10` (`data/canais_novos.json`, `Secretos del Cuerpo Humano`, `282.105` views, med `7.200`, **39,18x**, **`upload_date: 20260903`**).
   - **`ep30_cafe_crash_cerebro` -> `ep30_visao_calor_cobra`:** `"Voce ganhou a visao termica de uma cobra venenosa por 24 horas!"` | Ancoras literais de `data/outliers_zeca.json`: `https://www.youtube.com/shorts/9xBzdv35PqU` (`AumSum's Science`, `1.593.216` views, med `9.400`, **169,49x**, `38s`) + `https://www.youtube.com/shorts/zyeA4KnKhGc` (`Happy Learning Español`, `640.713` views, med `3.000`, **213,57x**, `51s`). Reserva recente comprovada: `ep30_corpo_energia_solar` via `https://www.youtube.com/shorts/Nj4BEJqOkxI` (`data/canais_novos.json`, `29.984` views, **8,11x**, `46s`, **`20261120`**).
3. **Limpar `ep16_segurar_pum` e `ep28_engolir_moeda`:** em `ep16`, remover `kwzLD6Y6nU0` (14 views) mantendo `fZ6KibTAhpQ` (`3,9M` views, `3,90x`); em `ep28`, remover `ycU383gUMz4` (med `153`) mantendo `HvKSxUZT0zk` (`5,6M` views, `136,65x`) + `EGQEaYndYzQ` (`8,2k`, `3,42x`).

---

### FALHA #2 (`BLOQUEANTE`): Enquete Invertida/Ilogica, Quebra da Regra de Enquete Muda, Muleta Repetida e Candidato 3 Inviavel (`ep15_candidato_1/2/3.json`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/ep15_candidato_1.json`: L37 (`"Você acabou de lamber o próprio olho! Calma, é que você virou uma lagartixa."`) e L103 (`"Toparia essa vida? 1: sim, ando no teto, ou 2: nem ferrando!"`).
- `operacao_dezembro_2026/ep15_candidato_2.json`: L100 (`"Você encara? 1: sim, solto logo, ou 2: nem ferrando, seguro!"`).
- `operacao_dezembro_2026/ep15_candidato_3.json`: L37 (`"Você acordou bilionário! Calma, é que seu corpo inteiro virou ouro maciço."`), L48 (`"Ouro pesa dezenove vezes mais que água..."`), L59 (`"...nem dobra o braço pra pegar o celular."`), L70 (`"Entrou no elevador fugindo dos curiosos?..."`), L81 (`"...cada esbarrão na porta deixa sua cara amassada."`), L91 e L102.
- Comparacao com `fabrica_v2/episodios/ep14_rola_bosta/roteiro.json`: L36 (`"Você ama bosta! Calma, é que você virou um besouro rola-bosta."`) e L103 (`"Toparia essa vida de bosta pela superforça?"`).

**Evidencia empirica do dano:**
1. **Inversao logica destrutiva no `ep15_candidato_2.json` (L100):** a premissa inteira do Short e *"E se voce segurasse todos os puns da sua vida?"*. Perguntar `"Você encara?"` e responder **`1: sim, solto logo`** (aceita o desafio dizendo que NAO vai segurar) vs **`2: nem ferrando, seguro!`** (recusa o desafio dizendo que VAI segurar) e literalmente contraditorio. Em um fechamento de 3 segundos, qualquer confusao semantica derruba a taxa de comentarios.
2. **Violacao da regra oficial de Enquete Visual Muda nos 3 candidatos:** tanto `fabrica_v2/REGRAS_EPISODIO.md` (L47: *"sem gastar voz anunciando enquete"*) quanto `04_blindagem_algoritmo.md` (L136: *"sem desperdicar narracao anunciando a enquete"*) e o proprio `ep14_rola_bosta/roteiro.json` (L103, 7 palavras) deixam os cards `1:` vs `2:` mudos na tela enquanto a narracao faz apenas a pergunta provocativa. Os 3 candidatos do `ep15` desperdicam 11 a 12 palavras ditando literalmente `"1: ... ou 2: ..."` para o TTS (com dois-pontos apos numeral, gerando entonacao mecanica).
3. **Repeticao de template de gancho (`"Calma, é que..."`):** `ep14`, `candidato_1` e `candidato_3` usam a mesma muleta sintatica `"Calma, é que você virou..."` em episodios consecutivos, violando `fabrica_v2/REGRAS_EPISODIO.md` L53-54 (rotacao obrigatoria entre 5 modelos de gancho) e criando assinatura repetitiva para o algoritmo.
4. **`ep15_candidato_3.json` (Ouro Macico) reprovado integralmente:** mistura cliche disfarcado (`"Você acordou bilionário!"`), abertura de segmento 2 em tom de enciclopedia (`"Ouro pesa dezenove vezes mais que água"`), **contradicao fisica interna** (na L59 o corpo rigido nao consegue dobrar o braco pro celular, mas na L70 foge correndo dos curiosos para o elevador e na L81 sai andando e esbarra o rosto na porta) e payoff sem soco visceral (`"vira o cofre mais travado do planeta"`).

**Substituicao exata prescrita para a Wave 3:**
1. **Em `ep15_candidato_1.json` (manter como #1 oficial para `ep15_lagartixa_olho`):**
   - Trocar `gancho.fala` (L37) para: `"Você acabou de lamber o próprio olho! Bem-vindo ao seu novo corpo de lagartixa."` (e trocar a palavra-ancora do `record_scratch` de `"Calma"` para `"Bem-vindo"`).
   - Trocar `fecho_enquete.fala` (L103) para pergunta seca sem ler `1:`/`2:` em voz alta: `"Toparia jantar o próprio rabo só pra andar no teto?"` (cards mudos no Canvas: `1: SIM, ANDO NO TETO` vs `2: NEM FERRANDO`; ajustar ancora `pop` para `"teto"`).
2. **Em `ep15_candidato_2.json` (mover para `ep16_segurar_pum`):**
   - Trocar `fecho_enquete.fala` (L100) para dilema polarizado sem inversao e sem ler `1:`/`2:`: `"No elevador lotado: você solta no sigilo ou segura pro bafo?"` (cards mudos no Canvas: `1: SOLTO NO SIGILO` vs `2: SEGURO PRO BAFO`; ajustar ancora `pop` para `"bafo"`).
3. **Descartar integralmente o atual `ep15_candidato_3.json` (ouro macico) e substituir por `ep17_sangue_azul` (`"E se o seu sangue virasse azul igual ao de um polvo?"`):**
   - Ancorado em `https://www.youtube.com/shorts/GSIYr_Z1VQw` (`101.821` views, **27,54x**, `47s`, `20261120`).
   - Estrutura v3.1 (7 segmentos, 98 a 104 palavras, zero muleta `"Calma, é que"`):
     * `gancho`: `"Você ralou o joelho na calçada e escorreu tinta azul! Seu sangue virou o de um polvo."`
     * `superpoder`: `"Sai o ferro vermelho e entra o cobre azul: no frio extremo você não passa perrengue."`
     * `vantagem_frio`: `"Seus amigos tremem batendo queixo no inverno, enquanto você anda de regata na neve sorrindo."`
     * `quebra_calor` (`zona_climax_seg`): `"Só tem um detalhe no verão brasileiro: esse sangue transporta bem menos oxigênio e cansa rápido."`
     * `fatos_insanos` (`zona_suspense_seg`): `"Subiu três lances de escada? Seu peito entra em alerta e precisa de reforço urgente."`
     * `payoff` (`silencio_pre: 0.22`, `pausa_depois: 0.40`): `"Pra manter esse sangue azul circulando, você ganha três corações... e triplica a ansiedade do boleto."`
     * `fecho_enquete`: `"Trocaria seu sangue por três corações sem sentir frio?"` (cards mudos no Canvas: `1: SIM, ZERO FRIO` vs `2: NEM FERRANDO`).

---

### FALHA #3 (`BLOQUEANTE`): Colisao Total de Temas (`0/5` Alinhamento) e Violacao de Tema Proibido nos Pares de Afiliado (`03_monetizacao_vendas_dez2026.md` vs `01_sprint_zeca_ep15_ep30.md`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/03_monetizacao_vendas_dez2026.md`: nota da L181, Tabela 2.3 (L183-190), Template 2 (L277-283), Template 3 (L285-291).
- `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`: Auditoria Anti-Manada (L111-112) e Calendario `ep15..ep30` (L117-132).

**Evidencia concreta do conflito:**
- **Zero de 5 pares (0/5)** da Tabela 2.3 de `03_monetizacao_vendas_dez2026.md` existem no Sprint `ep15..ep30`:
  1. Card `#01` (L185): `ep12_fone_1_ano` (ja existe no repo fora do Sprint `ep15..ep30`).
  2. Card `#02` (L186) e Template 2 (L277): `ep15_sem_mosquitos` provoca **colisao direta de numeracao** com `ep15_lagartixa_olho` (`01` L117), alem de ter sido descartado explicitamente em `01` L112.
  3. Card `#03` (L187): `"enxergasse todas as bacterias da sua casa"` nao existe em `ep15..ep30`.
  4. Card `#04` (L188) e Template 3 (L288): `"E se o Zeca ficasse 7 dias sem dormir"` e um **TEMA PROIBIDO** em `01` L111 (`"Zero temas saturados descartados (... 'sem dormir' ...)"`), e o Template 3 ainda coloca `"Comenta 1 (7 dias sem dormir)"` como votacao para o episodio do dia seguinte!
  5. Card `#05` (L189): `"Brasil ficasse 72 horas sem luz e sem internet"` nao existe em `ep15..ep30`.

**Substituicao exata prescrita para a Wave 3:**
1. Manter `ep12_fone_1_ano` (Fone TWS) e `ep14_rola_bosta` (Livro *"E Se?"* + Bounty Teste Gratis 30d Kindle Unlimited R$ 15,00) em um bloco separado chamado **"Catalogo Ja Publicado (`ep12` e `ep14`)"**.
2. **Substituir os 5 pares da Tabela 2.3 de `03_monetizacao_vendas_dez2026.md`** amarrando-os literalmente aos slugs reais do Sprint `ep15..ep30` (ja corrigido na Falha #1):

| Card Bio | Slug Real do Sprint (`ep15..ep30`) | Produto de Impulso Real (Natal / Verao Dez 2026) | Plataforma Ideal e Comissao Liquida (-10%) | Gancho Exato do Comentario Fixado |
|---|---|---|---|---|
| **#01** | `ep15_lagartixa_olho` | **Kit 3 Rolos Fita Dupla Face Nano Gel Lavavel "Pata de Lagartixa"** (R$ 49,90) | **Mercado Livre** (Casa/Ferramentas **12%**): `49,90 * 12% = R$ 5,99` bruta -> **R$ 5,39 liq.** (Shopee 9%, cookie 7d) | `Voce toparia jantar o proprio rabo pra andar no teto (1) ou nem ferrando (2)? PS: deixei a fita 'pata de lagartixa' que gruda ate controle e celular na parede sem furar no item #01 da Bio.` |
| **#02** | `ep19_dentes_infinitos` | **Irrigador Oral Portatil Recarregavel USB** (R$ 79,90) | **Mercado Livre** (Beleza/Cuidado Pessoal **16%**): `79,90 * 16% = R$ 12,78` bruta -> **R$ 11,51 liq.** (Amazon Saude 13%: R$ 9,35 liq.) | `Preferia roer a mesa do escritorio igual castor (1) ou pagar dentista (2)? Pra quem quer dente limpo sem virar roedor, deixei o irrigador portatil USB no item #02 da Bio.` |
| **#03** | `ep23_sal_demais_corpo` (e `ep21_segurar_xixi_72h`) | **Garrafa Termica Inox 1L Parede Dupla com Canudo / Termometro** (R$ 69,90) | **Mercado Livre** (Esportes/Fitness **16%**): `69,90 * 16% = R$ 11,18` bruta -> **R$ 10,07 liq.** | `Voce e time taco sal em tudo (1) ou comida leve (2)? Pra nao deixar suas celulas virarem uva-passa nesse calor de dezembro, a garrafa termica 1L esta no item #03 da Bio.` |
| **#04** | `ep29_banho_gelado_30d` (e `ep26_dedos_pneu_chuva`) | **Ducha Alta Pressao com Filtro Mineral + Esponja de Banho** (R$ 64,90) | **Mercado Livre** (Casa/Decoracao **12%**): `64,90 * 12% = R$ 7,79` bruta -> **R$ 7,01 liq.** | `Aguentava 30 dias de banho gelado a 4 graus (1) ou desistia no segundo 3 (2)? Pra deixar o banho em casa igual spa sem passar perrengue, a ducha com filtro esta no item #04 da Bio.` |
| **#05** | `ep28_engolir_moeda` (e `ep18_semente_melancia`) | **Cofre Eletronico Digital com Senha para Moedas e Cedulas** (R$ 79,90, presente de Natal adolescente) | **Mercado Livre** (Brinquedos/Hobbies **12%**): `79,90 * 12% = R$ 9,59` bruta -> **R$ 8,63 liq.** | `Ja engoliu moeda quando crianca (1) ou nunca passou por isso (2)? Melhor guardar a moeda fora do estomago: deixei o cofre digital com senha no item #05 da Bio.` |

3. **Reescrever Template 2 (L277-283) e Template 3 (L285-291)** de `03_monetizacao_vendas_dez2026.md` eliminando completamente `ep15_sem_mosquitos` e `"7 dias sem dormir"` (no Template 3, trocar a votacao para `"Comenta 1 (Sangue azul de polvo) ou 2 (Visao termica de cobra)"`).

---

### FALHA #4 (`BLOQUEANTE`): Superestimacao Matematica de +61,03% por Ignorar 37,9% de Smart TV (`CTR = 0%`) + Barreira Demografica dos 30,4% Adolescentes (13-17) (`03_monetizacao_vendas_dez2026.md`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/03_monetizacao_vendas_dez2026.md`: L17, Formula 3 (L37: `Cliques_Totais = Views_Totais * CTR`), Tabela 1.2 (L65-96), Tabela 1.4 (L123-138), Oferta 1 (L200-219), Recomendacao Dias 3-4 (L322-329).
- Cruzamento com `operacao_dezembro_2026/04_blindagem_algoritmo.md`: L105 (`"37,9% do publico assiste na Smart TV e 30,4% tem entre 13 e 17 anos"`).

**Evidencia matematica fria (auditada em Python):**
1. **Omissao de 37,9% de views nao-clicaveis (Smart TV):** na Smart TV nao existe clique na Bio nem abertura de checkout externo (`CTR_TV = 0,00%`). Apenas **62,1%** das views (`Mobile + Desktop`) sao clicaveis. Aplicar `CTR = 0,50%` (Realista) ou `0,80%` (Otimista) sobre 100% das views exige implicitamente um CTR de **`0,805%`** (Realista) e **`1,288%`** (Otimista) no mobile/desktop, inflando todos os cliques e receitas em **`+61,03%`** (`1 / 0,621 - 1`) e subestimando o ponto de equilibrio em igual proporcao!
2. **Tabela comparativa real (Original vs TV-Corrigido `62,1%` vs Estresse TV + Fator Teen `0,7416` na Trilha B):**
   *Nota sobre Fator Teen na Trilha B:* com `30,4%` da audiencia entre 13 e 17 anos sem cartao/autonomia Pix (convertendo a ~15% da taxa adulta) e `69,6%` adultos, o multiplicador efetivo de conversao em produto digital pago e `0,696 * 1,0 + 0,304 * 0,15 = 0,7416`.

| Metrica (29 dias de dez/2026) | Conservador (`80k` -> `49.680` clic.) | Realista (`250k` -> `155.250` clic.) | Otimista (`756k` -> `469.476` clic.) |
|---|---:|---:|---:|
| CTR Mobile/Desktop nominal -> **CTR Global Efetivo** | `0,25%` -> **`0,155%`** | `0,50%` -> **`0,311%`** | `0,80%` -> **`0,497%`** |
| Cliques Totais (Original -> **TV-Corrigido**) | `200` -> **`124,2`** | `1.250` -> **`776,3`** | `6.048` -> **`3.755,8`** |
| Trilha A 100% (Original -> **TV-Corrigido**) | `R$ 22,95` -> **`R$ 14,25`** (`eRPM R$ 0,18`) | `R$ 226,80` -> **`R$ 140,84`** (`eRPM R$ 0,56`) | `R$ 1.654,73` -> **`R$ 1.027,59`** (`eRPM R$ 1,36`) |
| Trilha B 100% (Original -> **TV-Corrigido**) | `R$ 62,99` -> **`R$ 39,11`** (`eRPM R$ 0,49`) | `R$ 657,31` -> **`R$ 408,20`** (`eRPM R$ 1,63`) | `R$ 4.932,66*` -> **`R$ 3.063,18`** (`eRPM R$ 4,05`) |
| Trilha B 100% (**Estresse TV + Teen `0,7416`**) | **`R$ 29,01`** (`eRPM R$ 0,36`) | **`R$ 302,72`** (`eRPM R$ 1,21`) | **`R$ 2.271,66`** (`eRPM R$ 3,00`) |
| Combinado 40A/60B (Original -> **TV-Corrigido**) | `R$ 46,97` -> **`R$ 29,17`** (`eRPM R$ 0,36`) | `R$ 485,10` -> **`R$ 301,26`** (`eRPM R$ 1,21`) | `R$ 3.621,49*` -> **`R$ 2.248,95`** (`eRPM R$ 2,97`) |
| Combinado 40A/60B (**Estresse TV + Teen**) | **`R$ 23,10`** (`eRPM R$ 0,29`) | **`R$ 237,97`** (`eRPM R$ 0,95`) | **`R$ 1.774,03`** (`eRPM R$ 2,35`) |
| **Caixa Sacavel Dez Combinado** (Orig. -> **TV** -> **TV+Teen**) | `R$ 32,12` -> **`R$ 19,95`** -> **`R$ 14,79`** | `R$ 335,23` -> **`R$ 208,18`** -> **`R$ 154,39`** | `R$ 2.515,66` -> **`R$ 1.562,22`** -> **`R$ 1.158,54`** |
| **Break-Even R$ 500** (Trilha B: Orig. -> **TV** -> **TV+Teen**) | `635k` -> **`1,02M`** -> **`1,38M`** | `190k` -> **`306k`** -> **`413k`** | `77k` -> **`123k`** -> **`166k`** |
| **Break-Even R$ 1.500** (Trilha B: Orig. -> **TV** -> **TV+Teen**) | `1,91M` -> **`3,07M`** -> **`4,14M`** | `571k` -> **`919k`** -> **`1,24M`** | `230k` -> **`370k`** -> **`499k`** |
| **Break-Even R$ 3.000** (Trilha B: Orig. -> **TV** -> **TV+Teen**) | `3,81M` -> **`6,14M`** -> **`8,27M`** | `1,14M` -> **`1,84M`** -> **`2,48M`** | `460k` -> **`740k`** -> **`998k`** |

*\*Nota de auditoria aritmetica:* na L85 (Otimista) de `03_monetizacao_vendas_dez2026.md`, `172,368 * 28,6170375 = R$ 4.932,66` (e nao `R$ 4.933,17`), pois houve uso do `Liquido_Unitario_B` arredondado (`28,62`), contradizendo `"sem arred. interm."` na L90.

3. **Baixo fit comercial da Oferta 1 (PDF R$ 19,90) para trafego frio de Shorts:** gastar 24 horas nos Dias 3-4 para redigir e diagramar um PDF de 64 paginas de curiosidades para espectadores frios que consomem dopamina gratuita de 36s (30,4% menores de 18 anos sem cartao) desvia energia critica da producao diaria para uma oferta de baixa conversao. Ja a Oferta 2 (R$ 37,00) sofre de gap de credibilidade se vendida como "metodo viral" por um canal de 38 inscritos, mas converte bem nos 45,8% adultos (25-44) se reposicionada como **kit tecnico pratico (codigo-base + templates prontos)**.

**Substituicao exata prescrita para a Wave 3:**
1. **Corrigir Formulas 3, 13 e 14 e substituir integralmente as Tabelas 1.2 e 1.4 de `03_monetizacao_vendas_dez2026.md`** pelos valores TV-Corrigidos (`Views_Clicaveis = Views_Totais * 0,621`) + coluna de estresse `TV + Teen (0,7416)`, eliminando arredondamentos intermediarios.
2. **Reestruturar o funil para converter os 30,4% Teens e os 37,9% TV:**
   - **Substituir a prioridade da Oferta 1 (PDF 64p)** nos Dias 3-4 por uma **Oferta de Entrada Zero-Friccao** para Teens/Pais na Bio: **Bounty Amazon BR (Teste Gratis 30 dias Kindle Unlimited = R$ 15,00 fixos; Amazon Prime 30d = R$ 9,00 fixos)**, que nao exige Pix de R$ 19,90 e paga quase 3x uma comissao media da Shopee.
   - **Promover e reposicionar a Oferta 2 (R$ 37,00, Cakto Pix) como Micro-Oferta Digital Principal (lancar Dias 5-6):** mudar o posicionamento de "segredo de retencao" para **"Pack Tecnico Fabrica 2D: 15 Templates de Roteiro 35s + Esqueleto HTML5 Canvas + Guia de Audio -14 LUFS"** (valor tecnico tangivel que independe de o canal ter 38 ou 100k inscritos), promovido via Video Relacionado de bastidores e respostas a comentarios tecnicos.
   - **Inserir QR Code gigante (350x350px) nos Videos Relacionados horizontais (45s-60s)** para capturar parte dos **37,9% de espectadores de Smart TV** via camera do celular na sala de estar.

---

### FALHA #5 (`BLOQUEANTE`): Quebra Operacional do Pipeline Multi-Idioma EN/DE, Risco de Upload Cruzado no Canal PT-BR, Falha de Reused Content e Ponto Cego YPP 2027 (`02_escala_alto_rpm_en_de.md` + Workflow + Engine)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/02_escala_alto_rpm_en_de.md`: L38-44, L65-76, L122-137, L297-312, Secao 1.2 (L24-30).
- `.github/workflows/fabrica_v2_render.yml`: L59-73 (`episodio=auto`), L131 (`pip install`), L151 (`gerar_audio.py --engine gemini --mode batch`), L224-226 (1 unico trio de Secrets YouTube).
- `fabrica_v2/engine/enviar_youtube.py`: L171-172 (`"defaultLanguage": "pt-BR"`, `"defaultAudioLanguage": "pt-BR"`).
- `fabrica_v2/engine/gerar_audio.py`: L168-173 (`GEMINI_STYLE` em portugues), L393 (`language="pt"` no Whisper).
- `fabrica_v2/engine/character.js`: L25-32 (`const PAL`), L477-535 (sem `opts.palette`).

**Evidencia verificada no codigo real do repositorio:**
1. **Risco imediato de publicar video EN/DE no canal brasileiro:** `fabrica_v2_render.yml` L59-70 seleciona `episodio=auto` pegando a pasta `ep*` de maior ordem alfabetica em `fabrica_v2/episodios/`. Como `"ep14_rola_bosta_en" > "ep14_rola_bosta"`, colocar episodios internacionais nessa pasta fara `auto` disparar o upload para o unico `YOUTUBE_REFRESH_TOKEN` configurado (L226), **subindo um Short em ingles no canal PT-BR** com `defaultLanguage: pt-BR` chumbado em `enviar_youtube.py` L171-172!
2. **Pipeline falha ou gera audio corrompido para EN/DE:** `02` L38 exige `--engine edge` para EN e DE, mas `fabrica_v2_render.yml` L131 **nao instala `edge-tts`** e L151 **chumba `--engine gemini --mode batch`**, que executa `GEMINI_STYLE` em portugues e `faster-whisper` forcado em `language="pt"` (`gerar_audio.py:393`).
3. **Inconsistencia interna nos proprios JSONs de `02`:** L44 instrui `enviar_youtube.py` a ler `defaultLanguage` e `defaultAudioLanguage` do bloco `youtube` do `roteiro.json`, mas **nenhum dos dois JSONs completos de `02` (L122-137 e L297-312) inclui essas chaves!**
4. **Paleta chumbada + blindagem fraca contra Reused Content:** `character.js` nao aceita `opts.palette` (exigindo refatoracao previa de `character.js` e `drawHandstandZecaBeetle` em `scenes.js` L361/380-381). Pior: trocar apenas a cor do moletom mantendo **100% dos mesmos cenarios, mesma geometria de rosto/cabelo/calca, mesma coreografia de camera e mesmo storyboard 1:1** continua exposto a rejeicao manual de **Conteudo Reutilizado / Inautentico** quando o YPP cruza canais do mesmo criador/AdSense.
5. **Ponto cego estrategico do corte YPP de 01/02/2027:** `02` Secao 1.2 justifica abrir 2 novos canais do zero (`EN-US` e `DE-DE`) em dezembro/2026 mirando AdSense Tier 1 (`USD 0,10-0,25`), mas ignora que em **01/02/2027** (menos de 60 dias!) a barra de entrada no YPP dobra para **20 milhoes de views em Shorts em 90 dias** (ou 8.000h em longos) e exige **10M/90d continuos** para receber do pool de Shorts (fato confirmado em `03` L142). Operar 3 canais simultaneamente com a conta BR em 38 inscritos dispersa o foco sem gerar US$ 1 de caixa em dezembro/2026.

**Substituicao exata prescrita para a Wave 3:**
1. **Isolamento fisico de diretorios:** manter `fabrica_v2/episodios/` exclusivo para PT-BR e definir `fabrica_v2/episodios_en/` e `fabrica_v2/episodios_de/` para internacionalizacao, impedindo que `episodio=auto` jamais selecione um idioma errado.
2. **Especificacao exata de patch no workflow e engine (pre-requisito bloqueante antes de subir qualquer video EN/DE):**
   - `fabrica_v2_render.yml`: adicionar `edge-tts` na L131; adicionar inputs `canal` (`choice: [pt, en, de]`, default `pt`) e `tts_engine` (`choice: [gemini, edge]`, default `gemini`); resolver diretorio base por `canal`; mapear `YOUTUBE_REFRESH_TOKEN` via `canal` (`YOUTUBE_REFRESH_TOKEN`, `YOUTUBE_REFRESH_TOKEN_EN`, `YOUTUBE_REFRESH_TOKEN_DE`) com trava `exit 1` se o token do idioma escolhido estiver vazio.
   - `02_escala_alto_rpm_en_de.md` (L122-137 e L297-312): incluir explicitamente `"defaultLanguage": "en-US"`, `"defaultAudioLanguage": "en-US"` (e `"de-DE"` no JSON alemao) no bloco `youtube`.
   - `enviar_youtube.py` (L171-172): ler `defaultLanguage` e `defaultAudioLanguage` do `roteiro.json` e validar que o idioma do JSON bate com `--canal` (abortando em caso de divergencia).
   - `character.js`: adicionar suporte a `opts.palette` e `opts.accessory` em `Beto.draw()`.
3. **Reforco real anti-Reused Content em `02` Secao 2:** alem da cor do moletom, exigir **diferenciacao de silhueta e cenario**: Max (`en-US`) com bone virado para tras + cabelo castanho claro + paleta de canion ocre/azul; Lukas (`de-DE`) com oculos quadrados + cabelo espetado + paleta noturna/ambar; e variacao real de enquadramento/props em pelo menos 3 das 7 cenas.
4. **Gatilho de sequenciamento em `02` Secao 1.2:** adiar o lancamento operacional de EN e DE ate o canal matriz PT-BR validar **pelo menos 1 outlier `>= 50.000` views** (ou a partir de 18/12/2026), atualizando `02` com a barra YPP de **01/02/2027 (20M/90d ou 8.000h long-form)** e incluindo estrategia de compilacoes horizontais (8-12 min) para alcancar 8.000h mais rapido que 20M de Shorts.

---

### FALHA #6 (`ALTA`): Erros de Naturalidade, Metadados Alemaes Sem Umlaut, Censura Invertida e Dupla Desaceleracao Vocal (`02_escala_alto_rpm_en_de.md`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/02_escala_alto_rpm_en_de.md`: L85-86 e L444 (`en-US` `rate: "-4%"` + `atempo: 0.95`), L185 (`"Sand at one hundred forty Fahrenheit?"`), L228 (`YOU LOVE P**P!`), L238-239 (`HOME / D*NG`, `HOME SWEET D*MP`), L241-245 (`FOR THE STRENGTH`), L298-309 (`Was waere, wenn du ein Mistkaefer waerst?`, `Koerpergewichts`, `kuehlt`, `Wuerdest`, `fuer`), L338 (`"Dein Scheißjob?"`), L403-414 (`DU LIEBST M*ST!`, `M*STHAUS`), L425 (`FUER DIE KRAFT`).

**Evidencia concreta:**
1. **Metadados `de-DE` escritos como bot estrangeiro (L298-309 e L425):** substituir `ä, ö, ü, ß` por `ae, oe, ue, ss` no titulo, descricao, tags e comentario fixado (`waere`, `Mistkaefer`, `waerst`, `Koerpergewichts`, `kuehlt`, `Milchstrasse`, `Wuerdest`, `fuer`) grita "canal traduzido por estrangeiro/IA" para o publico DACH. O YouTube Data API v3 e `enviar_youtube.py` (`unicodedata.normalize("NFC")`) aceitam UTF-8 nativo integralmente.
2. **Censura invertida no alemao e censura sem sentido no ingles:**
   - Em `de-DE`, o audio **fala sem filtro `"Dein Scheißjob?"`** (L338, por volta dos 10s, sendo `Scheiß` equivalente a `"shit"` e sujeito a limitacao de anuncios/alcance em Shorts), enquanto o Canvas **censura `"M*ST"` e `"M*STHAUS"`** (L403, L413-414), sendo `Mist` uma palavra 100% inofensiva e infantil na Alemanha!
   - Em `en-US`, censurar **`D*NG`** (L238) e **`D*MP`** (L239) censura duas palavras comuns de dicionario (`dung` esta ate no titulo `"dung beetle"`, e `dump` nao e palavrao!). Ja `P**P` (L228) tambem e exagero infantilizado.
3. **Dupla desaceleracao vocal em `en-US` (`-8,8%` abaixo da velocidade normal):** aplicar `rate: "-4%"` no `edge-tts` e depois `atempo = 0.95` no `gerar_audio.py` resulta em fator combinado `0,96 * 0,95 = 0,912`, deixando a voz de `en-US-AndrewNeural` arrastada para o padrao acelerado de Shorts nos EUA. Alem disso, `"Sand at one hundred forty Fahrenheit?"` (L185) soa artificial (nativos dizem `"a hundred forty degrees"`), e `"FOR THE STRENGTH"` (L241) obriga reduzir a fonte do card de `46px` para `38px`.

**Substituicao exata prescrita para a Wave 3:**
1. **Corrigir 100% dos metadados `de-DE` (L298-309 e L425) para alemao UTF-8 nativo:** `"Was wäre, wenn du ein Mistkäfer wärst? #Shorts"`, `"Körpergewichts"`, `"kühlt"`, `"Milchstraße"`, `"Würdest"`, `"für"`, `"FÜR DIE KRAFT"` (mantendo `SS` apenas no texto desenhado no Canvas com a fonte `Luckiest Guy`: `MILCHSTRASSE`).
2. **Corrigir censura e naturalidade em `de-DE`:** trocar `"Dein Scheißjob?"` (L338) por **`"Dein Mistjob?"`** (zero risco de profanidade `Scheiß` no audio, preserva o trocadilho de `Mist`); remover asteriscos desnecessarios no Canvas (`DU LIEBST MIST!`, `DEIN MISTJOB`, `HAUS / MIST`, `MISTHAUS`).
3. **Corrigir censura, naturalidade e card em `en-US`:** remover asteriscos bizarros (`YOU LOVE POOP!`, `HOME / DUNG`, `HOME SWEET DUMP`, `STINKY JOB` ou `CRAPPY JOB`); trocar L185 por `"Sand at a hundred forty degrees? Climb the ball to cool off, using the Milky Way as GPS."`; encurtar Card 1 (L241) para `1: YES, / FOR POWER` (mantendo fonte `46px` TV-First).
4. **Eliminar dupla desaceleracao:** com o patch de `calcular_fator_atempo()` da Falha #7 (`atempo = 1.0` na janela de 34s-37s), recalibrar `en-US-AndrewNeural` para `rate: "+6%"` (expandindo levemente o texto para 108-114 palavras para cravar 34s-36s com energia americana real) e `de-DE-ChristophNeural` para `rate: "+10%"` com `atempo = 1.0`.

---

### FALHA #7 (`BLOQUEANTE`): Contradicao Frontal de Duracao-Alvo, Arquitetura de Segmentos e Motor TTS Entre Frentes (`01` vs `04` vs `05` vs `gerar_audio.py`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md` (L100, L138) + `ep15_candidato_1/2/3.json` (L3-7): **7 segmentos, 97 a 102 palavras, `duracao_alvo: 36.0`, `duracao_max: 39.0`, `voz: pt-BR-AntonioNeural`, `rate: +18%`**.
- `operacao_dezembro_2026/04_blindagem_algoritmo.md`: L88-89 (**41s a 48s** em 80% da grade + **80s a 92s** em 20% da grade), L105 (cita `config_canal.json`, que e da `fabrica_dark` legada com prompt 3D Unreal Engine na L42!), L156 e L169 (`gemini-3.8-flash-tts`, voz `Mako`), L22 (usa o canal NSFW/brainrot `Curiously Stickman` de `"What If GOONING..."` na amostra de duracao longa), L243 (cita apenas a barra antiga de 10M views sem alertar sobre os 20M de 01/02/2027).
- `operacao_dezembro_2026/05_guia_automacao_e_claude_code.md`: L111, L153, L168 e **preflight L215-216**:
  ```python
  assert len(segs) == 9, f"Esperado 9 segmentos, encontrado {len(segs)}"
  assert 120 <= palavras <= 132, f"Palavras fora da faixa 120-132: {palavras}"
  ```
- `fabrica_v2/engine/gerar_audio.py`: L1231-1246 (`calcular_fator_atempo`), que ignora `duracao_alvo: 36.0` e **forca desaceleracao `atempo = 0.95` para qualquer audio `< 40.0s`**, tentando esticar o episodio de volta para `41.5s`!

**Evidencia do impacto operacional:**
- Se o operador seguir `05` (Etapa 2) usando qualquer um dos 3 JSONs aprovados em `01` (ou o proprio `ep14_rola_bosta`), o preflight **aborta imediatamente com `AssertionError`** (`7 != 9` e `101 not in 120..132`).
- Se rodar no GitHub Actions (`fabrica_v2_render.yml` L151, `--engine gemini --mode batch`), `gerar_audio.py` ignora `voz`/`rate` do JSON e ainda **desacelera o audio de 36s para `0.95x`** por causa da trava fixa `< 40.0s`!
- Alem disso, tentar produzir episodios de `80s-92s` em dezembro (`04` L89) dobra o tamanho de `scenes.js` (~2.800 linhas) e ameacaria a cadencia diaria com um unico operador.

**Arbitragem oficial e substituicao exata prescrita para a Wave 3:**
1. **Regra unica de duracao para toda a Operacao Dezembro 2026 (unificar em `01`, `04` e `05`):**
   - **Perfil Oficial A (`v3.1_curto`, 80% da grade, 5 a 6x/semana):** `7 segmentos`, `95 a 108 palavras`, **`34s a 38s`** (`duracao_alvo: 36.0`, `duracao_max: 39.0`). Mantem o formato ja validado no `ep14_rola_bosta` (`1.200` views em `1h39m`) e garante velocidade para sustentar 1 Short/dia sem falha.
   - **Perfil Oficial B (`v3_padrao`, 20% da grade, 1x/semana no domingo 19h BRT):** `9 segmentos`, `120 a 132 palavras`, **`42s a 48s`** (`duracao_alvo: 44.0`, `duracao_max: 48.0`), testando diretamente a mediana PT-BR de `48,0s` (`Biologia Oculta` e `E Se Você Voltasse`) contra o Perfil A em A/B real.
   - **Adiar formalmente o teste de `80s-92s` para janeiro/2027** (e remover `Curiously Stickman` das recomendacoes de formato em `04`, mantendo-o apenas com nota de descarte por nicho NSFW).
2. **Atualizar `05_guia_automacao_e_claude_code.md` (`CLAUDE.md` L153/L168 e script da Etapa 2 L208-219):**
   - Substituir o `assert` rigido por validacao dual: aceitar `(len(segs) == 7 and 92 <= palavras <= 108)` para `v3.1_curto` **OU** `(len(segs) == 9 and 120 <= palavras <= 132)` para `v3_padrao`, verificando coerencia com `duracao_alvo` (`<= 39.0` vs `<= 48.0`).
3. **Especificar correcao obrigatoria em `fabrica_v2/engine/gerar_audio.py` (L1231-1246):**
   - Substituir o limite fixo `40.0` / `41.5` por limites relativos a `alvo_f`: desacelerar apenas se `dur_atual < (alvo_f - 2.0)` (puxando para `alvo_f - 0.5`, piso `0.95`), e acelerar apenas se `dur_atual > max(alvo_f + 2.0, float(teto or alvo_f + 2.0))`. Assim, um episodio com `duracao_alvo: 36.0` que fechar em `34,5s` a `38,0s` sai com **`atempo = 1.0`** limpo!
4. **Corrigir `04_blindagem_algoritmo.md`:** esclarecer na L105 que `config_canal.json` pertence ao pipeline legado `fabrica_dark` (nao a `fabrica_v2`) e atualizar a L243 para refletir o corte oficial YPP de **01/02/2027 (20M views/90d ou 8.000h/365d para novos entrantes + 10M/90d continuos para receita de Shorts)**, alinhando com `03` L142.

---

### FALHA #8 (`ALTA`): Armadilhas Praticas de OAuth, IPv6/Loopback, Cegueira de Canal (Brand Account) e Vazamento de Segredos no Terminal (`renovar_token_yt.py` + `05_guia_automacao_e_claude_code.md`)

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/renovar_token_yt.py`: L45 (`DEFAULT_SCOPE`), L122 (`tipo_cliente = "manual"`), L194-210 (`resolver_redirect_uri`), L348 (`("127.0.0.1", port)`), L514-530 (`testar_refresh_token`), L574-590 (`imprimir_resultado`).
- `operacao_dezembro_2026/05_guia_automacao_e_claude_code.md`: L46-50, L56-85, L122.

**Evidencia tecnica verificada no codigo:**
1. **Conflito IPv4 vs IPv6 no callback (`L194` vs `L348`):** o script envia `redirect_uri = "http://localhost:8085/"`, mas abre o servidor apenas em IPv4 `("127.0.0.1", port)`. Em Windows 10/11 e macOS onde `localhost` resolve para `::1` (IPv6), o redirecionamento pode falhar ou travar; a diretriz oficial do Google OAuth para clientes `Desktop app` e usar `http://127.0.0.1:<porta>` diretamente.
2. **Cegueira de canal / Brand Account (risco de autorizar a conta errada):** o script pede somente `youtube.upload` (L45) e valida apenas a emissao de `access_token` (L514-530), **sem consultar qual canal do YouTube foi autorizado**. Quando o criador tem Conta Google pessoal + Brand Account do Zeca (e futuramente EN e DE), um clique errado na tela de selecao de conta gera um token valido que publica videos no canal pessoal sem nenhum alerta!
3. **Falha silenciosa de diagnostico para cliente `Web application`:** na Opcao A (L58 de `05`, modo interativo sem `--client-secret-json`), `tipo_cliente` fica `"manual"`, pulando integralmente a checagem de `redirect_uris` das L195-209. Alem disso, se o JSON Web tiver `http://localhost` sem porta explicita, L199 (`and parsed.port`) descarta a URI.
4. **Impressao desnecessaria de segredos em JSON + Base64 no stdout (L574-590) + revogacao previa:** o script imprime o `client_secret` e o `refresh_token` tres vezes (linhas puras, JSON completo e Base64), aumentando risco de exposicao em logs/prints mesmo admitindo na L583 que o repo nao usa JSON nem Base64. E em `05` Secao 2 (L45-50), falta instruir a **revogacao previa** em `https://myaccount.google.com/permissions` **antes** da nova autorizacao quando se migra um app que ja havia emitido token sob `Testing` para `Production` (evitando receber resposta sem `refresh_token` ou herdar grants antigos).

**Substituicao exata prescrita para a Wave 3:**
1. **Atualizar `operacao_dezembro_2026/renovar_token_yt.py`:**
   - Usar `http://127.0.0.1:{port}` como padrao quando `tipo_cliente != "web"` (mantendo `http://localhost:{port}/` apenas se informado via `--redirect-uri` ou cadastrado em cliente `web`), eliminando divergencia IPv6 `::1`.
   - Incluir por padrao o escopo complementar `https://www.googleapis.com/auth/youtube.readonly` (com opcao `--somente-upload` para desativar) e chamar `GET https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true` dentro de `testar_refresh_token()`, imprimindo obrigatoriamente:
     `[CANAL CONFIRMADO] Nome: <title> | Channel ID: <id>` (falhando ruidosamente se nenhum canal YouTube estiver vinculado a conta selecionada!).
   - Adicionar flag `--canal {pt,en,de}` que imprime o nome exato do Secret alvo (`YOUTUBE_REFRESH_TOKEN`, `YOUTUBE_REFRESH_TOKEN_EN` ou `YOUTUBE_REFRESH_TOKEN_DE`).
   - Ocultar JSON e Base64 do stdout por padrao (liberar apenas mediante `--mostrar-json`).
2. **Atualizar `operacao_dezembro_2026/05_guia_automacao_e_claude_code.md` (Secao 2):**
   - Adicionar Passo 1.6 obrigatorio: revogar o acesso antigo em `https://myaccount.google.com/permissions` **antes** de rodar o script ao migrar de `Testing` para `Production`.
   - Exigir conferencia visual da linha `[CANAL CONFIRMADO]` (Brand Account correta) antes de colar os Secrets no GitHub.
   - Documentar a tabela de Secrets multi-canal alinhada a Falha #5.

---

### FALHA #9 (`MEDIA`): Lacuna de 13 Dias Sem Pauta em Dezembro (`16` vs `29` vs `45` Episodios) e Ruido Fora de Nicho em `01` Secao 2.2

**Arquivos e trechos exatos:**
- `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`: Secao 2.2 (L84-95, tabela Top 10 de `transcripts_top10.json`) e Secao 3 (L108-132, apenas 16 episodios).
- `operacao_dezembro_2026/03_monetizacao_vendas_dez2026.md`: L16 e L58 (28 a 30 Shorts em dezembro).
- `operacao_dezembro_2026/04_blindagem_algoritmo.md`: L101 (10 a 12 Shorts/semana = 41 a 50 Shorts em 29 dias).

**Evidencia concreta:**
1. O plano financeiro de `03` exige **29 Shorts em dezembro** (1/dia), o plano de algoritmo de `04` pede **10 a 12 Shorts/semana** (~45 no mes), mas `01` fecha pauta apenas de `ep15` a `ep30` (**16 dias: 03/12 a 18/12**), deixando justamente a janela de maior demanda comercial de Natal e Ano Novo (**19/12 a 31/12, 13 episodios**) sem regra de preenchimento!
2. Na Secao 2.2 de `01` (L84-95), `--subs-batch --top-n 14` rodou sobre o JSON bruto sem filtro editorial: **6 dos 10 itens da tabela** sao artesanato (`y1nc6LfzjQQ`, DIY Fidget Clicker), playground (`vDVqHfOAgGQ`), modelo 3D mudo (`0TTRYiZQWPE`), desenho infantil sem fala (`ufvttxs9vEo`, Monica Toy) e programa musical (`qbJg-sIP3L4`, The Voice Kids).

**Substituicao exata prescrita para a Wave 3:**
1. **Unificar a meta mensal de dezembro em `01`, `03`, `04` e `05`:** **29 Shorts publicados (1/dia inegociavel de 03/12 a 31/12)**, divididos formalmente em:
   - **Lote 1 (`ep15..ep30`, 16 episodios, 03/12 a 18/12):** grade fechada de `01` (ja corrigida na Falha #1).
   - **Lote 2 (`ep31..ep43`, 13 episodios, 19/12 a 31/12):** reservado deliberadamente para aplicar a **Regra da Trinca de Ouro** (`04` L129: dobrar 2 continuacoes/variacoes imediatas de cada episodio do Lote 1 que romper `>= 5x` a mediana) + 5 pautas reserva ja ancoradas (`ep31_corpo_energia_solar` via `Nj4BEJqOkxI`, `ep32_dormir_com_cachorro` via `659dD4zu01g` `536k` views `20260903`, `ep33_dentes_de_sabre` via `T8mwRRU7b4M` `5,47M` views, `ep34_olhos_aranha` via `1RDSXeRgC_Q` `38M` views, `ep35_ver_10s_futuro` via `JWwNX_YO0pg` `25,5k` views `20261103`).
2. **Corrigir a Secao 2.2 de `01`:** adicionar filtro editorial obrigatorio antes de rodar `--subs-batch` localmente com cookies, limitando a amostra aos IDs editoriais do Sprint + Top 10 de `canais_novos.json`.

---

## 3. Checklist de Bloqueio para Liberacao na Wave 3

Nenhuma frente da Operacao Dezembro 2026 pode ser declarada pronta para execucao em producao ate que 100% dos itens abaixo sejam marcados e verificados na Wave 3:

- [ ] **Bloqueio 1 (`01_sprint_zeca_ep15_ep30.md`):** Removidas todas as 7 ancoras lixo/fosseis (`kwzLD6Y6nU0`, `tFzvW9UVzfQ`, `AXmeT0BC8Ac`, `L9htK89qoEk`, `UZYHk9W57Ac`, `mpHTMEW4c7U`, `ycU383gUMz4`) e substituidos os 5 episodios reprovados (`ep17_sangue_azul`, `ep22_lingua_superpoder`, `ep27_passaro_8_pernas`, `ep29_banho_gelado_30d`, `ep30_visao_calor_cobra`) com URLs literais verificadas.
- [ ] **Bloqueio 2 (`ep15_candidato_1/2/3.json`):** Corrigida a enquete invertida no `candidato_2`, eliminada a leitura em voz alta de `"1: ... ou 2: ..."` nos 3 candidatos (enquete visual muda), removida a muleta `"Calma, é que..."` no `candidato_1` e substituido integralmente o `candidato_3` (ouro) por `ep17_sangue_azul` (`GSIYr_Z1VQw`).
- [ ] **Bloqueio 3 (`03_monetizacao_vendas_dez2026.md` - Pares):** Eliminados `ep15_sem_mosquitos` e `"7 dias sem dormir"` da Secao 2.3 e dos Templates 2 e 3; os 5 pares de afiliados estao 100% vinculados aos slugs reais de `ep15..ep30`.
- [ ] **Bloqueio 4 (`03_monetizacao_vendas_dez2026.md` - Matematica):** Formula 3 e Tabelas 1.2/1.4 recalculadas descontando os **37,9% de Smart TV (`62,1%` clicaveis)** + linha de estresse `TV + Teen (0,7416)`, erro de arredondamento da L85 corrigido, Oferta 2 reposicionada como principal + Bounty Kindle Unlimited (R$ 15) + QR Code no Video Relacionado.
- [ ] **Bloqueio 5 (`02_escala_alto_rpm_en_de.md`):** Isolamento de pastas EN/DE, especificacao exata de patch do workflow (`edge-tts`, input `canal`, Secrets por idioma), adicao de `defaultLanguage`/`defaultAudioLanguage` nos JSONs EN/DE, diferenciacao visual alem do moletom (`opts.palette` + acessorio + fundo), gatilho de foco pos-outlier BR e barra YPP 01/02/2027 (20M/90d) documentada.
- [ ] **Bloqueio 6 (`02_escala_alto_rpm_en_de.md` - Idioma/Censura):** Metadados `de-DE` restaurados para UTF-8 com umlauts (`ä, ö, ü, ß`), `"Scheißjob"` trocado por `"Mistjob"`, removidos asteriscos absurdos (`M*ST`, `D*NG`, `D*MP`), ajustado EN L185 e Card 1 (`FOR POWER`), e eliminada a dupla desaceleracao vocal (`rate` calibrado para `atempo = 1.0`).
- [ ] **Bloqueio 7 (`01` + `04` + `05` - Arbitragem):** Perfil dual (`v3.1_curto` 7 segs / 34-38s em 80% vs `v3_padrao` 9 segs / 42-48s em 20%; 80-92s adiado para jan/2027) sincronizado em `01`, `04` e `05`; preflight de `05` aceitando ambos os perfis sem crashar `ep14`/`ep15`; especificacao do patch de `calcular_fator_atempo` documentada; referencia a `config_canal.json` corrigida em `04` e YPP 2027 atualizado na L243 de `04`.
- [ ] **Bloqueio 8 (`renovar_token_yt.py` + `05_guia_automacao_e_claude_code.md`):** Loopback IPv4 `127.0.0.1` padrao, verificacao obrigatoria de `[CANAL CONFIRMADO]` via `channels.list(mine=true)`, flag `--canal {pt,en,de}`, ocultacao de JSON/Base64 por padrao e Passo 1.6 de revogacao previa em `myaccount.google.com/permissions`.
- [ ] **Bloqueio 9 (Capacidade Dezembro + Higiene):** Meta mensal unificada em 29 Shorts (`Lote 1 ep15..ep30` + `Lote 2 ep31..ep43` com Trinca de Ouro), tabela de transcricoes filtrada por nicho em `01`, e auditoria final de higiene (zero emojis, zero travessoes `U+2013`/`U+2014`, zero placeholders).
