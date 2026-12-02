# Guia Definitivo de Automacao OAuth YouTube e Operacao Claude Code (Dezembro 2026)

Este guia consolida a auditoria real dos workflows do repositorio `gps-canal-dark`, o procedimento definitivo para eliminar a expiracao de 7 dias do token OAuth do YouTube e o manual enxuto para operar a producao diaria de episodios na `fabrica_v2/` usando Claude Code local sem estourar a janela de contexto.

---

## Secao 1: Auditoria Real dos Workflows e Secrets do Repositorio

Inspecao direta de todos os arquivos presentes em `.github/workflows/` e dos scripts Python de upload do repositorio.

### 1.1 Mapa de workflows, scripts e Secrets do YouTube

| Workflow em `.github/workflows/` | Gatilhos | Script de upload chamado | Secrets do YouTube (nomes exatos) | Formato lido pelo codigo | Escopo OAuth exato | Comportamento em falha de upload |
|---|---|---|---|---|---|---|
| `.github/workflows/fabrica_v2_render.yml` (linhas 220-231) | `workflow_dispatch` (linhas 3-29) | `fabrica_v2/engine/enviar_youtube.py --ep "$EP_DIR" --privacidade "$YOUTUBE_PRIVACY"` (linhas 229-231) | `YOUTUBE_CLIENT_ID` (linha 224), `YOUTUBE_CLIENT_SECRET` (linha 225), `YOUTUBE_REFRESH_TOKEN` (linha 226) | 3 strings puras via `os.environ` (`obter_credenciais_env`, linhas 73-89). Nao le `.env`, nao usa JSON, nao usa Base64. | `https://www.googleapis.com/auth/youtube.upload` (linha 30) | Sem `continue-on-error`: erro de OAuth falha com `SystemExit` (linhas 85 e 262), derruba o job e impede o step posterior do Telegram (linhas 233-244). O Artifact ja foi salvo antes (linhas 210-218). |
| `.github/workflows/fabrica_dark.yml` (linhas 298-308) | `workflow_dispatch`, `repository_dispatch` (`novo_roteiro`, linhas 3-51) | `upload_youtube.py` (linha 308) | `YOUTUBE_CLIENT_ID` (linha 302), `YOUTUBE_CLIENT_SECRET` (linha 303), `YOUTUBE_REFRESH_TOKEN` (linha 304) | 3 strings puras via `os.environ` (linhas 540-542), com fallback para `.env` local (`carregar_env`, linhas 74-95). Nao usa JSON nem Base64. | `https://www.googleapis.com/auth/youtube.upload` (linha 53) | Tem `continue-on-error: true` (linha 300). Se faltar secret, retorna `0` com aviso (linhas 548-564). Se falhar na API/refresh, retorna `1` (linha 612), mas o workflow continua para Instagram, TikTok, Artifact e Telegram. |

### 1.2 Descobertas criticas da auditoria

1. **Nao existem `YOUTUBE_TOKEN_JSON` nem `YOUTUBE_CLIENT_SECRET_JSON` neste repositorio.** Ambos os fluxos (`fabrica_v2` e `fabrica_dark`) usam exatamente os mesmos 3 GitHub Secrets individuais em texto puro para o canal matriz PT-BR:
   - `YOUTUBE_CLIENT_ID`
   - `YOUTUBE_CLIENT_SECRET`
   - `YOUTUBE_REFRESH_TOKEN`
2. **Construcao identica das credenciais nos dois scripts:** tanto `fabrica_v2/engine/enviar_youtube.py` (linhas 181-195) quanto `upload_youtube.py` (linhas 415-430) instanciam `google.oauth2.credentials.Credentials` com `token=None`, `refresh_token`, `token_uri="https://oauth2.googleapis.com/token"`, `client_id`, `client_secret` e `scopes=["https://www.googleapis.com/auth/youtube.upload"]`, chamando `creds.refresh(Request())` imediatamente antes do upload resumable em blocos de 4 MB. Um `refresh_token` emitido com os dois escopos padrao do renovador (`youtube.upload` + `youtube.readonly`) atende integralmente a essa chamada de upload.
3. **Privacidade do video:** em `fabrica_v2_render.yml` (linhas 21-29 e 227), a privacidade nao e um Secret, e sim o input `youtube_privacidade` (`public`, `unlisted` ou `private`; padrao `public`), passado em `YOUTUBE_PRIVACY` e `--privacidade`.
4. **Outros Secrets obrigatorios da `fabrica_v2_render.yml`:**
   - `GEMINI_API_KEY` (linha 145): obrigatorio para `gerar_audio.py --engine gemini --mode batch`.
   - `TELEGRAM_BOT_TOKEN` (linha 236) e `TELEGRAM_CHAT_ID` (linha 237): usados quando `enviar_telegram == true`.
