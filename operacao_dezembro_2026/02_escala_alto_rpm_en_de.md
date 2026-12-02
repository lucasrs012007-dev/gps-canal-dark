# Frente 3: Clonagem Cultural Multi-Idioma de Alto RPM (Ingles en-US e Alemao de-DE)

Playbook tecnico-editorial de escala internacional da **Fabrica v2 (Engine 2D v3.1)** para dezembro de 2026 e Q1 2027, com adaptacao cultural integral do episodio-referencia `ep14_rola_bosta` para os mercados dos Estados Unidos (`en-US`) e DACH (`de-DE`: Alemanha, Austria e Suica).

Todas as vozes neurais, taxas de fala (`rate`), duracoes finais com patch `atempo = 1.0`, alinhamentos `WordBoundary` e cobertura de glifos das fontes locais foram medidos empiricamente neste ambiente em `2026-12-02`.

---

## Secao 1: Arquitetura Multi-Canal Separada (Ferramenta vs Mercado)

### 1.1 Por que operar 2 canais independentes em vez de dublagem no canal BR

Compartilhar a mesma engine de producao (`fabrica_v2/engine/`) nao significa compartilhar o mesmo canal no YouTube. A separacao estrita entre **Ferramenta** (1 repositorio, 1 motor Canvas 1080x1920, 1 pipeline FFmpeg/CDP) e **Mercado** (3 canais independentes: `PT-BR`, `EN-US`, `DE-DE`) evita quatro gargalos reais de distribuicao e monetizacao:

1. **Contaminacao do grafo de audiencia:** O algoritmo do Shorts testa os primeiros 500 a 2.000 ciclos de exibicao no cluster geografico e linguistico historico do canal. Subir um Short em ingles ou alemao em um canal de base brasileira derruba a taxa de permanencia nos primeiros 3 segundos (`Viewed vs Swiped Away`) porque o feed inicial entrega o video para espectadores que nao falam o idioma.
2. **Incompatibilidade de texto queimado em tela (TV-First HUD):** A engine v3.1 renderiza legendas palavra por palavra (`hud.js`), barras superiores (`drawTopBarTV`), banners de gancho (`drawTopSafeBanner`), alertas (`drawAlert`) e enquetes mudas `1 vs 2` diretamente no Canvas. Recursos de faixa de audio multi-idioma do YouTube trocam apenas a narracao, deixando textos em portugues na tela para o publico americano ou alemao, o que destroi retencao e sinaliza baixa qualidade editorial.
3. **Isolamento de risco de YPP e credenciais:** Cada canal deve operar com seu proprio diretorio de episodios, seu proprio token OAuth (`YOUTUBE_REFRESH_TOKEN`, `YOUTUBE_REFRESH_TOKEN_EN`, `YOUTUBE_REFRESH_TOKEN_DE` segregados no GitHub Actions), seu proprio horario de publicacao (fuso `EST/PST` para US; `CET/CEST` para DACH) e sua propria silhueta visual de personagem e cenarios.
4. **Precificacao geografica de leilao de anuncios:** O RPM de Shorts e determinado principalmente pela localizacao fisica do espectador que assiste no feed, nao pela localizacao do criador. Um canal 100% nativo em `en-US` ou `de-DE` concentra 75% a 90% das visualizacoes em paises Tier 1, maximizando o retorno por milhao de views apos a aprovacao no YPP.

### 1.2 Trava de Abertura Operacional, Barra YPP 01/02/2027 e Comparativo de RPM

> **Aviso de escopo e honestidade:** Os valores de RPM abaixo sao **estimativas amplas de mercado para YouTube Shorts** (nicho entretenimento/curiosidades, categoria `24`), e nao metricas aferidas de um canal especifico. O RPM real varia conforme retencao media, idade da audiencia, formato do feed e sazonalidade.

#### Trava de Abertura Operacional (Sequenciamento Obrigatorio)

Operar 3 canais diarios simultaneamente enquanto o canal matriz brasileiro ainda esta em fase inicial (38 inscritos) dispersa a energia de producao sem gerar US$ 1 de AdSense em dezembro de 2026. Por isso, fica instituida a **Trava de Abertura Operacional**:

- **Gatilho de liberacao:** Os canais `en-US` e `de-DE` **so entram em producao diaria apos o canal matriz `pt-BR` validar pelo menos 1 episodio outlier com `>= 50.000 views`** no Motor v3.1 (com revisao formal de abertura a partir de `18/12/2026`, apos o fechamento do Lote 1 BR `ep15..ep30`).
- **Estado antes do gatilho:** Este playbook, os dois `roteiro.json` adaptados e a especificacao de segregacao tecnica da Secao 1.4 ficam prontos e congelados como kit de expansao imediata. Enquanto o marco de `>= 50.000 views` na matriz BR nao for batido, 100% da cadencia diaria permanece concentrada em `pt-BR` (1 Short/dia inegociavel).
- **Ordem de ativacao pos-gatilho:** Primeiro aplicar os patches bloqueantes da Secao 1.4 na `fabrica_v2`, subir os primeiros 5 episodios validados no canal `en-US` (ou `de-DE`, onde a competicao em 2D e menor) e so ativar o terceiro idioma quando o segundo rodar sem intervencao manual no GitHub Actions.

#### Barra YPP 01/02/2027 e Estrategia Complementar de Compilacoes Horizontais (8 a 12 min)

Qualquer plano de monetizacao via AdSense em canais novos precisa contabilizar a mudanca estrutural do YouTube Partner Program (YPP) prevista para **01/02/2027**:

1. **Nova barra de entrada via Shorts (`01/02/2027`):** A exigencia de entrada no YPP para novos canais focados em Shorts sobe para **20 milhoes de views publicas validas em 90 dias** (dobro da barra anterior de 10M), acompanhada do requisito continuo de **retencao de 10 milhoes de views a cada 90 dias** para permanecer elegivel ao pool de receita de Shorts.
2. **Realismo financeiro em dezembro/2026:** Abrir canais `en-US` e `de-DE` do zero em dezembro de 2026 nao destrava caixa de AdSense no proprio mes; o objetivo da expansao internacional apos a trava BR e construir ativos Tier 1 prontos para monetizacao no Q1/Q2 2027.
3. **Estrategia complementar obrigatoria (Compilacoes Horizontais 16:9 de 8 a 12 min):** Para destravar o AdSense sem depender exclusivamente da barra de 20M views em Shorts, cada canal (`pt-BR`, `en-US` e `de-DE`) deve publicar 1 compilacao horizontal 16:9 de **8 a 12 minutos** a cada 12 a 15 Shorts concluidos:
   - **Meta de horas assistidas:** Destrava a trilha de long-form (**4.000 horas publicas em 365 dias** na barra classica do YPP, mantendo plano de folga ate **8.000 horas** caso o corte de 01/02/2027 tambem eleve o piso de videos longos), muito mais previsivel para canais novos do que 20M de views em 90 dias.
   - **Transformacao editorial anti-Reused Content:** Cada compilacao deve unir 12 a 15 episodios tematicos com enquadramento horizontal nativo (painel esquerdo com animacao e painel direito com ficha comparativa de escala/fatos), ponte narrada inedita entre blocos e capitulos indexados.
   - **Captura de Smart TV e RPM longo:** Na matriz BR, **37,9% da audiencia assiste em Smart TV**, formato em que videos horizontais de 8 a 12 minutos geram sessoes longas de watch time e RPM de anuncios in-stream muito superior ao de Shorts (especialmente em `en-US` e `de-DE`).

#### Tabela comparativa de RPM estimado por mercado

| Mercado / Canal | Idioma / Regiao Alvo | Faixa Estimada de RPM Shorts (Media Anual) | Efeito Sazonal de Dezembro (Q4) | Fator de Alavancagem vs BR | Janela de Publicacao (Pos-Trava) |
|---|---|---|---|---|---|
| **Canal Matriz (BR)** | `pt-BR` (Brasil) | USD 0,02 a USD 0,06 por 1.000 views | Moderado (+15% a +30% ate 24/dez) | 1,0x (base) | 18h BRT (ativo em dez/2026) |
| **Canal US (EN)** | `en-US` (EUA, Canada, Reino Unido, Australia) | USD 0,10 a USD 0,25 por 1.000 views | Forte (+25% a +50% em Q4 nos EUA) | 4x a 6x | 16h EST (apos outlier BR `>= 50k`) |
| **Canal DACH (DE)** | `de-DE` (Alemanha, Austria, Suica) | USD 0,08 a USD 0,20 por 1.000 views | Forte (+20% a +45% na janela natalina DACH) | 3,5x a 5x | 17h CET (apos outlier BR `>= 50k`) |

