#!/usr/bin/env python3
"""Auditor automatizado da Operacao de Guerra Dezembro 2026 (Frente 8).

Valida 6 gates objetivos de integridade, matematica, schema, compilacao,
higiene e completude sobre os entregaveis em operacao_dezembro_2026/.

Uso:
    python3 operacao_dezembro_2026/audit_operacao.py
    python3 operacao_dezembro_2026/audit_operacao.py --allow-wave2
"""

from __future__ import annotations

import argparse
import json
import py_compile
import re
import subprocess
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any
from urllib.parse import parse_qs, urlparse


OP_DIR = Path(__file__).resolve().parent
REPO_ROOT = OP_DIR.parent
DATA_DIR = OP_DIR / "data"

REQUIRED_EP15_TOP_KEYS = (
    "titulo",
    "voz",
    "rate",
    "pitch",
    "duracao_alvo",
    "duracao_max",
    "pausa_max_interna",
    "pausa_entre_segmentos",
    "pausa_pos_payoff",
    "cauda_final",
    "zona_climax_seg",
    "zona_suspense_seg",
    "zona_payoff_seg",
    "silencio_pre",
    "youtube",
    "segmentos",
)

REQUIRED_YOUTUBE_SUBKEYS = ("titulo", "descricao", "tags", "categoria_id")
REQUIRED_LANGS = ("pt", "en", "es", "de", "fr")
SECOND_PERSON_WORDS = {
    "você",
    "voce",
    "seu",
    "sua",
    "teu",
    "tua",
}

EXPECTED_DELIVERABLES = (
    "miner_outliers.py",
    "renovar_token_yt.py",
    "audit_operacao.py",
    "data/outliers_zeca.json",
    "data/outliers_zeca.csv",
    "data/canais_novos.json",
    "01_sprint_zeca_ep15_ep30.md",
    "02_escala_alto_rpm_en_de.md",
    "03_monetizacao_vendas_dez2026.md",
    "04_blindagem_algoritmo.md",
    "05_guia_automacao_e_claude_code.md",
    "ep15_candidato_1.json",
    "ep15_candidato_2.json",
    "ep15_candidato_3.json",
    "AUDITORIA_ADVERSARIAL.md",
    "PLANO_GUERRA_DEZ2026.md",
)

WAVE3_ONLY_DELIVERABLES = {"PLANO_GUERRA_DEZ2026.md"}
MIN_DELIVERABLE_BYTES = 500

IGNORED_DOC_HOSTS = (
    "console.cloud.google.com",
    "googleapis.com",
    "studio.youtube.com",
    "support.google.com",
    "accounts.google.com",
    "myaccount.google.com",
)

# Regexes montados com chr() e concatenacao para que este proprio arquivo
# passe 100% no proprio scan de higiene sem nenhuma excecao artificial.
EMOJI_RANGES = (
    (0x1F300, 0x1F5FF),
    (0x1F600, 0x1F64F),
    (0x1F680, 0x1F6FF),
    (0x1F700, 0x1F77F),
    (0x1F780, 0x1F7FF),
    (0x1F800, 0x1F8FF),
    (0x1F900, 0x1F9FF),
    (0x1FA00, 0x1FA6F),
    (0x1FA70, 0x1FAFF),
    (0x1F1E6, 0x1F1FF),
    (0x2600, 0x26FF),
    (0x2700, 0x27BF),
    (0x231A, 0x23FF),
    (0x2B00, 0x2BFF),
)
EMOJI_SINGLES = (0xFE0F, 0x200D)

EMOJI_PATTERN = re.compile(
    "["
    + "".join(f"{chr(lo)}-{chr(hi)}" for lo, hi in EMOJI_RANGES)
    + "".join(chr(cp) for cp in EMOJI_SINGLES)
    + "]",
    re.UNICODE,
)

LONG_DASH_PATTERN = re.compile(f"[{chr(0x2014)}{chr(0x2013)}]")

PLACEHOLDER_CS_TOKENS = (
    "TO" + "DO",
    "TB" + "D",
    "FIX" + "ME",
)
PLACEHOLDER_CS_PATTERN = re.compile(
    r"\b(?:" + "|".join(re.escape(tok) for tok in PLACEHOLDER_CS_TOKENS) + r")\b"
)
PLACEHOLDER_BRACKET_PATTERN = re.compile(
    re.escape("[pree" + "ncher]"),
    re.IGNORECASE,
)

NONDET_CALL_PATTERN = re.compile(
    re.escape("Math." + "random") + r"\s*\(|" + re.escape("Date." + "now") + r"\s*\("
)

URL_EXTRACT_PATTERN = re.compile(r"https?://[^\s\)\],;\"'`]+", re.IGNORECASE)
BARE_YT_PATTERN = re.compile(
    r"(?<![A-Za-z0-9_./:-])(?:www\.|m\.|studio\.)?(?:youtube\.com|youtu\.be)/[^\s\)\],;\"'`]+",
    re.IGNORECASE,
)
VIDEO_ID_RE = re.compile(r"^[A-Za-z0-9_-]{11}$")
CHANNEL_ID_RE = re.compile(r"^UC[A-Za-z0-9_-]{22}$")
DOC_TEMPLATE_YT_RE = re.compile(
    r"^https?://(?:www\.|m\.)?youtube\.com/(?:shorts|watch\?v=|channel)/<[A-Za-z0-9_]+>$",
    re.IGNORECASE,
)
YT_VERIFY_RE = re.compile(
    r"^https?://(?:www\.|m\.)?youtube\.com/verify/?$",
    re.IGNORECASE,
)