5. **Dependencias no runner:** o workflow ja instala `google-api-python-client`, `google-auth` e `google-auth-oauthlib` no step da linha 131. O script local `operacao_dezembro_2026/renovar_token_yt.py` usa apenas biblioteca padrao do Python (zero pacotes extras no seu PC).

### 1.3 Mapa de Secrets Multi-Canal (`--canal {pt,en,de}`)

Para evitar qualquer upload cruzado entre o canal matriz PT-BR e canais internacionais futuros (conforme arquitetura de isolamento definida em `02_escala_alto_rpm_en_de.md`), o renovador `renovar_token_yt.py` suporta a flag `--canal {pt,en,de}` e nomeia automaticamente o Secret alvo exato:

| Flag `--canal` | Idioma / Canal Alvo | Nome Exato do Secret de Refresh Token | Status no Workflow Atual (`fabrica_v2_render.yml`) |
|---|---|---|---|
| `--canal pt` (padrao) | Brasil (Zeca PT-BR, Operacao Dezembro 2026) | `YOUTUBE_REFRESH_TOKEN` | Ativo hoje na linha 226 (tambem lido por `fabrica_dark.yml` linha 304) |
| `--canal en` | Expansao futura EN-US (pos-outlier BR) | `YOUTUBE_REFRESH_TOKEN_EN` | Reservado para o patch multi-canal do workflow (`02_escala_alto_rpm_en_de.md`) |
| `--canal de` | Expansao futura DE-DE (pos-outlier BR) | `YOUTUBE_REFRESH_TOKEN_DE` | Reservado para o patch multi-canal do workflow (`02_escala_alto_rpm_en_de.md`) |

---

## Secao 2: Passo a Passo Definitivo de Renovacao OAuth (Zero Expiracao em 7 Dias)

### Por que o token expirava toda semana

No Google Cloud, todo aplicativo OAuth criado nasce com o status **Testing** na tela de consentimento (OAuth Consent Screen). Enquanto o app permanece em **Testing**, o Google revoga automaticamente qualquer `refresh_token` exatamente **7 dias** apos a emissao, gerando `RefreshError: ('invalid_grant: Token has been expired or revoked.')` no GitHub Actions.

A correcao definitiva exige **mudar o app para Production**, **revogar o acesso previo do app na Conta Google (Passo 1.6)** e so entao emitir o novo `refresh_token`.

### Passo 1: Mudar o OAuth Consent Screen de `Testing` para `Production`

1. Acesse `https://console.cloud.google.com/` e selecione o projeto usado pelo canal.
2. Abra **APIs & Services > OAuth consent screen** (na interface nova: **Google Auth Platform > Audience**).
3. Em **Publishing status**, clique em **PUBLISH APP** (Publicar aplicativo) e confirme na caixa de dialogo. O status deve mudar para **In production**.
4. **Sobre a verificacao publica do Google:** voce NAO precisa submeter o app para verificacao oficial para usar no seu proprio canal. Ao autorizar localmente uma unica vez, o Google mostrara o aviso "O Google nao verificou este app" ("Google hasn't verified this app"). Clique em **Avancado** (`Advanced`) e depois em **Acessar <nome do app> (nao seguro)**. O `refresh_token` emitido ja nasce sob `Production` e nao expira em 7 dias.
5. Confira o tipo do cliente em **APIs & Services > Credentials > OAuth 2.0 Client IDs**:
   - **Desktop app (recomendado):** aceita automaticamente **`http://127.0.0.1:8085`** (padrao do `renovar_token_yt.py`, que usa IPv4 explicito para eliminar conflitos IPv6 `::1` de `localhost` no Windows/macOS com o `HTTPServer` em `127.0.0.1`), sem cadastro adicional.
   - **Web application:** abra o cliente, cadastre o URI exato (ex.: `http://127.0.0.1:8085` ou `http://localhost:8085/`) em **Authorized redirect URIs**, clique em **Save** e execute o script passando `--client-secret-json` ou `--redirect-uri <uri_cadastrado>`.
6. Confirme em **APIs & Services > Enabled APIs & services** que a **YouTube Data API v3** esta ativada.

#### Passo 1.6 (Obrigatorio): Revogar acesso previo antes de rodar o script

