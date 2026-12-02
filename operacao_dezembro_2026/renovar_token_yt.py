#!/usr/bin/env python3
"""Renovador definitivo de OAuth 2.0 (Refresh Token) do YouTube para gps-canal-dark.

Executa localmente em Windows, macOS ou Linux usando exclusivamente a biblioteca
padrao do Python (zero dependencias externas).

Secrets reais lidos pelos workflows deste repositorio:
  - .github/workflows/fabrica_v2_render.yml -> fabrica_v2/engine/enviar_youtube.py
  - .github/workflows/fabrica_dark.yml      -> upload_youtube.py

GitHub Secrets em formato de string pura (nao JSON, nao Base64):
  1. YOUTUBE_CLIENT_ID
  2. YOUTUBE_CLIENT_SECRET
  3. YOUTUBE_REFRESH_TOKEN      (--canal pt, padrao)
     YOUTUBE_REFRESH_TOKEN_EN   (--canal en)
     YOUTUBE_REFRESH_TOKEN_DE   (--canal de)

Escopos OAuth padrao:
  - https://www.googleapis.com/auth/youtube.upload   (upload no YouTube)
  - https://www.googleapis.com/auth/youtube.readonly (confirmar canal/Brand Account)
  (Use --somente-upload se desejar restringir ao escopo minimo de upload.)

Uso rapido:
  python3 operacao_dezembro_2026/renovar_token_yt.py
  python3 operacao_dezembro_2026/renovar_token_yt.py --canal en
  python3 operacao_dezembro_2026/renovar_token_yt.py --client-secret-json client_secret.json
  python3 operacao_dezembro_2026/renovar_token_yt.py --manual --mostrar-json
"""
from __future__ import annotations

import argparse
import base64
import getpass
import html
import json
import os
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"
CHANNELS_ME_ENDPOINT = "https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true"
DEFAULT_SCOPE = "https://www.googleapis.com/auth/youtube.upload"
READONLY_SCOPE = "https://www.googleapis.com/auth/youtube.readonly"
CANAL_SECRET_MAP: dict[str, str] = {
    "pt": "YOUTUBE_REFRESH_TOKEN",
    "en": "YOUTUBE_REFRESH_TOKEN_EN",
    "de": "YOUTUBE_REFRESH_TOKEN_DE",
}
DEFAULT_PORT = 8085
DEFAULT_TIMEOUT_SECONDS = 300
DEFAULT_OUTPUT_FILE = "token_youtube_novo.json"


class _ReusableHTTPServer(HTTPServer):
    allow_reuse_address = True


def _imprimir_linha(char: str = "=", largura: int = 78) -> None:
    print(char * largura)


def obter_nome_secret_refresh(canal: str) -> str:
    """Retorna o nome exato do GitHub Secret de refresh_token para o canal alvo."""
    chave = canal.strip().lower()
    if chave not in CANAL_SECRET_MAP:
        raise ValueError(f"Canal invalido: {canal!r}. Valores suportados: pt, en, de.")
    return CANAL_SECRET_MAP[chave]


def construir_escopos(somente_upload: bool, escopos_extras: list[str]) -> list[str]:
    """Monta a lista ordenada de escopos OAuth sem duplicatas."""
    scopes: list[str] = [DEFAULT_SCOPE]
    if not somente_upload:
        scopes.append(READONLY_SCOPE)
    for extra in escopos_extras:
        limpo = extra.strip()
        if limpo and limpo not in scopes:
            scopes.append(limpo)
    return scopes


def imprimir_banner_production() -> None:
    """Exibe alerta obrigatorio sobre mudar o OAuth Consent Screen para Production."""
    print()
    _imprimir_linha("!")
    print("ALERTA CRITICO: EVITE EXPIRACAO DO REFRESH TOKEN EM 7 DIAS")
    _imprimir_linha("!")
    print(
        "Se o seu projeto no Google Cloud estiver com o OAuth Consent Screen em modo\n"
        "'Testing', o Google revoga automaticamente qualquer refresh_token apos 7 dias\n"
        "(erro: invalid_grant: Token has been expired or revoked).\n"
    )
    print("ANTES DE GERAR O TOKEN, FACA ESTES PASSOS NO GOOGLE CLOUD:")
    print("  1. Acesse: https://console.cloud.google.com/")
    print("  2. Selecione o projeto OAuth do canal.")
    print("  3. Abra: APIs & Services > OAuth consent screen")
    print("     (ou na interface nova: Google Auth Platform > Audience).")
    print("  4. Em 'Publishing status', clique no botao 'PUBLISH APP' (Publicar app)")
    print("     e confirme para mudar o status de 'Testing' para 'In production'.")
    print("  5. Voce NAO precisa enviar o app para verificacao publica do Google para")
    print("     uso proprio. Na hora de autorizar neste script, clique em:")
    print("     'Avancado' (Advanced) -> 'Acessar <nome do app> (nao seguro)'.")
    print("  6. PASSO 1.6 OBRIGATORIO (se ja autorizou o app antes em 'Testing'):")
    print("     Revogue o acesso previo em https://myaccount.google.com/permissions")
    print("     ANTES de rodar este script, garantindo um refresh_token novo de producao.")
    _imprimir_linha("!")
    print()