### 1.3 Mapa de mudancas de configuracao na engine `fabrica_v2/engine/`

Inspecao direta dos arquivos `gerar_audio.py`, `hud.js`, `player.html`, `character.js`, `enviar_youtube.py`, `.github/workflows/fabrica_v2_render.yml` e `fonts/` aponta os pontos exatos que precisam de ajuste antes de ativar `en-US` e `de-DE` sem quebrar a matriz `pt-BR`:

| Modulo da Engine | Comportamento Atual (Verificado no Codigo) | Patch / Ajuste Necessario para EN-US e DE-DE |
|---|---|---|
| `fabrica_v2/engine/gerar_audio.py` (motor TTS, L168-173 e L393) | `--engine gemini` fixa `GEMINI_STYLE` em portugues, `_expandir_numero_pt` e `Whisper` com `language="pt"` (L393). Ja `--engine edge` usa `edge-tts` com `boundary="WordBoundary"` nativo, agnostico de idioma. | Rodar episodios EN e DE obrigatoriamente com `--engine edge` (zero dependencia de Whisper em PT). Os campos `voz`, `rate` e `pitch` ja sao lidos dinamicamente de `roteiro.json`. |
| `fabrica_v2/engine/gerar_audio.py` (`calcular_fator_atempo`, L1221-1246) | A trava fixa atual (`dur_atual < 40.0` -> `atempo = 0.95` puxando para `41.5s`) desacelera indevidamente qualquer episodio curto (`duracao_alvo: 32.0` ou `36.0`). | Aplicar o patch relativo a `alvo_f` (alinhado a Falha #7): desacelerar apenas se `dur_atual < (alvo_f - 2.0)` (puxando para `alvo_f - 0.5`, piso `0.95`) e acelerar apenas se `dur_atual > max(alvo_f + 2.0, float(teto or alvo_f + 2.0))`. Resultado: **`atempo = 1.0`** limpo em `30.0s..36.0s` (EN) e `34.0s..39.0s` (DE/PT). |
| `fabrica_v2/engine/hud.js` (`fmtNum`, L64) | Formata milhar com ponto (`.`) e decimal com virgula (`,`), padrao PT-BR. | Compativel com `de-DE` (`1.141x`, `80.000 kg`), mas exige padrao americano em `en-US` (virgula de milhar e ponto decimal: `1,141x`, `175,000 lbs`) via `cfg.locale` ou texto formatado no `scenes.js` regional. |
| `fabrica_v2/engine/hud.js` (`drawCaptions`, L380 e `buildChunks`, L342) | Converte legendas com `.toLocaleUpperCase('pt-BR')` e agrupa blocos com `maxWords=3, maxChars=16`. | Trocar locale de caixa alta para `'en-US'` ou `'de-DE'` (em alemao, `'ß'.toLocaleUpperCase('de-DE')` converte corretamente para `'SS'`). Em `de-DE`, elevar `maxChars` de `16` para `18` acomoda compostos como `Linienbusse`, `Milchstraße` e `Superkraft` sem quebras abruptas. |
| `fabrica_v2/engine/player.html` (L2 e L42) | Define `<html lang="pt-BR">` e `norm()` com `toLocaleLowerCase('pt-BR')`. | Parametrizar `lang` e `norm()` pelo idioma do episodio para garantir correspondencia exata de `S.c(seg, palavra)` com umlauts (`ä`, `ö`, `ü`) e `ß`. |
| `fabrica_v2/engine/fonts/` (`Anton-Regular.ttf` e `LuckiestGuy-Regular.ttf`) | Verificacao empirica de `cmap` das duas fontes TTF locais: **Anton** cobre 100% (`Ä Ö Ü ä ö ü ß ẞ ° * ! ?`); **Luckiest Guy** cobre `Ä Ö Ü ä ö ü ß ° * ! ?`, faltando apenas o Eszett maiusculo `ẞ` (`U+1E9E`). | Nao e necessario trocar as fontes locais para alemao ou ingles. Regra obrigatoria em `de-DE`: `Ä, Ö, Ü` funcionam nativamente no Canvas; apenas o Eszett em caixa alta em banners `Luckiest Guy` deve ser escrito como `SS` (`MILCHSTRASSE`). |
| `fabrica_v2/engine/character.js` (L25-32 e L477-535) | `const PAL` esta chumbado na paleta vermelha do Zeca; `Beto.draw()` nao aceita `opts.palette` nem `opts.accessory`. | Adicionar suporte a `opts.palette` e `opts.accessory` em `Beto.draw()`, replicando o consumo em `drawHandstandZecaBeetle` (`scenes.js` L361, L380-381). |
| `fabrica_v2/engine/enviar_youtube.py` (L127-178 e L265-287) | Fixa `"defaultLanguage": "pt-BR"` e `"defaultAudioLanguage": "pt-BR"` nas L171-172, injeta fallback `#curiosidades #ese` na L150 e le um unico `YOUTUBE_REFRESH_TOKEN`. | Adicionar `--canal {pt,en,de}`, ler `defaultLanguage` e `defaultAudioLanguage` de `roteiro.json`, validar cruzamento com `--canal` (abortando se divergir) e remover fallback PT em uploads EN/DE. |
| `.github/workflows/fabrica_v2_render.yml` (L57-73, L131, L151, L224-226) | `episodio=auto` busca apenas em `fabrica_v2/episodios/` por ordem alfabetica; L131 nao instala `edge-tts`; L151 fixa `--engine gemini --mode batch`; L226 usa 1 unico `YOUTUBE_REFRESH_TOKEN`. | Aplicar integralmente o patch de segregacao anti-upload cruzado especificado na Secao 1.4 antes de subir qualquer episodio EN ou DE. |

### 1.4 Arquitetura de Segregacao Tecnica Anti-Upload Cruzado (Especificacao de Patch Futuro para `fabrica_v2`)

> **Pre-requisito bloqueante:** Nenhum episodio `en-US` ou `de-DE` pode ser commitado ou disparado no GitHub Actions antes da aplicacao integral dos 4 patches especificados abaixo. Sem essa segregacao, `episodio=auto` em `.github/workflows/fabrica_v2_render.yml` (L57-73) ordena `ep*` alfabeticamente em ordem reversa (`"ep14_rola_bosta_en" > "ep14_rola_bosta"`) e sobe um Short em ingles diretamente no canal brasileiro.

#### 1.4.1 Pastas fisicamente isoladas por idioma

```text
fabrica_v2/
  episodios/      -> exclusivo pt-BR (Zeca)   | nunca misturar sufixos _en ou _de aqui
  episodios_en/   -> exclusivo en-US (Max)    | ex: fabrica_v2/episodios_en/ep14_dung_beetle/
  episodios_de/   -> exclusivo de-DE (Lukas)  | ex: fabrica_v2/episodios_de/ep14_mistkaefer/
```

Regra de nomenclatura de pastas (ASCII puro em slugs de diretorio, UTF-8 nativo nos metadados): `ep14_dung_beetle` em `episodios_en/` e `ep14_mistkaefer` em `episodios_de/`. Assim `episodio=auto` no canal `pt` jamais enxerga pastas internacionais.

#### 1.4.2 Patch especificado para `.github/workflows/fabrica_v2_render.yml`

1. **Novos inputs em `workflow_dispatch.inputs` e isolamento de `concurrency`:**
   ```yaml
   inputs:
     canal:
       description: "Canal alvo (define pasta de episodios, idioma e Secret OAuth)"
       required: true
       default: "pt"
       type: choice
       options:
         - pt
         - en
         - de
     tts_engine:
       description: "Motor TTS (pt usa gemini ou edge; en e de exigem edge)"
       required: false
       default: "gemini"
       type: choice
       options:
         - gemini
         - edge
     episodio:
       description: 'Nome da pasta no diretorio do canal ou "auto" para o mais recente'
       required: false
       default: "auto"
       type: string
   concurrency:
     group: fabrica-v2-render-${{ inputs.canal || 'pt' }}-${{ inputs.episodio || 'auto' }}
     cancel-in-progress: false
   ```
2. **Resolucao de pasta base + trava de motor TTS no step `Resolver episodio alvo` (L48-92):**
   - Mapear `BASE_POR_CANAL = {"pt": "fabrica_v2/episodios", "en": "fabrica_v2/episodios_en", "de": "fabrica_v2/episodios_de"}`.
   - Resolver `tts_engine_efetivo`: se `canal in ("en", "de")` e `inputs.tts_engine != "edge"`, abortar com `SystemExit("ERRO: canais en/de exigem tts_engine=edge (gemini usa prompt e Whisper em PT).")`.
   - Exportar `CANAL`, `TTS_ENGINE`, `EP_DIR` e `EP_NAME` em `GITHUB_ENV` e `GITHUB_OUTPUT`.
3. **Instalacao de `edge-tts` na L131:**
   ```bash
   python3 -m pip install numpy edge-tts google-genai faster-whisper websocket-client google-api-python-client google-auth google-auth-oauthlib
   ```
4. **Despacho condicional de motor no step `Gerar audio` (L143-152):**
   ```bash
   if [ "${TTS_ENGINE}" = "edge" ]; then
     python3 fabrica_v2/engine/gerar_audio.py --ep "$EP_DIR" --engine edge
   else
     if [ -z "${GEMINI_API_KEY}" ]; then
       echo "ERRO: Secret GEMINI_API_KEY nao configurado." >&2
       exit 1
     fi
     python3 fabrica_v2/engine/gerar_audio.py --ep "$EP_DIR" --engine gemini --mode batch
   fi
   ```
5. **Secrets OAuth segregados com trava `fail-fast` no step `Publicar automaticamente no YouTube Shorts` (L220-232):**
   ```yaml
   - name: Publicar automaticamente no YouTube Shorts
     id: upload_youtube
     if: ${{ inputs.enviar_youtube == true }}
     env:
       CANAL: ${{ inputs.canal }}
       YOUTUBE_CLIENT_ID: ${{ secrets.YOUTUBE_CLIENT_ID }}
       YOUTUBE_CLIENT_SECRET: ${{ secrets.YOUTUBE_CLIENT_SECRET }}
       TOKEN_PT: ${{ secrets.YOUTUBE_REFRESH_TOKEN }}
       TOKEN_EN: ${{ secrets.YOUTUBE_REFRESH_TOKEN_EN }}
       TOKEN_DE: ${{ secrets.YOUTUBE_REFRESH_TOKEN_DE }}
       YOUTUBE_PRIVACY: ${{ inputs.youtube_privacidade }}
     run: |
       case "$CANAL" in
         pt) export YOUTUBE_REFRESH_TOKEN="$TOKEN_PT" ; SECRET_NOME="YOUTUBE_REFRESH_TOKEN" ;;
         en) export YOUTUBE_REFRESH_TOKEN="$TOKEN_EN" ; SECRET_NOME="YOUTUBE_REFRESH_TOKEN_EN" ;;
         de) export YOUTUBE_REFRESH_TOKEN="$TOKEN_DE" ; SECRET_NOME="YOUTUBE_REFRESH_TOKEN_DE" ;;
         *) echo "ERRO: canal invalido '$CANAL'." >&2 ; exit 1 ;;
       esac
       if [ -z "${YOUTUBE_REFRESH_TOKEN}" ]; then
         echo "ERRO FAIL-FAST: Secret ${SECRET_NOME} vazio para canal '${CANAL}'. Upload abortado para impedir publicacao cruzada." >&2
         exit 1
       fi
       python3 fabrica_v2/engine/enviar_youtube.py \
         --ep "$EP_DIR" \
         --canal "$CANAL" \
         --privacidade "$YOUTUBE_PRIVACY"
   ```

#### 1.4.3 Patch especificado para `fabrica_v2/engine/enviar_youtube.py`

1. Adicionar flag obrigatoria com padrao seguro no `argparse` (L265-275):
   `ap.add_argument("--canal", choices=["pt", "en", "de"], default="pt", help="canal alvo para validacao cruzada de idioma")`
2. Em `montar_body_youtube(ep_dir: Path, privacidade: str, canal: str = "pt")` (L127-178):
   ```python
   CANAL_IDIOMA = {"pt": "pt-BR", "en": "en-US", "de": "de-DE"}
   idioma_esperado = CANAL_IDIOMA[canal]
   lang = str(yt.get("defaultLanguage") or ("pt-BR" if canal == "pt" else "")).strip()
   audio_lang = str(yt.get("defaultAudioLanguage") or ("pt-BR" if canal == "pt" else "")).strip()
   if lang != idioma_esperado or audio_lang != idioma_esperado:
       raise SystemExit(
           f"ERRO FAIL-FAST idioma cruzado: canal='{canal}' exige '{idioma_esperado}', "
           f"mas roteiro.json declarou defaultLanguage='{lang}' e defaultAudioLanguage='{audio_lang}'."
       )
   ```
3. Gravar `"defaultLanguage": lang` e `"defaultAudioLanguage": audio_lang` no `snippet` (substituindo os valores fixos `"pt-BR"` das L171-172) e restringir os fallbacks `#Shorts #curiosidades #ese` e tags PT das L149-160 estritamente a `canal == "pt"`.

#### 1.4.4 Patch especificado para `fabrica_v2/engine/character.js` e `scenes.js`

1. Em `fabrica_v2/engine/character.js` (L25-32 e L477-535):
   - Expor `const PAL_DEFAULT = { ...PAL }` e resolver `const pal = Object.assign({}, PAL_DEFAULT, opts.palette || {});` dentro de `Beto.draw(ctx, x, y, opts)`.
   - Adicionar suporte a `opts.accessory` (`'none'` | `'cap_backwards'` | `'square_glasses'`) e `opts.hairStyle` (`'default'` | `'light_swept'` | `'spiky'`) desenhados em camada propria sobre a cabeca (mantendo retrocompatibilidade total quando `opts` omite esses campos nos episodios PT).
   - Parametrizar `drawHandstandZecaBeetle` (`scenes.js` L361, L380-381) para receber o mesmo objeto `pal` e `accessory`, evitando que o protagonista troque de cor de manga ou perca o acessorio na cena de plantar bananeira.

### 1.5 Tabela de conversao cultural e de unidades (PT-BR vs EN-US vs DE-DE)

| Grandeza / Referencia no `ep14` | Matriz `pt-BR` | Canal `en-US` (Imperial) | Canal `de-DE` (Metrico DACH) |
|---|---|---|---|
| **Multiplicador de forca** | `1.141x` (mil vezes) | `1,141x` (a thousand times) | `1.141x` (tausendmal) |
| **Equivalente de peso humano** | `~80 toneladas` / `6 onibus` | `~175,000 lbs` / `6 yellow school buses` | `~80.000 kg` / `6 volle Linienbusse` |
| **Temperatura da areia** | `60 °C` (sessenta graus) | `140 °F` (a hundred forty degrees) | `60 °C` (sechzig Grad) |
| **Navegacao astronomica** | `Via Lactea` / `GPS` | `Milky Way` / `GPS` | `Milchstraße` / `Navi` (termo coloquial dominante na Alemanha) |
| **Protagonista e silhueta** | Zeca: moletom `#E8322A`, cabelo escuro, sem acessorio | Max: moletom `#2563EB`, bone virado para tras, cabelo castanho claro | Lukas: moletom `#059669`, oculos quadrados, cabelo espetado |
| **Paleta de fundo regional** | Urbana quente BR (laranja/asfalto) | Canion ocre/azul desertico (Sudoeste US) | Noturna/ambar alpina (azul-ardosia/ambar) |
| **Separador numerico no HUD** | Ponto milhar (`1.141x`) | Virgula milhar (`1,141x`) | Ponto milhar (`1.141x`) |

---

## Secao 2: Protocolo Anti-Conteudo Reutilizado (YouTube YPP)

O YouTube Partner Program (YPP) rejeita ou desmonetiza canais por **Reused Content** e **Inauthentic / Repetitious Content** quando detecta duplicacao mecanica de video (mesmo MP4 redublado, troca cosmetica minima apenas de cor de camiseta ou storyboard identico 1:1 entre canais ligados ao mesmo AdSense). A producao multi-idioma da Fabrica v2 deve cumprir todos os 8 controles abaixo antes de qualquer upload internacional:

### Checklist tecnico obrigatorio entre PT-BR, EN-US e DE-DE

1. **Proibicao absoluta de redublagem de MP4 pronto:** Nunca pegar `video_final.mp4` do canal BR e substituir a faixa de audio no FFmpeg. Cada idioma gera seu proprio `roteiro.json`, `timestamps.json`, `mix_final.wav` e renderizacao quadro a quadro completa em Chrome headless (`render.py`).
2. **Diferenciacao real de silhueta, acessorio, cabelo e paleta de fundo (`character.js` + `scenes.js`):**
   - `PT-BR` (Zeca): moletom vermelho `#E8322A` (`#B01E19` / `#FF6A55`), cabelo escuro padrao, sem acessorio facial, paleta de cena urbana quente.
   - `EN-US` (Max): moletom azul eletrico `#2563EB` (`#1D4ED8` / `#60A5FA`), **bone virado para tras (`opts.accessory: 'cap_backwards'`)**, **cabelo castanho claro (`#7C4A22`)** e paleta de fundo **canion ocre/azul desertico** (areia terracota `#D97706`, ceu azul-cobalto `#1E3A8A`), propagada tambem para `drawHandstandZecaBeetle`.
   - `DE-DE` (Lukas): moletom verde-esmeralda `#059669` (`#047857` / `#34D399`), **oculos quadrados de armacao escura (`opts.accessory: 'square_glasses'`)**, **cabelo espetado (`opts.hairStyle: 'spiky'`)** e paleta de fundo **noturna/ambar alpina** (ceu ardosia `#0F172A`, detalhes ambar `#F59E0B`), propagada igualmente para `drawHandstandZecaBeetle`.
3. **Variacao obrigatoria de no minimo 3 cenas/enquadramentos entre PT, EN e DE:** Trocar so o personagem nao basta para blindagem YPP; todo episodio internacional deve variar composicao, props e angulo de camera em pelo menos 3 das 7 cenas. No `ep14`, 4 cenas recebem composicao distinta:
   - **`superpoder` (Cena 2):** `pt-BR` empilha 6 onibus urbanos padronizados; `en-US` usa **6 yellow school buses** com placa lateral `STOP` em enquadramento contrapicado aberto; `de-DE` usa **6 Linienbusse** (onibus articulados amarelo-berlim com placa de parada `H` / Haltestelle) em plano medio lateral.
   - **`assalto` (Cena 4):** `pt-BR` faz entrada do rival pela direita; `en-US` inverte a direcao do ataque pela esquerda com zoom diagonal estilo ringue; `de-DE` abre confronto em tela dividida horizontal antes do golpe de sumo.
   - **`fatos_insanos` (Cena 5):** `en-US` ambienta o calor de `140 °F` em canion com cactos saguaro e termometro na direita; `de-DE` usa duna sob ceu noturno ardosia/ambar com corte vertical para a constelacao `Milchstraße`.
   - **`payoff` (Cena 6):** `en-US` monta toca com tapete de boas-vindas, lampada pendente e placa `HOME SWEET DUMP`; `de-DE` desenha interior minimalista com placa `MISTHAUS` e mesa dobravel antes da mordida `MAMPF!`.
4. **100% dos textos e placas do Canvas refeitos no idioma e na naturalidade local:** Todos os elementos desenhados no Canvas (`drawTopBarTV`, `drawTopSafeBanner`, `drawAlert`, nuvem verde, starbursts `SUMO!!` / `CHOMP!` / `MAMPF!`, quadro na parede e cards mudos `1 vs 2` mais selo `OR` / `ODER`) sao reescritos no idioma alvo, com unidades nativas (`140 °F` no EN-US, `60 °C` no DE-DE) e sem censura absurda em palavras inofensivas (`POOP`, `DUNG`, `DUMP` no EN; `MIST`, `MISTJOB`, `MISTHAUS` no DE).
5. **Adaptacao cultural nao-literal e livre de profanidade de risco:** Trocadilhos do portugues nunca sao traduzidos ao pe da letra e nunca usam palavroes pesados no audio que arrisquem limitacao de anuncios nos primeiros 15 segundos (`no bull`, `crappy job`, `literal dump` no EN-US; `kein Mist`, `Mistjob`, `Es stinkt gewaltig`, `Misthaus`, `Mistleben` no DE-DE, substituindo termos profanos como `Scheißjob`).
6. **Reancoragem completa de SFX e keyframes de animacao:** Como a sintaxe muda entre idiomas (em alemao o verbo fecha a oracao: `rollen`, `klauen`, `essen`), todos os gatilhos `sfx` de `roteiro.json` e todos os marcos `S.c(seg, palavra)` / `S.w(seg, palavra)` em `scenes.js` sao ancorados em palavras reais da fala nativa, gerando curvas temporais e assinaturas espectrais unicas.
7. **Metadados UTF-8 nativos e idioma declarado:** `title`, `description`, `tags`, `defaultLanguage`, `defaultAudioLanguage` e o primeiro comentario fixado devem ser 100% nativos (incluindo `ä, ö, ü, ß` corretos em alemao), sem hashtags em portugues vazando (`#zeca`, `#ese`, `#curiosidades` proibidos em EN/DE).
8. **Separacao operacional de contas, Secrets e diretorios:** Pastas fisicas segregadas (`episodios_en/`, `episodios_de/`), tokens OAuth dedicados com validacao cruzada fail-fast no workflow e janelas de publicacao proprias por fuso.

---

## Secao 3: Adaptacao Cultural Completa do `ep14_rola_bosta` em Ingles (`en-US`)

### 3.1 Calibragem vocal `en-US` (Empirica, sem dupla desaceleracao)

Eliminada a dupla desaceleracao anterior (`rate: "-4%"` somado ao `atempo = 0.95` legado, que deixava a voz em `0,912x` arrastada). Com o patch da Falha #7 em `calcular_fator_atempo()` (limites relativos a `alvo_f`, janela limpa `alvo_f - 2.0` ate `teto`) e `duracao_alvo: 32.0` / `duracao_max: 36.0` para o roteiro de **105 palavras** (dentro da faixa alvo de 92 a 105 palavras), todas as vozes saem com **`atempo = 1.0`** e energia americana real:

- **Voz primaria:** `en-US-AndrewNeural` (Male | Conversation, Copilot | Warm, Confident, Authentic, Honest)
  - Parametros calibrados: `"rate": "+6%"`, `"pitch": "+0Hz"`
  - Resultado medido nos 7 segmentos (105 palavras): bruto `30.14s`, `atempo` com patch `1.0` -> **final `30.14s`** | enquete visual `3.21s` (`>= 2.8s`) | `7/7` segmentos sem falha | `100%` (21/21) das ancoras SFX casadas.
- **Voz reserva 1:** `en-US-BrianNeural` (Male | Conversation, Copilot | Approachable, Casual, Sincere)
  - Parametros calibrados: `"rate": "+6%"`, `"pitch": "+0Hz"`
  - Resultado medido nos 7 segmentos (105 palavras): bruto `30.49s`, `atempo` com patch `1.0` -> **final `30.49s`** | enquete visual `3.42s` | `7/7` segmentos sem falha | `100%` (21/21) das ancoras SFX casadas.
- **Voz reserva 2 (tom mais grave/autoritario):** `en-US-ChristopherNeural` (Male | News, Novel | Reliable, Authority) com `"rate": "+10%"`, `"pitch": "+0Hz"` -> bruto `32.54s`, `atempo` `1.0` -> **final `32.54s`**, enquete `3.53s`, `7/7` sem falha, `100%` (21/21) SFX casados.
- **Nota critica de engenharia:** `en-US-AndrewMultilingualNeural` apresentou falhas intermitentes de `NoAudioReceived` nos testes em lote. `en-US-AndrewNeural` e `en-US-BrianNeural` sao a dupla oficial de producao. Caso um episodio futuro em ingles precise atingir 34s a 36s mantendo `rate: "+6%"` e `atempo = 1.0`, basta elevar a extensao do texto para 112 a 118 palavras mantendo `duracao_alvo: 36.0`.

### 3.2 Mapa de trocadilhos nativos em ingles (6 ganchos semanticos)

1. **Segundo 0 (`gancho`):** `"You love poop!"` -> quebra imediata com `"Relax, you just turned into a dung beetle."`
2. **Duplo sentido bovino (`superpoder`):** `"And no bull:"` (expressao americana para "sem exagero" + referencia direta a esterco de boi).
3. **Trabalho literal (`trabalho`):** `"Your crappy job?"` ("trabalho ruim" + trabalho literal com excremento).
4. **Conflito olfativo (`assalto`):** `"Things get stinky"` ("o clima azeda" + nuvem verde literal).
5. **Payoff imobiliario (`payoff`):** `"live in a literal dump"` ("morar num muquifo" + morar dentro de uma bola de esterco).
6. **Fecho callback (`fecho_enquete`):** `"this crappy life"` (retoma o fio comico no momento da votacao muda `1: YES, FOR POWER` vs `2: NO WAY`).

### 3.3 `roteiro.json` completo em Ingles (`en-US`, 105 palavras, schema exato da engine)

```json
{
  "titulo": "What if you turned into a dung beetle?",
  "voz": "en-US-AndrewNeural",
  "rate": "+6%",
  "pitch": "+0Hz",
  "duracao_alvo": 32.0,
  "duracao_max": 36.0,
  "pausa_max_interna": 0.09,
  "pausa_entre_segmentos": 0.18,
  "pausa_pos_payoff": 0.40,
  "cauda_final": 0.24,
  "loop_visual": false,
  "zona_climax_seg": "assalto",
  "zona_suspense_seg": "fatos_insanos",
  "zona_payoff_seg": "payoff",
  "silencio_pre": 0.22,
  "youtube": {
    "titulo": "What if you turned into a dung beetle? #Shorts",
    "descricao": "Max turned into a dung beetle with 1,141x body weight strength: he lifted 6 yellow school buses (about 175,000 lbs equivalent), sculpted brown gold, beat a rival with a sumo slam, cooled off on 140 F sand, navigated by the Milky Way, and ate his own wall for dinner.\n\nWould you trade your life for super strength? Comment 1 (Yes, for power) or 2 (No way)!\n\n#Shorts #whatif #dungbeetle #sciencefacts #nature #comedy #animation",
    "tags": [
      "shorts",
      "what if",
      "dung beetle",
      "super strength",
      "animal facts",
      "science comedy",
      "milky way",
      "2d animation",
      "youtube shorts"
    ],
    "categoria_id": "24",
    "defaultLanguage": "en-US",
    "defaultAudioLanguage": "en-US"
  },
  "segmentos": [
    {
      "id": "gancho",
      "fala": "You love poop! Relax, you just turned into a dung beetle.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "boom", "ancora": "inicio", "offset": 0.0, "ganho": 0.88 },
        { "tipo": "record_scratch", "palavra": "Relax", "offset": -0.04, "ganho": 0.90 },
        { "tipo": "pop", "palavra": "turned", "offset": -0.03, "ganho": 0.92 },
        { "tipo": "vine_boom", "palavra": "beetle", "offset": -0.04, "ganho": 0.88 }
      ]
    },
    {
      "id": "superpoder",
      "fala": "And no bull: you lift a thousand times your weight, like hauling six yellow school buses.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "badge", "ancora": "inicio", "offset": 0.0, "ganho": 0.65 },
        { "tipo": "boing", "palavra": "lift", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "ding", "palavra": "thousand", "offset": -0.04, "ganho": 0.80 },
        { "tipo": "vine_boom", "palavra": "buses", "offset": -0.04, "ganho": 0.92 }
      ]
    },
    {
      "id": "trabalho",
      "fala": "Your crappy job? Sculpting a massive dung ball and rolling it backwards like pure treasure.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "pop", "palavra": "ball", "offset": -0.04, "ganho": 0.85 },
        { "tipo": "whoosh_curto", "palavra": "rolling", "offset": -0.04, "ganho": 0.78 },
        { "tipo": "cristal", "palavra": "treasure", "offset": -0.04, "ganho": 0.88 }
      ]
    },
    {
      "id": "assalto",
      "fala": "Another beetle rushes in to steal your poop! Things get stinky, you sumo slam him and bolt.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "alarme_curto", "ancora": "inicio", "offset": 0.0, "ganho": 0.78 },
        { "tipo": "record_scratch", "palavra": "stinky", "offset": -0.04, "ganho": 0.92 },
        { "tipo": "boom", "palavra": "slam", "offset": -0.04, "ganho": 0.95 },
        { "tipo": "boing", "palavra": "sumo", "offset": -0.03, "ganho": 0.90 },
        { "tipo": "whoosh", "palavra": "bolt", "offset": -0.04, "ganho": 0.85 }
      ]
    },
    {
      "id": "fatos_insanos",
      "fala": "Sand at a hundred forty degrees? Climb onto your ball to cool off, then navigate by the Milky Way.",
      "pausa_depois": 0.0,
      "sfx": [
        { "tipo": "fogo", "palavra": "forty", "offset": -0.04, "ganho": 0.78 },
        { "tipo": "boing", "palavra": "Climb", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "cristal", "palavra": "Milky", "offset": -0.04, "ganho": 0.82 },
        { "tipo": "riser", "palavra": "Way", "offset": 0.0, "ganho": 0.72, "ate_fim": true }
      ]
    },
    {
      "id": "payoff",
      "fala": "All that cosmic hustle just to bury the ball, live in a literal dump... and eat the wall.",
      "silencio_pre": 0.22,
      "pausa_depois": 0.40,
      "sfx": [
        { "tipo": "drop", "ancora": "inicio", "offset": 0.0, "ganho": 1.0 },
        { "tipo": "pouso", "palavra": "bury", "offset": -0.04, "ganho": 0.85 },
        { "tipo": "pop", "palavra": "dump", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "vine_boom", "palavra": "wall", "offset": -0.04, "ganho": 0.96 }
      ]
    },
    {
      "id": "fecho_enquete",
      "fala": "Would you take this crappy life for super strength?",
      "pausa_depois": 0.0,
      "sfx": [
        { "tipo": "badge", "ancora": "inicio", "offset": 0.0, "ganho": 0.70 },
        { "tipo": "pop", "palavra": "strength", "offset": -0.04, "ganho": 0.85 }
      ]
    }
  ]
}
```

**Contagem exata de palavras (`en-US`):**
`gancho` (11) + `superpoder` (16) + `trabalho` (15) + `assalto` (17) + `fatos_insanos` (19) + `payoff` (18) + `fecho_enquete` (9) = **105 palavras** (dentro da faixa alvo de 92 a 105 palavras).

### 3.4 Tabela exata de textos seguros do Canvas/HUD e ancoras `scenes.js` (`en-US`)

Politica de texto em tela `en-US`: palavras G-rated (`POOP`, `DUNG`, `DUMP`) ficam 100% limpas sem asteriscos artificiais; a censura seletiva permanece apenas se desejado no adjetivo mais pesado (`CR*PPY JOB`, ou variante limpa `STINKY JOB`).

| Segmento | Elemento Visual (`scenes.js`) | Texto PT-BR Original | Texto Seguro EN-US (Canvas) | Ancoras `S.c` / `S.w` no `scenes.js` EN |
|---|---|---|---|---|
| Global (HUD) | `barTV.badge` | `FORÇA: 1.141x` | `POWER: 1,141x` | `S.start(seg)` |
| Global (HUD) | `barTV.label` / `value` | `BOLA` / `100%` | `BALL` / `100%` | `S.start(seg)` |
| `gancho` | `drawTopSafeBanner` | `VOCÊ AMA B*STA!` | `YOU LOVE POOP!` | `Calma` -> `Relax`; `virou` -> `turned`; `besouro` -> `beetle` |
| `superpoder` | Placa lateral dos 6 onibus | `1.141x` / `O PESO` | `1,141x` / `175K LBS` | `carrega` -> `lift`; `mil` -> `thousand`; `ônibus` -> `buses` |
| `trabalho` | `drawTopSafeBanner` (antes) | `TRABALHO DE B*STA` | `CR*PPY JOB` | `bola` -> `ball`; `rolar` -> `rolling` |
| `trabalho` | `drawTopSafeBanner` (ouro) | `OURO MARROM!` | `BROWN GOLD!` | `tesouro` -> `treasure` |
| `assalto` | `hud.alert` | `LADRÃO NA ÁREA!` | `THIEF ALERT!` | `S.start('assalto')` ate `S.c('assalto', 'slam')` |
| `assalto` | Nuvem verde de cheiro | `O CLIMA FEDEU!` | `THINGS GOT STINKY!` | `fede` -> `stinky` |
| `assalto` | Starburst de impacto | `SUMÔ!!` | `SUMO!!` | `golpe` -> `slam`; `sumô` -> `sumo`; `foge` -> `bolt` |
| `fatos_insanos` | `barTV.label` / `value` | `CHÃO` / `60 °C` | `SAND` / `140 °F` | `sessenta` -> `forty`; `sobe` -> `Climb` |
| `fatos_insanos` | `drawTopSafeBanner` | `VENTILADOR NATURAL` | `NATURAL AC UNIT` | `refrescar` -> `cool` |
| `fatos_insanos` | Badge na Via Lactea | `GPS: VIA LÁCTEA` | `GPS: MILKY WAY` | `Via` -> `Milky`; `GPS` -> `Way` |
| `payoff` | `barTV.label` / `value` | `CASA` / `B*STA` | `HOME` / `DUNG` | `enterrar` -> `bury`; `morar` -> `live` |
| `payoff` | Quadro pregado na parede | `CASA DE B*STA` | `HOME SWEET DUMP` | `casa` -> `dump` |
| `payoff` | Starburst da mordida | `NHAC!` | `CHOMP!` | `jantar` -> `eat`; `parede` -> `wall` (`getPollStart` usa `S.w('payoff', 'wall')`) |
| `fecho_enquete` | Card 1 (esquerda, `#22D3EE`) | `1: SIM,` / `PELA FORÇA` | `1: YES,` / `FOR POWER` | Destaque ate `S.c('fecho_enquete', 'strength')` |
| `fecho_enquete` | Card 2 (direita, `#EF4444`) | `2: NEM` / `FERRANDO` | `2: NO` / `WAY` | Destaque a partir de `S.c('fecho_enquete', 'strength')` |
| `fecho_enquete` | Selo central | `OU` | `OR` | Fixo no eixo central `x=477` |

**Regra de tamanho no Card 1 (`en-US`):** Com o encurtamento para `1: YES,` / `FOR POWER` (9 caracteres na segunda linha dentro dos `376px` do card), a fonte permanece no padrao cheio **`46px` TV-First** (`label(ctx, 'FOR POWER', 0, 154, 46, '#FFFFFF')`) sem nenhuma reducao tipografica nem risco de colisao lateral.

### 3.5 Comentario fixado pronto (`en-US`)

> **Pinned Comment (EN-US):**
> Be honest: you get 1,141x super strength (lifting 6 full yellow school buses), Milky Way navigation, and zero rent, BUT your house is literally dinner. Drop 1 (YES, FOR POWER) or 2 (NO WAY) below!

---

## Secao 4: Adaptacao Cultural Completa do `ep14_rola_bosta` em Alemao (`de-DE`)

### 4.1 Calibragem vocal `de-DE` (Empirica, sem dupla desaceleracao)

Na listagem real de `edge-tts --list-voices` (317 vozes totais retornadas pelo servico em `2026-12-02`), as vozes listadas sob o codigo `de-DE` sao `de-DE-ChristophNeural` e `de-DE-TanjaNeural` (com opcoes complementares DACH em `de-AT-JonasNeural`, `de-AT-IngridNeural`, `de-CH-JanNeural` e `de-CH-LeniNeural`). Com o patch `atempo = 1.0` na janela de 34s a 39s (`duracao_alvo: 36.0`) e **95 palavras** (dentro da faixa alvo de 82 a 96 palavras):

- **Voz primaria (`de-DE`):** `de-DE-ChristophNeural` (Male | General | Friendly, Positive)
  - Parametros calibrados: `"rate": "+10%"`, `"pitch": "+0Hz"`
  - Resultado medido nos 7 segmentos (95 palavras): bruto `34.34s`, `atempo` com patch `1.0` -> **final `34.34s`** | enquete visual `3.89s` (`>= 2.8s`) | `7/7` segmentos sem falha | `100%` (21/21) das ancoras SFX casadas.
- **Voz reserva (`de-DE`):** `de-DE-TanjaNeural` (Female | General | Friendly, Positive)
  - Parametros calibrados: `"rate": "+22%"`, `"pitch": "+0Hz"` (Tanja possui ritmo base ~12% mais cadenciado que Christoph)
  - Resultado medido nos 7 segmentos (95 palavras): bruto `35.77s`, `atempo` com patch `1.0` -> **final `35.77s`** | enquete visual `3.81s` | `7/7` segmentos sem falha | `100%` (21/21) das ancoras SFX casadas.
- **Alternativa masculina DACH (caso queira reserva estritamente masculina):** `de-AT-JonasNeural` (Male | General | Friendly, Positive), validada com `WordBoundary` funcional (sotaque austriaco leve, natural para publico DACH).
- **Ajuste de densidade vocabular para o alemao:** Palavras compostas em alemao (`Mistkäfer`, `Linienbusse`, `Mistkugel`, `Milchstraße`, `Superkraft`, `Mistleben`) carregam 3 a 4 silabas por palavra. Em **95 palavras** com `rate: "+10%"` e `atempo = 1.0`, a articulacao de consoantes permanece nitida e o episodio fecha exatamente dentro da janela ideal de `34s a 38s`.

### 4.2 Mapa de trocadilhos nativos em alemao (6 ganchos semanticos, 100% seguro para anuncios)

1. **Segundo 0 (`gancho`):** `"Du liebst Mist!"` -> revela `"ein Mistkäfer"` (em alemao, `Mist` significa simultaneamente esterco/estrume e "porcaria/droga", e esta dentro do nome oficial do besouro, sendo 100% livre para monetizacao).
2. **Negacao coloquial (`superpoder`):** `"deine Kraft ist kein Mist"` ("tua forca nao e brincadeira / nao e porcaria") + verbo de academia `"stemmst"` (levantar peso).
3. **Jogo de palavras no oficio (`trabalho`):** `"Dein Mistjob?"` (substituicao obrigatoria no lugar de palavroes pesados como `Scheiß-` aos 10s do video: mantem o trocadilho 100% natural em alemao sobre `Mist` com zero risco de filtro ou limitacao de anuncios) contrastado com `"reines Gold"` (ouro puro).
4. **Expressao idiomatica de confronto (`assalto`):** `"Es stinkt gewaltig"` ("a coisa fede forte") + `"haust ab"` (giria nativa para "dar o fora").
5. **Payoff arquitetonico (`payoff`):** `"im Misthaus wohnen"` (morar numa casa de esterco / casa horrivel) + `"die eigene Wand essen"`.
6. **Fecho callback (`fecho_enquete`):** `"dieses Mistleben"` (vida de esterco) contra `"echte Superkraft"`.

### 4.3 `roteiro.json` completo em Alemao (`de-DE`, 95 palavras, UTF-8 nativo, schema exato da engine)

```json
{
  "titulo": "Was wäre, wenn du ein Mistkäfer wärst?",
  "voz": "de-DE-ChristophNeural",
  "rate": "+10%",
  "pitch": "+0Hz",
  "duracao_alvo": 36.0,
  "duracao_max": 39.0,
  "pausa_max_interna": 0.09,
  "pausa_entre_segmentos": 0.18,
  "pausa_pos_payoff": 0.40,
  "cauda_final": 0.24,
  "loop_visual": false,
  "zona_climax_seg": "assalto",
  "zona_suspense_seg": "fatos_insanos",
  "zona_payoff_seg": "payoff",
  "silencio_pre": 0.22,
  "youtube": {
    "titulo": "Was wäre, wenn du ein Mistkäfer wärst? #Shorts",
    "descricao": "Lukas wird ein Mistkäfer mit der 1.141-fachen Kraft seines Körpergewichts: er stemmt 6 volle Linienbusse (etwa 80.000 kg), formt braunes Gold, besiegt einen Rivalen per Sumo, kühlt sich bei 60 °C auf seiner Kugel ab, nutzt die Milchstraße als Navi und isst am Ende die eigene Wand.\n\nWürdest du dieses Leben für echte Superkraft tauschen? Schreib 1 (Ja, für die Kraft) oder 2 (Niemals) in die Kommentare!\n\n#Shorts #waswärewenn #mistkäfer #fakten #natur #wissen #animation",
    "tags": [
      "shorts",
      "was wäre wenn",
      "mistkäfer",
      "superkraft",
      "tierfakten",
      "wissen",
      "milchstraße",
      "2d animation",
      "youtube shorts"
    ],
    "categoria_id": "24",
    "defaultLanguage": "de-DE",
    "defaultAudioLanguage": "de-DE"
  },
  "segmentos": [
    {
      "id": "gancho",
      "fala": "Du liebst Mist! Ganz ruhig, du bist ab sofort ein Mistkäfer.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "boom", "ancora": "inicio", "offset": 0.0, "ganho": 0.88 },
        { "tipo": "record_scratch", "palavra": "ruhig", "offset": -0.04, "ganho": 0.90 },
        { "tipo": "pop", "palavra": "sofort", "offset": -0.03, "ganho": 0.92 },
        { "tipo": "vine_boom", "palavra": "Mistkäfer", "offset": -0.04, "ganho": 0.88 }
      ]
    },
    {
      "id": "superpoder",
      "fala": "Und deine Kraft ist kein Mist: du stemmst tausendmal dein eigenes Gewicht, wie sechs volle Linienbusse.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "badge", "ancora": "inicio", "offset": 0.0, "ganho": 0.65 },
        { "tipo": "boing", "palavra": "stemmst", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "ding", "palavra": "tausendmal", "offset": -0.04, "ganho": 0.80 },
        { "tipo": "vine_boom", "palavra": "Linienbusse", "offset": -0.04, "ganho": 0.92 }
      ]
    },
    {
      "id": "trabalho",
      "fala": "Dein Mistjob? Eine riesige Mistkugel perfekt formen und sie rückwärts wie reines Gold rollen.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "pop", "palavra": "Mistkugel", "offset": -0.04, "ganho": 0.85 },
        { "tipo": "whoosh_curto", "palavra": "rollen", "offset": -0.04, "ganho": 0.78 },
        { "tipo": "cristal", "palavra": "Gold", "offset": -0.04, "ganho": 0.88 }
      ]
    },
    {
      "id": "assalto",
      "fala": "Ein frecher Rivale will deinen Mist klauen! Es stinkt gewaltig, du konterst per Sumo und haust ab.",
      "pausa_depois": 0.18,
      "sfx": [
        { "tipo": "alarme_curto", "ancora": "inicio", "offset": 0.0, "ganho": 0.78 },
        { "tipo": "record_scratch", "palavra": "stinkt", "offset": -0.04, "ganho": 0.92 },
        { "tipo": "boom", "palavra": "konterst", "offset": -0.04, "ganho": 0.95 },
        { "tipo": "boing", "palavra": "Sumo", "offset": -0.03, "ganho": 0.90 },
        { "tipo": "whoosh", "palavra": "haust", "offset": -0.04, "ganho": 0.85 }
      ]
    },
    {
      "id": "fatos_insanos",
      "fala": "Heißer Boden auf sechzig Grad? Du kletterst drauf zum Abkühlen und nutzt die Milchstraße als Navi.",
      "pausa_depois": 0.0,
      "sfx": [
        { "tipo": "fogo", "palavra": "sechzig", "offset": -0.04, "ganho": 0.78 },
        { "tipo": "boing", "palavra": "kletterst", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "cristal", "palavra": "Milchstraße", "offset": -0.04, "ganho": 0.82 },
        { "tipo": "riser", "palavra": "Navi", "offset": 0.0, "ganho": 0.72, "ate_fim": true }
      ]
    },
    {
      "id": "payoff",
      "fala": "All der kosmische Aufwand: Kugel vergraben, im Misthaus wohnen... und die eigene Wand essen.",
      "silencio_pre": 0.22,
      "pausa_depois": 0.40,
      "sfx": [
        { "tipo": "drop", "ancora": "inicio", "offset": 0.0, "ganho": 1.0 },
        { "tipo": "pouso", "palavra": "vergraben", "offset": -0.04, "ganho": 0.85 },
        { "tipo": "pop", "palavra": "Misthaus", "offset": -0.04, "ganho": 0.88 },
        { "tipo": "vine_boom", "palavra": "Wand", "offset": -0.04, "ganho": 0.96 }
      ]
    },
    {
      "id": "fecho_enquete",
      "fala": "Nimmst du dieses Mistleben für echte Superkraft?",
      "pausa_depois": 0.0,
      "sfx": [
        { "tipo": "badge", "ancora": "inicio", "offset": 0.0, "ganho": 0.70 },
        { "tipo": "pop", "palavra": "Superkraft", "offset": -0.04, "ganho": 0.85 }
      ]
    }
  ]
}
```

**Contagem exata de palavras (`de-DE`):**
`gancho` (11) + `superpoder` (16) + `trabalho` (14) + `assalto` (17) + `fatos_insanos` (16) + `payoff` (14) + `fecho_enquete` (7) = **95 palavras** (dentro da faixa alvo de 82 a 96 palavras).

### 4.4 Tabela exata de textos seguros do Canvas/HUD e ancoras `scenes.js` (`de-DE`)

Politica de texto em tela `de-DE`: `MIST`, `MISTJOB` e `MISTHAUS` sao 100% benignos na Alemanha e aparecem limpos sem asteriscos; `Ä, Ö, Ü` sao usados nativamente no Canvas (fontes `Anton` e `Luckiest Guy` validadas); apenas o Eszett em CAIXA ALTA no Canvas (`Luckiest Guy`) usa `SS` (`MILCHSTRASSE`).

| Segmento | Elemento Visual (`scenes.js`) | Texto PT-BR Original | Texto Seguro DE-DE (Canvas) | Ancoras `S.c` / `S.w` no `scenes.js` DE |
|---|---|---|---|---|
| Global (HUD) | `barTV.badge` | `FORÇA: 1.141x` | `KRAFT: 1.141x` | `S.start(seg)` |
| Global (HUD) | `barTV.label` / `value` | `BOLA` / `100%` | `KUGEL` / `100%` | `S.start(seg)` |
| `gancho` | `drawTopSafeBanner` | `VOCÊ AMA B*STA!` | `DU LIEBST MIST!` | `Calma` -> `ruhig`; `virou` -> `sofort`; `besouro` -> `Mistkäfer` |
| `superpoder` | Placa lateral dos 6 onibus | `1.141x` / `O PESO` | `1.141x` / `GEWICHT` | `carrega` -> `stemmst`; `mil` -> `tausendmal`; `ônibus` -> `Linienbusse` |
| `trabalho` | `drawTopSafeBanner` (antes) | `TRABALHO DE B*STA` | `DEIN MISTJOB` | `bola` -> `Mistkugel`; `rolar` -> `rollen` |
| `trabalho` | `drawTopSafeBanner` (ouro) | `OURO MARROM!` | `BRAUNES GOLD!` | `tesouro` -> `Gold` |
| `assalto` | `hud.alert` | `LADRÃO NA ÁREA!` | `DIEB IM ANMARSCH!` | `S.start('assalto')` ate `S.c('assalto', 'konterst')` |
| `assalto` | Nuvem verde de cheiro | `O CLIMA FEDEU!` | `ES STINKT GEWALTIG!` | `fede` -> `stinkt` |
| `assalto` | Starburst de impacto | `SUMÔ!!` | `SUMO!!` | `golpe` -> `konterst`; `sumô` -> `Sumo`; `foge` -> `haust` |
| `fatos_insanos` | `barTV.label` / `value` | `CHÃO` / `60 °C` | `BODEN` / `60 °C` | `sessenta` -> `sechzig`; `sobe` -> `kletterst` |
| `fatos_insanos` | `drawTopSafeBanner` | `VENTILADOR NATURAL` | `NATUR-KLIMAANLAGE` | `refrescar` -> `Abkühlen` |
| `fatos_insanos` | Badge na Via Lactea | `GPS: VIA LÁCTEA` | `NAVI: MILCHSTRASSE` | `Via` -> `Milchstraße`; `GPS` -> `Navi` |
| `payoff` | `barTV.label` / `value` | `CASA` / `B*STA` | `HAUS` / `MIST` | `enterrar` -> `vergraben`; `morar` -> `wohnen` |
| `payoff` | Quadro pregado na parede | `CASA DE B*STA` | `MISTHAUS` | `casa` -> `Misthaus` |
| `payoff` | Starburst da mordida | `NHAC!` | `MAMPF!` | `jantar` -> `essen`; `parede` -> `Wand` (`getPollStart` usa `S.w('payoff', 'Wand')`) |
| `fecho_enquete` | Card 1 (esquerda, `#22D3EE`) | `1: SIM,` / `PELA FORÇA` | `1: JA,` / `FÜR DIE KRAFT` | Destaque ate `S.c('fecho_enquete', 'Superkraft')` |
| `fecho_enquete` | Card 2 (direita, `#EF4444`) | `2: NEM` / `FERRANDO` | `2: NIEMALS` / `KEIN DEAL` | Destaque a partir de `S.c('fecho_enquete', 'Superkraft')` |
| `fecho_enquete` | Selo central | `OU` | `ODER` | Fixo no eixo central `x=477` (fonte `30px` para caber no circulo `r=34`) |

**Nota de tipografia alema (`scenes.js` DE):** No badge `NAVI: MILCHSTRASSE`, usar `SS` em maiusculas (nunca o caractere `ẞ` ausente em `Luckiest Guy`) e largura de caixa `350px` (`rr(ctx, 270, 435, 350, 74, 18)`). Na segunda linha do Card 1 (`FÜR DIE KRAFT`), `Anton-Regular.ttf` cobre nativamente o glifo `Ü`, usando fonte `40px` para folga lateral confortavel dentro dos `376px` do card.

### 4.5 Comentario fixado pronto (`de-DE`, UTF-8 nativo)

> **Angepinnter Kommentar (DE-DE):**
> Hand aufs Herz: Du bekommst 1.141-fache Superkraft (6 volle Linienbusse stemmen), die Milchstraße als Gratis-Navi und null Miete, ABER deine Hauswand ist heute Abendessen. Schreib 1 (JA, FÜR DIE KRAFT) oder 2 (NIEMALS) in die Kommentare!

---

## Secao 5: Teste Pratico de Voz (Prova Empirica Recalibrada)

### 5.1 Catalogo real retornado por `edge-tts --list-voices` (`2026-12-02`)

Comando executado: `edge-tts --list-voices | grep -iE "(de-|en-US)"` (total de 317 vozes no endpoint ativo). Vozes literalmente presentes:

- **Alemao (`de-DE` e DACH):** `de-DE-ChristophNeural` (Male, Friendly/Positive), `de-DE-TanjaNeural` (Female, Friendly/Positive), `de-AT-JonasNeural` (Male, Friendly/Positive), `de-AT-IngridNeural` (Female, Friendly/Positive), `de-CH-JanNeural` (Male, Friendly/Positive), `de-CH-LeniNeural` (Female, Friendly/Positive).
- **Ingles (`en-US`):** `en-US-AndrewNeural`, `en-US-AndrewMultilingualNeural`, `en-US-BrianNeural`, `en-US-BrianMultilingualNeural`, `en-US-ChristopherNeural`, `en-US-EricNeural`, `en-US-GuyNeural`, `en-US-RogerNeural`, `en-US-SteffanNeural`, `en-US-AnaNeural`, `en-US-AriaNeural`, `en-US-AvaNeural`, `en-US-AvaMultilingualNeural`, `en-US-EmmaNeural`, `en-US-EmmaMultilingualNeural`, `en-US-JennyNeural`, `en-US-MichelleNeural`.

### 5.2 Simulacao completa dos 7 segmentos (espelhando `gerar_audio.py` + patch `atempo = 1.0`)

Simulacao executada diretamente sobre `fabrica_v2/engine/gerar_audio.py` (`sintetizar_segmento`, `comprimir_pausas`, `remover_silencio_inicial_ffmpeg`, `achar_palavra`) aplicando `pausa_max_interna=0.09`, `pausa_entre_segmentos=0.18`, `silencio_pre=0.22`, `pausa_pos_payoff=0.40`, `cauda_final=0.24` e a formula corrigida de `calcular_fator_atempo` (janela limpa relativa a `alvo_f`):

| Idioma | Papel | Voz (`edge-tts`) | `rate` / `pitch` | Palavras | Duracao Bruta | `atempo` (c/ patch) | Duracao Final | Enquete Visual | Segmentos OK | Ancoras SFX |
|---|---|---|---|---|---|---|---|---|---|---|
| `en-US` | Primaria | `en-US-AndrewNeural` | `+6%` / `+0Hz` | 105 | `30.14s` | `1.0` | **`30.14s`** | `3.21s` | `7/7` | `100%` (21/21) |
| `en-US` | Reserva 1 | `en-US-BrianNeural` | `+6%` / `+0Hz` | 105 | `30.49s` | `1.0` | **`30.49s`** | `3.42s` | `7/7` | `100%` (21/21) |
| `en-US` | Reserva 2 | `en-US-ChristopherNeural` | `+10%` / `+0Hz` | 105 | `32.54s` | `1.0` | **`32.54s`** | `3.53s` | `7/7` | `100%` (21/21) |
| `de-DE` | Primaria | `de-DE-ChristophNeural` | `+10%` / `+0Hz` | 95 | `34.34s` | `1.0` | **`34.34s`** | `3.89s` | `7/7` | `100%` (21/21) |
| `de-DE` | Reserva | `de-DE-TanjaNeural` | `+22%` / `+0Hz` | 95 | `35.77s` | `1.0` | **`35.77s`** | `3.81s` | `7/7` | `100%` (21/21) |

### 5.3 Smoke test via CLI `edge-tts` em `/tmp` (e limpeza confirmada)

Comandos reais executados com sucesso (codigo de saida `0`), auditados com `stat` e `ffprobe` e removidos imediatamente apos a coleta:

```bash
edge-tts --voice en-US-AndrewNeural --rate=+6% --pitch=+0Hz \
  --text "You love poop! Relax, you just turned into a dung beetle." \
  --write-media /tmp/test_en.mp3

edge-tts --voice en-US-BrianNeural --rate=+6% --pitch=+0Hz \
  --text "You love poop! Relax, you just turned into a dung beetle." \
  --write-media /tmp/test_en_res.mp3

edge-tts --voice de-DE-ChristophNeural --rate=+10% --pitch=+0Hz \
  --text "Du liebst Mist! Ganz ruhig, du bist ab sofort ein Mistkäfer." \
  --write-media /tmp/test_de.mp3

edge-tts --voice de-DE-TanjaNeural --rate=+22% --pitch=+0Hz \
  --text "Du liebst Mist! Ganz ruhig, du bist ab sofort ein Mistkäfer." \
  --write-media /tmp/test_de_res.mp3
```

Resultados medidos via `stat` e `ffprobe`:

| Arquivo Temporario | Voz Testada | Tamanho | Duracao (`ffprobe`) | Stream (`codec, Hz, bps`) | Status pos-limpeza |
|---|---|---|---|---|---|
| `/tmp/test_en.mp3` | `en-US-AndrewNeural` (`+6%`) | `23.328 B` | `3.888s` | `mp3, 24000, 48000` | Removido (`rm -f`) |
| `/tmp/test_en_res.mp3` | `en-US-BrianNeural` (`+6%`) | `20.880 B` | `3.480s` | `mp3, 24000, 48000` | Removido (`rm -f`) |
| `/tmp/test_de.mp3` | `de-DE-ChristophNeural` (`+10%`) | `30.384 B` | `5.064s` | `mp3, 24000, 48000` | Removido (`rm -f`) |
| `/tmp/test_de_res.mp3` | `de-DE-TanjaNeural` (`+22%`) | `30.096 B` | `5.016s` | `mp3, 24000, 48000` | Removido (`rm -f`) |

Confirmacao final de limpeza: `ls /tmp/test_*.mp3` retornou `No such file or directory`.