Antes de executar `renovar_token_yt.py` apos migrar o app de **`Testing`** para **`Production`**, execute esta revogacao preventiva (obrigatoria sempre que a conta ja autorizou o app anteriormente):

1. Acesse **`https://myaccount.google.com/permissions`** logado na Conta Google dona do canal alvo (a mesma que gerencia a Brand Account do Zeca).
2. Localize o seu aplicativo OAuth na lista de apps/servicos de terceiros com acesso a conta.
3. Clique no aplicativo e selecione **Remover acesso** (**Remove access** / **Delete all connections**).
4. Somente **depois** dessa revogacao, avance para o Passo 2. Isso garante que o Google descarte qualquer grant legado de `Testing` e emita um **`refresh_token` novo de producao** sem expiracao de 7 dias.

### Passo 2: Gerar o novo Refresh Token localmente (com confirmacao automatica do canal)

Na raiz do repositorio no seu PC (Windows, macOS ou Linux, sem instalar nenhum pacote pip):

- **Opcao A (interativa para canal PT-BR padrao; exibe aviso confirmando cliente `Desktop app` vs `Web application`):**
  ```bash
  python3 operacao_dezembro_2026/renovar_token_yt.py
  ```
- **Opcao B (lendo direto o JSON baixado do Google Cloud, recomendado):**
  ```bash
  python3 operacao_dezembro_2026/renovar_token_yt.py --client-secret-json caminho/client_secret.json
  ```
- **Opcao C (selecionando explicitamente o canal alvo `pt`, `en` ou `de`):**
  ```bash
  python3 operacao_dezembro_2026/renovar_token_yt.py --canal pt --client-secret-json caminho/client_secret.json
  python3 operacao_dezembro_2026/renovar_token_yt.py --canal en --client-secret-json caminho/client_secret.json
  python3 operacao_dezembro_2026/renovar_token_yt.py --canal de --client-secret-json caminho/client_secret.json
  ```
- **Opcao D (modo manual, se a porta 8085 estiver bloqueada, em WSL/SSH ou se o navegador nao abrir):**
  ```bash
  python3 operacao_dezembro_2026/renovar_token_yt.py --manual
  ```
- **Flags opcionais de seguranca e escopo:**
  - `--mostrar-json`: exibe tambem o JSON completo (`Credentials.to_json()`) e o Base64 no terminal. Por padrao, ambos ficam **ocultos** para nao vazar `client_secret` e `refresh_token` 3 vezes no historico do terminal.
  - `--somente-upload`: restringe o OAuth apenas a `youtube.upload` (desativando a leitura de identificacao via `youtube.readonly`; use somente se nao desejar a checagem automatica de canal).
- **No Windows sem comando `python3`:** substitua `python3` por `py` ou `python`.

O script realiza automaticamente:
1. Monta a URL com os escopos `https://www.googleapis.com/auth/youtube.upload` e `https://www.googleapis.com/auth/youtube.readonly` (a menos que `--somente-upload` seja passado), `access_type=offline` e `prompt=consent`.
2. Captura o `code` via callback local IPv4 (`http://127.0.0.1:8085` para Desktop apps, eliminando falhas IPv6 `::1`) ou colagem manual da URL de retorno.
3. Troca o `code` em `https://oauth2.googleapis.com/token` e aborta com instrucao clara caso o Google nao devolva `refresh_token`.
4. Executa teste imediato de renovacao (`grant_type=refresh_token`) e consulta `GET https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true` para imprimir obrigatoriamente:
   ```text
   [CANAL CONFIRMADO] <Nome do Canal> | Channel ID: <UC...>
   ```
   Se a conta selecionada nao possuir canal YouTube vinculado, o script falha ruidosamente para impedir gravar um token inutilizavel.
5. Imprime apenas o bloco enxuto com os 3 Secrets puros ja rotulados para o `--canal` escolhido (`YOUTUBE_REFRESH_TOKEN`, `YOUTUBE_REFRESH_TOKEN_EN` ou `YOUTUBE_REFRESH_TOKEN_DE`), mantendo JSON/Base64 ocultos por padrao (liberados via `--mostrar-json`), e oferece backup opcional em `token_youtube_novo.json` (se salvar, **apague o arquivo apos colar no GitHub e nunca commite no Git**).

### Passo 3: Conferir `[CANAL CONFIRMADO]` e atualizar os Secrets no GitHub