VID_URL_RE = re.compile(
    r"https?://(?:www\.|m\.)?(?:youtube\.com/(?:shorts/|watch\?v=)|youtu\.be/)([A-Za-z0-9_-]{11})",
    re.IGNORECASE,
)
MULT_RE = re.compile(r"(?<![A-Za-z0-9_])(\d+(?:,\d{3})*(?:\.\d+)?)x(?![A-Za-z0-9_/])")
CELL_MULT_RE = re.compile(r"^\s*[\*`]*(\d+(?:,\d{3})*(?:\.\d+)?)x[\*`]*\s*$")


@dataclass
class GateResult:
    gate_id: str
    title: str
    passed: bool = True
    details: list[str] = field(default_factory=list)
    failures: list[str] = field(default_factory=list)

    def add_detail(self, msg: str) -> None:
        self.details.append(msg)

    def add_failure(self, msg: str) -> None:
        self.passed = False
        self.failures.append(msg)


def clean_extracted_url(raw: str) -> str:
    """Remove pontuacao final de frase preservando templates <param>."""
    url = raw.rstrip(".,;:!?")
    while url.endswith(">") and "<" not in url:
        url = url[:-1]
    while url.endswith(")") and url.count("(") < url.count(")"):
        url = url[:-1]
    return url.rstrip(".,;:!?")


def is_youtube_host(host: str) -> bool:
    h = host.lower()
    return (
        h == "youtube.com"
        or h.endswith(".youtube.com")
        or h == "youtu.be"
        or h.endswith(".youtu.be")
    )


def is_ignored_doc_or_console_url(url: str) -> tuple[bool, str]:
    """Classifica estritamente links de documentacao/console/OAuth/template."""
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path_low = (parsed.path or "").lower()
    full_low = url.lower()

    for doc_host in IGNORED_DOC_HOSTS:
        if host == doc_host or host.endswith("." + doc_host):
            return True, f"doc_console_host:{doc_host}"

    if "/o/oauth2/" in path_low or "oauth2" in full_low:
        return True, "oauth_authorization_url"

    if YT_VERIFY_RE.match(url):
        return True, "youtube_verify_console_page"

    if DOC_TEMPLATE_YT_RE.match(url):
        return True, "doc_cli_log_template"

    return False, ""


def extract_yt_identifiers(url: str) -> tuple[str | None, str | None]:
    """Normaliza video_id (11 chars) ou channel_id (UC...) de uma URL do YouTube."""
    parsed = urlparse(url)
    host = (parsed.hostname or "").lower()
    path = parsed.path or ""
    parts = [p for p in path.split("/") if p]

    if host == "youtu.be" or host.endswith(".youtu.be"):
        if parts and VIDEO_ID_RE.match(parts[0]):
            return parts[0], None
        return None, None

    if host == "youtube.com" or host.endswith(".youtube.com"):
        if len(parts) >= 2 and parts[0].lower() == "shorts" and VIDEO_ID_RE.match(parts[1]):
            return parts[1], None
        if parts and parts[0].lower() == "watch":
            qs = parse_qs(parsed.query)
            v_vals = qs.get("v", [])
            if v_vals and VIDEO_ID_RE.match(v_vals[0]):
                return v_vals[0], None
        if len(parts) >= 2 and parts[0].lower() == "channel" and CHANNEL_ID_RE.match(parts[1]):
            return None, parts[1]

    return None, None


def collect_data_youtube_index() -> tuple[set[str], set[str], set[str], int]:
    """Carrega todas as URLs literais, video_ids e channel_ids de data/*.json."""
    literal_urls: set[str] = set()
    video_ids: set[str] = set()
    channel_ids: set[str] = set()
    files_loaded = 0

    def walk(obj: Any) -> None:
        if isinstance(obj, dict):
            for key, val in obj.items():
                if isinstance(val, str):
                    s = val.strip()
                    if key == "video_id" and VIDEO_ID_RE.match(s):
                        video_ids.add(s)
                    elif key == "channel_id" and CHANNEL_ID_RE.match(s):
                        channel_ids.add(s)
                    if s.startswith("http://") or s.startswith("https://"):
                        parsed = urlparse(s)
                        if is_youtube_host(parsed.hostname or ""):
                            literal_urls.add(s)
                            literal_urls.add(s.rstrip("/"))
                            vid, cid = extract_yt_identifiers(s)
                            if vid:
                                video_ids.add(vid)
                            if cid:
                                channel_ids.add(cid)
                else:
                    walk(val)
        elif isinstance(obj, list):
            for item in obj:
                walk(item)

    if DATA_DIR.is_dir():
        for json_path in sorted(DATA_DIR.glob("*.json")):
            data = json.loads(json_path.read_text(encoding="utf-8"))
            files_loaded += 1
            walk(data)

    return literal_urls, video_ids, channel_ids, files_loaded