def carregar_client_secret_json(caminho: Path) -> tuple[str, str, str, list[str]]:
    """Le client_id, client_secret, tipo e redirect_uris do JSON do Google Cloud."""
    if not caminho.is_file():
        raise SystemExit(f"[ERRO] Arquivo JSON nao encontrado: {caminho}")
    try:
        dados = json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise SystemExit(f"[ERRO] Falha ao ler JSON '{caminho}': {exc}") from None

    if not isinstance(dados, dict):
        raise SystemExit("[ERRO] Formato invalido no client_secret.json (esperado objeto JSON).")

    tipo_cliente = "desconhecido"
    bloco = dados
    if isinstance(dados.get("installed"), dict):
        tipo_cliente = "installed"
        bloco = dados["installed"]
    elif isinstance(dados.get("web"), dict):
        tipo_cliente = "web"
        bloco = dados["web"]

    client_id = str(bloco.get("client_id") or "").strip()
    client_secret = str(bloco.get("client_secret") or "").strip()
    raw_uris = bloco.get("redirect_uris")
    redirect_uris = [str(u).strip() for u in raw_uris if str(u).strip()] if isinstance(raw_uris, list) else []

    if not client_id or not client_secret:
        raise SystemExit(
            "[ERRO] O arquivo JSON nao contem 'client_id' e 'client_secret' validos.\n"
            "Baixe o JSON oficial em Google Cloud Console > APIs & Services > Credentials."
        )
    return client_id, client_secret, tipo_cliente, redirect_uris


def obter_credenciais_cliente(args: argparse.Namespace) -> tuple[str, str, str, list[str]]:
    """Resolve CLIENT_ID e CLIENT_SECRET via JSON, flags CLI, env ou prompt."""
    tipo_cliente = "manual"
    redirect_uris: list[str] = []
    client_id = (args.client_id or "").strip()
    client_secret = (args.client_secret or "").strip()
    modo_interativo = False

    if args.client_secret_json:
        j_id, j_sec, tipo_cliente, redirect_uris = carregar_client_secret_json(
            Path(args.client_secret_json).expanduser()
        )
        if not client_id:
            client_id = j_id
        if not client_secret:
            client_secret = j_sec
        print(f"[INFO] Credenciais carregadas de {args.client_secret_json} (tipo={tipo_cliente}).")

    if not client_id:
        modo_interativo = True
        env_id = os.environ.get("YOUTUBE_CLIENT_ID", "").strip()
        prompt_id = (
            "Cole o YOUTUBE_CLIENT_ID (Enter para usar variavel de ambiente atual): "
            if env_id
            else "Cole o YOUTUBE_CLIENT_ID (ex.: 123456-xxx.apps.googleusercontent.com): "
        )
        informado = input(prompt_id).strip()
        client_id = informado or env_id

    if not client_secret:
        modo_interativo = True
        env_sec = os.environ.get("YOUTUBE_CLIENT_SECRET", "").strip()
        if args.ocultar_secret:
            prompt_sec = (
                "Cole o YOUTUBE_CLIENT_SECRET (entrada oculta; Enter para manter env): "
                if env_sec
                else "Cole o YOUTUBE_CLIENT_SECRET (entrada oculta): "
            )
            informado = getpass.getpass(prompt_sec).strip()
        else:
            prompt_sec = (
                "Cole o YOUTUBE_CLIENT_SECRET (Enter para usar variavel de ambiente atual): "
                if env_sec
                else "Cole o YOUTUBE_CLIENT_SECRET (ex.: GOCSPX-...): "
            )
            informado = input(prompt_sec).strip()
        client_secret = informado or env_sec

    client_id = client_id.strip().strip('"').strip("'")
    client_secret = client_secret.strip().strip('"').strip("'")

    if not client_id or not client_secret:
        raise SystemExit("[ERRO] CLIENT_ID e CLIENT_SECRET sao obrigatorios.")
    if any(ch.isspace() for ch in client_id) or any(ch.isspace() for ch in client_secret):
        raise SystemExit("[ERRO] CLIENT_ID ou CLIENT_SECRET contem espacos ou quebras de linha.")
    if not client_id.endswith(".apps.googleusercontent.com"):
        print(
            "[AVISO] O CLIENT_ID informado nao termina com '.apps.googleusercontent.com'. "
            "Confira se colou o valor correto do Google Cloud."
        )
    if tipo_cliente == "manual":
        origem = "modo interativo" if modo_interativo else "sem --client-secret-json"
        print(
            f"[AVISO] Credenciais informadas via {origem}: confirme em Google Cloud Console\n"
            "        (APIs & Services > Credentials) se o cliente OAuth e 'Desktop app'\n"
            "        (compativel com http://127.0.0.1:<porta>). Se for 'Web application',\n"
            "        passe --redirect-uri <uri_cadastrado> ou --client-secret-json."
        )

    return client_id, client_secret, tipo_cliente, redirect_uris