1. **Conferencia obrigatoria antes de copiar:** olhe a linha `[CANAL CONFIRMADO] <Nome do Canal> | Channel ID: <UC...>` exibida pelo script e confirme que o nome e o `Channel ID` pertencem exatamente a **Brand Account / canal alvo** (e nao a sua conta pessoal errada). Se errou a conta, rode o script novamente escolhendo a Brand Account certa.
2. Abra o repositorio `gps-canal-dark` no GitHub.
3. Va em **Settings > Secrets and variables > Actions**.
4. Na aba **Secrets**, secao **Repository secrets**, atualize (icone de lapis) ou crie os 3 segredos abaixo colando as **strings puras** exibidas pelo script (sem aspas, sem espacos nas pontas, sem quebras de linha):
   - `YOUTUBE_CLIENT_ID`
   - `YOUTUBE_CLIENT_SECRET`
   - `YOUTUBE_REFRESH_TOKEN` (para `--canal pt`; ou `YOUTUBE_REFRESH_TOKEN_EN` / `YOUTUBE_REFRESH_TOKEN_DE` para canais internacionais futuros)
5. Se voce reaproveitou exatamente o mesmo OAuth Client ID / Client Secret e apenas publicou o app para `Production` + revogou o acesso previo (Passo 1.6), o obrigatorio e atualizar `YOUTUBE_REFRESH_TOKEN`, mas conferir os outros dois evita erro `invalid_client`.

### Passo 4: Checklist objetivo de teste de disparo do `fabrica_v2_render.yml`

Faca o primeiro teste em modo `unlisted` (nao listado) ou `private` para validar ponta a ponta sem publicar um video de teste em aberto.

**Disparo pela interface Web do GitHub:**
1. Aba **Actions > Fabrica V2 - Render, Telegram e YouTube > Run workflow**.
2. Preencha:
   - `episodio`: `auto` (ou nome exato de uma pasta em `fabrica_v2/episodios/`, ex.: `ep15_lagartixa_olho`)
   - `enviar_telegram`: `true`
   - `enviar_youtube`: `true`
   - `youtube_privacidade`: `unlisted`
3. Clique em **Run workflow**.

**Disparo equivalente via GitHub CLI (`gh`):**
```bash
gh workflow run fabrica_v2_render.yml \
  -f episodio=auto \
  -f enviar_youtube=true \
  -f youtube_privacidade=unlisted \
  -f enviar_telegram=true
```

**Verificacao obrigatoria nos logs do run:**
- [ ] **Step `Resolver episodio alvo`:** imprime `Episodio selecionado: <ep_name> (fabrica_v2/episodios/<ep_name>)`.
- [ ] **Step `Preflight de sintaxe e arquivos do episodio`:** imprime `Preflight OK: <titulo> | segmentos: 7` (Perfil A `v3.1_curto`) ou `segmentos: 9` (Perfil B `v3_padrao`).
- [ ] **Step `Gerar audio em 1 chamada batch`:** conclui com codigo 0 (confirma `GEMINI_API_KEY` valida).
- [ ] **Step `Validar video_final.mp4 e gerar backup mobile video_leve.mp4`:** imprime `video_final.mp4 OK: 1080x1920 30/1` e `video_leve.mp4 OK:` abaixo de 18 MB.
- [ ] **Step `Publicar automaticamente no YouTube Shorts`:**
  - Imprime `Iniciando upload YouTube Shorts: video_final.mp4 (...) | privacidade=unlisted | titulo='...'`.
  - Imprime `Upload YouTube em andamento: ...%`.
  - Encerra com `OK YouTube Shorts publicado:` seguido da URL publica do Short recem-enviado.
  - Zero ocorrencia de `RefreshError`, `invalid_grant`, `invalid_client` ou `ERRO no upload para o YouTube Shorts`.
- [ ] **Step `Enviar video pronto para o Telegram`:** executa normalmente (prova que o step do YouTube terminou com codigo 0).
- [ ] **Conferencia no YouTube Studio:** abrir a URL impressa no log, confirmar que o Short entrou no canal certo (Brand Account do Zeca), formato 9:16 (1080x1920), audio sincronizado e tag `#Shorts`. Se o episodio for de producao real, alterar para `Publico` no Studio ou rodar os proximos episodios ja com `youtube_privacidade: public`.

**Manutencao preventiva:** em modo `Production` (apos revogacao previa do Passo 1.6), o `refresh_token` nao expira em 7 dias. Ele so pode ser revogado pelo Google se ficar 6 meses sem nenhuma chamada, se a conta revogar o app manualmente ou se mais de 100 refresh tokens forem gerados para o mesmo cliente/usuario. Publicando 1 episodio por dia em dezembro de 2026, o token permanece ativo indefinidamente.

---