def run_gate_1() -> GateResult:
    """GATE 1: Cross-check de URLs do YouTube entre .md e data/*.json."""
    res = GateResult("GATE 1", "Cross-check de URLs do YouTube (.md vs data/*.json)")

    try:
        literal_urls, video_ids, channel_ids, json_count = collect_data_youtube_index()
    except Exception as exc:
        res.add_failure(f"Falha ao carregar JSONs em {DATA_DIR}: {exc}")
        return res

    if json_count == 0:
        res.add_failure(f"Nenhum arquivo .json encontrado em {DATA_DIR}")
        return res

    md_files = sorted(OP_DIR.rglob("*.md"))
    if not md_files:
        res.add_failure(f"Nenhum arquivo .md encontrado em {OP_DIR}")
        return res

    res.add_detail(
        f"Indice carregado de {json_count} JSONs em data/: "
        f"{len(literal_urls)} URLs literais, {len(video_ids)} video_ids, {len(channel_ids)} channel_ids."
    )

    total_checked = 0
    matched_total = 0
    matched_literal = 0
    matched_norm_only = 0
    ignored_entries: list[str] = []
    norm_only_entries: list[str] = []
    orphan_entries: list[str] = []

    for md_path in md_files:
        rel = md_path.relative_to(OP_DIR).as_posix()
        lines = md_path.read_text(encoding="utf-8").splitlines()
        for lineno, line in enumerate(lines, 1):
            found_urls: list[str] = []
            occupied_spans: list[tuple[int, int]] = []

            for m in URL_EXTRACT_PATTERN.finditer(line):
                u = clean_extracted_url(m.group(0))
                parsed = urlparse(u)
                if is_youtube_host(parsed.hostname or ""):
                    found_urls.append(u)
                    occupied_spans.append(m.span())

            for m in BARE_YT_PATTERN.finditer(line):
                if any(a <= m.start() < b for a, b in occupied_spans):
                    continue
                u = clean_extracted_url("https://" + m.group(0))
                parsed = urlparse(u)
                if is_youtube_host(parsed.hostname or ""):
                    found_urls.append(u)

            for u in found_urls:
                ignored, reason = is_ignored_doc_or_console_url(u)
                if ignored:
                    ignored_entries.append(f"{rel}:L{lineno} -> {u} ({reason})")
                    continue

                total_checked += 1
                is_lit = (u in literal_urls) or (u.rstrip("/") in literal_urls)
                vid, cid = extract_yt_identifiers(u)
                is_norm = (vid is not None and vid in video_ids) or (
                    cid is not None and cid in channel_ids
                )

                if is_lit:
                    matched_total += 1
                    matched_literal += 1
                elif is_norm:
                    matched_total += 1
                    matched_norm_only += 1
                    norm_only_entries.append(
                        f"{rel}:L{lineno} -> {u} (match normalizado vid={vid} cid={cid})"
                    )
                else:
                    orphan_entries.append(f"{rel}:L{lineno} -> {u}")

    res.add_detail(
        f"Arquivos .md varridos: {len(md_files)} | "
        f"URLs YouTube auditadas: {matched_total}/{total_checked} matched "
        f"(literais exatas: {matched_literal}/{total_checked}, "
        f"normalizadas por ID: {matched_norm_only}, orfas: {len(orphan_entries)})."
    )

    if ignored_entries:
        res.add_detail(
            f"Links de doc/console/template ignorados estritamente ({len(ignored_entries)}):"
        )
        for item in ignored_entries:
            res.add_detail(f"  [IGNORED] {item}")

    for item in norm_only_entries:
        res.add_detail(f"  [NORMALIZED_ID] {item}")

    if total_checked == 0:
        res.add_failure("Nenhuma URL de video/short/canal do YouTube encontrada nos arquivos .md.")

    for orphan in orphan_entries:
        res.add_failure(f"URL orfa ausente em data/*.json: {orphan}")

    return res


def parse_number_str(raw: str) -> float:
    return float(raw.replace(",", ""))


def extract_sprint_url_multipliers(md_path: Path) -> list[tuple[int, str, float]]:
    """Extrai pares (linha, video_id, multiplicador) citados junto a URLs em 01_sprint."""
    pairs: list[tuple[int, str, float]] = []
    lines = md_path.read_text(encoding="utf-8").splitlines()

    for lineno, line in enumerate(lines, 1):
        matches = list(VID_URL_RE.finditer(line))
        if not matches:
            continue

        stripped = line.strip()
        if stripped.startswith("|") and stripped.endswith("|"):
            cells = [c.strip() for c in stripped.strip("|").split("|")]
            row_mult_cells: list[float] = []
            for cell in cells:
                cm = CELL_MULT_RE.match(cell)
                if cm:
                    row_mult_cells.append(parse_number_str(cm.group(1)))

            for cell in cells:
                c_matches = list(VID_URL_RE.finditer(cell))
                if not c_matches:
                    continue
                for idx, m in enumerate(c_matches):
                    vid = m.group(1)
                    seg_start = m.end()
                    seg_end = c_matches[idx + 1].start() if idx + 1 < len(c_matches) else len(cell)
                    seg = cell[seg_start:seg_end]
                    mm = MULT_RE.search(seg)
                    if mm:
                        pairs.append((lineno, vid, parse_number_str(mm.group(1))))
                    elif len(c_matches) == 1 and len(row_mult_cells) == 1:
                        pairs.append((lineno, vid, row_mult_cells[0]))
        else:
            for idx, m in enumerate(matches):
                vid = m.group(1)
                seg_start = m.end()
                seg_end = matches[idx + 1].start() if idx + 1 < len(matches) else len(line)
                seg = line[seg_start:seg_end]
                mm = MULT_RE.search(seg)
                if mm:
                    pairs.append((lineno, vid, parse_number_str(mm.group(1))))

    return pairs