def resolver_redirect_uri(
    port: int,
    redirect_uri_arg: str,
    tipo_cliente: str,
    redirect_uris_json: list[str],
) -> tuple[str, int]:
    """Determina o redirect_uri e a porta local de callback.

    Para clientes Desktop ('installed') ou modo manual, usa http://127.0.0.1:<porta>
    para eliminar conflitos IPv6 (::1) do localhost com HTTPServer em 127.0.0.1.
    """
    if redirect_uri_arg.strip():
        uri = redirect_uri_arg.strip()
        parsed = urllib.parse.urlparse(uri)
        porta_uri = parsed.port or port
        return uri, porta_uri

    uri_loopback = f"http://127.0.0.1:{port}"
    if tipo_cliente == "web":
        preferidos = (
            uri_loopback,
            f"{uri_loopback}/",
            f"http://localhost:{port}/",
            f"http://localhost:{port}",
        )
        for cand in preferidos:
            if cand in redirect_uris_json:
                print(f"[INFO] Cliente tipo 'web': usando redirect_uri cadastrado no JSON: {cand}")
                return cand, port

        for candidato in redirect_uris_json:
            parsed = urllib.parse.urlparse(candidato)
            if parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost") and parsed.port:
                print(
                    f"[INFO] Cliente tipo 'web': usando redirect_uri cadastrado no JSON: {candidato}"
                )
                return candidato, parsed.port

        for candidato in redirect_uris_json:
            parsed = urllib.parse.urlparse(candidato)
            if parsed.scheme == "http" and parsed.hostname in ("127.0.0.1", "localhost") and parsed.port is None:
                print(
                    f"[INFO] Cliente tipo 'web': usando redirect_uri sem porta explicita do JSON: {candidato}"
                )
                print(
                    "[AVISO] Sem porta explicita (porta 80), o callback local pode exigir --manual "
                    "se a porta 80 nao puder ser aberta sem privilegios."
                )
                return candidato, 80

        uri_web_padrao = f"http://localhost:{port}/"
        if redirect_uris_json:
            print(
                f"[AVISO] Cliente tipo 'web' sem '{uri_loopback}' nem '{uri_web_padrao}' em redirect_uris do JSON.\n"
                f"        URIs encontrados no JSON: {', '.join(redirect_uris_json)}\n"
                f"        Cadastre '{uri_loopback}' ou '{uri_web_padrao}' em 'Authorized redirect URIs'\n"
                f"        no Google Cloud ou rode com --redirect-uri <uri_cadastrado>."
            )
        return uri_web_padrao, port

    return uri_loopback, port


def montar_url_autorizacao(client_id: str, redirect_uri: str, scopes: list[str], state: str) -> str:
    """Monta a URL oficial OAuth 2.0 com access_type=offline e prompt=consent."""
    params = {
        "client_id": client_id,
        "redirect_uri": redirect_uri,
        "response_type": "code",
        "scope": " ".join(scopes),
        "access_type": "offline",
        "prompt": "consent",
        "include_granted_scopes": "true",
        "state": state,
    }
    return f"{AUTH_ENDPOINT}?{urllib.parse.urlencode(params)}"


def extrair_codigo_da_entrada(entrada: str, state_esperado: str) -> str:
    """Extrai o parametro 'code' de uma URL de redirecionamento ou aceita o codigo puro."""
    texto = entrada.strip().strip('"').strip("'")
    if not texto:
        raise ValueError("Entrada vazia.")

    if "://" in texto or "?" in texto or "code=" in texto or "error=" in texto:
        if "://" in texto:
            query_str = urllib.parse.urlparse(texto).query
        elif "?" in texto:
            query_str = texto.split("?", 1)[1]
        else:
            query_str = texto
        params = urllib.parse.parse_qs(query_str)
        if "error" in params:
            err = params["error"][0]
            desc = params.get("error_description", [""])[0]
            raise ValueError(f"Autorizacao recusada pelo Google: {err} ({desc})".strip())
        state_recebido = params.get("state", [""])[0]
        if state_recebido and state_recebido != state_esperado:
            raise ValueError(
                "Parametro 'state' nao corresponde a esta sessao. "
                "Abra novamente a URL gerada nesta execucao."
            )
        codes = params.get("code")
        if not codes or not codes[0].strip():
            raise ValueError("Parametro 'code' nao encontrado na URL colada.")
        return codes[0].strip()

    if any(ch.isspace() for ch in texto):
        raise ValueError("Codigo invalido: contem espacos.")
    return texto