## Secao 3: Operacao Cirurgica do `gps-canal-dark` no Claude Code Local

### Contexto sobre `AGENTS.md` e `CLAUDE.md` neste repositorio

O arquivo `AGENTS.md` presente na raiz atual contem um kit geral de UX/UI design system (que inclusive indica aos usuarios de Claude Code que leiam `CLAUDE.md` e impoe a regra de zero emoji e zero travessao/meia-risca). As regras tecnicas e editoriais especificas dos Shorts do canal estao em `fabrica_v2/REGRAS_EPISODIO.md`.

Para operar o Claude Code localmente com rapidez e consumo minimo de tokens, mantenha um `CLAUDE.md` enxuto (abaixo de 90 linhas) que fixe apenas os limites de isolamento, a fonte de verdade (`fabrica_v2/REGRAS_EPISODIO.md`) e os portoes de validacao.

### 3.1 Modelo enxuto de `CLAUDE.md` (pronto para copiar e colar)

Salve este bloco como `CLAUDE.md` na raiz do seu clone local (ou em `fabrica_v2/CLAUDE.md` se quiser escopo restrito a `fabrica_v2/`):

```markdown
# CLAUDE.md - Operacao Diaria fabrica_v2 (gps-canal-dark)

## Missao e escopo
Produzir 1 episodio inedito por dia na `fabrica_v2/` (7/semana = 29 Shorts em dez/2026: Lote 1 `ep15..ep30` + Lote 2 `ep31..ep43`).
Fonte de verdade tecnica e editorial: `fabrica_v2/REGRAS_EPISODIO.md` (ler antes de criar cada episodio).

## Isolamento obrigatorio
- Na rotina diaria de episodio, criar/editar APENAS `fabrica_v2/episodios/epNN_slug/roteiro.json` e `scenes.js`.
- NUNCA editar `fabrica_v2/engine/*`, workflows ou episodios antigos durante a criacao de episodio (so tocar na engine em tarefa explicita de manutencao).
- NUNCA commitar `.mp4`, `.wav`, `.mp3`, `build/`, `tts_cache/`, `sandbox_opus/`, `.env` ou `token_youtube_novo.json`.
- Sempre usar `git add` explicito por arquivo; nunca rodar `git add .` ou `git add -A`.

## Regras inegociaveis do episodio (2 perfis oficiais unificados)
- Protagonista: Zeca (moletom vermelho), 1080x1920 @ 30fps, -14 LUFS.
- **Perfil A (`v3.1_curto`, 80% = seg a sab):** 7 segmentos, 95 a 105 palavras faladas (tolerancia preflight 92-108), duracao 34s a 38s (`duracao_alvo: 36.0`, `duracao_max: 39.0`), DNA validado no `ep14_rola_bosta`.
- **Perfil B (`v3_padrao`, 20% = domingo 19h BRT):** 9 segmentos, 120 a 132 palavras faladas, duracao 42s a 48s (`duracao_alvo: 44.0`, `duracao_max: 48.0`), ponto doce PT-BR 47s-48s. (Formato longo 80s-92s adiado para jan/2027.)
- Frame 0.0s no Caos + quebra obrigatoria no meio (`zona_climax_seg` no Perfil A; `quebra_15s` no Perfil B).
- HUD TV-First: usar `HUD.drawTopBarTV`, proibido regua lateral `22px` (`x=1012`). Alertas e tarjas sempre em `y >= 332` (`HUD.SAFE_TV.belowTopBarY`); enquete visual muda (nunca narrar `"1: ... ou 2: ..."`) em `x=54..900`, `y <= 880`, por 2.8s a 3.2s.
- Coerencia visual 100%: todo objeto citado na fala aparece desenhado e fisicamente ancorado; zero redundancia tripla empilhada.
- Anti-repeticao de gancho: proibido abrir com `"Voce! E, voce mesmo!"` ou repetir `"Calma, e que..."` em episodios consecutivos. Extrair o segmento 0 dos episodios anteriores em 1 comando curto e rotacionar entre os 5 modelos.
- Recursos v3/v3.1: `window.FX`, expressoes (`bug_eyes`, `jaw_drop`, `dizzy`), lip-sync, `zona_suspense_seg`, `zona_climax_seg` / `zona_payoff_seg`, `silencio_pre: 0.22` e `cauda_final: 0.24`.

## Higiene rigida
- Zero emoji em codigo, JSON, texto, comentarios e mensagens de commit.
- Zero travessao longo (U+2014) e zero meia-risca (U+2013): usar dois-pontos, virgula ou parenteses.
- Zero marcadores pendentes ou texto provisorio.
- Animacao 100% deterministica por tempo de quadro `t`: proibido usar chamadas aleatorias de `Math` ou relogio dinamico de `Date` em `scenes.js`.

## Portoes obrigatorios antes do commit
1. `node --check fabrica_v2/episodios/<ep>/scenes.js`
2. Validacao dual de `roteiro.json`: aceitar Perfil A (`7 segs, 92-108 palavras, alvo 34-39s`) OU Perfil B (`9 segs, 120-132 palavras, alvo 40-48s`) + bloco `youtube` completo.
3. Se gerar audio local: `python3 fabrica_v2/engine/gerar_audio.py --ep fabrica_v2/episodios/<ep> --engine gemini --mode batch`
4. Auditoria de ritmo e layout: `python3 fabrica_v2/engine/render.py --ep fabrica_v2/episodios/<ep> --auditoria --estrito` (maior gap visual <= 2.0s, zero sobreposicao de HUD).
5. Checar higiene (0 emojis, 0 U+2014/U+2013, 0 arquivos binarios no `git status`).

## Disciplina de contexto
- 1 sessao = 1 episodio. Rodar `/clear` ao encerrar o episodio.
- Nao abrir todos os episodios antigos inteiros: extrair apenas `ep: hook` com one-liner Python ou ler 1 episodio recente de referencia por trechos.
- Filtrar saidas longas de render/ffmpeg (`tail -n 40`) antes de analisar.
```

### 3.2 Rotina diaria em 5 etapas (comandos e prompts prontos)

#### Etapa 1: Criar o episodio do dia (Roteiro + Cenas)

Antes de enviar o prompt, comece em uma sessao limpa (`/clear`). Em seguida cole este prompt no Claude Code (substituindo o numero, o perfil do dia e o tema):

```text
Crie o episodio fabrica_v2/episodios/epNN_tema_slug no perfil <Perfil A v3.1_curto (seg-sab) OU Perfil B v3_padrao (dom 19h)> sobre o tema: "<DESCREVA O TEMA AQUI>".

Execute nesta ordem exata, sem estourar contexto:
1. Leia fabrica_v2/REGRAS_EPISODIO.md.
2. Rode um one-liner Python que liste apenas (pasta, titulo, fala do segmento 0) de fabrica_v2/episodios/*/roteiro.json para garantir gancho inedito (sem repetir "Calma, e que..." nem "Voce! E, voce mesmo!"; nao abra todos os JSONs inteiros).
3. Se precisar conferir assinatura de helpers da engine, consulte apenas as definicoes/exportacoes de fabrica_v2/engine/ sem ler arquivos gigantes linha por linha.
4. Escreva fabrica_v2/episodios/epNN_tema_slug/roteiro.json respeitando o perfil escolhido:
   - Perfil A (v3.1_curto, seg-sab): 7 segmentos, 95 a 105 palavras faladas (tolerancia 92-108), duracao_alvo 36.0, duracao_max 39.0;
   - Perfil B (v3_padrao, dom 19h BRT): 9 segmentos, 120 a 132 palavras faladas, duracao_alvo 44.0, duracao_max 48.0;
   ambos com enquete visual muda (nunca narrar "1: ... ou 2: ...") e bloco "youtube" completo (titulo, descricao, tags, categoria_id "24"), e escreva scenes.js (100% deterministico, HUD TV-First com y >= 332, sem redundancia tripla, maior gap visual <= 2.0s).