def run_gate_2() -> GateResult:
    """GATE 2: Cross-check matematico de outliers e multiplicadores citados."""
    res = GateResult("GATE 2", "Cross-check Matematico de Outliers")

    oz_path = DATA_DIR / "outliers_zeca.json"
    cn_path = DATA_DIR / "canais_novos.json"
    sprint_path = OP_DIR / "01_sprint_zeca_ep15_ep30.md"

    for req_path in (oz_path, cn_path):
        if not req_path.is_file():
            res.add_failure(f"Arquivo obrigatorio ausente: {req_path.relative_to(OP_DIR)}")
            return res

    try:
        oz = json.loads(oz_path.read_text(encoding="utf-8"))
        cn = json.loads(cn_path.read_text(encoding="utf-8"))
    except Exception as exc:
        res.add_failure(f"Erro ao parsear JSONs de dados: {exc}")
        return res

    videos = oz.get("videos", [])
    outliers = oz.get("outliers", [])
    canais = cn.get("canais", [])

    if not isinstance(videos, list) or not isinstance(outliers, list):
        res.add_failure("Estrutura invalida em outliers_zeca.json: 'videos' e 'outliers' devem ser listas.")
        return res
    if not isinstance(canais, list):
        res.add_failure("Estrutura invalida em canais_novos.json: 'canais' deve ser lista.")
        return res

    # (a) e (b) em outliers_zeca.json
    oz_checked = 0
    oz_max_diff = 0.0
    score_by_vid: dict[str, float] = {}

    for idx, item in enumerate(videos):
        vid = item.get("video_id") or f"idx_{idx}"
        views = item.get("views") or 0
        med = item.get("mediana_views") or 0
        score = item.get("outlier_score")
        if score is not None and isinstance(vid, str):
            score_by_vid[vid] = float(score)

        if med > 0:
            recalc = float(views) / float(med)
            oz_checked += 1
            if score is None:
                res.add_failure(f"outliers_zeca.json videos[{vid}]: outlier_score ausente com mediana_views={med}.")
            else:
                diff = abs(recalc - float(score))
                oz_max_diff = max(oz_max_diff, diff)
                if diff > 0.05:
                    res.add_failure(
                        f"outliers_zeca.json videos[{vid}]: recalc={recalc:.4f} vs score={score} (diff={diff:.4f} > 0.05)."
                    )
            if item.get("is_outlier") is True and recalc < 3.0:
                res.add_failure(
                    f"outliers_zeca.json videos[{vid}]: is_outlier=True mas recalc={recalc:.4f} < 3.0."
                )
        elif item.get("is_outlier") is True:
            res.add_failure(
                f"outliers_zeca.json videos[{vid}]: is_outlier=True com mediana_views={med} <= 0."
            )

    outliers_valid_ge3 = 0
    outliers_langs: dict[str, int] = {}
    for idx, item in enumerate(outliers):
        vid = item.get("video_id") or f"outlier_{idx}"
        views = item.get("views") or 0
        med = item.get("mediana_views") or 0
        score = item.get("outlier_score")
        if med <= 0:
            res.add_failure(f"outliers_zeca.json outliers[{vid}]: mediana_views={med} <= 0.")
            continue
        recalc = float(views) / float(med)
        if score is None or abs(recalc - float(score)) > 0.05:
            res.add_failure(
                f"outliers_zeca.json outliers[{vid}]: recalc={recalc:.4f} vs score={score} (> 0.05)."
            )
        if recalc < 3.0:
            res.add_failure(
                f"outliers_zeca.json outliers[{vid}]: recalc={recalc:.4f} < 3.0."
            )
        else:
            outliers_valid_ge3 += 1
            lang = str(item.get("lang") or "").lower()
            if lang:
                outliers_langs[lang] = outliers_langs.get(lang, 0) + 1

    # (a) e (b) em canais_novos.json
    cn_checked = 0
    cn_max_diff = 0.0
    cn_valid_channels = 0
    for idx, ch in enumerate(canais):
        name = ch.get("channel") or f"canal_{idx}"
        med = ch.get("mediana_views") or 0
        top_views = ch.get("top_video_views") or 0
        score = ch.get("top_video_outlier_score")
        if ch.get("channel_id") and ch.get("channel_url") and med > 0:
            cn_valid_channels += 1
        if med > 0:
            recalc = float(top_views) / float(med)
            cn_checked += 1
            if score is None:
                res.add_failure(f"canais_novos.json[{name}]: top_video_outlier_score ausente.")
            else:
                diff = abs(recalc - float(score))
                cn_max_diff = max(cn_max_diff, diff)
                if diff > 0.05:
                    res.add_failure(
                        f"canais_novos.json[{name}]: recalc={recalc:.4f} vs score={score} (diff={diff:.4f} > 0.05)."
                    )
            if ch.get("is_outlier") is True and recalc < 3.0:
                res.add_failure(f"canais_novos.json[{name}]: is_outlier=True mas recalc={recalc:.4f} < 3.0.")
            m_top = VID_URL_RE.search(str(ch.get("top_video_url") or ""))
            if m_top and score is not None:
                score_by_vid.setdefault(m_top.group(1), float(score))
            for sv in ch.get("top_3_videos") or []:
                if not isinstance(sv, dict):
                    continue
                m_sv = VID_URL_RE.search(str(sv.get("video_url") or ""))
                sv_views = sv.get("views")
                if m_sv and isinstance(sv_views, (int, float)):
                    score_by_vid.setdefault(m_sv.group(1), round(float(sv_views) / float(med), 2))

    # (c) Dataset minimo
    shorts_collected = sum(1 for v in videos if v.get("is_short") is True)
    if shorts_collected < 60:
        res.add_failure(f"Dataset insuficiente: {shorts_collected} Shorts coletados (< 60 exigidos).")
    if outliers_valid_ge3 < 20:
        res.add_failure(f"Outliers insuficientes: {outliers_valid_ge3} outliers >= 3.0x (< 20 exigidos).")

    missing_langs = [lang for lang in REQUIRED_LANGS if outliers_langs.get(lang, 0) == 0]
    if missing_langs:
        res.add_failure(f"Idiomas ausentes nos outliers reais >= 3.0x: {', '.join(missing_langs)}.")

    if cn_valid_channels < 10:
        res.add_failure(f"Canais reais insuficientes em canais_novos.json: {cn_valid_channels} (< 10 exigidos).")

    res.add_detail(
        f"outliers_zeca.json: {shorts_collected} Shorts coletados (>=60), "
        f"{outliers_valid_ge3} outliers reais >=3.0x (>=20), "
        f"{oz_checked} scores conferidos (max delta={oz_max_diff:.4f} <= 0.05)."
    )
    lang_summary = ", ".join(f"{l}={outliers_langs.get(l, 0)}" for l in REQUIRED_LANGS)
    res.add_detail(f"Outliers reais por idioma (5 idiomas): {lang_summary}.")
    res.add_detail(
        f"canais_novos.json: {cn_valid_channels} canais reais (>=10), "
        f"{cn_checked} scores conferidos (max delta={cn_max_diff:.4f} <= 0.05)."
    )

    # (d) Cross-check de multiplicadores em 01_sprint_zeca_ep15_ep30.md (contra outliers_zeca + canais_novos)
    if not sprint_path.is_file():
        res.add_failure("Arquivo 01_sprint_zeca_ep15_ep30.md ausente para cross-check de multiplicadores.")
        return res

    pairs = extract_sprint_url_multipliers(sprint_path)
    if not pairs:
        res.add_failure("Nenhum par (URL de video, multiplicador) detectado em 01_sprint_zeca_ep15_ep30.md.")
        return res

    sprint_matched = 0
    sprint_max_diff = 0.0
    for lineno, vid, cited in pairs:
        real = score_by_vid.get(vid)
        if real is None:
            res.add_failure(
                f"01_sprint_zeca_ep15_ep30.md:L{lineno} video_id={vid} citado ({cited}x) nao existe em data/*.json."
            )
            continue
        diff = abs(cited - real)
        sprint_max_diff = max(sprint_max_diff, diff)
        if diff > 0.15:
            res.add_failure(
                f"01_sprint_zeca_ep15_ep30.md:L{lineno} video_id={vid} citado={cited:.2f}x vs JSON={real:.2f}x (diff={diff:.4f} > 0.15)."
            )
        else:
            sprint_matched += 1

    res.add_detail(
        f"01_sprint_zeca_ep15_ep30.md multiplicadores vs JSON: "
        f"{sprint_matched}/{len(pairs)} conferidos (max delta={sprint_max_diff:.4f} <= 0.15)."
    )
    return res


