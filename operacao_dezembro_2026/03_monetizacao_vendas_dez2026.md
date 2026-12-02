# Operacao Dezembro 2026: Modelagem Matematica de Receita, Monetizacao e Vendas (02/12/2026 a 31/12/2026)

Data base: 02/12/2026 (Revisao Wave 3: Correcao TV 37,9%, Estresse Teen 30,4%, Alinhamento Sprint ep15..ep30 e Cadencia Unificada de 29 Shorts)
Janela operacional: Ativacao em 02/12/2026 + 29 dias corridos de publicacao diaria (03/12/2026 a 31/12/2026)
Canal alvo: E Se Voce? (Universo Zeca, fabrica_v2 v3.1)
Responsavel tecnico: Frente 4 / Refinamento Wave 3 (Modelagem Matematica de Receita e Vendas)

---

## 0. Ponto de Partida Real e Restricoes Operacionais de 2026

Qualquer projecao financeira que ignore o estado atual da conta, a distribuicao de dispositivos e as regras tecnicas do YouTube Shorts vira ficcao. Estes sao os fatos verificados em 02/12/2026 sobre os quais toda a matematica deste documento foi construida (com aritmetica exata em `decimal.Decimal` e zero arredondamento intermediario):

1. **Base atual da conta:** 38 inscritos, 12.600 views acumuladas nos ultimos 28 dias (media historica de 450 views/dia antes do novo formato).
2. **Sinal de tracao do formato v3.1:** o episodio `ep14_rola_bosta` (36s, enquete binaria `1 vs 2`) atingiu 1.200 views em 1h39m com 2 comentarios respondendo a enquete. Isso comprova que o formato atual rompe o teto inicial de 500 views e gera interacao real, mas ainda esta em fase inicial de distribuicao.
3. **Cadencia mensal unificada de dezembro (Falha #9 corrigida):** exatamente **29 Shorts publicados em dezembro (1 Short/dia inegociavel de 03/12/2026 a 31/12/2026)**, divididos formalmente em dois lotes:
   - **Lote 1 (`ep15` a `ep30`, 16 episodios, 03/12 a 18/12):** grade fechada e validada de `operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`.
   - **Lote 2 (`ep31` a `ep43`, 13 episodios, 19/12 a 31/12):** reservado deliberadamente para aplicar a **Regra da Trinca de Ouro** (produzir 2 variacoes/continuacoes imediatas para cada episodio do Lote 1 que romper `>= 5x` a mediana do canal) + 5 pautas reserva ja ancoradas (`ep31_corpo_energia_solar`, `ep32_dormir_com_cachorro`, `ep33_dentes_de_sabre`, `ep34_olhos_aranha`, `ep35_ver_10s_futuro`). O dia **02/12/2026** e dedicado a ativacao da Bio, pedido de Recursos Avancados e reativacao comercial do catalogo ja publicado (`ep12_fone_1_ano` e `ep14_rola_bosta`).
4. **Restricoes reais de dispositivo e perfil demografico da audiencia (Falha #4 corrigida):**
   - **37,9% assiste na Smart TV (`CTR_TV = 0,00%` nativo):** na televisao nao existe clique na Bio nem abertura de checkout externo. Apenas **62,1%** das views (`Mobile + Desktop`) sao clicaveis (`Views_Clicaveis = Views_Totais * 0,621`). Aplicar CTR sobre 100% das views superestima cliques e receita em **`+61,03%`** (`1 / 0,621 - 1`). Para converter parte dessa fatia de sala de estar com celular na mao, todo **Video Relacionado horizontal (45s a 60s)** exibe obrigatoriamente um **QR Code 350x350px** de alto contraste na tela.
   - **30,4% tem de 13 a 17 anos (barreira de cartao/Pix):** quase um terco do publico raramente conclui compra paga online sem os pais. Na modelagem de estresse da Trilha B (produtos digitais pagos), assumimos que essa fatia converte a 15% da taxa adulta enquanto os 69,6% adultos convertem a 100%, gerando o **Fator Teen = `0,696 * 1,00 + 0,304 * 0,15 = 0,7416`**. Para monetizar os 30,4% adolescentes/pais sem exigir cartao ou Pix no ato, priorizamos na Bio o **Bounty Zero-Custo Amazon BR** (Kindle Unlimited 30d gratis = R$ 15,00 fixos / Amazon Prime 30d gratis = R$ 9,00 fixos).
   - **45,8% tem de 25 a 44 anos (nucleo comprador com Pix proprio):** os demais 23,8% distribuem-se entre 18 a 24 e 45+. Essa fatia adulta e o alvo direto da **Micro-Oferta Principal (Pack Tecnico Fabrica 2D, R$ 37,00 na Cakto Pix)**.
5. **Regra real de links no YouTube Shorts em 2026:** desde 31/08/2023 o YouTube desabilitou hiperlinks clicaveis em comentarios e descricoes de Shorts (qualquer URL aparece como texto morto sem clique e aciona filtros antispam). O funil usa estritamente os 4 pontos de captura que funcionam hoje:
   - **Link na Bio do perfil do canal (Mobile/Desktop):** clicavel imediatamente (visivel abaixo do botao Inscrever-se; exige 2 toques do espectador).
   - **Video Relacionado (Related Video) no rodape do Short (Mobile/Desktop):** link nativo clicavel logo abaixo do `@handle` do canal. Exige **Recursos Avancados** liberados no YouTube Studio (verificacao por video de 30s ou documento oficial, aprovacao em 24h a 48h). Aponta para um video horizontal curto (45s a 60s) onde descricao e comentario fixado possuem links externos 100% clicaveis.
   - **QR Code 350x350px no Video Relacionado horizontal (Smart TV):** ponte fisica imediata para os **37,9% de espectadores de Smart TV** escanearem com a camera do celular na sala de estar.
   - **Comentario fixado com codigo numerado e enquete:** direciona quem abriu os comentarios para a Bio (`item #01` a `#05` / topo da Bio) ou para o Video Relacionado ("toca no video ligado abaixo do nome do canal").
6. **Competencia (receita gerada ate 31/12) versus Caixa (dinheiro sacavel ate 31/12):**
   - **Trilha A (Afiliados Mercado Livre, Amazon BR + Bounties e Shopee):** vendas e bounties fechados em dezembro geram comissao de competencia dezembro, mas o dinheiro so e validado e sacavel entre janeiro e marco de 2027 (janelas de entrega, devolucao e ciclo de 30 a 60 dias). Logo, o **caixa sacavel em 31/12/2026 via Trilha A e R$ 0,00**.
   - **Trilha B (Micro-Oferta Digital via Cakto Pix):** pagamentos via Pix (media de 75% das vendas de ticket baixo no Brasil) liberam saldo em D+0 a D+2. Logo, **85% da receita liquida gerada em dezembro pela Trilha B vira caixa sacavel antes de 31/12/2026**.

---

## Secao 1: Modelagem Matematica de Cenarios (29 Shorts em Dezembro de 2026)

### 1.1 Dicionario de Variaveis e Formulas Explicitas (TV-Corrigido + Estresse TV+Teen)

Todas as tabelas da Secao 1 foram recalculadas em Python com `decimal.Decimal` (sem arredondamento intermediario; arredondamento `ROUND_HALF_UP` aplicado apenas na exibicao final):

```text
1.   Views_Totais           = (N_regulares * V_regular) + (N_outliers * V_outlier)     [N_total = 29 em todos os cenarios]
2.   Media_Geral_Short      = Views_Totais / 29
3a.  Views_Clicaveis        = Views_Totais * 0,621                                     [Desconto obrigatorio de 37,9% Smart TV com CTR = 0%]
3b.  CTR_Global_Efetivo     = CTR * 0,621                                              [CTR aplicado apenas sobre Mobile + Desktop]
3c.  Cliques_Totais         = Views_Clicaveis * CTR                                    [Equivalente a Views_Totais * CTR_Global_Efetivo]
4.   Pedidos_Afiliado       = Cliques_Totais * CR_A
5.   Vendas_Validadas_A     = Pedidos_Afiliado * (1 - Taxa_Cancelamento_A)             [Taxa_Cancelamento_A = 10%]
6.   Comissao_Bruta_Unit    = Ticket_Medio_A * Comissao_Media_A
7.   Receita_Liquida_A      = Vendas_Validadas_A * Comissao_Bruta_Unit
8a.  Pedidos_MicroOferta    = Cliques_Totais * CR_B                                    [Base TV-Corrigido]
8b.  Fator_Teen_B           = (0,696 * 1,00) + (0,304 * 0,15) = 0,7416                 [Barreira 30,4% adolescentes 13-17 sem Pix/cartao]
8c.  CR_B_Estresse          = CR_B * Fator_Teen_B                                      [Estresse TV + Teen na Trilha B]
9a.  Vendas_Validadas_B     = Pedidos_MicroOferta * (1 - Taxa_Reembolso_B)             [Taxa_Reembolso_B = 5% CDC 7 dias]
9b.  Vendas_Validadas_B_Tn  = Vendas_Validadas_B * Fator_Teen_B
10.  Liquido_Unitario_B     = Ticket_Medio_B - (0,012475 * Ticket_Medio_B + 2,49)      [Cakto: 75% Pix (0%+R$2,49) + 25% Cartao (4,99%+R$2,49)]
11a. Receita_Liquida_B      = Vendas_Validadas_B * Liquido_Unitario_B                  [Base TV-Corrigido, sem arredondamento intermediario]
11b. Receita_Liquida_B_Tn   = Vendas_Validadas_B_Tn * Liquido_Unitario_B               [Estresse TV + Teen]
12a. Receita_Combinada_TV   = (0,40 * Receita_Liquida_A) + (0,60 * Receita_Liquida_B)
12b. Receita_Combinada_Tn   = (0,40 * Receita_Liquida_A) + (0,60 * Receita_Liquida_B_Tn)
13.  eRPM_Comercial         = (Receita_Liquida / Views_Totais) * 1.000                 [Sempre sobre Views_Totais ja descontando 37,9% Smart TV]
14.  Views_BreakEven        = (Meta_R$ / eRPM_Comercial) * 1.000                       [Views totais exigidas no canal, usando eRPM exato]
15.  Caixa_Sacavel_Dez      = Receita_Liquida_B_efetiva * 0,85                         [Pix D+2 + cartao 1a quinzena; Trilha A = R$ 0,00 em dez]
```

**Nota sobre nao-duplicacao no cenario Combinado (40A / 60B):** somar 100% da Trilha A com 100% da Trilha B duplicaria cliques inexistentes. No modelo **Combinado (40% Trilha A / 60% Trilha B)**, 40% dos Shorts (temas com objeto fisico direto do Sprint como `ep15_lagartixa_olho`, `ep19_dentes_infinitos`, `ep23_sal_demais_corpo`, `ep29_banho_gelado_30d` e `ep28_engolir_moeda`, alem dos Bounties Amazon BR) enviam trafego para Afiliados, e 60% dos Shorts (biologia bizarra, corpo humano extremo e bastidores tecnicos 2D) enviam trafego para a Micro-Oferta Digital.

### 1.2 Tabela Mestre dos 3 Cenarios (Base TV-Corrigido `0,621` e Estresse TV + Teen `0,621 x 0,7416`)

| Variavel / Linha do Modelo | Formula / Regra | Conservador | Realista | Otimista |
|---|---|---:|---:|---:|
| **VOLUME E DISTRIBUICAO DE TRAFEGO** | **Meta mensal unificada (Falha #9)** | | | |
| Shorts publicados em dezembro (`N_total`) | Lote 1 (`ep15..ep30`) + Lote 2 (`ep31..ep43`) | 29 | 29 | 29 |
| Shorts regulares (`N_regulares`) | Publicacoes de desempenho base | 28 | 27 | 26 |
| Views medias por Short regular (`V_regular`) | Base de distribuicao v3.1 | 2.000 | 4.000 | 6.000 |
| Subtotal views regulares | `N_regulares * V_regular` | 56.000 | 108.000 | 156.000 |
| Outliers no mes (`N_outliers`) | Shorts que rompem o teto do algoritmo | 1 | 2 | 3 |
| Views medias por outlier (`V_outlier`) | Media dos videos fora da curva | 24.000 | 71.000 | 200.000 |
| Subtotal views outliers | `N_outliers * V_outlier` | 24.000 | 142.000 | 600.000 |
| **Views Totais em Dezembro (`Views_Totais`)** | **Regular + Outliers** | **80.000** | **250.000** | **756.000** |
| Media geral por Short | `Views_Totais / 29` | 2.759 | 8.621 | 26.069 |
| Views nao-clicaveis Smart TV (37,9%) | `Views_Totais * 0,379` (`CTR_TV = 0%`) | 30.320 | 94.750 | 286.524 |
| **Views Clicaveis Mobile + Desktop (62,1%)** | **`Views_Totais * 0,621`** | **49.680** | **155.250** | **469.476** |
| CTR nominal sobre Mobile + Desktop (`CTR`) | Cliques / `Views_Clicaveis` | 0,25% | 0,50% | 0,80% |
| **CTR Global Efetivo sobre `Views_Totais`** | **`CTR * 0,621`** | **0,155%** | **0,311%** | **0,497%** |
| **Cliques Totais TV-Corrigidos (`Cliques_Totais`)** | **`Views_Clicaveis * CTR`** | **124,20** | **776,25** | **3.755,81** |
| **TRILHA A (100% Afiliados + Bounties - Base TV-Corrigido)** | **Mercado Livre + Amazon BR + Shopee** | | | |
| Taxa de conversao na loja (`CR_A`) | Pedidos / Cliques clicaveis | 2,50% | 3,20% | 4,00% |
| Pedidos brutos (`Pedidos_Afiliado`) | `Cliques_Totais * CR_A` | 3,11 | 24,84 | 150,23 |
| Pedidos validados (`Vendas_Validadas_A`) | `Pedidos * 0,90` (-10% estorno/devolucao) | 2,79 | 22,36 | 135,21 |
| Ticket medio do produto (`Ticket_Medio_A`) | Faixa de impulso R$ 49,90 a R$ 99,90 | R$ 60,00 | R$ 70,00 | R$ 80,00 |
| Comissao media ponderada (`Comissao_Media_A`) | Mix 8% a 16% (ML/Amazon/Shopee) | 8,50% | 9,00% | 9,50% |
| Comissao unitaria bruta (`Comissao_Bruta_Unit`) | `Ticket_Medio_A * Comissao_Media_A` | R$ 5,10 | R$ 6,30 | R$ 7,60 |
| **Receita Liquida Trilha A (Competencia Dez - TV)** | `Vendas_Validadas_A * Comissao_Bruta_Unit` | **R$ 14,25** | **R$ 140,84** | **R$ 1.027,59** |
| eRPM comercial Trilha A (sobre `Views_Totais`) | `(Receita_Liquida_A / Views_Totais) * 1.000` | R$ 0,18 | R$ 0,56 | R$ 1,36 |
| **TRILHA B (100% Micro-Oferta - Base TV-Corrigido `0,621`)** | **Cakto (75% Pix / 25% Cartao)** | | | |
| Taxa de conversao nominal na pagina (`CR_B`) | Pedidos / Cliques clicaveis | 1,50% | 2,20% | 3,00% |
| Pedidos brutos Base TV (`Pedidos_MicroOferta`) | `Cliques_Totais * CR_B` | 1,86 | 17,08 | 112,67 |
| Vendas validadas Base TV (`Vendas_Validadas_B`) | `Pedidos * 0,95` (-5% reembolso CDC) | 1,77 | 16,22 | 107,04 |
| Ticket medio bruto conservador (`Ticket_Medio_B`) | Piso disciplinado com bumps | R$ 24,90 | R$ 28,00 | R$ 31,50 |
| Taxa de gateway Cakto (75% Pix / 25% Cartao) | `0,012475 * Ticket_B + R$ 2,49` | R$ 2,80 (11,25%) | R$ 2,84 (10,14%) | R$ 2,88 (9,15%) |
| Valor liquido unitario (`Liquido_Unitario_B`) | `Ticket_B - Taxa_Gateway_B` (exato no calculo) | R$ 22,10 | R$ 25,16 | R$ 28,62 |
| **Receita Liquida Trilha B (Base TV-Corrigido)** | `Vendas_Validadas_B * Liquido_Unitario_B` | **R$ 39,11** | **R$ 408,20** | **R$ 3.063,18** |
| eRPM comercial Trilha B (Base TV-Corrigido) | `(Receita_Liquida_B / Views_Totais) * 1.000` | R$ 0,49 | R$ 1,63 | R$ 4,05 |
| **TRILHA B (100% Micro-Oferta - Estresse TV + Teen `0,7416`)** | **Desconto 30,4% adolescentes 13-17 anos** | | | |
| Taxa de conversao efetiva Estresse (`CR_B_Estresse`) | `CR_B * 0,7416` | 1,112% | 1,632% | 2,225% |
| Pedidos brutos Estresse TV + Teen | `Cliques_Totais * CR_B_Estresse` | 1,38 | 12,66 | 83,56 |
| Vendas validadas Estresse TV + Teen | `Pedidos_Estresse * 0,95` | 1,31 | 12,03 | 79,38 |
| **Receita Liquida Trilha B (Estresse TV + Teen)** | `Vendas_Validadas_B_Tn * Liquido_Unitario_B` | **R$ 29,01** | **R$ 302,72** | **R$ 2.271,66** |
| eRPM comercial Trilha B (Estresse TV + Teen) | `(Receita_Liquida_B_Tn / Views_Totais) * 1.000` | R$ 0,36 | R$ 1,21 | R$ 3,00 |
| **MODELO COMBINADO (40% Trilha A + 60% Trilha B)** | **Zero dupla contagem de cliques** | | | |
| Parcela Trilha A (40% dos cliques - TV) | `0,40 * Receita_Liquida_A` | R$ 5,70 | R$ 56,34 | R$ 411,04 |
| Parcela Trilha B - Base TV-Corrigido (60%) | `0,60 * Receita_Liquida_B` | R$ 23,47 | R$ 244,92 | R$ 1.837,91 |
| **Receita Combinada 40A/60B (Base TV-Corrigido)** | `Parcela_A + Parcela_B_TV` | **R$ 29,17** | **R$ 301,26** | **R$ 2.248,95** |
| eRPM comercial Combinado (Base TV-Corrigido) | `(Receita_Combinada_TV / Views_Totais) * 1.000` | R$ 0,36 | R$ 1,21 | R$ 2,97 |
| Parcela Trilha B - Estresse TV + Teen (60%) | `0,60 * Receita_Liquida_B_Tn` | R$ 17,40 | R$ 181,63 | R$ 1.362,99 |
| **Receita Combinada 40A/60B (Estresse TV + Teen)** | `Parcela_A + Parcela_B_Tn` | **R$ 23,10** | **R$ 237,97** | **R$ 1.774,03** |
| eRPM comercial Combinado (Estresse TV + Teen) | `(Receita_Combinada_Tn / Views_Totais) * 1.000` | R$ 0,29 | R$ 0,95 | R$ 2,35 |
| **CAIXA EFETIVAMENTE SACAVEL ATE 31/12/2026** | **Dinheiro disponivel para saque no mes** | | | |
| Caixa sacavel ate 31/12 (Trilha A 100%) | Afiliados liquidam entre jan e mar/2027 | R$ 0,00 | R$ 0,00 | R$ 0,00 |
| Caixa sacavel ate 31/12 (Trilha B - Base TV) | `0,85 * Receita_Liquida_B` (Pix D+2) | R$ 33,25 | R$ 346,97 | R$ 2.603,71 |
| **Caixa sacavel ate 31/12 (Trilha B - Estresse TV + Teen)** | `0,85 * Receita_Liquida_B_Tn` (Pix D+2) | **R$ 24,66** | **R$ 257,31** | **R$ 1.930,91** |
| Caixa sacavel ate 31/12 (Combinado 40A/60B - Base TV) | `0,85 * Parcela_B_TV` (Pix D+2) | R$ 19,95 | R$ 208,18 | R$ 1.562,22 |
| **Caixa sacavel ate 31/12 (Combinado 40A/60B - Estresse TV + Teen)** | `0,85 * Parcela_B_Tn` (Pix D+2) | **R$ 14,79** | **R$ 154,39** | **R$ 1.158,54** |

#### Resumo Comparativo de Auditoria (Correcao da Superestimacao de +61,03% e do Erro de Arredondamento)

| Metrica (29 Shorts em Dez/2026) | Conservador (`80k` -> `49.680` clic.) | Realista (`250k` -> `155.250` clic.) | Otimista (`756k` -> `469.476` clic.) |
|---|---:|---:|---:|
| Trilha B 100% (Pre-TV Exato `Decimal` vs Rascunho Wave 1) | R$ 62,98 *(era R$ 62,99)* | R$ 657,32 *(era R$ 657,31)* | **R$ 4.932,66** *(era R$ 4.933,17)* |
| **Trilha B 100% Base TV-Corrigido (`0,621`)** | **R$ 39,11** (`eRPM R$ 0,49`) | **R$ 408,20** (`eRPM R$ 1,63`) | **R$ 3.063,18** (`eRPM R$ 4,05`) |
| **Trilha B 100% Estresse TV + Teen (`0,621 x 0,7416`)** | **R$ 29,01** (`eRPM R$ 0,36`) | **R$ 302,72** (`eRPM R$ 1,21`) | **R$ 2.271,66** (`eRPM R$ 3,00`) |
| **Combinado 40A/60B Base TV -> Estresse TV + Teen** | **R$ 29,17** -> **R$ 23,10** | **R$ 301,26** -> **R$ 237,97** | **R$ 2.248,95** -> **R$ 1.774,03** |
| **Caixa Sacavel Dez Combinado (Base TV -> Estresse TV + Teen)** | **R$ 19,95** -> **R$ 14,79** | **R$ 208,18** -> **R$ 154,39** | **R$ 1.562,22** -> **R$ 1.158,54** |

*Nota de auditoria aritmetica:* no rascunho anterior da Wave 1, a celula Trilha B Otimista pre-TV exibia `R$ 4.933,17` porque multiplicou `172,368` vendas pelo `Liquido_Unitario_B` arredondado (`28,62`) em vez do valor exato `28,6170375` (`172,368 * 28,6170375 = R$ 4.932,66`). Na revisao Wave 3, 100% da cadeia opera em `decimal.Decimal` exato (`Liquido_Unitario_B` = `22,0993725`, `25,1607`, `28,6170375`), zerando qualquer desvio de arredondamento.

**Composicao do Ticket Medio Bruto da Trilha B e Sensibilidade de Upside do Pack Tecnico (R$ 37,00):**
- **Piso disciplinado na Tabela 1.2 (mix ponderado entre Pack Tecnico R$ 37,00 e Oferta Secundaria/entrada R$ 19,90 ou cupom promocional):**
  - *Conservador (`R$ 24,90`):* 20% Pack Tecnico sem bump (`R$ 37,00`) + 80% entrada/teste (`R$ 19,90 + 20% bump R$ 9,90 = R$ 21,88`) = `R$ 24,904` (arredondado para `R$ 24,90`).
  - *Realista (`R$ 28,00`):* 35% Pack Tecnico (`R$ 37,00 + 10% bump R$ 14,90 = R$ 38,49`) + 65% entrada/teste (`R$ 19,90 + 25% bump R$ 9,90 = R$ 22,375`) = `R$ 28,01525` (arredondado conservadoramente para `R$ 28,00`).
  - *Otimista (`R$ 31,50`):* 50% Pack Tecnico (`R$ 37,00 + 20% bump R$ 14,90 = R$ 39,98`) + 50% entrada/teste (`R$ 19,90 + 30% bump R$ 9,90 = R$ 22,87`) = `R$ 31,425` (arredondado para `R$ 31,50`).
- **Sensibilidade de Upside (100% Pack Tecnico Fabrica 2D R$ 37,00 + Bump R$ 14,90 sem lancar a oferta de R$ 19,90 em dezembro):** com a reordenacao da Secao 3 (Pack Tecnico R$ 37,00 como oferta principal voltada aos 45,8% adultos de 25 a 44 anos), se 100% das vendas da Trilha B forem do Pack Tecnico (`Ticket R$ 37,00 / R$ 38,49 / R$ 39,98`, liquido unitario Cakto 75/25 de `R$ 34,05 / R$ 35,52 / R$ 36,99`, `+35,32%` a `+41,17%` acima do ticket base Realista), a receita liquida da Trilha B sobe para:
  - *Conservador:* **R$ 60,26** (Base TV) / **R$ 44,69** (Estresse TV+Teen; Caixa **R$ 37,99**).
  - *Realista:* **R$ 576,26** (Base TV) / **R$ 427,35** (Estresse TV+Teen; Caixa **R$ 363,25**).
  - *Otimista:* **R$ 3.959,56** (Base TV) / **R$ 2.936,41** (Estresse TV+Teen; Caixa **R$ 2.495,95**).

**Nota tributaria honesta (PF vs PJ):** na Shopee Afiliados como Pessoa Fisica (CPF), ha retencao na fonte de 11% de INSS (e IRRF progressivo conforme faixa). Na tabela acima, a receita liquida representa o valor gerado antes de eventual retencao previdenciaria PF e antes de tarifas bancarias de saque (R$ 3,67 na Kiwify, R$ 4,90 na Kirvano). Em volume acima de R$ 1.500/mes, migrar recebimento para MEI/CNPJ reduz drasticamente a retencao de PF.

### 1.3 Auditoria de Gateways de Pagamento (Por Que a Escolha do Checkout Muda a Margem em Ate 10 Pontos Percentuais)

Em produtos de ticket baixo (R$ 19,90 a R$ 51,90), a taxa fixa por transacao (R$ 2,00 a R$ 2,49) pesa mais que o percentual nominal. Todos os valores abaixo foram verificados em `decimal.Decimal` sobre as tabelas vigentes em novembro de 2026:

| Gateway (Regras Nov/2026) | Estrutura de Taxa | Taxa em R$ 19,90 (Liq.) | Taxa em R$ 29,80 (Liq.) | Taxa em R$ 37,00 (Liq.) | Taxa em R$ 51,90 (Liq.) | Prazo Pix |
|---|---|---:|---:|---:|---:|---|
| **Cakto (Pix)** | **0% + R$ 2,49** | R$ 2,49 / 12,51% (R$ 17,41) | R$ 2,49 / 8,36% (R$ 27,31) | **R$ 2,49 / 6,73% (R$ 34,51)** | **R$ 2,49 / 4,80% (R$ 49,41)** | D+0 a D+2 |
| **Cakto (Cartao)** | **4,99% + R$ 2,49** | R$ 3,48 / 17,50% (R$ 16,42) | R$ 3,98 / 13,35% (R$ 25,82) | R$ 4,34 / 11,72% (R$ 32,66) | R$ 5,08 / 9,79% (R$ 46,82) | D+15 |
| **Cakto (Mix 75% Pix / 25% Cartao)** | **1,2475% + R$ 2,49** | **R$ 2,74 / 13,76% (R$ 17,16)** | **R$ 2,86 / 9,60% (R$ 26,94)** | **R$ 2,95 / 7,98% (R$ 34,05)** | **R$ 3,14 / 6,05% (R$ 48,76)** | D+2 (Pix) |
| Kirvano (Plano Padrao) | 7,49% + R$ 2,00 | R$ 3,49 / 17,54% (R$ 16,41) | R$ 4,23 / 14,20% (R$ 25,57) | R$ 4,77 / 12,90% (R$ 32,23) | R$ 5,89 / 11,34% (R$ 46,01) | D+2 |
| Kiwify (Padrao) | 8,99% + R$ 2,49 | R$ 4,28 / 21,50% (R$ 15,62) | R$ 5,17 / 17,35% (R$ 24,63) | R$ 5,82 / 15,72% (R$ 31,18) | R$ 7,16 / 13,79% (R$ 44,74) | D+2 |
| Hotmart (apos set/2026) | 9,90% + R$ 2,49 | R$ 4,46 / 22,41% (R$ 15,44) | R$ 5,44 / 18,26% (R$ 24,36) | R$ 6,15 / 16,63% (R$ 30,85) | R$ 7,63 / 14,70% (R$ 44,27) | D+2 a D+15 |

**Conclusao operacional direta:** vender um produto de R$ 19,90 na Kiwify ou Hotmart entrega de 21,50% a 22,41% da receita bruta ao gateway. Promover o **Pack Tecnico Fabrica 2D (R$ 37,00 + Order Bump R$ 14,90 = R$ 51,90) na Cakto com Pix pre-selecionado** derruba o custo efetivo de checkout para **4,80% a 6,73% no Pix puro** (ou **6,05% a 7,98% no Mix 75/25**), preservando **R$ 3,20 extras por venda** em R$ 37,00 contra Hotmart no Mix 75/25 (**R$ 3,66** no Pix puro) e **R$ 2,86** contra Kiwify no Mix 75/25.

### 1.4 Ponto de Equilibrio (Views Totais Necessarias para R$ 500, R$ 1.500 e R$ 3.000)

Formula exata: `Views_Necessarias = (Meta_R$ / eRPM_Comercial_Exato) * 1.000`. Todos os valores abaixo representam **views totais do canal** (ja absorvendo integralmente a perda dos 37,9% de Smart TV e, nas colunas de Estresse, o fator `0,7416` dos 30,4% adolescentes):

| Meta Liquida | Cenario (`CTR` Mobile / Global) | Trilha A (Base TV) | Trilha B (Base TV) | Trilha B (Estresse TV+Teen) | Combinado 40A/60B (Base TV) | Combinado 40A/60B (Estresse TV+Teen) |
|---|---|---:|---:|---:|---:|---:|
| **R$ 500,00** | Conservador (`0,25%` / `0,155%`) | 2.806.633 | 1.022.689 | 1.379.030 | 1.371.351 | 1.731.279 |
| **R$ 500,00** | **Realista (`0,50%` / `0,311%`)** | **887.514** | **306.224** | **412.924** | **414.930** | **525.279** |
| **R$ 500,00** | Otimista (`0,80%` / `0,497%`) | 367.851 | 123.401 | 166.398 | 168.079 | 213.074 |
| **R$ 1.500,00** | Conservador (`0,25%` / `0,155%`) | 8.419.900 | 3.068.067 | 4.137.091 | 4.114.052 | 5.193.836 |
| **R$ 1.500,00** | **Realista (`0,50%` / `0,311%`)** | **2.662.543** | **918.672** | **1.238.771** | **1.244.789** | **1.575.837** |
| **R$ 1.500,00** | Otimista (`0,80%` / `0,497%`) | 1.103.554 | 370.203 | 499.195 | 504.236 | 639.223 |
| **R$ 3.000,00** | Conservador (`0,25%` / `0,155%`) | 16.839.801 | 6.136.134 | 8.274.183 | 8.228.104 | 10.387.672 |
| **R$ 3.000,00** | **Realista (`0,50%` / `0,311%`)** | **5.325.086** | **1.837.345** | **2.477.541** | **2.489.579** | **3.151.674** |
| **R$ 3.000,00** | Otimista (`0,80%` / `0,497%`) | 2.207.108 | 740.406 | 998.390 | 1.008.473 | 1.278.446 |

**Leitura fria do ponto de equilibrio (pos-correcao TV + Teen):**
- No cenario **Realista**, a meta de **R$ 500,00** exige **306.224 views na Trilha B** (Base TV) ou **412.924 views** no Estresse TV+Teen (no Combinado 40A/60B: **414.930** a **525.279 views**). Isso prova por que 250k views nao bastam sozinhas para R$ 500 se o canal ficar no ticket misto de R$ 28,00 sem subir o ticket para o Pack Tecnico R$ 37,00 e sem capturar parte dos 37,9% de Smart TV via QR Code!
- A meta de **R$ 1.500,00** exige **918.672 a 1.238.771 views na Trilha B** (Realista) ou **370.203 a 499.195 views** no Otimista (CTR Mobile/Desktop `0,80%` com Video Relacionado otimizado + QR Code na TV).
- A meta de **R$ 3.000,00** ate 31/12 **so e atingivel no cenario Otimista (740k a 998k views na Trilha B)**, exigindo pelo menos 2 a 3 outliers fortes (`200k+` views) somados a Trilha B ativa. Tentar bater R$ 3.000,00 usando apenas Afiliado no Realista exigiria **5,33 milhoes de views**, completamente fora de escala para uma conta de 38 inscritos.

### 1.5 Auditoria Matematica do AdSense de Shorts (Por Que Nao Gera Caixa Ate 31/12/2026)

1. **Barreira de entrada bloqueada em dezembro e endurecimento em 01/02/2027:** o nivel completo do YouTube Partner Program (YPP) para dividir receita de anuncios exige hoje **1.000 inscritos** + **10 milhoes de views publicas validas de Shorts nos ultimos 90 dias** (ou 4.000 horas em videos longos nos ultimos 12 meses; horas de Shorts no feed nao contam). A partir de **01/02/2027**, a barra para novos entrantes dobra para **20 milhoes de views em 90 dias** (ou 8.000 horas em longos) com manutencao minima de 10M/90d para receber do pool mensal de Shorts.
2. **Gap matematico real hoje (02/12/2026):** o canal tem 38 inscritos (faltam **962 inscritos**, alta de 2.532%) e 12.600 views em 28 dias (faltam **9.987.400 views** para o corte atual de 10M). Mesmo no cenario Otimista (756.000 views no mes), o canal fechara dezembro com apenas **7,56%** da barra atual de 10M (e **3,78%** da nova barra de 20M de fev/2027). **Caixa de AdSense ate 31/12/2026: R$ 0,00.**
3. **Economia unitaria muito inferior mesmo apos o corte TV + Teen:** o RPM real de Shorts no Brasil gira entre **US$ 0,03 e US$ 0,07 por 1.000 views**. Ao cambio de R$ 5,80/USD, equivale a **R$ 0,174 a R$ 0,406 por 1.000 views** (exibido como R$ 0,17 a R$ 0,41):
   - Em **250.000 views** (Realista): AdSense pagaria **R$ 43,50 a R$ 101,50** contra **R$ 408,20** da Trilha B Base TV (**4,02x a 9,38x menos**) e contra **R$ 302,72** no Estresse TV+Teen (**2,98x a 6,96x menos**).
   - Em **756.000 views** (Otimista): AdSense pagaria **R$ 131,54 a R$ 306,94** contra **R$ 3.063,18** da Trilha B Base TV (**9,98x a 23,29x menos**) e contra **R$ 2.271,66** no Estresse TV+Teen (**7,40x a 17,27x menos**).
   - Para faturar **R$ 1.500,00** so com AdSense de Shorts no Brasil, seriam necessarias **3.694.581 a 8.620.690 views** (apos ja ter ultrapassado o corte de entrada do YPP).

**Veredito matematico:** AdSense de Shorts no Brasil e motor de aquisicao de trafego gratuito, nunca motor de caixa de curto prazo. Em 29 dias de publicacao, **Trilha A (Vitrine Bio + Bounty Zero-Custo Amazon BR) + Trilha B (Pack Tecnico Fabrica 2D R$ 37,00 via Cakto Pix + QR Code TV)** sao os unicos caminhos matematicamente capazes de gerar receita real.

---

## Secao 2: Trilha A (Prioridade 1 - Dias 1 e 2: Vitrine Bio + Bounty Zero-Custo Amazon BR + 5 Pares do Sprint)

### 2.1 Comparativo Real de Comissoes, Cookie, Bounties e Regras (Conferido Nov/2026)

| Plataforma | Comissoes Reais por Categoria | Janela de Cookie / Atribuicao | Saque Minimo e Prazo Real | Armadilhas Criticas (Evitar Banimento) |
|---|---|---|---|---|
| **Mercado Livre Afiliados e Criadores** | Beleza/Cuidado Pessoal, Moda e Esportes/Fitness: **16%** direta (8% indireta); Casa/Decoracao, Brinquedos/Hobbies, Ferramentas, Livros e Games: **12%** direta (6% indireta); Eletronicos/Audio/Informatica: **5%** direta (2,5% indireta); Alimentos: **0%**. | **24 horas corridas** a partir do clique. Direta = mesmo item ou mesma categoria; indireta = outra categoria (paga metade). | Minimo **R$ 30** no Mercado Pago (exige compras de pelo menos **3 pessoas distintas**). Validacao ate fim do mes seguinte + ate 60 dias para pagamento. | **Obrigatorio** cadastrar o canal do YouTube nas midias aprovadas antes de divulgar. Proibido encurtador que esconda link do ML. Quem e vendedor no ML nao pode ser afiliado na mesma conta. |
| **Amazon Associados BR (Produtos + Bounties Zero-Custo)** | Saude/Cuidados Pessoais/Beleza/Alimentos: **13%**; Roupas/Pet: **11%**; Livros/Kindle: **10%**; Dispositivos Amazon: **9,5%**; Casa/Eletronicos/Brinquedos/Ferramentas/Aventura: **8%**; Outros/Relogios: **7%**. **Bounties fixos zero-custo:** Teste Gratis 30d **Kindle Unlimited = R$ 15,00**; Teste Gratis 30d **Amazon Prime = R$ 9,00**; Amazon Music = **R$ 10,00**. | **24 horas** na sessao do clique (se o usuario colocar no carrinho dentro das 24h, vale por ate **89 dias**). Paga sobre toda a cesta comprada na sessao. | Minimo **R$ 30** em conta corrente (CPF ou CNPJ), pago cerca de **60 dias apos o fim do mes** (vendas de dez caem no fim de fev/2027). | **Proibido** encurtador ou botao que oculte que o destino e Amazon (clausula 6w), proibido copiar estrelas/notas sem API, proibido colocar preco estatico manual, proibido autocompra. |
| **Shopee Afiliados BR** | Moda: 8% a 14%; Beleza/Pet: 8% a 12%; Casa/Cozinha e Esporte/Lazer: 7% a 11%; Brinquedos/Games: 6% a 10%; Eletronicos: 5% a 8%. Campanhas 12.12 e Natal somam +2 a +5 p.p. extras. | **7 dias** apos clique/carrinho (paga compra direta e indireta de outros itens da cesta). | Minimo R$ 10 a R$ 30. PF recebe dia 10 via carteira Maree/ShopeePay (desconta 11% INSS + IRRF); PJ recebe dia 30 com NF. Primeiras comissoes levam ate 60 dias. | Conta de afiliado e vinculada a conta de comprador (nunca excluir). Cupons externos fora de campanha podem zerar comissao. |

**Por que o Bounty Zero-Custo Amazon BR e a arma de Prioridade 1 para os 30,4% Teens (13 a 17 anos):**
- Um adolescente (ou pai/mae curioso) que nao faz Pix de R$ 19,90 para um desconhecido consegue ativar o **Teste Gratis de 30 dias do Kindle Unlimited (R$ 0 no ato)** ou **Amazon Prime 30 dias gratis (R$ 0 no ato)** em 2 toques.
- Uma unica ativacao gratuita do Kindle Unlimited paga **R$ 15,00 fixos**, o que equivale a **2,78x** a comissao liquida do Card `#01` no Mercado Livre (`R$ 5,39`), **3,71x** a comissao liquida na Shopee (`R$ 4,04`) e **2,65x** a comissao liquida media da Trilha A no Realista (`R$ 5,67`).
- **Arbitragem de categoria no Sprint `ep15..ep30`:** os 5 itens do Sprint pertencem as categorias de **12% a 16% no Mercado Livre** (Casa/Ferramentas, Beleza/Cuidado Pessoal, Esportes/Fitness, Brinquedos/Hobbies), rendendo de **R$ 5,39 a R$ 11,51 liquidos por pedido** (apos 10% de estorno/cancelamento). Para o catalogo ja publicado (`ep12` fone TWS e `ep14` livro "E Se?"), a **Amazon BR** (8% Eletronicos e 10% Livros + Bounties) supera o Mercado Livre (5% Eletronicos).

### 2.2 Arquitetura da Vitrine Limpa de 1 Clique na Bio do Canal

Montar em ate 90 minutos nos **Dias 1 e 2 (02/12 e 03/12)** usando **Beacons**, **Linktree** (plano gratuito) ou pagina estatica leve em **Carrd/Netlify** (tempo de carga mobile `< 1s` e controle total de UTM):

1. **URL curta na Bio do YouTube:** configurada em `YouTube Studio -> Personalizacao -> Informacoes basicas -> Links` (1o link aparece visivel no cabecalho do canal mobile abaixo do nome e contagem de inscritos).
2. **Hierarquia enxuta da pagina (zero paralisia de escolha):**
   - **Bloco Topo - Prioridade 2 (entra nos Dias 4 a 6):** Card Destaque `#00` para o **Pack Tecnico Fabrica 2D (R$ 37,00 na Cakto Pix)** voltado aos 45,8% adultos (25 a 44 anos).
   - **Bloco Entrada Zero-Custo (ativo desde o Dia 1):** Card fixo transparente **"Testar 30 dias gratis no Kindle Unlimited (Amazon)"** (Bounty **R$ 15,00 fixos**) + alternativa **"Testar 30 dias gratis no Amazon Prime (Amazon)"** (Bounty **R$ 9,00 fixos**), capturando os 30,4% adolescentes/pais sem friccao de pagamento.
   - **Bloco "Achadinhos dos Episodios do Zeca" (Cards `#01` a `#05` do Sprint `ep15..ep30`):** numero grande (`#01` a `#05`), nome do produto em ate 5 palavras, episodio relacionado (`Do video da Lagartixa`, `Do video dos Dentes`...) e botao com destino transparente (`Ver no Mercado Livre`, `Ver na Amazon` ou `Ver na Shopee`, cumprindo 100% as clausulas anti-mascaramento).
   - **Mini-Bloco "Catalogo Ja Publicado (`ep12` e `ep14`)":** 2 links discretos no rodape da vitrine para continuar monetizando os videos ja no ar.
   - **Sem precos estaticos manuais nos cards da Amazon:** evita violacao da clausula 2 do Amazon Associados; usar sempre `"Ver preco atualizado na Amazon"`.
   - **Aviso curto de transparencia no rodape:** `"Links de afiliado: ao comprar ou testar gratis por aqui voce apoia novos episodios do Zeca sem pagar nada a mais."` (exigencia CONAR e clausula 3b Amazon).

### 2.3 Cinco Pares Oficiais de Afiliado Tematico (100% Sincronizados com o Sprint `ep15..ep30`)

Todos os 5 pares abaixo estao amarrados literalmente aos slugs reais aprovados para o Sprint de dezembro (`operacao_dezembro_2026/01_sprint_zeca_ep15_ep30.md`, revisao Wave 3), eliminando 100% das colisoes e temas proibidos da Wave 1:

| Card Bio | Slug Real do Sprint (`ep15..ep30`) | Produto de Impulso Real (Natal / Verao Dez 2026) | Plataforma Ideal e Comissao Liquida (-10% estorno) | Gancho Exato do Comentario Fixado |
|---|---|---|---|---|
| **#01** | `ep15_lagartixa_olho` | **Kit 3 Rolos Fita Dupla Face Nano Gel Lavavel "Pata de Lagartixa"** (`R$ 49,90`) | **Mercado Livre** (Casa/Ferramentas **12%**): `49,90 * 12% = R$ 5,99` bruta -> **R$ 5,39 liq.** (Shopee Casa 9%, cookie 7d: `R$ 4,49` bruta -> **R$ 4,04 liq.**) | `Voce toparia jantar o proprio rabo pra andar no teto (1) ou nem ferrando (2)? PS: deixei a fita 'pata de lagartixa' que gruda ate controle e celular na parede sem furar no item #01 da Bio.` |
| **#02** | `ep19_dentes_infinitos` | **Irrigador Oral Portatil Recarregavel USB** (`R$ 79,90`) | **Mercado Livre** (Beleza/Cuidado Pessoal **16%**): `79,90 * 16% = R$ 12,78` bruta -> **R$ 11,51 liq.** (Amazon BR Saude 13%: `R$ 10,39` bruta -> **R$ 9,35 liq.**) | `Preferia roer a mesa do escritorio igual castor (1) ou pagar dentista (2)? Pra quem quer dente limpo sem virar roedor, deixei o irrigador portatil USB no item #02 da Bio.` |
| **#03** | `ep23_sal_demais_corpo` (e `ep21_segurar_xixi_72h`) | **Garrafa Termica Inox 1L Parede Dupla com Canudo / Termometro** (`R$ 69,90`) | **Mercado Livre** (Esportes/Fitness **16%**): `69,90 * 16% = R$ 11,18` bruta -> **R$ 10,07 liq.** (Shopee 9%, cookie 7d: `R$ 6,29` bruta -> **R$ 5,66 liq.**) | `Voce e time taco sal em tudo (1) ou comida leve (2)? Pra nao deixar suas celulas virarem uva-passa nesse calor de dezembro, a garrafa termica 1L esta no item #03 da Bio.` |
| **#04** | `ep29_banho_gelado_30d` (e `ep26_dedos_pneu_chuva`) | **Ducha Alta Pressao com Filtro Mineral + Esponja de Banho** (`R$ 64,90`) | **Mercado Livre** (Casa/Decoracao **12%**): `64,90 * 12% = R$ 7,79` bruta -> **R$ 7,01 liq.** (Shopee 9%, cookie 7d: `R$ 5,84` bruta -> **R$ 5,26 liq.**) | `Aguentava 30 dias de banho gelado a 4 graus (1) ou desistia no segundo 3 (2)? Pra deixar o banho em casa igual spa sem passar perrengue, a ducha com filtro esta no item #04 da Bio.` |
| **#05** | `ep28_engolir_moeda` (e `ep18_semente_melancia`) | **Cofre Eletronico Digital Contador de Moedas com Senha** (`R$ 79,90`, presente de Natal adolescente) | **Mercado Livre** (Brinquedos/Hobbies **12%**): `79,90 * 12% = R$ 9,59` bruta -> **R$ 8,63 liq.** (Shopee Brinquedos 8%, cookie 7d: `R$ 6,39` bruta -> **R$ 5,75 liq.**) | `Ja engoliu moeda quando crianca (1) ou nunca passou por isso (2)? Melhor guardar a moeda fora do estomago: deixei o cofre digital com senha no item #05 da Bio.` |

### 2.4 Catalogo Ja Publicado - Reativacao Imediata (`ep12_fone_1_ano` e `ep14_rola_bosta`)

Estes dois episodios ja estao publicados no canal fora do Sprint `ep15..ep30` e recebem reativacao imediata no **Dia 1 (02/12/2026)** via Comentario Fixado + mini-bloco proprio na Bio (sem ocupar os 5 slots principais do Sprint):

| Episodio Ja Publicado | Oferta / Produto Associado | Plataforma e Comissao Liquida (-10% estorno) | Acao Imediata no Dia 1 (02/12/2026) |
|---|---|---|---|
| `ep12_fone_1_ano` | **Fone Bluetooth TWS Confortavel / Anti-Suor** (faixa `R$ 99,90`) | **Amazon BR** (Eletronicos **8%**): `99,90 * 8% = R$ 7,99` bruta -> **R$ 7,19 liq.** (Shopee 5% a 8%, cookie 7d: `R$ 4,50` a `R$ 7,19` liq.) | Fixar comentario com enquete `1 vs 2` direcionando para o bloco "Episodios Anteriores" na Bio (`Fone do ep12`). |
| `ep14_rola_bosta` | **Livro *"E Se? Respostas Cientificas Absurdas para Perguntas Hipoteticas"*** (Randall Munroe, `R$ 69,90`) + **Bounty Zero-Custo Kindle Unlimited 30d gratis / Amazon Prime 30d gratis** | **Amazon BR** (Livros **10%**): `69,90 * 10% = R$ 6,99` bruta -> **R$ 6,29 liq.** + **Bounty fixo R$ 15,00** (Kindle Unlimited 30d gratis) ou **R$ 9,00** (Prime 30d gratis). | Colar e fixar o **Template 1 (Secao 4.2)** hoje no `ep14_rola_bosta` para capturar o embalo das primeiras 1.200+ views. |

---

## Secao 3: Trilha B (Prioridade 2 - Dias 4 a 6: Micro-Oferta Digital na Cakto Pix)

Mesmo apos o desconto obrigatorio dos 37,9% de Smart TV e o fator de estresse dos 30,4% adolescentes (`0,7416`), a Trilha B continua entregando **eRPM de R$ 1,63 a R$ 4,05** (Base TV-Corrigido) ou **R$ 1,21 a R$ 3,00** (Estresse TV+Teen), ou seja, **2,15x a 2,90x mais retorno por 1.000 views** do que a Trilha A no cenario Realista, sendo a **unica fonte de caixa efetivamente sacavel antes de 31/12/2026** (via Pix D+2 na Cakto).

**Reordenacao Estrategica Obrigatoria (Falha #4 corrigida):**
- **Oferta Principal (Lancar Dias 4 a 6):** promovemos o **Pack Tecnico Fabrica 2D (R$ 37,00 na Cakto Pix)** a oferta principal, reposicionado como **kit tecnico pratico tangivel** (codigo-base + templates prontos + manual de audio `-14 LUFS`), focado nos **45,8% adultos (25 a 44 anos)** com Pix proprio. O valor e tecnico e verificavel de imediato, eliminando o gap de credibilidade de vender "metodo viral" em um canal de 38 inscritos.
- **Oferta Secundaria / Teste Pos-Validacao (somente apos Dia 10):** rebaixamos o **Almanaque Ilustrado do Zeca (R$ 19,90)** para oferta secundaria condicional. Gastar 24 horas nos Dias 3 e 4 diagramando um PDF de 64 paginas para trafego frio de Shorts (onde 30,4% sao adolescentes 13 a 17 sem cartao) compete diretamente com a producao diaria de 1 Short/dia; essa fatia ja e monetizada sem friccao pelo **Bounty Zero-Custo Amazon BR (R$ 15,00)** desde o Dia 1.

### 3.1 Oferta Principal (Prioridade 2 - Dias 4 a 6): Pack Tecnico Fabrica 2D / Kit Criador de Shorts Animados (R$ 37,00)

- **Nome da Oferta:** *Pack Tecnico Fabrica 2D: 15 Templates de Roteiro 35s + Esqueleto HTML5 Canvas + Guia de Audio -14 LUFS*
- **Preco Principal:** **R$ 37,00** (pagamento unico na **Cakto**, Pix pre-selecionado ou cartao ate 3x)
- **Order Bump (1 clique no checkout):** **R$ 14,90** (*Banco de 50 Premissas "E Se?" Anti-Manada + Planilha de Auditoria de Outliers e Retencao*). Eleva o carrinho com bump para **R$ 51,90**.
- **Margem Liquida Real (Cakto, verificada em `Decimal`):**
  - Sem bump (Pix puro): `R$ 37,00 - R$ 2,49 = R$ 34,51` (margem liquida **93,3%**; taxa efetiva **6,73%**). No Mix 75% Pix / 25% Cartao: **R$ 34,05** (margem **92,0%**; taxa **7,98%**).
  - Com bump (Pix puro): `R$ 51,90 - R$ 2,49 = R$ 49,41` (margem liquida **95,2%**; taxa efetiva **4,80%**). No Mix 75% Pix / 25% Cartao: **R$ 48,76** (margem **94,0%**; taxa **6,05%**).
- **Publico-Alvo Exato:** os **45,8% adultos de 25 a 44 anos** com autonomia de Pix/cartao que consomem animacoes 2D no YouTube Shorts e perguntam nos comentarios "qual programa voce usa?", "como anima no codigo sem aparecer?" ou "como monta canal dark 2D com audio limpo?".
- **Promessa Direta, Tecnica e Honesta (zero promessa de viralizacao garantida ou dinheiro facil):** "O pacote tecnico pronto para copiar e adaptar: esqueleto funcional de animacao 2D em HTML5 Canvas (9:16 com zona segura de celular e Smart TV), 15 templates preenchiveis de roteiro de 35s a 45s e guia pratico de audio sem pausas mortas masterizado em -14 LUFS."
- **Entregavel Enxuto, Real e Verificavel (extraido diretamente da engenharia ja operacional em `fabrica_v2/`):**
  1. **Esqueleto HTML5 Canvas 2D Comentado (ZIP pronto para rodar):** estrutura minima limpa em 1080x1920 com grade segura TV-First (`y >= 332`), HUD superior, personagem modular simples, camera shake/punch e exportacao deterministica.
  2. **15 Templates Preenchiveis de Roteiro 35s a 45s (PDF + Notion/Google Docs):** arquitetura de 7 segmentos (`v3.1_curto`) e 9 segmentos (`v3_padrao`) com Frame 0.0s no Caos, quebra aos 12s-16s, silencio pre-payoff de `0,22s` e enquete binaria visual muda `1 vs 2`.
  3. **Guia Pratico de Ritmo e Masterizacao de Audio (-14 LUFS):** manual tecnico de 10 paginas com parametros exatos de corte de silencio interno (`0,09s`), calibracao de velocidade vocal (`atempo = 1.0` na janela alvo), SFX por palavra-ancora e comando FFmpeg de normalizacao final em `-14 LUFS`.
  4. **Video de Bastidores de Tela (12 minutos, direto ao ponto):** demonstracao real de ponta a ponta mostrando um episodio do Zeca saindo do JSON de roteiro ate o arquivo MP4 renderizado (hospedado na area de membros gratuita da Cakto).
- **Plano de Producao Real (Dias 4 a 6: 05/12 a 07/12, ~14h efetivas sem atrasar 1 Short/dia):**
  - *Dia 4 (5h):* empacotar o esqueleto minimo HTML5 Canvas limpo + exportar os 15 templates de roteiro e o guia tecnico `-14 LUFS` a partir da documentacao existente de `fabrica_v2`.
  - *Dia 5 (5h):* gravar a aula pratica de tela (12 min) e configurar produto (`R$ 37,00`) + Order Bump (`R$ 14,90`) na **Cakto** com **Pix pre-selecionado** e entrega automatica.
  - *Dia 6 (4h):* publicar o **Video Relacionado horizontal (45s a 60s)** de bastidores tecnicos com **QR Code 350x350px** na tela para Smart TV, link clicavel na 1a linha da descricao/comentario fixado, e promover o Card `#00` no topo da Bio.
- **Funil Curto de 2 Cliques (Mobile/Desktop) + 1 Scan (Smart TV):**
  - *Mobile / Desktop:* Short termina normalmente com enquete visual muda `1 vs 2` -> espectador toca no **Video Relacionado** abaixo do `@handle` ("Bastidores tecnicos: como nasce um Short 2D no codigo") -> clica no 1o link da descricao ou comentario fixado -> Checkout Cakto Pix (ou via Card `#00` no topo da Bio).
  - *Smart TV (37,9% da audiencia):* espectador abre o Video Relacionado horizontal de 45s-60s na TV -> nos ultimos 25s a 30s aparece o **QR Code 350x350px** em branco/preto de alto contraste -> escaneia com o celular na sala -> cai direto na pagina enxuta / Checkout Cakto Pix.

### 3.2 Oferta Secundaria / Teste Pos-Validacao (Condicional apos Dia 10): Almanaque Ilustrado do Zeca (R$ 19,90)

- **Status Operacional:** **NAO produzir nos Dias 1 a 9.** Entra em fila de producao **somente apos o Dia 10 (11/12/2026)** se o canal ja estiver batendo `>= 40.000 views` acumuladas, `CTR Mobile/Desktop >= 0,40%` (equivalente a `CTR Global >= 0,248%`), e pedidos espontaneos nos comentarios por conteudo extra do Zeca.
- **Nome da Oferta:** *Almanaque Proibido do Zeca: 60 Cenarios "E Se?" Ilustrados (Edicao Mobile + Quiz de Sobrevivencia)*
- **Preco e Bump:** **R$ 19,90** + Order Bump **R$ 9,90** (Pack 30 Wallpapers HD + Mini-Guia 25 Fatos do Corpo Humano -> carrinho **R$ 29,80**).
- **Margem Liquida Real (Cakto, verificada em `Decimal`):**
  - Sem bump (Pix puro): `R$ 19,90 - R$ 2,49 = R$ 17,41` (margem **87,5%**; taxa **12,51%**). Mix 75/25: **R$ 17,16** (taxa **13,76%**).
  - Com bump (Pix puro): `R$ 29,80 - R$ 2,49 = R$ 27,31` (margem **91,6%**; taxa **8,36%**). Mix 75/25: **R$ 26,94** (taxa **9,60%**).
- **Entregavel Enxuto (caso aprovado no gatilho do Dia 10):** PDF vertical mobile-first (64 paginas reaproveitando frames vetoriais/PNG da propria engine `fabrica_v2`) + Quiz HTML interativo de 20 dilemas `1 vs 2` hospedado gratuitamente no GitHub Pages/Netlify.

---

## Secao 4: Regras de Ouro de CTA em Shorts, Captura de Smart TV e 5 Templates Prontos

### 4.1 Regras Inegociaveis para Monetizar Sem Matar Swipe Rate nem APV (Incluindo Captura de Smart TV 37,9%)

Em um canal de 38 inscritos, o algoritmo decide se um Short trava em 1.200 views ou escala para 100.000+ views com base em **Viewed vs Swiped Away (alvo >= 75%)** e **Average Percentage Viewed / APV (alvo >= 95% a 105% em Shorts de 34s a 38s)**.

1. **PROIBIDO pedir clique, falar de link ou vender dentro dos primeiros 30 segundos do Short:** qualquer desvio comercial no meio do video provoca swipe imediato e derruba a retencao em 20 a 40 pontos percentuais.
2. **PROIBIDO encerrar o Short com "clica no link da bio" falado em voz alta:** despedidas comerciais quebram o loop semantico e derrubam o APV antes dos 100%. O final do Short permanece 100% fiel as regras da `fabrica_v2` (pergunta seca de dilema + cards visuais mudos `1:` vs `2:`).
3. **PROIBIDO colar URL (`https://...` ou `bit.ly/...`) em comentarios ou descricoes de Shorts:** nao e clicavel desde 31/08/2023 e aciona filtros automaticos de spam.
4. **Protocolo Obrigatorio de Captura de Smart TV (37,9% da audiencia):**
   - Todo **Video Relacionado horizontal (1920x1080, 45s a 60s)** conectado aos Shorts exibe um **QR Code 350x350px** estatico, nitido (modulos pretos `#111111` sobre quadrado branco puro `#FFFFFF` com margem quieta externa >= 24px), posicionado em zona limpa de facil leitura a 2,5m de distancia da TV nos ultimos 25s a 30s do video, acompanhado do rotulo curto em fonte >= 38px: `"APONTE A CAMERA DO CELULAR"` + URL curta memoravel abaixo.
   - O QR Code do **Video Horizontal A (Bastidores Tecnicos)** aponta direto para a pagina do **Pack Tecnico Fabrica 2D (Cakto Pix)** com UTM (`?utm_source=yt_tv&utm_medium=qr_related`).
   - O QR Code do **Video Horizontal B (Vitrine Achadinhos + Bounty)** aponta para a pagina da Vitrine da Bio (`?utm_source=yt_tv&utm_medium=qr_vitrine`), garantindo conformidade total com a clausula anti-mascaramento da Amazon/ML (o usuario ve os botoes transparentes antes de sair para a loja).
5. **Os 2 Videos Relacionados Horizontais (45s a 60s) da Operacao:**
   - **Video Horizontal A (Prioridade 2 - Publicar Dia 6):** *"Bastidores tecnicos: como nasce um Short 2D do Zeca no codigo (HTML5 Canvas + Audio -14 LUFS)"* -> link clicavel do **Pack Tecnico Fabrica 2D (R$ 37,00)** na 1a linha da descricao + comentario fixado + **QR Code 350x350px** na tela.
   - **Video Horizontal B (Prioridade 1B - Publicar apos liberar Recursos Avancados):** *"Os achadinhos reais dos episodios do Zeca (+ como testar 30 dias gratis no Kindle Unlimited)"* -> links clicaveis transparentes dos 5 cards do Sprint e do Bounty Amazon BR + **QR Code 350x350px** na tela (evoluindo para apresentar tambem o Almanaque R$ 19,90 apenas se validado apos o Dia 10).
6. **Protocolo de liberacao imediata de Recursos Avancados (executar HOJE, 02/12/2026):**
   - Acessar `YouTube Studio -> Configuracoes -> Canal -> Qualificacao para recursos -> Recursos avancados -> Acessar recursos`.
   - Escolher **Verificacao por video** (selfie de 30s) ou **Documento oficial** (aprovacao normal em 24h a 48h). Assim que liberar, anexar o Video Relacionado em todos os Shorts ja publicados (`ep05` a `ep14`) e em 100% dos 29 Shorts de dezembro (`ep15` a `ep43`).

### 4.2 Cinco Templates Prontos de Comentario Fixado (100% Alinhados aos Slugs Reais)

Todos os 5 templates abaixo estao sincronizados com os slugs reais da operacao (`ep14_rola_bosta`, `ep15_lagartixa_olho`, `ep19_dentes_infinitos`, `ep23_sal_demais_corpo`, `ep29_banho_gelado_30d`), com zero emojis, zero travessoes longos e zero URLs mortas. Copiar, colar e fixar 2 minutos apos o upload:

#### Template 1: PRONTO PARA COLAR HOJE (02/12/2026) NO `ep14_rola_bosta` (Catalogo Ja Publicado + Bounty Zero-Custo)

```text
Se voce acordasse com a forca de erguer 6 onibus mas tivesse que viver igual o Zeca nesse video, fechava o acordo? Comenta 1 (Sim, pela superforca) ou 2 (Nem ferrando, passo longe).

PS: pra quem curte essas bizarrices cientificas, deixei na Bio do canal o teste gratis de 30 dias do Kindle Unlimited (da pra ler de graca no celular) e o livro "E Se?" que inspirou varios episodios daqui.
```

#### Template 2: Trilha A no `ep15_lagartixa_olho` (Card `#01` - Fita Nano Gel "Pata de Lagartixa")

```text
Decisao rapida: voce toparia jantar o proprio rabo de madrugada so pra conseguir andar no teto igual lagartixa? Comenta 1 (Sim, ando no teto) ou 2 (Nem ferrando).

PS: deixei no link da Bio do canal (secao Achadinhos do Zeca, item #01) a fita nano gel "pata de lagartixa" que gruda controle, roteador e celular na parede sem furar nada.
```

#### Template 3: Trilha A no `ep19_dentes_infinitos` (Card `#02` - Irrigador Oral USB + Votacao de Proximo Episodio)

```text
Depois desses dentes de castor que nunca param de crescer, qual cenario o Zeca deveria testar no proximo episodio? Comenta 1 (Sangue azul de polvo) ou 2 (Visao termica de cobra). O mais votado entra na fila de producao.

PS: pra quem quer manter os dentes limpos sem precisar roer a mesa do escritorio, deixei o irrigador oral portatil USB no item #02 da Bio (e no video ligado logo abaixo do nome do canal tambem tem os bastidores e o teste gratis de 30 dias do Kindle Unlimited).
```

#### Template 4: Trilha B Principal no `ep23_sal_demais_corpo` (Pack Tecnico Fabrica 2D R$ 37,00 + QR Code TV + Card `#03`)

```text
Voce e time taco sal em tudo (1) ou comida leve (2)? Responde ai que eu leio todos os comentarios (e pra nao virar uva-passa nesse calor de dezembro, a garrafa termica 1L esta no item #03 da Bio).

Obs. para quem sempre pergunta como eu escrevo o roteiro de 35s e monto essas animacoes 2D do Zeca no codigo: gravei os bastidores completos no video ligado abaixo do nome do canal (com QR Code na tela pra quem assiste na TV) e deixei o Pack Tecnico Fabrica 2D no topo da Bio.
```

#### Template 5: Modo Pico Viral no `ep29_banho_gelado_30d` (Trocar Quando Qualquer Short Passar de 10.000 Views em 24h)

```text
O chat ja dividiu no meio: voce aguentava 30 dias de banho gelado a 4 graus (1) ou desistia no segundo 3 (2)? Vota ai embaixo pra desempatar.

Quem chegou por esse video: deixei a ducha com filtro mineral no item #04 da Bio, o teste gratis de 30 dias do Kindle Unlimited para ler no celular e o Pack Tecnico Fabrica 2D no topo da Bio e no video ligado abaixo do nome do canal (com QR Code na tela para quem esta na Smart TV).
```

**Regra de gestao no pico viral:** nunca editar a descricao nem o titulo de um Short enquanto ele estiver em curva ascendente explosiva (risco de reindexacao). Mexer APENAS no **Comentario Fixado** e no **Video Relacionado**, pois ambos convertem o trafego quente sem reiniciar o algoritmo do Short.

---

## Secao 5: Plano Reordenado de Execucao para os Primeiros 10 Dias (02/12 a 11/12/2026)

Analisando friamente velocidade de execucao, barreira Smart TV (37,9%), barreira adolescente (30,4%), margem liquida e caixa sacavel antes de 31/12/2026:

1. **Regra zero (inegociavel em todo o mes):** manter **exatamente 29 Shorts publicados em dezembro (1 Short/dia de 03/12 a 31/12: Lote 1 `ep15..ep30` + Lote 2 `ep31..ep43` com Trinca de Ouro)**. Nenhuma tarefa comercial pode atrasar o upload diario, pois abaixo de 80.000 views no mes a receita liquida TV-Corrigida fica abaixo de **R$ 40,00** em qualquer funil.
2. **Prioridade 1 - Dias 1 e 2 (02/12 e 03/12): Ativar Trilha A (Vitrine Bio com 5 Cards do Sprint) + Bounty Zero-Custo Amazon BR + Recursos Avancados.**
   - *Tempo exigido:* ~2 horas no total (zero impacto na entrega de `ep15_lagartixa_olho` em 03/12).
   - *Acoes:* solicitar verificacao de Recursos Avancados no YouTube Studio hoje (02/12); ativar cadastros no **Mercado Livre Afiliados** (canal cadastrado nas midias aprovadas), **Amazon Associados BR** (incluindo links de Bounty **Kindle Unlimited 30d = R$ 15,00** e **Amazon Prime 30d = R$ 9,00**) e **Shopee Afiliados**; publicar Vitrine limpa na Bio com o Bounty no topo + os 5 Cards do Sprint (`#01` a `#05`) + bloco de catalogo (`ep12` e `ep14`); colar o **Template 1** hoje no `ep14_rola_bosta` e o **Template 2** no upload de `ep15_lagartixa_olho` em 03/12.
   - *Dia 3 (04/12):* manter 100% do foco na cadencia diaria (`ep16_segurar_pum`), validar aprovacao dos Recursos Avancados e medir o **CTR real da Bio** nos primeiros 5.000 a 15.000 views (separando Mobile/Desktop da parcela de Smart TV no YouTube Studio).
3. **Prioridade 2 - Dias 4 a 6 (05/12 a 07/12): Construir e Lancar o Pack Tecnico Fabrica 2D (R$ 37,00 + Bump R$ 14,90 na Cakto Pix) + Video Relacionado com QR Code 350x350px.**
   - *Motivo matematico frio:* no cenario Realista pos-correcao, a Trilha B rende **2,15x a 2,90x mais por 1.000 views** que a Trilha A (`eRPM R$ 1,21` TV+Teen / `R$ 1,63` TV vs `R$ 0,56` na Trilha A), atinge diretamente os **45,8% adultos (25 a 44 anos)** com Pix proprio, preserva **92,0% a 95,2% de margem liquida na Cakto** e e a **unica receita que cai em caixa sacavel via Pix D+2 ainda em dezembro de 2026**.
   - *Entrega obrigatoria no Dia 6 (07/12):* publicar o Video Relacionado horizontal (45s a 60s) de bastidores tecnicos com **QR Code 350x350px** na tela para capturar parte dos **37,9% de Smart TV**, plugar o Card `#00` no topo da Bio (mantendo o Bounty Kindle Unlimited logo abaixo para os 30,4% adolescentes) e conectar o Video Relacionado em todos os Shorts publicados.
4. **Dias 7 a 10 (08/12 a 11/12): Operar Modo Combinado (40% Trilha A + Bounty / 60% Trilha B Pack Tecnico) e Auditar Gatilhos no Dia 10.**
   - **Gatilho 1 (Expansao para Oferta Secundaria Almanaque R$ 19,90):** *se views acumuladas >= 40.000, CTR Mobile/Desktop >= 0,40% (`CTR Global >= 0,248%`) e o Pack Tecnico ja tiver validado vendas pagas ou forte demanda de comentarios sobre o universo Zeca*, produzir o **Almanaque Ilustrado do Zeca (R$ 19,90 + Bump R$ 9,90)** nos Dias 11 e 12 como oferta secundaria de entrada. Caso contrario, manter 100% da Trilha B concentrada no Pack Tecnico R$ 37,00 (onde a sensibilidade mostra upside de ate **+35,3% a +41,2%** de receita por clique) e no Bounty Zero-Custo Amazon BR.
   - **Gatilho 2 (Gargalo de CTR):** *se CTR Mobile/Desktop ficar abaixo de 0,25% (`CTR Global < 0,155%`)*, o problema e o gancho de transicao, nao o produto: testar variacoes curtas dos Templates 2 a 5 e reduzir o Video Relacionado para 45s com o **QR Code 350x350px** entrando ja aos 15 segundos.
   - **Gatilho 3 (Gargalo de Distribuicao):** *se views acumuladas nos 10 primeiros dias ficarem abaixo de 40.000*, congelar criacao de qualquer oferta secundaria e concentrar 100% da energia criativa em engenharia de gancho 0s-2s e na **Trinca de Ouro do Lote 2 (`ep31..ep43`)**, porque sem romper a barreira de 250k a 400k views no mes nenhum funil destrava escala real de caixa.