5. Nao altere nenhum arquivo fora de fabrica_v2/episodios/epNN_tema_slug/.
6. Ao final, rode apenas o preflight dual de sintaxe e contagem de palavras e reporte os numeros medidos.
```

#### Etapa 2: Validar roteiro, audio e frames (gate local)

Rode no terminal (ou peca ao Claude Code para executar e retornar apenas o resumo). O preflight abaixo aplica **validacao dual**, aceitando tanto o **Perfil A (`v3.1_curto`)** quanto o **Perfil B (`v3_padrao`)** sem gerar `AssertionError` nos episodios de 7 segmentos (`ep14`, `ep15` e grade de segunda a sabado):

```bash
EP="fabrica_v2/episodios/epNN_tema_slug"

# 1. Sintaxe JS
node --check "$EP/scenes.js"

# 2. Integridade do roteiro (validacao dual: Perfil A v3.1_curto OU Perfil B v3_padrao + bloco youtube)
python3 - "$EP/roteiro.json" <<'PY'
import json, sys
from pathlib import Path

d = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
segs = d.get("segmentos") or []
palavras = sum(len(str(s.get("fala", "")).split()) for s in segs)
alvo = d.get("duracao_alvo")
alvo_f = float(alvo) if alvo is not None else None

perfil_a = (
    len(segs) == 7
    and 92 <= palavras <= 108
    and (alvo_f is None or 34.0 <= alvo_f <= 39.0)
)
perfil_b = (
    len(segs) == 9
    and 120 <= palavras <= 132
    and (alvo_f is None or 40.0 <= alvo_f <= 48.0)
)