def normalize_word(token: str) -> str:
    return re.sub(r"[^\w]", "", token.lower(), flags=re.UNICODE)


def run_gate_3() -> GateResult:
    """GATE 3: Validacao dos 3 JSONs de candidatos para ep15."""
    res = GateResult("GATE 3", "Validacao dos 3 JSONs do ep15 (schema, palavras, gancho, payoff, enquete, SFX)")

    candidates = (
        "ep15_candidato_1.json",
        "ep15_candidato_2.json",
        "ep15_candidato_3.json",
    )

    for fname in candidates:
        fpath = OP_DIR / fname
        if not fpath.is_file():
            res.add_failure(f"{fname}: arquivo ausente.")
            continue

        try:
            data = json.loads(fpath.read_text(encoding="utf-8"))
        except Exception as exc:
            res.add_failure(f"{fname}: JSON invalido ({exc}).")
            continue

        if not isinstance(data, dict):
            res.add_failure(f"{fname}: raiz JSON deve ser objeto.")
            continue

        missing_keys = [k for k in REQUIRED_EP15_TOP_KEYS if k not in data]
        if missing_keys:
            res.add_failure(f"{fname}: chaves obrigatorias ausentes: {', '.join(missing_keys)}.")

        yt = data.get("youtube")
        if not isinstance(yt, dict):
            res.add_failure(f"{fname}: campo 'youtube' deve ser objeto.")
            yt = {}
        else:
            missing_yt = [k for k in REQUIRED_YOUTUBE_SUBKEYS if k not in yt]
            if missing_yt:
                res.add_failure(f"{fname}: subchaves ausentes em youtube: {', '.join(missing_yt)}.")

        segs = data.get("segmentos")
        if not isinstance(segs, list) or not segs:
            res.add_failure(f"{fname}: 'segmentos' deve ser lista nao vazia.")
            continue

        seg_ids = [s.get("id") for s in segs if isinstance(s, dict)]
        for zone_key in ("zona_climax_seg", "zona_suspense_seg", "zona_payoff_seg"):
            zval = data.get(zone_key)
            if zval not in seg_ids:
                res.add_failure(f"{fname}: {zone_key}={zval!r} nao corresponde a nenhum segmento.")

        # Contagem total de palavras das falas
        total_words = 0
        for idx, seg in enumerate(segs):
            if not isinstance(seg, dict) or not isinstance(seg.get("fala"), str):
                res.add_failure(f"{fname}: segmento[{idx}] sem campo string 'fala'.")
                continue
            total_words += len(seg["fala"].split())

        if not (90 <= total_words <= 108):
            res.add_failure(f"{fname}: contagem de palavras={total_words} fora da faixa estrita [90, 108].")

        # Segmento 0 (gancho) abre em 2a pessoa nas primeiras 4 palavras
        seg0 = segs[0] if isinstance(segs[0], dict) else {}
        seg0_id = seg0.get("id")
        seg0_fala = seg0.get("fala", "")
        first4 = [normalize_word(w) for w in seg0_fala.split()[:4]]
        has_2nd_person = any(w in SECOND_PERSON_WORDS for w in first4)
        if seg0_id != "gancho":
            res.add_failure(f"{fname}: segmento[0].id={seg0_id!r} (esperado 'gancho').")
        if not has_2nd_person:
            res.add_failure(
                f"{fname}: gancho nao abre em 2a pessoa nas 4 primeiras palavras: {first4}."
            )

        # Payoff com silencio_pre > 0
        silencio_segs = [
            s.get("id")
            for s in segs
            if isinstance(s, dict)
            and isinstance(s.get("silencio_pre"), (int, float))
            and float(s["silencio_pre"]) > 0
        ]
        if not silencio_segs:
            res.add_failure(f"{fname}: nenhum segmento com silencio_pre > 0.")

        # Enquete binaria 1 vs 2 em youtube.descricao e pergunta polarizada muda em fecho_enquete
        desc = str(yt.get("descricao", ""))
        has_desc_opt1 = bool(re.search(r"(?:\b1\s*[:\)\-]|comenta\s+1\b)", desc, re.IGNORECASE))
        has_desc_opt2 = bool(re.search(r"(?:\b2\s*[:\)\-]|\bou\s+2\b)", desc, re.IGNORECASE))
        if not (has_desc_opt1 and has_desc_opt2):
            res.add_failure(f"{fname}: youtube.descricao sem enquete binaria clara '1' vs '2'.")

        last_seg = segs[-1] if isinstance(segs[-1], dict) else {}
        last_id = last_seg.get("id")
        last_fala = str(last_seg.get("fala", ""))
        has_question = last_fala.strip().endswith("?")
        reads_numbers_aloud = bool(re.search(r"\b1\s*[:\)\-]|\b2\s*[:\)\-]", last_fala))
        last_word_count = len(last_fala.split())
        if last_id != "fecho_enquete":
            res.add_failure(f"{fname}: ultimo segmento id={last_id!r} (esperado 'fecho_enquete').")
        if not has_question or last_word_count < 5 or last_word_count > 16:
            res.add_failure(
                f"{fname}: fecho_enquete deve ser pergunta direta curta (5-16 palavras) terminada em '?': {last_fala!r}."
            )
        if reads_numbers_aloud:
            res.add_failure(
                f"{fname}: fecho_enquete le '1:'/'2:' em voz alta (viola regra de enquete visual muda do ep14): {last_fala!r}."
            )

        # 100% dos sfx com campo "palavra" presentes literalmente na fala do segmento
        sfx_total = 0
        sfx_matched = 0
        for seg in segs:
            if not isinstance(seg, dict):
                continue
            sid = seg.get("id", "?")
            fala = str(seg.get("fala", ""))
            fala_tokens = [normalize_word(w) for w in fala.split()]
            fala_norm_joined = " ".join(t for t in fala_tokens if t)

            for sfx in seg.get("sfx", []) or []:
                if not isinstance(sfx, dict) or "palavra" not in sfx:
                    continue
                sfx_total += 1
                raw_pal = str(sfx["palavra"])
                pal_tokens = [normalize_word(w) for w in raw_pal.split() if normalize_word(w)]
                if len(pal_tokens) == 1:
                    found = pal_tokens[0] in fala_tokens
                elif len(pal_tokens) > 1:
                    found = " ".join(pal_tokens) in fala_norm_joined
                else:
                    found = False

                if found:
                    sfx_matched += 1
                else:
                    res.add_failure(
                        f"{fname} seg='{sid}': sfx palavra={raw_pal!r} nao encontrada literalmente em fala={fala!r}."
                    )

        res.add_detail(
            f"{fname}: palavras={total_words} [90..108], segs={len(segs)}, "
            f"gancho_2p={has_2nd_person} ({first4}), silencio_pre={silencio_segs}, "
            f"enquete_muda_1v2={has_desc_opt1 and has_desc_opt2 and has_question and (not reads_numbers_aloud)}, "
            f"sfx_palavra={sfx_matched}/{sfx_total}."
        )

    return res