def capturar_codigo_callback_local(
    auth_url: str,
    port: int,
    state_esperado: str,
    timeout_seg: int,
    abrir_navegador: bool,
    redirect_uri: str = "",
) -> str | None:
    """Sobe HTTPServer local para capturar automaticamente o callback do Google.

    Retorna o codigo de autorizacao, ou None se nao conseguir iniciar o servidor
    local (acionando fallback automatico para modo manual).
    """
    estado: dict[str, str | bool | None] = {
        "concluido": False,
        "code": None,
        "error": None,
    }

    class CallbackHandler(BaseHTTPRequestHandler):
        def log_message(self, format: str, *args: object) -> None:  # noqa: A002
            return

        def _responder_html(self, status_code: int, titulo: str, corpo: str) -> None:
            pagina = (
                "<!doctype html><html lang='pt-BR'><head><meta charset='utf-8'>"
                f"<title>{html.escape(titulo)}</title>"
                "<style>body{font-family:system-ui,-apple-system,sans-serif;background:#111;"
                "color:#f5f5f5;max-width:640px;margin:64px auto;padding:24px;line-height:1.5;}"
                "h1{font-size:22px;margin-bottom:12px;}p{color:#d4d4d4;}</style></head><body>"
                f"<h1>{html.escape(titulo)}</h1><p>{html.escape(corpo)}</p></body></html>"
            ).encode("utf-8")
            self.send_response(status_code)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(pagina)))
            self.end_headers()
            self.wfile.write(pagina)

        def do_GET(self) -> None:  # noqa: N802
            parsed = urllib.parse.urlparse(self.path)
            if parsed.path == "/favicon.ico":
                self.send_response(204)
                self.end_headers()
                return

            params = urllib.parse.parse_qs(parsed.query)
            if "error" in params:
                err = params["error"][0]
                desc = params.get("error_description", [""])[0]
                estado["error"] = f"{err} ({desc})" if desc else err
                estado["concluido"] = True
                self._responder_html(
                    400,
                    "Autorizacao cancelada ou recusada",
                    f"O Google retornou erro: {estado['error']}. Volte ao terminal para ver os detalhes.",
                )
                return

            code = (params.get("code") or [""])[0].strip()
            state_rec = (params.get("state") or [""])[0].strip()
            if not code:
                self._responder_html(
                    400,
                    "Aguardando codigo OAuth",
                    "Esta rota aguarda o redirecionamento oficial do Google com o parametro code.",
                )
                return

            if state_rec != state_esperado:
                estado["error"] = "Parametro state divergente no callback local."
                estado["concluido"] = True
                self._responder_html(
                    400,
                    "Falha de validacao (state)",
                    "O parametro state nao confere com a sessao atual. Execute o script novamente.",
                )
                return

            estado["code"] = code
            estado["concluido"] = True
            self._responder_html(
                200,
                "Autorizacao concluida",
                "Codigo recebido com sucesso. Voce pode fechar esta aba e voltar ao terminal.",
            )

    try:
        server = _ReusableHTTPServer(("127.0.0.1", port), CallbackHandler)
    except OSError as exc:
        print(f"[AVISO] Nao foi possivel escutar na porta local {port} ({exc}).")
        print("[INFO] Alternando automaticamente para o modo manual (colar URL/codigo).")
        return None

    server.timeout = 1.0
    uri_exibida = redirect_uri or f"http://127.0.0.1:{port}"
    print()
    print(f"[INFO] Servidor local de callback ativo em http://127.0.0.1:{port} (redirect_uri={uri_exibida})")
    print("[INFO] Abra a URL abaixo no navegador com a conta dona do canal do YouTube:")
    print()
    print(auth_url)
    print()

    if abrir_navegador:
        try:
            abriu = webbrowser.open(auth_url, new=1)
            if abriu:
                print("[INFO] Navegador acionado automaticamente. Aguardando sua autorizacao...")
            else:
                print("[AVISO] O navegador nao abriu automaticamente. Copie e abra a URL acima.")
        except Exception as exc:
            print(f"[AVISO] Falha ao abrir navegador ({exc}). Copie e abra a URL acima.")
    else:
        print("[INFO] --no-browser ativo. Copie e abra a URL acima no seu navegador.")

    print(
        f"[INFO] Aguardando redirecionamento (timeout: {timeout_seg}s; pressione Ctrl+C para modo manual)..."
    )

    deadline = time.monotonic() + max(10, timeout_seg)
    try:
        while not estado["concluido"]:
            if time.monotonic() >= deadline:
                print("[AVISO] Tempo esgotado aguardando callback automatico.")
                return None
            server.handle_request()
    except KeyboardInterrupt:
        print("\n[INFO] Espera automatica interrompida pelo usuario. Alternando para modo manual.")
        return None
    finally:
        server.server_close()

    if estado["error"]:
        raise SystemExit(f"[ERRO] OAuth falhou no callback: {estado['error']}")
    return str(estado["code"]) if estado["code"] else None


def capturar_codigo_manual(
    auth_url: str,
    redirect_uri: str,
    state_esperado: str,
    abrir_navegador: bool,
) -> str:
    """Fluxo manual: usuario abre URL, autoriza e cola a URL de retorno ou o code."""
    print()
    _imprimir_linha("-")
    print("MODO MANUAL DE AUTORIZACAO OAUTH")
    _imprimir_linha("-")
    print("1. Abra esta URL no navegador logado na conta dona do canal do YouTube:")
    print()
    print(auth_url)
    print()
    print("2. Aceite a permissao de upload de videos no YouTube.")
    print("   (Se aparecer 'App nao verificado', clique em Avancado -> Acessar app.)")
    print(f"3. O navegador vai redirecionar para '{redirect_uri}?state=...&code=...'.")
    print("   Mesmo que o navegador mostre erro de conexao nesta pagina local,")
    print("   copie a URL INTEIRA da barra de enderecos (ou apenas o valor de code=)")
    print("   e cole abaixo.")
    _imprimir_linha("-")

    if abrir_navegador:
        try:
            webbrowser.open(auth_url, new=1)
        except Exception:
            pass

    while True:
        try:
            bruto = input("\nCole a URL completa de retorno (ou o codigo de autorizacao): ").strip()
        except (EOFError, KeyboardInterrupt):
            raise SystemExit("\n[ERRO] Operacao cancelada pelo usuario.") from None
        try:
            return extrair_codigo_da_entrada(bruto, state_esperado)
        except ValueError as exc:
            print(f"[AVISO] {exc} Tente novamente.")