if perfil_a:
    perfil = "Perfil A (v3.1_curto: 7 segs, 92-108w, 34-38s)"
elif perfil_b:
    perfil = "Perfil B (v3_padrao: 9 segs, 120-132w, 42-48s)"
else:
    raise AssertionError(
        f"Roteiro fora dos 2 perfis oficiais: segmentos={len(segs)}, palavras={palavras}, duracao_alvo={alvo_f}. "
        "Esperado Perfil A v3.1_curto (7 segs, 92-108w, alvo 34-39s) ou Perfil B v3_padrao (9 segs, 120-132w, alvo 40-48s)."
    )

assert isinstance(d.get("youtube"), dict) and d["youtube"].get("titulo"), "Bloco youtube ausente ou sem titulo"
print(f"ROTEIRO OK | {perfil} | titulo={d.get('titulo')!r} | segmentos={len(segs)} | palavras={palavras} | alvo={alvo_f}")
PY

# 3. Audio em chamada batch unica (requer GEMINI_API_KEY no ambiente local)
python3 fabrica_v2/engine/gerar_audio.py --ep "$EP" --engine gemini --mode batch

# 4. Renderizacao + auditoria estrita de ritmo e colisao de HUD
python3 fabrica_v2/engine/render.py --ep "$EP" --auditoria --estrito 2>&1 | tail -n 60
```

**Ponto tecnico de calibragem da engine (`fabrica_v2/engine/gerar_audio.py`, funcao `calcular_fator_atempo`):**
- **Diagnostico atual (linhas 1231-1246):** a implementacao atual de `calcular_fator_atempo` aplica um corte fixo em `40.0s`, forcando desaceleracao (`atempo = 0.95`) para tentar esticar qualquer audio abaixo de `40.0s` em direcao a `41.5s`, mesmo quando o `roteiro.json` declara explicitamente `duracao_alvo: 36.0` (Perfil A `v3.1_curto`).
- **Prescricao para a proxima tarefa explicita de manutencao da engine:** substituir os limites fixos `40.0` / `41.5` por limites **relativos a `alvo_f` (`float(duracao_alvo)` do `roteiro.json`)**:
  1. Desacelerar apenas quando `dur_atual < (alvo_f - 2.0)` (puxando suavemente para `alvo_f - 0.5`, com piso minimo `0.95`).
  2. Acelerar apenas quando `dur_atual > max(alvo_f + 2.0, float(teto or (alvo_f + 2.0)))`.
  3. Efeito pratico: episodios do **Perfil A (`duracao_alvo: 36.0`)** que fecharem naturalmente entre `34.0s` e `38.0s` saem com **`atempo = 1.0`** limpo (sem arrastar a voz), enquanto episodios do **Perfil B (`duracao_alvo: 44.0`, `duracao_max: 48.0`)** continuam protegidos dentro de `42.0s` a `48.0s`. Por disciplina de isolamento, aplicar esse patch em commit dedicado de manutencao de engine, nunca misturado a um commit diario de episodio.

Se a auditoria apontar erro de gap visual (`> 2.0s`) ou colisao com o HUD superior (`y < 332`), cole este prompt curto de correcao cirurgica no Claude Code:

```text
A auditoria estrita acusou os itens abaixo em fabrica_v2/episodios/epNN_tema_slug/scenes.js:
<COLE APENAS AS LINHAS DE ERRO DA AUDITORIA>

Corrija cirurgicamente apenas os trechos afetados em scenes.js, mantendo 100% de determinismo e respeitando y >= 332 (HUD.SAFE_TV.belowTopBarY). Depois reexecute node --check e render.py --auditoria --estrito e reporte o resultado.
```

#### Etapa 3: Checar higiene (zero emojis, zero travessoes longos, zero binarios)

Execute o verificador abaixo antes de preparar o commit:

```bash
EP="fabrica_v2/episodios/epNN_tema_slug"

python3 - "$EP/roteiro.json" "$EP/scenes.js" <<'PY'
import re, sys
from pathlib import Path