def run_gate_4() -> GateResult:
    """GATE 4: Compilacao Python via py_compile."""
    res = GateResult("GATE 4", "Compilacao Python (py_compile)")
    targets = (
        OP_DIR / "miner_outliers.py",
        OP_DIR / "renovar_token_yt.py",
        OP_DIR / "audit_operacao.py",
    )

    compiled_ok = 0
    for target in targets:
        rel = target.relative_to(OP_DIR).as_posix()
        if not target.is_file():
            res.add_failure(f"{rel}: arquivo ausente para compilacao.")
            continue
        try:
            py_compile.compile(str(target), doraise=True)
            compiled_ok += 1
            res.add_detail(f"{rel}: py_compile OK.")
        except py_compile.PyCompileError as exc:
            res.add_failure(f"{rel}: erro de sintaxe/compilacao ({exc}).")
        except Exception as exc:
            res.add_failure(f"{rel}: erro inesperado em py_compile ({exc}).")

    res.add_detail(f"Resumo compilacao: {compiled_ok}/{len(targets)} scripts compilados.")
    return res


def scan_text_hygiene(
    rel: str,
    text: str,
    check_nondet: bool,
) -> tuple[list[str], list[str], list[str], list[str]]:
    emojis_found: list[str] = []
    dashes_found: list[str] = []
    placeholders_found: list[str] = []
    nondet_found: list[str] = []

    for lineno, line in enumerate(text.splitlines(), 1):
        for em in EMOJI_PATTERN.finditer(line):
            cp = hex(ord(em.group(0)))
            emojis_found.append(f"{rel}:L{lineno} ({cp})")

        for da in LONG_DASH_PATTERN.finditer(line):
            cp = hex(ord(da.group(0)))
            dashes_found.append(f"{rel}:L{lineno} ({cp})")

        for ph1 in PLACEHOLDER_CS_PATTERN.finditer(line):
            placeholders_found.append(f"{rel}:L{lineno} ({ph1.group(0)})")

        for ph2 in PLACEHOLDER_BRACKET_PATTERN.finditer(line):
            placeholders_found.append(f"{rel}:L{lineno} ({ph2.group(0)})")

        if check_nondet:
            for nd in NONDET_CALL_PATTERN.finditer(line):
                nondet_found.append(f"{rel}:L{lineno} ({nd.group(0)})")

    return emojis_found, dashes_found, placeholders_found, nondet_found