def _post_form_json(url: str, payload: dict[str, str]) -> dict:
    """Executa POST x-www-form-urlencoded e devolve resposta JSON."""
    encoded = urllib.parse.urlencode(payload).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=encoded,
        headers={
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            return json.loads(body)
    except urllib.error.HTTPError as exc:
        raw_err = exc.read().decode("utf-8", errors="replace")
        try:
            err_json = json.loads(raw_err)
        except json.JSONDecodeError:
            err_json = {"error": f"HTTP {exc.code}", "error_description": raw_err[:400]}
        err_code = str(err_json.get("error") or f"HTTP {exc.code}")
        err_desc = str(err_json.get("error_description") or "")
        dica = _diagnosticar_erro_oauth(err_code, err_desc)
        raise SystemExit(
            f"[ERRO] Google OAuth retornou HTTP {exc.code}: {err_code} ({err_desc}).\n{dica}"
        ) from None
    except urllib.error.URLError as exc:
        raise SystemExit(f"[ERRO] Falha de rede ao conectar em {url}: {exc}") from None


def _diagnosticar_erro_oauth(err_code: str, err_desc: str) -> str:
    code_low = err_code.lower()
    if code_low == "invalid_client":
        return (
            "Diagnostico: CLIENT_ID ou CLIENT_SECRET incorreto ou revogado no Google Cloud.\n"
            "Confira em APIs & Services > Credentials se copiou os dois valores do mesmo cliente."
        )
    if code_low == "redirect_uri_mismatch":
        return (
            "Diagnostico: redirect_uri nao autorizado no cliente OAuth.\n"
            "Use um cliente tipo 'Desktop app' (padrao http://127.0.0.1:8085) ou cadastre\n"
            "o URI exato em 'Authorized redirect URIs' do cliente 'Web application' no Google Cloud."
        )
    if code_low == "invalid_grant":
        return (
            "Diagnostico: o codigo de autorizacao expirou, ja foi usado uma vez ou o\n"
            "refresh_token foi revogado. Execute o script novamente do inicio."
        )
    if code_low == "unauthorized_client":
        return (
            "Diagnostico: este cliente OAuth nao tem permissao para este fluxo ou a\n"
            "YouTube Data API v3 nao esta ativada no projeto."
        )
    return f"Detalhes adicionais: {err_desc or 'verifique as configuracoes OAuth no Google Cloud.'}"


def trocar_codigo_por_tokens(
    code: str,
    client_id: str,
    client_secret: str,
    redirect_uri: str,
) -> dict:
    """Troca o authorization code por access_token e refresh_token."""
    print("[INFO] Trocando codigo de autorizacao por tokens em https://oauth2.googleapis.com/token ...")
    return _post_form_json(
        TOKEN_ENDPOINT,
        {
            "code": code,
            "client_id": client_id,
            "client_secret": client_secret,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        },
    )


def confirmar_canal_autorizado(access_token: str) -> dict[str, str]:
    """Consulta channels.list(mine=true) para confirmar o canal/Brand Account autorizado."""
    token_limpo = access_token.strip()
    if not token_limpo:
        raise SystemExit("[ERRO] access_token vazio ao tentar confirmar o canal do YouTube.")

    print("[INFO] Confirmando identidade do canal autorizado em channels.list(mine=true)...")
    req = urllib.request.Request(
        CHANNELS_ME_ENDPOINT,
        headers={
            "Authorization": f"Bearer {token_limpo}",
            "Accept": "application/json",
        },
        method="GET",
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            dados = json.loads(body)
    except urllib.error.HTTPError as exc:
        raw_err = exc.read().decode("utf-8", errors="replace")
        dica = "Verifique se a YouTube Data API v3 esta ativada e se o escopo youtube.readonly foi aceito."
        if "accessNotConfigured" in raw_err:
            dica = "Ative a YouTube Data API v3 em Google Cloud Console > Enabled APIs & services."
        elif "insufficientPermissions" in raw_err:
            dica = "Escopo youtube.readonly ausente. Execute sem --somente-upload e aceite todas as caixas."
        raise SystemExit(
            f"[ERRO] Falha ao consultar canal do YouTube (HTTP {exc.code}): {raw_err[:300]}\n"
            f"Diagnostico: {dica}"
        ) from None
    except urllib.error.URLError as exc:
        raise SystemExit(
            f"[ERRO] Falha de rede ao consultar {CHANNELS_ME_ENDPOINT}: {exc}"
        ) from None
    except json.JSONDecodeError as exc:
        raise SystemExit(f"[ERRO] Resposta JSON invalida da YouTube Data API v3: {exc}") from None

    items = dados.get("items") or []
    if not items:
        raise SystemExit(
            "[ERRO] Nenhum canal do YouTube encontrado para a conta autorizada (channels.list mine=true vazio).\n"
            "Verifique se voce selecionou a Brand Account / conta Google correta dona do canal\n"
            "e se o canal ja foi criado no YouTube antes de gerar o refresh_token."
        )

    canal = items[0] if isinstance(items[0], dict) else {}
    channel_id = str(canal.get("id") or "").strip()
    snippet = canal.get("snippet") if isinstance(canal.get("snippet"), dict) else {}
    nome_canal = str(snippet.get("title") or "").strip()

    if not channel_id or not nome_canal:
        raise SystemExit(
            "[ERRO] A YouTube Data API v3 nao retornou nome e Channel ID validos para a conta."
        )

    print(f"[CANAL CONFIRMADO] {nome_canal} | Channel ID: {channel_id}")
    return {"title": nome_canal, "id": channel_id}


def testar_refresh_token(
    client_id: str,
    client_secret: str,
    refresh_token: str,
    verificar_canal: bool = True,
) -> dict:
    """Valida imediatamente que o novo refresh_token gera access_token ativo e confirma o canal."""
    print("[INFO] Testando renovacao imediata (grant_type=refresh_token)...")
    resp = _post_form_json(
        TOKEN_ENDPOINT,
        {
            "client_id": client_id,
            "client_secret": client_secret,
            "refresh_token": refresh_token,
            "grant_type": "refresh_token",
        },
    )
    access_token = str(resp.get("access_token") or "").strip()
    if not access_token:
        raise SystemExit("[ERRO] Teste de refresh nao retornou access_token.")
    print("[OK] Teste de refresh aprovado: a triade CLIENT_ID + CLIENT_SECRET + REFRESH_TOKEN funciona.")
    if verificar_canal:
        resp["canal_confirmado"] = confirmar_canal_autorizado(access_token)
    return resp


def montar_credentials_json(
    token_data: dict,
    client_id: str,
    client_secret: str,
    scopes: list[str],
) -> dict:
    """Monta payload compativel com google.oauth2.credentials.Credentials.to_json()."""
    expires_in = int(token_data.get("expires_in") or 3600)
    expiry_dt = datetime.now(timezone.utc) + timedelta(seconds=expires_in)
    escopos_retornados = str(token_data.get("scope") or "").split()
    lista_escopos = escopos_retornados if escopos_retornados else list(scopes)
    return {
        "token": str(token_data.get("access_token") or ""),
        "refresh_token": str(token_data.get("refresh_token") or ""),
        "token_uri": TOKEN_ENDPOINT,
        "client_id": client_id,
        "client_secret": client_secret,
        "scopes": lista_escopos,
        "universe_domain": "googleapis.com",
        "account": "",
        "expiry": expiry_dt.strftime("%Y-%m-%dT%H:%M:%SZ"),
    }


def formatar_resultado(
    client_id: str,
    client_secret: str,
    refresh_token: str,
    creds_json: dict,
    canal: str = "pt",
    mostrar_json: bool = False,
    canal_confirmado: dict[str, str] | None = None,
) -> str:
    """Formata o bloco de saida dos GitHub Secrets (ocultando JSON/Base64 por padrao)."""
    secret_refresh = obter_nome_secret_refresh(canal)
    largura_nome = max(
        len("YOUTUBE_CLIENT_ID"),
        len("YOUTUBE_CLIENT_SECRET"),
        len(secret_refresh),
    )

    linhas: list[str] = [
        "",
        "=" * 78,
        f"OK: NOVO REFRESH TOKEN DO YOUTUBE GERADO COM SUCESSO (CANAL: {canal.upper()})",
        "=" * 78,
    ]
    if canal_confirmado and canal_confirmado.get("title") and canal_confirmado.get("id"):
        linhas.append(
            f"[CANAL CONFIRMADO] {canal_confirmado['title']} | Channel ID: {canal_confirmado['id']}"
        )
        linhas.append("Confira se este e exatamente o canal / Brand Account alvo antes de colar no GitHub.")
        linhas.append("")

    linhas.extend(
        [
            "Cole estes 3 valores EXATOS (strings puras, sem aspas) em:",
            "GitHub > Settings > Secrets and variables > Actions > Repository secrets",
            "",
            f"{'YOUTUBE_CLIENT_ID'.ljust(largura_nome)} = {client_id}",
            f"{'YOUTUBE_CLIENT_SECRET'.ljust(largura_nome)} = {client_secret}",
            f"{secret_refresh.ljust(largura_nome)} = {refresh_token}",
            "",
            f"Secret alvo (--canal {canal}): {secret_refresh}",
            "Workflows que consomem estes secrets:",
            "  - .github/workflows/fabrica_v2_render.yml (fabrica_v2/engine/enviar_youtube.py)",
            "  - .github/workflows/fabrica_dark.yml      (upload_youtube.py, canal pt)",
        ]
    )

    if mostrar_json:
        json_str = json.dumps(creds_json, ensure_ascii=False, indent=2)
        json_compacto = json.dumps(creds_json, ensure_ascii=False, separators=(",", ":"))
        json_b64 = base64.b64encode(json_compacto.encode("utf-8")).decode("ascii")
        linhas.extend(
            [
                "-" * 78,
                "REFERENCIA ADICIONAL (--mostrar-json ativo: JSON Credentials.to_json() e Base64)",
                "Nota: o repositorio usa os 3 secrets puros acima (nao usa JSON nem Base64).",
                "",
                "--- JSON (formato google.oauth2.credentials.Credentials.to_json()) ---",
                json_str,
                "",
                "--- Base64 do JSON (linha unica, apenas para referencia externa) ---",
                json_b64,
            ]
        )
    else:
        linhas.append(
            "[SEGURANCA] JSON completo e Base64 ocultos por padrao para nao duplicar segredos "
            "no historico do terminal (passe --mostrar-json se precisar exibi-los)."
        )

    linhas.append("=" * 78)
    return "\n".join(linhas)


def imprimir_resultado(
    client_id: str,
    client_secret: str,
    refresh_token: str,
    creds_json: dict,
    canal: str = "pt",
    mostrar_json: bool = False,
    canal_confirmado: dict[str, str] | None = None,
) -> None:
    """Imprime os 3 GitHub Secrets exatos do repositorio no terminal."""
    print(
        formatar_resultado(
            client_id=client_id,
            client_secret=client_secret,
            refresh_token=refresh_token,
            creds_json=creds_json,
            canal=canal,
            mostrar_json=mostrar_json,
            canal_confirmado=canal_confirmado,
        )
    )


def salvar_arquivo_token(caminho: Path, creds_json: dict) -> None:
    """Grava o JSON de credenciais em disco com permissao restrita e aviso anti-commit."""
    caminho_resolvido = caminho.expanduser().resolve()
    caminho_resolvido.parent.mkdir(parents=True, exist_ok=True)
    caminho_resolvido.write_text(
        json.dumps(creds_json, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    try:
        os.chmod(caminho_resolvido, 0o600)
    except OSError:
        pass
    print()
    _imprimir_linha("*")
    print(f"[OK] Arquivo salvo em: {caminho_resolvido}")
    print("AVISO DE SEGURANCA: NUNCA COMMITE ESTE ARQUIVO NO GIT!")
    print("Apague-o assim que colar os 3 Secrets no GitHub Actions.")
    _imprimir_linha("*")


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Gera novo OAuth 2.0 refresh_token do YouTube com confirmacao automatica de canal "
            "para os GitHub Secrets YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET e "
            "YOUTUBE_REFRESH_TOKEN[_EN|_DE] usando apenas biblioteca padrao do Python."
        )
    )
    parser.add_argument(
        "--canal",
        choices=("pt", "en", "de"),
        default="pt",
        help=(
            "Canal alvo para nomear o GitHub Secret de refresh_token: "
            "pt=YOUTUBE_REFRESH_TOKEN, en=YOUTUBE_REFRESH_TOKEN_EN, "
            "de=YOUTUBE_REFRESH_TOKEN_DE (padrao: pt)."
        ),
    )
    parser.add_argument(
        "--client-secret-json",
        default="",
        help="Caminho opcional para o client_secret_*.json baixado do Google Cloud Console.",
    )
    parser.add_argument(
        "--client-id",
        default="",
        help="Informa YOUTUBE_CLIENT_ID diretamente pela linha de comando.",
    )
    parser.add_argument(
        "--client-secret",
        default="",
        help="Informa YOUTUBE_CLIENT_SECRET diretamente pela linha de comando.",
    )
    parser.add_argument(
        "--port",
        type=int,
        default=DEFAULT_PORT,
        help=f"Porta local para callback OAuth (padrao: {DEFAULT_PORT}).",
    )
    parser.add_argument(
        "--redirect-uri",
        default="",
        help="Sobrescreve redirect_uri (padrao Desktop: http://127.0.0.1:<port>).",
    )
    parser.add_argument(
        "--somente-upload",
        action="store_true",
        help=(
            "Solicita apenas o escopo minimo youtube.upload (omite youtube.readonly "
            "e desativa a confirmacao automatica de canal via channels.list)."
        ),
    )
    parser.add_argument(
        "--scope",
        action="append",
        default=[],
        help=(
            f"Escopo OAuth extra opcional (pode repetir). Por padrao inclui "
            f"{DEFAULT_SCOPE} e {READONLY_SCOPE}."
        ),
    )
    parser.add_argument(
        "--mostrar-json",
        action="store_true",
        help=(
            "Exibe tambem o JSON completo Credentials.to_json() e o Base64 no terminal "
            "(ocultos por seguranca por padrao)."
        ),
    )
    parser.add_argument(
        "--manual",
        action="store_true",
        help="Forca modo manual (colar URL de retorno ou code) sem abrir servidor HTTP local.",
    )
    parser.add_argument(
        "--no-browser",
        action="store_true",
        help="Nao tenta abrir o navegador automaticamente.",
    )
    parser.add_argument(
        "--timeout",
        type=int,
        default=DEFAULT_TIMEOUT_SECONDS,
        help=f"Timeout em segundos aguardando callback local (padrao: {DEFAULT_TIMEOUT_SECONDS}).",
    )
    parser.add_argument(
        "--ocultar-secret",
        action="store_true",
        help="Oculta a digitacao ao pedir YOUTUBE_CLIENT_SECRET interativamente.",
    )
    parser.add_argument(
        "--salvar",
        nargs="?",
        const=DEFAULT_OUTPUT_FILE,
        default=None,
        help=f"Salva o token JSON em disco sem perguntar (padrao: {DEFAULT_OUTPUT_FILE}).",
    )
    parser.add_argument(
        "--nao-salvar",
        action="store_true",
        help="Nao salva arquivo em disco e nao pergunta ao final.",
    )
    parser.add_argument(
        "--pular-teste-refresh",
        action="store_true",
        help="Pula a chamada imediata de verificacao com grant_type=refresh_token.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)

    imprimir_banner_production()
    client_id, client_secret, tipo_cliente, redirect_uris_json = obter_credenciais_cliente(args)
    redirect_uri, porta_efetiva = resolver_redirect_uri(
        port=args.port,
        redirect_uri_arg=args.redirect_uri,
        tipo_cliente=tipo_cliente,
        redirect_uris_json=redirect_uris_json,
    )

    scopes = construir_escopos(args.somente_upload, args.scope)
    secret_refresh = obter_nome_secret_refresh(args.canal)

    state = secrets.token_urlsafe(24)
    auth_url = montar_url_autorizacao(client_id, redirect_uri, scopes, state)

    print(f"[INFO] Canal alvo:     {args.canal} (Secret: {secret_refresh})")
    print(f"[INFO] Escopo(s) OAuth: {', '.join(scopes)}")
    print(f"[INFO] Redirect URI:   {redirect_uri}")

    code: str | None = None
    if not args.manual:
        code = capturar_codigo_callback_local(
            auth_url=auth_url,
            port=porta_efetiva,
            state_esperado=state,
            timeout_seg=args.timeout,
            abrir_navegador=not args.no_browser,
            redirect_uri=redirect_uri,
        )
    if not code:
        code = capturar_codigo_manual(
            auth_url=auth_url,
            redirect_uri=redirect_uri,
            state_esperado=state,
            abrir_navegador=(args.manual and not args.no_browser),
        )

    token_data = trocar_codigo_por_tokens(code, client_id, client_secret, redirect_uri)
    refresh_token = str(token_data.get("refresh_token") or "").strip()

    if not refresh_token:
        _imprimir_linha("!")
        print("[ERRO] O Google devolveu access_token, mas NAO devolveu 'refresh_token'.")
        _imprimir_linha("!")
        print(
            "Como corrigir agora:\n"
            "  1. Acesse https://myaccount.google.com/permissions com a conta do canal.\n"
            "  2. Encontre seu aplicativo OAuth do YouTube e clique em 'Remover acesso'.\n"
            "  3. Confirme que o app esta em 'In production' no Google Cloud Console.\n"
            "  4. Execute este script novamente e marque todas as caixas de permissao.\n"
            "Nota: este script ja envia access_type=offline e prompt=consent automaticamente."
        )
        return 1

    verificar_canal = READONLY_SCOPE in scopes
    canal_confirmado: dict[str, str] | None = None
    if not verificar_canal:
        print(
            "[AVISO] Flag --somente-upload ativa: escopo youtube.readonly omitido e "
            "confirmacao automatica de canal (channels.list mine=true) desabilitada."
        )
    if not args.pular_teste_refresh:
        refresh_check = testar_refresh_token(
            client_id=client_id,
            client_secret=client_secret,
            refresh_token=refresh_token,
            verificar_canal=verificar_canal,
        )
        if refresh_check.get("access_token"):
            token_data["access_token"] = refresh_check["access_token"]
        if refresh_check.get("expires_in"):
            token_data["expires_in"] = refresh_check["expires_in"]
        canal_confirmado = refresh_check.get("canal_confirmado")
    elif verificar_canal:
        canal_confirmado = confirmar_canal_autorizado(str(token_data.get("access_token") or ""))

    creds_json = montar_credentials_json(token_data, client_id, client_secret, scopes)
    imprimir_resultado(
        client_id=client_id,
        client_secret=client_secret,
        refresh_token=refresh_token,
        creds_json=creds_json,
        canal=args.canal,
        mostrar_json=args.mostrar_json,
        canal_confirmado=canal_confirmado,
    )
    imprimir_banner_production()

    if args.salvar is not None:
        salvar_arquivo_token(Path(args.salvar), creds_json)
    elif not args.nao_salvar and sys.stdin.isatty():
        try:
            resp = input(
                f"Deseja salvar backup local em '{DEFAULT_OUTPUT_FILE}' (NAO commitar)? [s/N]: "
            ).strip().lower()
        except (EOFError, KeyboardInterrupt):
            resp = "n"
        if resp in ("s", "sim", "y", "yes"):
            salvar_arquivo_token(Path(DEFAULT_OUTPUT_FILE), creds_json)
        else:
            print("[INFO] Nenhum arquivo gravado em disco.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