re_emoji = re.compile(
    "[\U0001F300-\U0001F9FF\U0001FA00-\U0001FAFF\U00002600-\U000027BF\U0000FE0F\U0000200D]"
)
re_dash = re.compile("[\u2013\u2014]")
re_nondet = re.compile(r"\b(?:Math\s*\.\s*random|Date\s*\.\s*now)\s*\(")

erros = 0
for p_str in sys.argv[1:]:
    txt = Path(p_str).read_text(encoding="utf-8")
    n_em = len(re_emoji.findall(txt))
    n_ds = len(re_dash.findall(txt))
    n_nd = len(re_nondet.findall(txt)) if p_str.endswith(".js") else 0
    print(f"{p_str}: emojis={n_em} | travessoes={n_ds} | nao_determinismo={n_nd}")
    if n_em or n_ds or n_nd:
        erros += 1
sys.exit(1 if erros else 0)
PY

git status --short
```

Confirme no `git status --short` que nenhum arquivo `.mp4`, `.wav`, `.mp3`, `build/`, `tts_cache/`, `.env` ou `token_youtube_novo.json` aparece rastreado ou pronto para commit.

#### Etapa 4: Commit e Push cirurgico

Nunca use `git add .`. Adicione explicitamente apenas os dois arquivos-fonte do episodio:

```bash
EP="fabrica_v2/episodios/epNN_tema_slug"
git add "$EP/roteiro.json" "$EP/scenes.js"
git diff --cached --stat
git commit -m "feat(epNN): adiciona episodio epNN_tema_slug (Fabrica Zeca v3)"
git push origin main
```

#### Etapa 5: Disparar o GitHub Actions e monitorar

```bash
gh workflow run fabrica_v2_render.yml \
  -f episodio=epNN_tema_slug \
  -f enviar_youtube=true \
  -f youtube_privacidade=public \
  -f enviar_telegram=true

# Acompanhar a execucao mais recente pelo terminal
gh run list --workflow=fabrica_v2_render.yml --limit 3
gh run watch
```

Se um run falhar, inspecione somente o trecho com erro sem puxar megabytes de log:

```bash
gh run view <RUN_ID> --log-failed | tail -n 80
```

### 3.3 Protocolo anti-estouro de janela de contexto no Claude Code

Trabalhar com arquivos de animacao Canvas (`scenes.js`), JSONs de roteiro e logs de renderizacao enche o contexto rapidamente se nao houver disciplina. Siga estas 6 regras operacionais:

1. **`/clear` obrigatorio entre episodios:** termine o episodio do dia, faca o push e rode `/clear` imediatamente. Nunca produza dois episodios seguidos na mesma conversa: o `scenes.js` do episodio anterior contamina estilo, ganchos e consome milhares de tokens inuteis.
2. **`/compact` focado apenas dentro do mesmo episodio:** se uma depuracao de layout alongar a sessao acima de ~60% de contexto, rode:
   ```text
   /compact preservar apenas o caminho do episodio atual, as regras violadas na ultima auditoria e a lista de funcoes ja corrigidas
   ```
3. **Subagentes de leitura para exploracao ampla:** quando precisar consultar varios arquivos da engine (`hud.js`, `fx.js`, `character.js`, `player.html`) ou comparar multiplos episodios antigos, peca ao Claude Code para delegar a pesquisa a um subagente somente leitura e devolver apenas um resumo estruturado (assinaturas de funcoes e constantes, maximo 20 linhas). O custo de leitura fica isolado no subagente e nao infla a conversa principal.
4. **Leitura cirurgica por trecho e busca com `rg`:** em vez de abrir um `scenes.js` de 900 linhas ou toda a pasta `fabrica_v2/episodios/`, leia somente as linhas necessarias (ex.: intervalo da cena com erro) ou rode buscas direcionadas (`rg -n "drawTopBarTV|SAFE_TV" fabrica_v2/engine/`).
5. **Corte de logs verbosos no shell:** ao rodar `render.py`, `gerar_audio.py` ou `ffmpeg`, sempre passe o stdout por `tail -n 50` ou `grep -E "ERRO|AVISO|OK|gap|audit|duracao|LUFS"` para impedir que centenas de linhas de progresso de frames entrem na janela de contexto.
6. **Manter `CLAUDE.md` abaixo de 100 linhas:** `CLAUDE.md` e carregado em todo turno. Deixe nele apenas contratos curtos e comandos; detalhes longos permanecem em `fabrica_v2/REGRAS_EPISODIO.md` e neste guia, lidos sob demanda.