def parse_porcelain_paths(line: str) -> list[str]:
    """Extrai caminhos de uma linha de `git status --porcelain` sem perder espacos iniciais."""
    if len(line) < 4:
        return []
    payload = line[3:]
    parts = payload.split(" -> ") if " -> " in payload else [payload]
    cleaned: list[str] = []
    for p in parts:
        p = p.strip()
        if len(p) >= 2 and p.startswith('"') and p.endswith('"'):
            p = p[1:-1]
        cleaned.append(p)
    return cleaned


def run_gate_5() -> GateResult:
    """GATE 5: Higiene de texto (zero emojis/travessoes/placeholders/nondet) e isolamento Git."""
    res = GateResult("GATE 5", "Higiene (emojis, travessoes, placeholders, nondet) e Isolamento Git")

    text_exts = {".md", ".py", ".json", ".csv", ".js", ".html"}
    nondet_exts = {".py", ".md", ".json", ".js", ".html"}

    scanned_files = 0
    self_scanned = False
    all_emojis: list[str] = []
    all_dashes: list[str] = []
    all_placeholders: list[str] = []
    all_nondet: list[str] = []

    for fpath in sorted(OP_DIR.rglob("*")):
        if not fpath.is_file():
            continue
        if "__pycache__" in fpath.parts:
            continue
        ext = fpath.suffix.lower()
        if ext not in text_exts:
            continue

        rel = fpath.relative_to(OP_DIR).as_posix()
        if rel == "audit_operacao.py":
            self_scanned = True
        scanned_files += 1

        raw_text = fpath.read_text(encoding="utf-8", errors="replace")
        em, da, ph, nd = scan_text_hygiene(rel, raw_text, check_nondet=(ext in nondet_exts))
        all_emojis.extend(em)
        all_dashes.extend(da)
        all_placeholders.extend(ph)
        all_nondet.extend(nd)

        # Verifica tambem strings JSON decodificadas para detectar escapes \u2014 / \ud83d
        if ext == ".json":
            try:
                decoded = json.dumps(json.loads(raw_text), ensure_ascii=False)
                if EMOJI_PATTERN.search(decoded) and not em:
                    all_emojis.append(f"{rel} (escaped JSON emoji)")
                if LONG_DASH_PATTERN.search(decoded) and not da:
                    all_dashes.append(f"{rel} (escaped JSON dash)")
            except Exception:
                pass

    res.add_detail(
        f"Arquivos varridos: {scanned_files} (inclui audit_operacao.py={self_scanned}) | "
        f"emojis={len(all_emojis)}, travessoes={len(all_dashes)}, "
        f"placeholders={len(all_placeholders)}, nondet={len(all_nondet)}."
    )

    for hit in all_emojis:
        res.add_failure(f"Emoji detectado: {hit}")
    for hit in all_dashes:
        res.add_failure(f"Travessao longo detectado: {hit}")
    for hit in all_placeholders:
        res.add_failure(f"Placeholder proibido detectado: {hit}")
    for hit in all_nondet:
        res.add_failure(f"Chamada nao-deterministica detectada: {hit}")

    # Isolamento Git
    if (REPO_ROOT / ".git").exists():
        proc = subprocess.run(
            ["git", "status", "--porcelain"],
            cwd=str(REPO_ROOT),
            capture_output=True,
            text=True,
            check=False,
        )
        if proc.returncode != 0:
            res.add_failure(f"git status --porcelain falhou (rc={proc.returncode}): {proc.stderr.strip()}")
        else:
            git_lines = [ln.rstrip("\r\n") for ln in proc.stdout.splitlines() if ln.strip()]
            outside_paths: list[str] = []
            inside_count = 0
            for ln in git_lines:
                for p in parse_porcelain_paths(ln):
                    if p.startswith("operacao_dezembro_2026/"):
                        inside_count += 1
                    else:
                        outside_paths.append(f"{ln} (path={p})")
            res.add_detail(
                f"Git status --porcelain: {inside_count} entrada(s) dentro de operacao_dezembro_2026/, "
                f"{len(outside_paths)} fora do isolamento."
            )
            for out in outside_paths:
                res.add_failure(f"Violacao de isolamento Git fora de operacao_dezembro_2026/: {out}")
    else:
        res.add_detail("Diretorio .git nao encontrado na raiz; checagem de git status ignorada.")

    return res


