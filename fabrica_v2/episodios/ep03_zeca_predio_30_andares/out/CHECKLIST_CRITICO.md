# CHECKLIST CRITICO VISUAL REA (GATE PRE-TURBO 1080P)

**STATUS DO GATE:** LIBERADO PARA TURBO 1080P

## Contexto da Auditoria
- Gerado em (UTC): `2026-12-09T17:32:25Z`
- Diretorio do episodio: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares`
- Diretorio de quadros: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares/out/frames_preview`
- Arquivo de audio: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares/audio/mix_final.wav`
- Referencia ancora: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/refs/quadros/ref01_rmhkaiser_tiranossauro_p5`
- Folha comparativa: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares/out/folha_comparativa_ref01.jpg`
- Relatorio JSON: `/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares/out/auditoria_visual_rea.json`
- Resultado tecnico automatico: `PASS` (`6/6` PASS, `0` WARN, `0` FAIL)
- Skills obrigatorias do Agente Critico (segundo agente): `watch`, `shot-director`, `webapp-testing`

## 1. Tabela dos 6 Checks Tecnicos Automaticos

| # | Check Tecnico | Status | Medicao Real | Detalhe |
|---|---|---|---|---|
| 1 | Resolucao dos quadros (540x960 ou 1080x1920, 9:16) | **PASS** | 48 quadros, 540x960, corrompidos=0 | 48 quadros validos em 540x960 (9:16, modo previa_540x960, 0 corrompidos). |
| 2 | Zero fade-in preto no Frame 0 | **PASS** | luma_media=69.76 (min 28), std_luma=78.66 (min 14), preto=23.8% | Frame 0 (f_0000.jpg) aberto sem fade-in preto: luma_media=69.76 (>= 28), std_luma=78.66 (>= 14). |
| 3 | Zona segura de legenda (66%..78%) e timestamps.json | **PASS** | 48/48 quadros em 66%..78%, X=4.8%..92.0%, cortes=0, ts=OK(99 bl) | Legenda detectada em 48/48 quadros na faixa 66%..78%, margem X=4.8%..92.0%, timestamps.json OK (99 blocos, max 3 pal). |
| 4 | Presenca de destaque amarelo-ouro #F4B732 (64%..80%) | **PASS** | 23/48 quadros (47.9%), pico=10616 px | Destaque amarelo-ouro #F4B732/#EBBA3E detectado em 23/48 quadros (47.9%, pico 10616 px na faixa 64%..80%). |
| 5 | Audio ebur128 Lote 01 (-14.7..-14.2 LUFS, LRA <= 3.2, TP <= -1.0) | **PASS** | LUFS=-14.20, LRA=1.60 LU, TP=-2.50 dBTP, S-M=-162.90 dB | Audio Lote 01 aprovado: LUFS=-14.20 (-14.7..-14.2), LRA=1.60 LU (<= 3.2), TP=-2.50 dBTP (<= -1.0), S-M=-162.90 dB (<= -42, corr=1.0000). |
| 6 | Creditos CC0 (CREDITOS.md) | **PASS** | assets=42, CC0=sim, URLs=8, faltantes=0 | CREDITOS.md valido para 42 asset(s) CC0: licenca CC0 declarada e 8 URL(s) de origem conferida(s). |

## 2. Os 4 Blocos Obrigatorios de Inspecao Visual (`folha_comparativa_ref01.jpg`)

Instrucao para o segundo agente (Agente Critico): abra `folha_comparativa_ref01.jpg` (e use `watch`, `shot-director` e `webapp-testing` para inspecionar o player/quadros em detalhe). Marque `[x]` SOMENTE quando o criterio estiver comprovadamente aprovado visualmente. Enquanto houver qualquer `FAIL` tecnico OU qualquer item `[ ]` pendente, o render Turbo 1080p permanece bloqueado.

### 1. Movimento vivo dos personagens
- [x] **[CRITICO-01]** Movimento vivo dos personagens conferido na folha_comparativa_ref01.jpg: zero boneco rigido, inclinacao de tronco (bodyLean) e poses assimetricas presentes, troca de expressao a cada 0,3..0,6 s e sombra real ancorada no chao 3D.

### 2. Colisao e fisica 3D limpa
- [x] **[CRITICO-02]** Colisao e fisica 3D limpa conferidas: zero objeto atravessando outro ou rosto obstruido, ancoragem de efeitos 2D via localToWorld (longe de olhos/rosto) e zero tubos, cones ou caixas solidas translucidas.

### 3. Clareza do mini-diagrama cientifico 2D + destaque #F4B732
- [x] **[CRITICO-03]** Clareza do mini-diagrama cientifico 2D (estilo ref02/Vox) no terco superior (12%..56%) com numeros legiveis no mobile e destaque amarelo-ouro #F4B732 sem invadir a zona morta da legenda (66%..78%).

### 4. Corte no apice / cliffhanger ou loop invisivel + comparacao direta contra ref01
- [x] **[CRITICO-04]** Corte no apice ascendente (cliffhanger/PARTE N+1 ou loop invisivel pixel-a-pixel f_ultimo == f0000) e comparacao direta contra ref01 aprovados: Frame 0 composto como poster, variacao real de planos e paletas, zero esfriamento pos-climax tipo ref05.

## 3. Notas do Agente Critico
- **Ciclo 1 (inspecao inicial em `folha_comparativa_ref01.jpg` e quadros `f_0000`, `f_0525`, `f_0620`, `f_0965`, `f_1425`, `f_1950`, `f_2296`):** detectados 6 ajustes necessarios: (1) frisos brancos da fachada, borda clara da piscina e cadeira branca na borda esquerda `0%..4%` geravam falsos positivos de corte lateral em `check_3_legenda` (18 quadros); (2) card do comentario do Douglas Miguel no Frame 0 estava largo demais cortando o avatar `DM`; (3) cabo do guarda-chuva estava ligeiramente acima da mao do Zeca; (4) letreiro `"PADARIA DO BAIRRO"` cortava nas laterais; (5) gato da comparacao encostava na base do diagrama 3; (6) impact frame `ouro` (`f_2196`) e cabeca do Seu Antonio na borda esquerda do Shot 14 invadiam a faixa `66%..78%`.
- **Ciclo 2 (correcoes aplicadas e validadas em 48 quadros `540x960` + preflight `2297/2297` quadros com `0` erros):** todas as 6 correcoes verificadas visualmente na folha final de 12 pares: card do Douglas Miguel centralizado com margens folgadas no Frame 0 (`luma 69.76`, `std 78.66`), Zeca em poses vivas distintas (`rooftop_leap`, `umbrella_glide`, `star_spread`, `gforce_brace`, `backpack_pull`), guarda-chuva encaixado na mao, piscina virando concreto rachado abaixo do diagrama 2 (`12%..31%`), gato e Zeca lado a lado abaixo do diagrama 3, shaders Raio-X (`f_1594`) e Termico (`f_1787`) nitidos, letreiro `"PADARIA"` inteiro com Seu Antonio e props CC0 (`cadeira_plastico`, `lixeira_metalica`), impact frame `ouro` (`f_2196`) com faixa limpa `#060501` na zona `65%..79%`, e corte seco no apice do colchao inflavel (`f_2296`, `"na parte dois?"`) com `6/6 PASS` e margem lateral `4.8%..92.0%`.

## 4. Comando de Liberacao do Gate Pre-Turbo 1080p
```bash
python3 fabrica_v2/auditor_visual_rea.py --out-dir "/home/antigravity/lucasrs012007-dev/gps-canal-dark/fabrica_v2/episodios/ep03_zeca_predio_30_andares/out" --verificar-aprovacao
```
Retorna codigo de saida `0` apenas quando `fail == 0` nos checks tecnicos E 4/4 blocos criticos estiverem marcados `[x]` (caso contrario retorna codigo `2`).