def run_gate_6(allow_wave2: bool) -> GateResult:
    """GATE 6: Completude dos entregaveis obrigatorios (> 500 bytes)."""
    mode_label = "Wave 2 (--allow-wave2)" if allow_wave2 else "Completo (padrao estrito)"
    res = GateResult("GATE 6", f"Completude dos Entregaveis Obrigatorios [{mode_label}]")

    present_ok = 0
    waived = 0
    required_count = 0

    for rel in EXPECTED_DELIVERABLES:
        fpath = OP_DIR / rel
        if allow_wave2 and rel in WAVE3_ONLY_DELIVERABLES and not fpath.is_file():
            waived += 1
            res.add_detail(f"  [WAIVED] {rel} (permitido ausente com --allow-wave2).")
            continue

        required_count += 1
        if not fpath.is_file():
            res.add_failure(f"Entregavel ausente: {rel}")
            continue

        size = fpath.stat().st_size
        if size <= MIN_DELIVERABLE_BYTES:
            res.add_failure(f"Entregavel abaixo do minimo (> {MIN_DELIVERABLE_BYTES} bytes): {rel} ({size} bytes)")
        else:
            present_ok += 1
            res.add_detail(f"  [OK] {rel} ({size:,} bytes)")

    res.add_detail(
        f"Resumo completude: {present_ok}/{required_count} obrigatorios OK "
        f"(waived={waived}, total esperado final={len(EXPECTED_DELIVERABLES)})."
    )
    return res


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Auditor automatizado da Operacao de Guerra Dezembro 2026."
    )
    parser.add_argument(
        "--allow-wave2",
        action="store_true",
        help="Permite ausencia de PLANO_GUERRA_DEZ2026.md durante auditoria da Wave 2.",
    )
    args = parser.parse_args(argv)

    gates = [
        run_gate_1(),
        run_gate_2(),
        run_gate_3(),
        run_gate_4(),
        run_gate_5(),
        run_gate_6(allow_wave2=args.allow_wave2),
    ]

    print("=" * 78)
    print("AUDITOR AUTOMATIZADO: OPERACAO DE GUERRA DEZEMBRO 2026")
    print(f"Diretorio auditado: {OP_DIR}")
    print(f"Modo Gate 6: {'--allow-wave2' if args.allow_wave2 else 'STRICT (100% entregaveis)'}")
    print("=" * 78)

    passed_gates = 0
    all_failures: list[tuple[str, str]] = []

    for g in gates:
        status = "PASS" if g.passed else "FAIL"
        if g.passed:
            passed_gates += 1
        print(f"\n[{status}] {g.gate_id}: {g.title}")
        print("-" * 78)
        for line in g.details:
            print(f"  {line}")
        if g.failures:
            print(f"  FALHAS ({len(g.failures)}):")
            for fail in g.failures:
                print(f"    - {fail}")
                all_failures.append((g.gate_id, fail))

    print("\n" + "=" * 78)
    if passed_gates == len(gates) and not all_failures:
        print(f"RESUMO FINAL: 100% PASS ({passed_gates}/{len(gates)} GATES VERDES)")
        print("=" * 78)
        return 0

    print(
        f"RESUMO FINAL: FAIL ({passed_gates}/{len(gates)} GATES PASS, "
        f"{len(all_failures)} FALHA(S) DETECTADA(S))"
    )
    for gid, fail in all_failures:
        print(f"  [{gid}] {fail}")
    print("=" * 78)
    return 1


if __name__ == "__main__":
    sys.exit(main())
