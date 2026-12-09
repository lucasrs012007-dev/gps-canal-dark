#!/usr/bin/env python3
"""
Auditor Visual e Tecnico REA (Gate Pre-Turbo 1080p) para episodios 2D-em-3D.

Implementa o protocolo de qualidade Lote 01 (ancora ref01_rmhkaiser_tiranossauro_p5):
  1. Geracao automatica da folha comparativa lado a lado (`folha_comparativa_ref01.jpg`)
     usando apenas Pillow + numpy, com etiquetas `REF01 qXX` vs `EP fXXXX` e suporte
     opcional `--mostrar-zona-legenda` (marcacao 66%..78% nas bordas externas).
  2. Auditoria tecnica automatica em 6 checks rigorosos (`auditoria_visual_rea.json`):
     - Check 1: Resolucao dos quadros (`540x960` ou `1080x1920`, 9:16, zero corrompidos)
     - Check 2: Zero fade-in preto no Frame 0 (`luma_media >= 28`, `std_luma >= 14`)
     - Check 3: Zona segura de legenda (`66%..78%`, contorno escuro, sem corte lateral <4%/>96%,
                e validacao de `timestamps.json` quando presente)
     - Check 4: Presenca de destaque amarelo-ouro `#F4B732`/`#EBBA3E` na zona `64%..80%`
     - Check 5: Audio `ebur128=peak=true` + Mid/Side (`S-M dB`) Lote 01
                (`-14.7 <= LUFS <= -14.2`, `LRA <= 3.2 LU`, `TP <= -1.0 dBTP`, `S-M <= -42 dB`)
     - Check 6: Creditos CC0 (`CREDITOS.md` obrigatorio se `assets_cc0/` ou `manifest_assets.json`
                contiver assets)
  3. Geracao automatica de `CHECKLIST_CRITICO.md` para o segundo agente (Agente Critico visual
     com skills `watch`, `shot-director` e `webapp-testing`) e gate `--verificar-aprovacao`
     (exit code 0 apenas com 0 FAIL tecnicos e 4/4 blocos criticos marcados `[x]`; exit code 2
     caso contrario, bloqueando o render Turbo 1080p).

Uso CLI:
  python3 fabrica_v2/auditor_visual_rea.py \\
    --episodio-dir <dir_ep> --frames-dir <dir_frames> --audio <mix.wav> --out-dir <dir_out>

  python3 fabrica_v2/auditor_visual_rea.py --out-dir <dir_out> --verificar-aprovacao
"""

from __future__ import annotations

import argparse
import datetime as dt
import json
import math
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path
from typing import Any, Sequence

import numpy as np
from PIL import Image, ImageDraw, ImageFont


REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_REFS_DIR = REPO_ROOT / "refs" / "quadros" / "ref01_rmhkaiser_tiranossauro_p5"
SCHEMA_VERSION = "1.0"

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
AUDIO_EXTS = {".wav", ".mp3", ".m4a", ".aac", ".flac", ".ogg", ".mp4"}
IGNORED_FRAME_PREFIXES = ("folha_comparativa", "folha_contato", "sheet_")
NON_ASSET_FILENAMES = {"manifest_assets.json", "creditos.md", "readme.md", ".ds_store", ".gitkeep"}

# Limiares padrao Lote 01
ALLOWED_RESOLUTIONS = {(540, 960), (1080, 1920)}
TARGET_ASPECT_9_16 = 9.0 / 16.0
ASPECT_TOL = 0.005

FRAME0_MIN_LUMA = 28.0
FRAME0_MIN_STD = 14.0

SUB_ZONE_Y0 = 0.66
SUB_ZONE_Y1 = 0.78
SUB_BASELINE_Y = 0.716
YELLOW_ZONE_Y0 = 0.64
YELLOW_ZONE_Y1 = 0.80
LATERAL_MIN_PCT = 4.0
LATERAL_MAX_PCT = 96.0

# Cores alvo destaque amarelo-ouro Lote 01: #F4B732 e #EBBA3E
GOLD_RGB_PRIMARY = (244.0, 183.0, 50.0)
GOLD_RGB_ALT = (235.0, 186.0, 62.0)
GOLD_DIST_MAX = 60.0

# Limiares de audio Lote 01
AUDIO_LUFS_MIN = -14.7
AUDIO_LUFS_MAX = -14.2
AUDIO_LRA_MAX = 3.2
AUDIO_TP_MAX = -1.0
AUDIO_SM_MAX = -42.0

# Regex de higiene (sem caracteres literais proibidos no codigo-fonte)
HYGIENE_FORBIDDEN_RE = re.compile(
    r"[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E0-\U0001F1FF\uFE0F\u2014\u2013]"
)
URL_RE = re.compile(r"https?://[^\s\)\]>\"'`|]+")

CANDIDATE_FONTS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]

MANDATORY_CRITIC_IDS = (
    "CRITICO-01",
    "CRITICO-02",
    "CRITICO-03",
    "CRITICO-04",
)

MANDATORY_CRITIC_BLOCKS = [
    (
        "CRITICO-01",
        "1. Movimento vivo dos personagens",
        (
            "Movimento vivo dos personagens conferido na folha_comparativa_ref01.jpg: "
            "zero boneco rigido, inclinacao de tronco (bodyLean) e poses assimetricas presentes, "
            "troca de expressao a cada 0,3..0,6 s e sombra real ancorada no chao 3D."
        ),
    ),
    (
        "CRITICO-02",
        "2. Colisao e fisica 3D limpa",
        (
            "Colisao e fisica 3D limpa conferidas: zero objeto atravessando outro ou rosto "
            "obstruido, ancoragem de efeitos 2D via localToWorld (longe de olhos/rosto) e "
            "zero tubos, cones ou caixas solidas translucidas."
        ),
    ),
    (
        "CRITICO-03",
        "3. Clareza do mini-diagrama cientifico 2D + destaque #F4B732",
        (
            "Clareza do mini-diagrama cientifico 2D (estilo ref02/Vox) no terco superior "
            "(12%..56%) com numeros legiveis no mobile e destaque amarelo-ouro #F4B732 "
            "sem invadir a zona morta da legenda (66%..78%)."
        ),
    ),
    (
        "CRITICO-04",
        "4. Corte no apice / cliffhanger ou loop invisivel + comparacao direta contra ref01",
        (
            "Corte no apice ascendente (cliffhanger/PARTE N+1 ou loop invisivel pixel-a-pixel "
            "f_ultimo == f0000) e comparacao direta contra ref01 aprovados: Frame 0 composto "
            "como poster, variacao real de planos e paletas, zero esfriamento pos-climax tipo ref05."
        ),
    ),
]


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _natural_sort_key(path: Path) -> tuple[Any, ...]:
    parts = re.split(r"(\d+)", path.stem.lower())
    key: list[Any] = []
    for part in parts:
        if part.isdigit():
            key.append((0, int(part)))
        else:
            key.append((1, part))
    key.append((1, path.name.lower()))
    return tuple(key)


def listar_imagens_ordenadas(directory: Path) -> list[Path]:
    if not directory.is_dir():
        return []
    files: list[Path] = []
    for entry in directory.iterdir():
        if not entry.is_file():
            continue
        name_low = entry.name.lower()
        if name_low.startswith("."):
            continue
        if entry.suffix.lower() not in IMAGE_EXTS:
            continue
        if any(name_low.startswith(pref) for pref in IGNORED_FRAME_PREFIXES):
            continue
        files.append(entry)
    files.sort(key=_natural_sort_key)
    return files


def amostrar_indices_uniformes(total: int, quantidade: int) -> list[int]:
    """Amostra indices unicos uniformemente incluindo obrigatoriamente 0 e total - 1."""
    if total <= 0 or quantidade <= 0:
        return []
    if quantidade >= total:
        return list(range(total))
    if quantidade == 1:
        return [0]
    indices = [int(round(i * (total - 1) / (quantidade - 1))) for i in range(quantidade)]
    # Garante unicidade preservando inicio e fim
    unique: list[int] = []
    seen: set[int] = set()
    for idx in indices:
        if idx not in seen:
            unique.append(idx)
            seen.add(idx)
    if 0 not in seen:
        unique.insert(0, 0)
    if (total - 1) not in seen:
        unique.append(total - 1)
    return sorted(unique)


def _carregar_fonte(tamanho: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for candidate in CANDIDATE_FONTS:
        if os.path.isfile(candidate):
            try:
                return ImageFont.truetype(candidate, tamanho)
            except OSError:
                continue
    return ImageFont.load_default()


def _extrair_etiqueta_ref(path: Path, ordem_1idx: int) -> str:
    stem = path.stem
    m = re.match(r"^(q\d+)(?:_(\d+s\d+))?(?:_(.+))?$", stem, re.IGNORECASE)
    if m:
        qtag = m.group(1).lower()
        t_tag = m.group(2)
        motivo = m.group(3)
        if t_tag and motivo:
            return f"REF01 {qtag} ({t_tag} {motivo[:12]})"
        if t_tag:
            return f"REF01 {qtag} ({t_tag})"
        return f"REF01 {qtag}"
    return f"REF01 q{ordem_1idx:02d}"


def _extrair_etiqueta_ep(path: Path, indice_lista: int) -> tuple[str, int]:
    stem = path.stem
    m = re.search(r"(?:^|[_\-])(?:f|frame)[_\-]?(\d+)(?:$|[_\-])", stem, re.IGNORECASE)
    if not m:
        m = re.search(r"(\d+)$", stem)
    if m:
        fnum = int(m.group(1))
        return f"EP f{fnum:04d}", fnum
    return f"EP f{indice_lista:04d}", indice_lista


def _dilatar_mascara_bool(mask: np.ndarray, raio: int) -> np.ndarray:
    """Dilatacao morfologica 2D separavel em O(1) por pixel usando apenas numpy."""
    if raio <= 0 or mask.size == 0:
        return mask.copy()
    k = 2 * raio + 1
    pad_x = np.pad(mask.astype(np.int32), ((0, 0), (raio, raio)), mode="constant")
    cs_x = np.pad(np.cumsum(pad_x, axis=1), ((0, 0), (1, 0)), mode="constant")
    hx = (cs_x[:, k:] - cs_x[:, :-k]) > 0

    pad_y = np.pad(hx.astype(np.int32), ((raio, raio), (0, 0)), mode="constant")
    cs_y = np.pad(np.cumsum(pad_y, axis=0), ((1, 0), (0, 0)), mode="constant")
    return (cs_y[k:, :] - cs_y[:-k, :]) > 0


def gerar_folha_comparativa_ref01(
    frames_source: Path | str | Sequence[Path],
    out_target: Path | str,
    refs_dir: Path | str = DEFAULT_REFS_DIR,
    pares: int = 8,
    mostrar_zona_legenda: bool = False,
    tile_w: int = 360,
    tile_h: int = 640,
) -> dict[str, Any]:
    """
    Emparelha N quadros do episodio (default 8, ate 12, amostrados uniformemente
    incluindo frame 0 e ultimo frame) lado a lado com os quadros-chave de ref01
    e salva `folha_comparativa_ref01.jpg` usando apenas Pillow + numpy.
    """
    if isinstance(frames_source, (str, Path)):
        ep_frames = listar_imagens_ordenadas(Path(frames_source))
    else:
        ep_frames = [Path(p) for p in frames_source if Path(p).is_file()]
        ep_frames.sort(key=_natural_sort_key)

    if not ep_frames:
        raise ValueError(f"Nenhum quadro de episodio encontrado em: {frames_source}")

    refs_path = Path(refs_dir)
    ref_frames = listar_imagens_ordenadas(refs_path)
    if not ref_frames:
        raise ValueError(f"Nenhum quadro-chave de referencia encontrado em: {refs_path}")

    out_path = Path(out_target)
    if out_path.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
        out_path.mkdir(parents=True, exist_ok=True)
        out_file = out_path / "folha_comparativa_ref01.jpg"
    else:
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_file = out_path

    n_req = max(1, min(int(pares), 12))
    n_pares = min(n_req, len(ep_frames), len(ref_frames))

    ep_indices = amostrar_indices_uniformes(len(ep_frames), n_pares)
    ref_indices = amostrar_indices_uniformes(len(ref_frames), n_pares)

    pair_cols = 2 if n_pares >= 2 else 1
    pair_rows = (n_pares + pair_cols - 1) // pair_cols

    gutter = 42 if mostrar_zona_legenda else 10
    inner_gap = 8
    outer_pad = 18
    pair_hdr_h = 34
    top_banner_h = 56
    pair_w = gutter + tile_w + inner_gap + tile_w + gutter
    pair_h = pair_hdr_h + tile_h

    sheet_w = pair_cols * pair_w + (pair_cols + 1) * outer_pad
    sheet_h = top_banner_h + pair_rows * pair_h + (pair_rows + 1) * outer_pad

    sheet = Image.new("RGB", (sheet_w, sheet_h), (14, 17, 24))
    draw = ImageDraw.Draw(sheet)

    font_hdr = _carregar_fonte(14)
    font_badge = _carregar_fonte(13)
    font_tick = _carregar_fonte(11)

    draw.rectangle([0, 0, sheet_w, top_banner_h - 4], fill=(22, 28, 42))
    banner_txt = (
        f"FOLHA COMPARATIVA REA: ESQ = REF01 ({refs_path.name})  |  "
        f"DIR = EPISODIO ({n_pares} pares, f0..ultimo)"
    )
    if mostrar_zona_legenda:
        banner_txt += "  |  ZONA LEGENDA 66%..78%"
    max_banner_w = sheet_w - 2 * outer_pad
    font_banner = _carregar_fonte(18)
    for sz in (18, 16, 15, 14, 13, 12):
        cand_font = _carregar_fonte(sz)
        bbox = draw.textbbox((0, 0), banner_txt, font=cand_font)
        if (bbox[2] - bbox[0]) <= max_banner_w:
            font_banner = cand_font
            break
    bbox_b = draw.textbbox((0, 0), banner_txt, font=font_banner)
    by = max(8, ((top_banner_h - 4) - (bbox_b[3] - bbox_b[1])) // 2)
    draw.text((outer_pad, by), banner_txt, fill=(244, 183, 50), font=font_banner)

    pares_meta: list[dict[str, Any]] = []

    y66_rel = int(round(tile_h * SUB_ZONE_Y0))
    y716_rel = int(round(tile_h * SUB_BASELINE_Y))
    y78_rel = int(round(tile_h * SUB_ZONE_Y1))

    for slot, (r_idx, e_idx) in enumerate(zip(ref_indices, ep_indices)):
        ref_fp = ref_frames[r_idx]
        ep_fp = ep_frames[e_idx]

        ref_label = _extrair_etiqueta_ref(ref_fp, r_idx + 1)
        ep_label, ep_frame_num = _extrair_etiqueta_ep(ep_fp, e_idx)

        row, col = divmod(slot, pair_cols)
        px = outer_pad + col * (pair_w + outer_pad)
        py = top_banner_h + outer_pad + row * (pair_h + outer_pad)

        # Cabecalho do par
        draw.rectangle([px, py, px + pair_w, py + pair_hdr_h - 4], fill=(28, 35, 50))
        hdr_text = f"PAR {slot + 1:02d}/{n_pares:02d}  |  {ref_label}  vs  {ep_label}"
        draw.text((px + 10, py + 7), hdr_text, fill=(238, 242, 248), font=font_hdr)

        y_img = py + pair_hdr_h
        x_ref = px + gutter
        x_ep = x_ref + tile_w + inner_gap

        with Image.open(ref_fp) as im_r:
            ref_rgb = im_r.convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        with Image.open(ep_fp) as im_e:
            ep_rgb = im_e.convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)

        # Valida integridade via numpy (garante uso efetivo de array RGB valido)
        ref_arr = np.asarray(ref_rgb, dtype=np.uint8)
        ep_arr = np.asarray(ep_rgb, dtype=np.uint8)
        if ref_arr.shape != (tile_h, tile_w, 3) or ep_arr.shape != (tile_h, tile_w, 3):
            raise RuntimeError(f"Dimensao inesperada ao montar par {slot + 1}")

        sheet.paste(ref_rgb, (x_ref, y_img))
        sheet.paste(ep_rgb, (x_ep, y_img))

        # Etiquetas superiores sobre fundo escuro limpo
        ref_badge = ref_label.split(" (")[0]
        draw.rectangle([x_ref + 6, y_img + 6, x_ref + 148, y_img + 28], fill=(10, 12, 18))
        draw.text((x_ref + 12, y_img + 10), ref_badge, fill=(130, 215, 255), font=font_badge)

        draw.rectangle([x_ep + 6, y_img + 6, x_ep + 148, y_img + 28], fill=(10, 12, 18))
        draw.text((x_ep + 12, y_img + 10), ep_label, fill=(244, 183, 50), font=font_badge)

        # Marcacao opcional 66%..78% nas bordas externas (sem invadir o centro do quadro)
        if mostrar_zona_legenda:
            y_top = y_img + y66_rel
            y_mid = y_img + y716_rel
            y_bot = y_img + y78_rel
            gold = (244, 183, 50)
            cyan = (90, 210, 255)

            # Borda externa esquerda (lado REF)
            bx_l = x_ref - 6
            draw.line([(bx_l, y_top), (bx_l, y_bot)], fill=gold, width=3)
            draw.line([(bx_l - 6, y_top), (x_ref + 10, y_top)], fill=gold, width=2)
            draw.line([(bx_l - 6, y_bot), (x_ref + 10, y_bot)], fill=gold, width=2)
            draw.line([(bx_l - 4, y_mid), (x_ref + 8, y_mid)], fill=cyan, width=1)
            draw.text((px + 3, y_top - 6), "66%", fill=gold, font=font_tick)
            draw.text((px + 2, y_mid - 6), "71.6", fill=cyan, font=font_tick)
            draw.text((px + 3, y_bot - 6), "78%", fill=gold, font=font_tick)

            # Borda externa direita (lado EP)
            bx_r = x_ep + tile_w + 6
            draw.line([(bx_r, y_top), (bx_r, y_bot)], fill=gold, width=3)
            draw.line([(x_ep + tile_w - 10, y_top), (bx_r + 6, y_top)], fill=gold, width=2)
            draw.line([(x_ep + tile_w - 10, y_bot), (bx_r + 6, y_bot)], fill=gold, width=2)
            draw.line([(x_ep + tile_w - 8, y_mid), (bx_r + 4, y_mid)], fill=cyan, width=1)
            draw.text((bx_r + 4, y_top - 6), "66%", fill=gold, font=font_tick)
            draw.text((bx_r + 2, y_mid - 6), "71.6", fill=cyan, font=font_tick)
            draw.text((bx_r + 4, y_bot - 6), "78%", fill=gold, font=font_tick)

        pares_meta.append(
            {
                "par": slot + 1,
                "ref_arquivo": ref_fp.name,
                "ref_label": ref_label,
                "ep_arquivo": ep_fp.name,
                "ep_label": ep_label,
                "ep_frame_num": ep_frame_num,
            }
        )

    save_kwargs: dict[str, Any] = {"optimize": True}
    if out_file.suffix.lower() in {".jpg", ".jpeg"}:
        save_kwargs["quality"] = 92
    sheet.save(out_file, **save_kwargs)

    return {
        "arquivo": str(out_file),
        "largura": sheet_w,
        "altura": sheet_h,
        "total_pares": n_pares,
        "mostrar_zona_legenda": bool(mostrar_zona_legenda),
        "pares": pares_meta,
    }


def check_resolucao_quadros(frames: Sequence[Path]) -> dict[str, Any]:
    """Check 1: 540x960 (previa) ou 1080x1920 (final), razao 9:16, zero corrompidos."""
    if not frames:
        return {
            "id": "check_1_resolucao",
            "nome": "Resolucao dos quadros (540x960 ou 1080x1920, 9:16)",
            "status": "FAIL",
            "bloqueante": True,
            "resumo": "Nenhum quadro encontrado no diretorio informado.",
            "metricas": {
                "total_quadros": 0,
                "resolucoes_encontradas": [],
                "modo_resolucao": "indefinido",
                "arquivos_corrompidos": [],
                "resolucoes_invalidas": [],
            },
        }

    corrupted: list[str] = []
    invalid_res: list[dict[str, Any]] = []
    resolutions_seen: set[tuple[int, int]] = set()

    for fp in frames:
        try:
            with Image.open(fp) as im:
                im.load()
                w, h = im.size
        except Exception as exc:
            corrupted.append(f"{fp.name} ({type(exc).__name__})")
            continue

        resolutions_seen.add((w, h))
        aspect = (w / h) if h > 0 else 0.0
        if (w, h) not in ALLOWED_RESOLUTIONS or abs(aspect - TARGET_ASPECT_9_16) > ASPECT_TOL:
            invalid_res.append({"arquivo": fp.name, "largura": w, "altura": h, "razao": round(aspect, 4)})

    res_list = sorted(f"{w}x{h}" for (w, h) in resolutions_seen)
    mixed = len(resolutions_seen) > 1

    if resolutions_seen == {(540, 960)}:
        modo = "previa_540x960"
    elif resolutions_seen == {(1080, 1920)}:
        modo = "final_1080x1920"
    elif mixed:
        modo = "misto"
    else:
        modo = "fora_do_padrao"

    ok = (len(corrupted) == 0) and (len(invalid_res) == 0) and (not mixed) and (len(resolutions_seen) == 1)
    if ok:
        resumo = f"{len(frames)} quadros validos em {res_list[0]} (9:16, modo {modo}, 0 corrompidos)."
    else:
        motivos: list[str] = []
        if corrupted:
            motivos.append(f"{len(corrupted)} corrompido(s)")
        if invalid_res:
            motivos.append(f"{len(invalid_res)} fora de 540x960/1080x1920")
        if mixed:
            motivos.append(f"resolucoes misturadas: {', '.join(res_list)}")
        resumo = "Falha de resolucao/integridade: " + "; ".join(motivos) + "."

    return {
        "id": "check_1_resolucao",
        "nome": "Resolucao dos quadros (540x960 ou 1080x1920, 9:16)",
        "status": "PASS" if ok else "FAIL",
        "bloqueante": not ok,
        "resumo": resumo,
        "metricas": {
            "total_quadros": len(frames),
            "resolucoes_encontradas": res_list,
            "modo_resolucao": modo,
            "arquivos_corrompidos": corrupted[:20],
            "resolucoes_invalidas": invalid_res[:20],
        },
    }


def check_frame0_sem_fade_preto(frames: Sequence[Path]) -> dict[str, Any]:
    """Check 2: Luminancia media >= 28 e std_luma >= 14 no Frame 0."""
    if not frames:
        return {
            "id": "check_2_frame0",
            "nome": "Zero fade-in preto no Frame 0",
            "status": "FAIL",
            "bloqueante": True,
            "resumo": "Frame 0 ausente.",
            "metricas": {"arquivo": None, "luma_media": None, "std_luma": None, "pct_pixels_pretos": None},
        }

    frame0 = frames[0]
    try:
        with Image.open(frame0) as im:
            rgb = np.asarray(im.convert("RGB"), dtype=np.float32)
    except Exception as exc:
        return {
            "id": "check_2_frame0",
            "nome": "Zero fade-in preto no Frame 0",
            "status": "FAIL",
            "bloqueante": True,
            "resumo": f"Erro ao abrir Frame 0 ({frame0.name}): {type(exc).__name__}.",
            "metricas": {"arquivo": frame0.name, "luma_media": None, "std_luma": None, "pct_pixels_pretos": None},
        }

    luma = 0.2126 * rgb[:, :, 0] + 0.7152 * rgb[:, :, 1] + 0.0722 * rgb[:, :, 2]
    luma_media = round(float(np.mean(luma)), 2)
    std_luma = round(float(np.std(luma)), 2)
    pct_preto = round(float(np.mean(luma < 16.0) * 100.0), 2)

    ok = (luma_media >= FRAME0_MIN_LUMA) and (std_luma >= FRAME0_MIN_STD)
    if ok:
        resumo = (
            f"Frame 0 ({frame0.name}) aberto sem fade-in preto: "
            f"luma_media={luma_media:.2f} (>= {FRAME0_MIN_LUMA:.0f}), "
            f"std_luma={std_luma:.2f} (>= {FRAME0_MIN_STD:.0f})."
        )
    else:
        resumo = (
            f"Fade-in preto ou quadro chapado no Frame 0 ({frame0.name}): "
            f"luma_media={luma_media:.2f} (min {FRAME0_MIN_LUMA:.0f}), "
            f"std_luma={std_luma:.2f} (min {FRAME0_MIN_STD:.0f})."
        )

    return {
        "id": "check_2_frame0",
        "nome": "Zero fade-in preto no Frame 0",
        "status": "PASS" if ok else "FAIL",
        "bloqueante": not ok,
        "resumo": resumo,
        "metricas": {
            "arquivo": frame0.name,
            "luma_media": luma_media,
            "std_luma": std_luma,
            "pct_pixels_pretos": pct_preto,
            "limiar_luma_media": FRAME0_MIN_LUMA,
            "limiar_std_luma": FRAME0_MIN_STD,
        },
    }


def _validar_timestamps_json(timestamps_path: Path) -> dict[str, Any]:
    """Valida timestamps.json: 1..3 palavras/bloco, bloco 0 em 0.0, zero ALL CAPS, zero emoji/travessao."""
    try:
        data = json.loads(timestamps_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return {
            "encontrado": True,
            "arquivo": str(timestamps_path),
            "valido": False,
            "erros": [f"Falha ao ler JSON ({type(exc).__name__}): {exc}"],
            "total_blocos": 0,
        }

    blocks = None
    for key in ("legendas", "blocos", "captions", "subtitles"):
        if isinstance(data, dict) and isinstance(data.get(key), list):
            blocks = data[key]
            break
    if blocks is None and isinstance(data, list):
        blocks = data

    erros: list[str] = []
    if not blocks:
        erros.append("Lista de blocos de legenda vazia ou ausente em timestamps.json.")
        return {
            "encontrado": True,
            "arquivo": str(timestamps_path),
            "valido": False,
            "erros": erros,
            "total_blocos": 0,
        }

    # Bloco 0 em 0.0
    b0 = blocks[0] if isinstance(blocks[0], dict) else {}
    t0_raw = None
    for k in ("t0", "start", "inicio", "inicio_s"):
        if k in b0 and b0[k] is not None:
            t0_raw = b0[k]
            break
    if t0_raw is not None:
        try:
            t0_val = float(t0_raw)
            if abs(t0_val) > 0.01:
                erros.append(f"Bloco 0 inicia em t0={t0_val:.3f}s (exigido 0.0s).")
        except (TypeError, ValueError):
            erros.append(f"Bloco 0 com t0 invalido: {t0_raw!r}.")
    elif "f0" in b0:
        if int(b0["f0"]) != 0:
            erros.append(f"Bloco 0 inicia em f0={b0['f0']} (exigido 0).")
    else:
        erros.append("Bloco 0 sem campo de tempo inicial (t0/start/f0).")

    max_palavras = 0
    min_palavras = 999
    blocos_fora_palavras: list[dict[str, Any]] = []
    blocos_all_caps: list[dict[str, Any]] = []
    blocos_higiene: list[dict[str, Any]] = []

    for idx, blk in enumerate(blocks):
        if not isinstance(blk, dict):
            erros.append(f"Bloco {idx} nao e um objeto JSON valido.")
            continue
        txt = str(blk.get("text") if blk.get("text") is not None else blk.get("texto", "")).strip()
        words = [w for w in txt.split() if w]
        wc = len(words)
        max_palavras = max(max_palavras, wc)
        min_palavras = min(min_palavras, wc)

        if wc < 1 or wc > 3:
            blocos_fora_palavras.append({"bloco": idx, "texto": txt, "palavras": wc})

        letters = [ch for ch in txt if ch.isalpha()]
        if len(letters) >= 3 and all(ch.isupper() for ch in letters):
            blocos_all_caps.append({"bloco": idx, "texto": txt})

        if HYGIENE_FORBIDDEN_RE.search(txt):
            blocos_higiene.append({"bloco": idx, "texto": txt})

    if isinstance(data, dict) and isinstance(data.get("texto"), str):
        if HYGIENE_FORBIDDEN_RE.search(data["texto"]):
            erros.append("Campo raiz 'texto' contem emoji ou travessao longo.")

    if blocos_fora_palavras:
        erros.append(
            f"{len(blocos_fora_palavras)} bloco(s) fora da faixa 1..3 palavras "
            f"(ex.: bloco {blocos_fora_palavras[0]['bloco']}: {blocos_fora_palavras[0]['palavras']} palavras)."
        )
    if blocos_all_caps:
        erros.append(
            f"{len(blocos_all_caps)} bloco(s) em ALL CAPS "
            f"(ex.: bloco {blocos_all_caps[0]['bloco']}: '{blocos_all_caps[0]['texto']}')."
        )
    if blocos_higiene:
        erros.append(
            f"{len(blocos_higiene)} bloco(s) com emoji ou travessao longo "
            f"(ex.: bloco {blocos_higiene[0]['bloco']})."
        )

    return {
        "encontrado": True,
        "arquivo": str(timestamps_path),
        "valido": len(erros) == 0,
        "total_blocos": len(blocks),
        "bloco0_t0": float(t0_raw) if t0_raw is not None else None,
        "min_palavras_bloco": 0 if min_palavras == 999 else min_palavras,
        "max_palavras_bloco": max_palavras,
        "qtd_all_caps": len(blocos_all_caps),
        "qtd_violacoes_higiene": len(blocos_higiene),
        "erros": erros,
    }


def _analisar_quadros_legenda_e_amarelo(
    frames: Sequence[Path],
    max_amostras: int = 60,
) -> dict[str, Any]:
    """Analisa pixels brancos/amarelos com contorno escuro em 66%..78% e destaque #F4B732 em 64%..80%."""
    if not frames:
        return {
            "total_analisados": 0,
            "quadros_com_legenda_zona": 0,
            "quadros_corte_lateral": [],
            "quadros_com_destaque_amarelo": 0,
            "amostra_quadros_destaque": [],
            "max_pixels_amarelo_quadro": 0,
            "x_min_global_pct": None,
            "x_max_global_pct": None,
        }

    idxs = amostrar_indices_uniformes(len(frames), min(len(frames), max_amostras))
    selected = [frames[i] for i in idxs]

    quadros_com_legenda = 0
    quadros_corte_lateral: list[dict[str, Any]] = []
    quadros_com_destaque = 0
    amostra_destaque: list[dict[str, Any]] = []
    max_yel_px = 0
    x_min_global: float | None = None
    x_max_global: float | None = None

    for fp in selected:
        try:
            with Image.open(fp) as im:
                rgb = np.asarray(im.convert("RGB"), dtype=np.float32)
        except Exception:
            continue

        h, w, _ = rgb.shape
        if h < 16 or w < 16:
            continue

        scale_area = (w / 540.0) ** 2
        rad = max(5, int(round(w * 0.016)))

        # Recorte amplo 64%..80% cobre Check 4 (64%..80%) e contem Check 3 (66%..78%)
        y0_wide = int(round(h * YELLOW_ZONE_Y0))
        y1_wide = int(round(h * YELLOW_ZONE_Y1))
        y0_sub = int(round(h * SUB_ZONE_Y0)) - y0_wide
        y1_sub = int(round(h * SUB_ZONE_Y1)) - y0_wide

        band_wide = rgb[y0_wide:y1_wide, :, :]
        r = band_wide[:, :, 0]
        g = band_wide[:, :, 1]
        b = band_wide[:, :, 2]

        luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
        max_c = np.maximum(r, np.maximum(g, b))
        min_c = np.minimum(r, np.minimum(g, b))

        white_mask = (r >= 205.0) & (g >= 205.0) & (b >= 205.0) & ((max_c - min_c) <= 42.0)

        d1 = np.sqrt(
            (r - GOLD_RGB_PRIMARY[0]) ** 2
            + (g - GOLD_RGB_PRIMARY[1]) ** 2
            + (b - GOLD_RGB_PRIMARY[2]) ** 2
        )
        d2 = np.sqrt(
            (r - GOLD_RGB_ALT[0]) ** 2
            + (g - GOLD_RGB_ALT[1]) ** 2
            + (b - GOLD_RGB_ALT[2]) ** 2
        )
        yellow_mask = (
            (np.minimum(d1, d2) <= GOLD_DIST_MAX)
            & (r >= 170.0)
            & (g >= 120.0)
            & (b <= 120.0)
            & ((r - b) >= 80.0)
        )

        dark_mask = luma <= 70.0
        dark_dil = _dilatar_mascara_bool(dark_mask, rad)

        # Check 4: destaque amarelo-ouro com contorno escuro na zona 64%..80%
        yellow_outlined = yellow_mask & dark_dil
        yel_px = int(np.sum(yellow_outlined))
        if yel_px > max_yel_px:
            max_yel_px = yel_px

        min_yel_px = max(50, int(round(80.0 * scale_area)))
        if yel_px >= min_yel_px:
            quadros_com_destaque += 1
            if len(amostra_destaque) < 12:
                amostra_destaque.append({"arquivo": fp.name, "pixels_amarelo_ouro": yel_px})

        # Check 3: legenda (branca ou amarela com contorno escuro) na faixa 66%..78%
        sub_outlined = (white_mask | yellow_mask)[y0_sub:y1_sub, :] & dark_dil[y0_sub:y1_sub, :]
        sub_px = int(np.sum(sub_outlined))
        min_sub_px = max(75, int(round(110.0 * scale_area)))

        if sub_px >= min_sub_px:
            quadros_com_legenda += 1
            min_col_px = max(3, int(round(h * 0.0025)))
            col_counts = np.sum(sub_outlined, axis=0)
            active_cols = np.where(col_counts >= min_col_px)[0]
            if active_cols.size > 0:
                x_min_pct = round(float(active_cols[0]) / w * 100.0, 2)
                x_max_pct = round(float(active_cols[-1]) / w * 100.0, 2)
                if x_min_global is None or x_min_pct < x_min_global:
                    x_min_global = x_min_pct
                if x_max_global is None or x_max_pct > x_max_global:
                    x_max_global = x_max_pct

                left_margin_col = int(round(w * (LATERAL_MIN_PCT / 100.0)))
                right_margin_col = int(round(w * (LATERAL_MAX_PCT / 100.0)))
                left_px = int(np.sum(sub_outlined[:, :left_margin_col]))
                right_px = int(np.sum(sub_outlined[:, right_margin_col:]))
                clip_px_thr = max(12, int(round(20.0 * scale_area)))

                if (x_min_pct < LATERAL_MIN_PCT and left_px >= clip_px_thr) or (
                    x_max_pct > LATERAL_MAX_PCT and right_px >= clip_px_thr
                ):
                    quadros_corte_lateral.append(
                        {
                            "arquivo": fp.name,
                            "x_min_pct": x_min_pct,
                            "x_max_pct": x_max_pct,
                            "pixels_borda_esq": left_px,
                            "pixels_borda_dir": right_px,
                        }
                    )

    return {
        "total_analisados": len(selected),
        "quadros_com_legenda_zona": quadros_com_legenda,
        "quadros_corte_lateral": quadros_corte_lateral,
        "quadros_com_destaque_amarelo": quadros_com_destaque,
        "amostra_quadros_destaque": amostra_destaque,
        "max_pixels_amarelo_quadro": max_yel_px,
        "x_min_global_pct": x_min_global,
        "x_max_global_pct": x_max_global,
    }


def check_zona_segura_legenda(
    analise_visual: dict[str, Any],
    timestamps_path: Path | None = None,
) -> dict[str, Any]:
    """Check 3: Zona segura 66%..78%, sem corte lateral (<4%/>96%) + validacao timestamps.json."""
    erros: list[str] = []

    total = int(analise_visual.get("total_analisados", 0))
    com_legenda = int(analise_visual.get("quadros_com_legenda_zona", 0))
    cortes = analise_visual.get("quadros_corte_lateral", [])

    if total == 0:
        erros.append("Nenhum quadro disponivel para analisar zona segura da legenda.")
    elif com_legenda == 0:
        erros.append("Nenhuma legenda branca/amarela com contorno escuro detectada na faixa 66%..78%.")

    if cortes:
        erros.append(
            f"Corte lateral detectado fora de 4%..96% da largura em {len(cortes)} quadro(s) "
            f"(ex.: {cortes[0]['arquivo']}: {cortes[0]['x_min_pct']}%..{cortes[0]['x_max_pct']}%)."
        )

    ts_info: dict[str, Any] = {"encontrado": False, "arquivo": None, "valido": None, "erros": []}
    if timestamps_path is not None and timestamps_path.is_file():
        ts_info = _validar_timestamps_json(timestamps_path)
        if not ts_info["valido"]:
            erros.extend(ts_info["erros"])

    ok = len(erros) == 0
    if ok:
        x_span = ""
        if analise_visual.get("x_min_global_pct") is not None:
            x_span = f", margem X={analise_visual['x_min_global_pct']:.1f}%..{analise_visual['x_max_global_pct']:.1f}%"
        ts_msg = (
            f", timestamps.json OK ({ts_info['total_blocos']} blocos, max {ts_info['max_palavras_bloco']} pal)"
            if ts_info["encontrado"]
            else ", timestamps.json nao informado"
        )
        resumo = f"Legenda detectada em {com_legenda}/{total} quadros na faixa 66%..78%{x_span}{ts_msg}."
    else:
        resumo = "Falha na zona segura/regras de legenda: " + " | ".join(erros)

    return {
        "id": "check_3_legenda",
        "nome": "Zona segura de legenda (66%..78%) e timestamps.json",
        "status": "PASS" if ok else "FAIL",
        "bloqueante": not ok,
        "resumo": resumo,
        "metricas": {
            "quadros_analisados": total,
            "quadros_com_legenda_66_78": com_legenda,
            "x_min_global_pct": analise_visual.get("x_min_global_pct"),
            "x_max_global_pct": analise_visual.get("x_max_global_pct"),
            "quadros_corte_lateral": cortes[:10],
            "timestamps": ts_info,
        },
    }


def check_destaque_amarelo_ouro(analise_visual: dict[str, Any]) -> dict[str, Any]:
    """Check 4: Presenca de destaque amarelo-ouro #F4B732/#EBBA3E na zona 64%..80%."""
    total = int(analise_visual.get("total_analisados", 0))
    qtd = int(analise_visual.get("quadros_com_destaque_amarelo", 0))
    max_px = int(analise_visual.get("max_pixels_amarelo_quadro", 0))
    pct = round((qtd / total) * 100.0, 1) if total > 0 else 0.0

    ok = (total > 0) and (qtd > 0)
    if ok:
        resumo = (
            f"Destaque amarelo-ouro #F4B732/#EBBA3E detectado em {qtd}/{total} quadros ({pct:.1f}%, "
            f"pico {max_px} px na faixa 64%..80%)."
        )
    else:
        resumo = (
            f"Nenhum quadro com destaque amarelo-ouro #F4B732/#EBBA3E detectado na faixa 64%..80% "
            f"(0/{total} quadros, pico {max_px} px)."
        )

    return {
        "id": "check_4_amarelo_ouro",
        "nome": "Presenca de destaque amarelo-ouro #F4B732 (64%..80%)",
        "status": "PASS" if ok else "FAIL",
        "bloqueante": not ok,
        "resumo": resumo,
        "metricas": {
            "quadros_analisados": total,
            "quadros_com_destaque": qtd,
            "percentual_quadros": pct,
            "max_pixels_amarelo_quadro": max_px,
            "cores_alvo": ["#F4B732", "#EBBA3E"],
            "amostra_quadros": analise_visual.get("amostra_quadros_destaque", []),
        },
    }


def _medir_audio_ebur128_e_midside(audio_path: Path) -> dict[str, Any]:
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        raise RuntimeError("FFmpeg nao encontrado no PATH.")

    # 1. ebur128=peak=true
    cmd_ebu = [
        ffmpeg_bin,
        "-hide_banner",
        "-nostats",
        "-i",
        str(audio_path),
        "-vn",
        "-af",
        "ebur128=peak=true",
        "-f",
        "null",
        "-",
    ]
    proc_ebu = subprocess.run(cmd_ebu, capture_output=True, text=True, check=False)
    stderr_ebu = proc_ebu.stderr or ""
    if proc_ebu.returncode != 0:
        raise RuntimeError(f"FFmpeg ebur128 falhou ({proc_ebu.returncode}): {stderr_ebu.strip()[:240]}")

    summary_idx = stderr_ebu.rfind("Summary:")
    summary_text = stderr_ebu[summary_idx:] if summary_idx != -1 else stderr_ebu

    def _parse_float(pattern: str) -> float | None:
        m = re.search(pattern, summary_text)
        if not m:
            return None
        try:
            val = float(m.group(1))
            return round(val, 2) if math.isfinite(val) else None
        except ValueError:
            return None

    lufs = _parse_float(r"\bI:\s*([-+]?[0-9]+(?:\.[0-9]+)?)\s*LUFS")
    lra = _parse_float(r"\bLRA:\s*([-+]?[0-9]+(?:\.[0-9]+)?)\s*LU")
    tp = _parse_float(r"\bPeak:\s*([-+]?[0-9]+(?:\.[0-9]+)?)\s*dBFS")

    # 2. Mid/Side (S-M dB) e correlacao L/R sobre PCM float32 estereo 44100 Hz
    cmd_pcm = [
        ffmpeg_bin,
        "-hide_banner",
        "-v",
        "error",
        "-i",
        str(audio_path),
        "-vn",
        "-ac",
        "2",
        "-ar",
        "44100",
        "-f",
        "f32le",
        "-",
    ]
    proc_pcm = subprocess.run(cmd_pcm, capture_output=True, check=False)
    if proc_pcm.returncode != 0 or not proc_pcm.stdout:
        raise RuntimeError("Falha ao decodificar PCM para medicao Mid/Side.")

    pcm = np.frombuffer(proc_pcm.stdout, dtype=np.float32)
    n_pairs = len(pcm) // 2
    if n_pairs <= 0:
        raise RuntimeError("Faixa de audio sem amostras validas.")

    left = pcm[0 : n_pairs * 2 : 2].astype(np.float64)
    right = pcm[1 : n_pairs * 2 : 2].astype(np.float64)
    dur_s = round(n_pairs / 44100.0, 3)

    mid = 0.5 * (left + right)
    side = 0.5 * (left - right)
    mid_rms = float(np.sqrt(np.mean(mid * mid)))
    side_rms = float(np.sqrt(np.mean(side * side)))
    mid_db = round(20.0 * math.log10(max(mid_rms, 1e-9)), 2)
    side_db = round(20.0 * math.log10(max(side_rms, 1e-9)), 2)
    sm_db = round(side_db - mid_db, 2)

    std_l = float(np.std(left))
    std_r = float(np.std(right))
    if std_l > 1e-9 and std_r > 1e-9:
        corr = float(np.mean((left - np.mean(left)) * (right - np.mean(right))) / (std_l * std_r))
        corr_lr = round(max(-1.0, min(1.0, corr)), 4)
    else:
        corr_lr = 1.0 if float(np.max(np.abs(left - right))) < 1e-7 else 0.0

    return {
        "arquivo": str(audio_path),
        "duracao_s": dur_s,
        "integrated_lufs": lufs,
        "lra_lu": lra,
        "true_peak_dbtp": tp,
        "mid_rms_db": mid_db,
        "side_rms_db": side_db,
        "side_minus_mid_db": sm_db,
        "correlacao_lr": corr_lr,
    }


def check_audio_ebur128_lote01(audio_path: Path | None) -> dict[str, Any]:
    """Check 5: Audio ebur128 + Mid/Side Lote 01 (-14.7..-14.2 LUFS, LRA <= 3.2, TP <= -1.0, S-M <= -42)."""
    if audio_path is None or not audio_path.is_file():
        return {
            "id": "check_5_audio",
            "nome": "Audio ebur128 Lote 01 (-14.7..-14.2 LUFS, LRA <= 3.2, TP <= -1.0)",
            "status": "FAIL",
            "bloqueante": True,
            "resumo": f"Arquivo de audio nao encontrado: {audio_path}",
            "metricas": {
                "arquivo": str(audio_path) if audio_path else None,
                "integrated_lufs": None,
                "lra_lu": None,
                "true_peak_dbtp": None,
                "side_minus_mid_db": None,
            },
        }

    try:
        m = _medir_audio_ebur128_e_midside(audio_path)
    except Exception as exc:
        return {
            "id": "check_5_audio",
            "nome": "Audio ebur128 Lote 01 (-14.7..-14.2 LUFS, LRA <= 3.2, TP <= -1.0)",
            "status": "FAIL",
            "bloqueante": True,
            "resumo": f"Erro ao analisar audio via FFmpeg: {exc}",
            "metricas": {"arquivo": str(audio_path)},
        }

    lufs = m["integrated_lufs"]
    lra = m["lra_lu"]
    tp = m["true_peak_dbtp"]
    sm = m["side_minus_mid_db"]

    falhas: list[str] = []
    avisos: list[str] = []

    if lufs is None:
        falhas.append("LUFS integrado nao detectado (audio mudo ou invalido)")
    elif not (AUDIO_LUFS_MIN <= lufs <= AUDIO_LUFS_MAX):
        falhas.append(f"LUFS={lufs:.2f} fora de [{AUDIO_LUFS_MIN:.1f}, {AUDIO_LUFS_MAX:.1f}]")

    if lra is None:
        falhas.append("LRA nao detectado")
    elif lra > AUDIO_LRA_MAX:
        falhas.append(f"LRA={lra:.2f} LU acima do teto {AUDIO_LRA_MAX:.1f} LU")

    if tp is None:
        falhas.append("True Peak nao detectado")
    elif tp > AUDIO_TP_MAX:
        falhas.append(f"True Peak={tp:.2f} dBTP acima de {AUDIO_TP_MAX:.1f} dBTP")

    if sm > AUDIO_SM_MAX:
        avisos.append(f"Estereo aberto S-M={sm:.2f} dB (padrao Lote 01 mono/dual-mono <= {AUDIO_SM_MAX:.0f} dB)")

    if falhas:
        status = "FAIL"
        bloqueante = True
        resumo = "Reprovado no padrao audio Lote 01: " + "; ".join(falhas)
        if avisos:
            resumo += " | Avisos: " + "; ".join(avisos)
    elif avisos:
        status = "WARN"
        bloqueante = False
        resumo = (
            f"Loudness OK (LUFS={lufs:.2f}, LRA={lra:.2f} LU, TP={tp:.2f} dBTP), "
            f"mas alerta estereo: " + "; ".join(avisos)
        )
    else:
        status = "PASS"
        bloqueante = False
        resumo = (
            f"Audio Lote 01 aprovado: LUFS={lufs:.2f} (-14.7..-14.2), "
            f"LRA={lra:.2f} LU (<= 3.2), TP={tp:.2f} dBTP (<= -1.0), "
            f"S-M={sm:.2f} dB (<= -42, corr={m['correlacao_lr']:.4f})."
        )

    return {
        "id": "check_5_audio",
        "nome": "Audio ebur128 Lote 01 (-14.7..-14.2 LUFS, LRA <= 3.2, TP <= -1.0)",
        "status": status,
        "bloqueante": bloqueante,
        "resumo": resumo,
        "metricas": m,
    }


def _normalizar_url(url: str) -> str:
    return url.strip().rstrip(".,;:/")


def _extrair_urls_de_manifest(manifest_path: Path) -> tuple[int, list[str], str | None]:
    try:
        data = json.loads(manifest_path.read_text(encoding="utf-8"))
    except Exception as exc:
        return 0, [], f"Falha ao ler {manifest_path.name}: {exc}"

    items: list[Any] = []
    if isinstance(data, list):
        items = data
    elif isinstance(data, dict):
        for key in ("assets", "items", "modelos", "arquivos", "entries"):
            if isinstance(data.get(key), list):
                items.extend(data[key])
        for bucket in ("hdri", "pbr", "glb"):
            bval = data.get(bucket)
            if isinstance(bval, dict):
                items.extend(v for v in bval.values() if isinstance(v, dict))
            elif isinstance(bval, list):
                items.extend(v for v in bval if isinstance(v, dict))

    urls: list[str] = []
    url_keys = (
        "url",
        "source_url",
        "url_origem",
        "origem",
        "page_url",
        "download_url",
        "link",
        "fonte",
    )
    for item in items:
        if not isinstance(item, dict):
            continue
        found_in_item: list[str] = []
        for k in url_keys:
            val = item.get(k)
            if isinstance(val, str) and val.strip().startswith(("http://", "https://")):
                found_in_item.append(val.strip())
        if not found_in_item:
            for val in item.values():
                if isinstance(val, str) and val.strip().startswith(("http://", "https://")):
                    found_in_item.append(val.strip())
        for u in found_in_item:
            if u not in urls:
                urls.append(u)

    return len(items), urls, None


def check_creditos_cc0(episodio_dir: Path | None) -> dict[str, Any]:
    """Check 6: Se assets_cc0/ ou manifest_assets.json existir com assets, exige CREDITOS.md com CC0 e URLs."""
    if episodio_dir is None or not episodio_dir.is_dir():
        return {
            "id": "check_6_creditos_cc0",
            "nome": "Creditos CC0 (CREDITOS.md)",
            "status": "PASS",
            "bloqueante": False,
            "resumo": "Diretorio de episodio nao informado; nenhum asset CC0 detectado.",
            "metricas": {"assets_cc0_detectados": 0, "creditos_exigido": False},
        }

    assets_dir = episodio_dir / "assets_cc0"
    manifest_candidates = [
        assets_dir / "manifest_assets.json",
        episodio_dir / "manifest_assets.json",
    ]

    asset_files: list[str] = []
    if assets_dir.is_dir():
        for p in sorted(assets_dir.rglob("*")):
            if not p.is_file():
                continue
            if p.name.startswith("."):
                continue
            if p.name.lower() in NON_ASSET_FILENAMES:
                continue
            asset_files.append(p.relative_to(assets_dir).as_posix())

    manifest_found: Path | None = None
    manifest_count = 0
    manifest_urls: list[str] = []
    manifest_err: str | None = None
    for cand in manifest_candidates:
        if cand.is_file():
            manifest_found = cand
            manifest_count, manifest_urls, manifest_err = _extrair_urls_de_manifest(cand)
            break

    has_assets = (len(asset_files) > 0) or (manifest_count > 0)
    if not has_assets and manifest_err is None:
        return {
            "id": "check_6_creditos_cc0",
            "nome": "Creditos CC0 (CREDITOS.md)",
            "status": "PASS",
            "bloqueante": False,
            "resumo": "Nenhum asset em assets_cc0/ ou manifest_assets.json; CREDITOS.md nao exigido.",
            "metricas": {
                "assets_dir_existe": assets_dir.is_dir(),
                "arquivos_assets_cc0": 0,
                "manifest_encontrado": str(manifest_found) if manifest_found else None,
                "manifest_total_assets": manifest_count,
                "creditos_exigido": False,
            },
        }

    creditos_path = episodio_dir / "CREDITOS.md"
    erros: list[str] = []
    if manifest_err:
        erros.append(manifest_err)

    creditos_text = ""
    urls_no_creditos: list[str] = []
    urls_faltantes: list[str] = []
    tem_cc0 = False

    if not creditos_path.is_file():
        erros.append(f"CREDITOS.md ausente em {episodio_dir} apesar de existirem assets CC0.")
    else:
        creditos_text = creditos_path.read_text(encoding="utf-8")
        if not creditos_text.strip():
            erros.append("CREDITOS.md esta vazio.")
        else:
            tem_cc0 = bool(re.search(r"\bCC0\b", creditos_text, re.IGNORECASE))
            if not tem_cc0:
                erros.append("CREDITOS.md nao menciona licenca CC0.")
            urls_no_creditos = [_normalizar_url(u) for u in URL_RE.findall(creditos_text)]
            if not urls_no_creditos:
                erros.append("CREDITOS.md nao lista nenhuma URL de origem (http/https).")
            if manifest_urls:
                norm_set = set(urls_no_creditos)
                for req_u in manifest_urls:
                    if _normalizar_url(req_u) not in norm_set:
                        urls_faltantes.append(req_u)
                if urls_faltantes:
                    erros.append(
                        f"CREDITOS.md nao contem {len(urls_faltantes)} URL(s) listada(s) em "
                        f"{manifest_found.name if manifest_found else 'manifest_assets.json'}."
                    )

    ok = len(erros) == 0
    if ok:
        resumo = (
            f"CREDITOS.md valido para {max(len(asset_files), manifest_count)} asset(s) CC0: "
            f"licenca CC0 declarada e {len(urls_no_creditos)} URL(s) de origem conferida(s)."
        )
    else:
        resumo = "Falha em creditos CC0: " + " | ".join(erros)

    return {
        "id": "check_6_creditos_cc0",
        "nome": "Creditos CC0 (CREDITOS.md)",
        "status": "PASS" if ok else "FAIL",
        "bloqueante": not ok,
        "resumo": resumo,
        "metricas": {
            "assets_dir_existe": assets_dir.is_dir(),
            "arquivos_assets_cc0": len(asset_files),
            "manifest_encontrado": str(manifest_found) if manifest_found else None,
            "manifest_total_assets": manifest_count,
            "manifest_urls": manifest_urls,
            "creditos_exigido": True,
            "creditos_arquivo": str(creditos_path),
            "creditos_existe": creditos_path.is_file(),
            "declara_cc0": tem_cc0,
            "urls_no_creditos": urls_no_creditos,
            "urls_faltantes": urls_faltantes,
        },
    }


def _resolver_timestamps(episodio_dir: Path | None, frames_dir: Path) -> Path | None:
    candidates: list[Path] = []
    if episodio_dir is not None:
        candidates.append(episodio_dir / "timestamps.json")
    candidates.append(frames_dir.parent / "timestamps.json")
    candidates.append(frames_dir / "timestamps.json")
    for cand in candidates:
        if cand.is_file():
            return cand
    return None


def _resolver_audio(audio_arg: Path | None, episodio_dir: Path | None, frames_dir: Path) -> Path | None:
    if audio_arg is not None:
        return audio_arg
    bases: list[Path] = []
    if episodio_dir is not None:
        bases.append(episodio_dir)
    if frames_dir.parent not in bases:
        bases.append(frames_dir.parent)

    preferred_rel = [
        Path("audio/mix_final_lote01.wav"),
        Path("audio/mix_final_dna_ref01.wav"),
        Path("audio/mix_final.wav"),
        Path("audio/voz_master_lote01.wav"),
        Path("audio/mix_final.mp3"),
        Path("mix_final_lote01.wav"),
        Path("mix_final_dna_ref01.wav"),
        Path("mix_final.wav"),
        Path("voz_master_lote01.wav"),
    ]
    for base in bases:
        for rel in preferred_rel:
            cand = base / rel
            if cand.is_file():
                return cand
        audio_sub = base / "audio"
        if audio_sub.is_dir():
            wavs = sorted(p for p in audio_sub.iterdir() if p.is_file() and p.suffix.lower() in AUDIO_EXTS)
            if wavs:
                return wavs[0]
    return None


def executar_auditoria_tecnica(
    frames_dir: Path | str,
    audio_path: Path | str | None = None,
    episodio_dir: Path | str | None = None,
    out_dir: Path | str | None = None,
    refs_dir: Path | str = DEFAULT_REFS_DIR,
    folha_info: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Executa os 6 checks tecnicos obrigatorios do Lote 01, retorna o relatorio estruturado
    e salva `<out_dir>/auditoria_visual_rea.json` quando `out_dir` for informado.
    """
    frames_path = Path(frames_dir)
    ep_path = Path(episodio_dir) if episodio_dir is not None else frames_path.parent
    aud_path = _resolver_audio(Path(audio_path) if audio_path is not None else None, ep_path, frames_path)
    ts_path = _resolver_timestamps(ep_path, frames_path)

    frames = listar_imagens_ordenadas(frames_path)
    analise_visual = _analisar_quadros_legenda_e_amarelo(frames)

    checks = [
        check_resolucao_quadros(frames),
        check_frame0_sem_fade_preto(frames),
        check_zona_segura_legenda(analise_visual, timestamps_path=ts_path),
        check_destaque_amarelo_ouro(analise_visual),
        check_audio_ebur128_lote01(aud_path),
        check_creditos_cc0(ep_path),
    ]

    total_pass = sum(1 for c in checks if c["status"] == "PASS")
    total_warn = sum(1 for c in checks if c["status"] == "WARN")
    total_fail = sum(1 for c in checks if c["status"] == "FAIL")

    status_tecnico = "FAIL" if total_fail > 0 else ("WARN" if total_warn > 0 else "PASS")

    # Turbo 1080p permanece bloqueado ate: 0 FAIL tecnicos E 4/4 blocos do CHECKLIST_CRITICO.md marcados [x]
    relatorio: dict[str, Any] = {
        "versao_schema": SCHEMA_VERSION,
        "gerado_em_utc": utc_now_iso(),
        "episodio_dir": str(ep_path) if ep_path else None,
        "frames_dir": str(frames_path),
        "audio_arquivo": str(aud_path) if aud_path else None,
        "refs_dir": str(Path(refs_dir)),
        "folha_comparativa": folha_info,
        "status_tecnico": status_tecnico,
        "resumo_contagem": {
            "total_checks": len(checks),
            "pass": total_pass,
            "warn": total_warn,
            "fail": total_fail,
        },
        "checks_tecnicos_aprovados": total_fail == 0,
        "checklist_critico_aprovado": False,
        "bloqueia_turbo": True,
        "checks": checks,
    }

    if out_dir is not None:
        out_path = Path(out_dir)
        out_path.mkdir(parents=True, exist_ok=True)
        json_file = out_path / "auditoria_visual_rea.json"
        json_file.write_text(json.dumps(relatorio, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return relatorio


def _formatar_medida_tabela(check: dict[str, Any]) -> str:
    cid = check["id"]
    m = check.get("metricas") or {}
    if cid == "check_1_resolucao":
        res = ", ".join(m.get("resolucoes_encontradas") or ["nenhuma"])
        return f"{m.get('total_quadros', 0)} quadros, {res}, corrompidos={len(m.get('arquivos_corrompidos') or [])}"
    if cid == "check_2_frame0":
        lm = m.get("luma_media")
        sd = m.get("std_luma")
        if lm is None or sd is None:
            return "Frame 0 indisponivel"
        return f"luma_media={lm:.2f} (min 28), std_luma={sd:.2f} (min 14), preto={m.get('pct_pixels_pretos', 0):.1f}%"
    if cid == "check_3_legenda":
        q_ok = m.get("quadros_com_legenda_66_78", 0)
        q_tot = m.get("quadros_analisados", 0)
        x0 = m.get("x_min_global_pct")
        x1 = m.get("x_max_global_pct")
        x_txt = f"X={x0:.1f}%..{x1:.1f}%" if (x0 is not None and x1 is not None) else "X=n/a"
        ts = m.get("timestamps") or {}
        ts_txt = f"ts={'OK' if ts.get('valido') else 'FAIL'}({ts.get('total_blocos', 0)} bl)" if ts.get("encontrado") else "ts=ausente"
        return f"{q_ok}/{q_tot} quadros em 66%..78%, {x_txt}, cortes={len(m.get('quadros_corte_lateral') or [])}, {ts_txt}"
    if cid == "check_4_amarelo_ouro":
        return (
            f"{m.get('quadros_com_destaque', 0)}/{m.get('quadros_analisados', 0)} quadros "
            f"({m.get('percentual_quadros', 0):.1f}%), pico={m.get('max_pixels_amarelo_quadro', 0)} px"
        )
    if cid == "check_5_audio":
        lufs = m.get("integrated_lufs")
        lra = m.get("lra_lu")
        tp = m.get("true_peak_dbtp")
        sm = m.get("side_minus_mid_db")
        if lufs is None:
            return "Audio ausente ou invalido"
        return f"LUFS={lufs:.2f}, LRA={lra:.2f} LU, TP={tp:.2f} dBTP, S-M={sm:.2f} dB"
    if cid == "check_6_creditos_cc0":
        if not m.get("creditos_exigido"):
            return "0 assets CC0 detectados (CREDITOS.md nao exigido)"
        return (
            f"assets={max(int(m.get('arquivos_assets_cc0') or 0), int(m.get('manifest_total_assets') or 0))}, "
            f"CC0={'sim' if m.get('declara_cc0') else 'nao'}, "
            f"URLs={len(m.get('urls_no_creditos') or [])}, faltantes={len(m.get('urls_faltantes') or [])}"
        )
    return str(check.get("resumo", ""))


def gerar_checklist_critico_md(
    relatorio: dict[str, Any],
    out_dir: Path | str,
    folha_path: Path | str | None = None,
    refs_dir: Path | str = DEFAULT_REFS_DIR,
    episodio_dir: Path | str | None = None,
) -> Path:
    """
    Gera `<out_dir>/CHECKLIST_CRITICO.md` para revisao pelo segundo agente (Agente Critico visual
    usando skills `watch`, `shot-director` e `webapp-testing`), sem emojis e sem travessoes longos.
    """
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    md_file = out_path / "CHECKLIST_CRITICO.md"

    folha_ref = str(folha_path) if folha_path else str((relatorio.get("folha_comparativa") or {}).get("arquivo") or (out_path / "folha_comparativa_ref01.jpg"))
    ep_ref = str(episodio_dir or relatorio.get("episodio_dir") or "nao_informado")
    cnt = relatorio.get("resumo_contagem") or {}
    fail_cnt = int(cnt.get("fail", 0))
    pass_cnt = int(cnt.get("pass", 0))
    warn_cnt = int(cnt.get("warn", 0))
    tot_cnt = int(cnt.get("total_checks", len(relatorio.get("checks") or [])))

    linhas: list[str] = [
        "# CHECKLIST CRITICO VISUAL REA (GATE PRE-TURBO 1080P)",
        "",
        "**STATUS DO GATE:** BLOQUEADO PARA TURBO 1080P",
        "",
        "## Contexto da Auditoria",
        f"- Gerado em (UTC): `{relatorio.get('gerado_em_utc', utc_now_iso())}`",
        f"- Diretorio do episodio: `{ep_ref}`",
        f"- Diretorio de quadros: `{relatorio.get('frames_dir', '')}`",
        f"- Arquivo de audio: `{relatorio.get('audio_arquivo', 'nao_informado')}`",
        f"- Referencia ancora: `{Path(refs_dir)}`",
        f"- Folha comparativa: `{folha_ref}`",
        f"- Relatorio JSON: `{out_path / 'auditoria_visual_rea.json'}`",
        f"- Resultado tecnico automatico: `{relatorio.get('status_tecnico', 'FAIL')}` (`{pass_cnt}/{tot_cnt}` PASS, `{warn_cnt}` WARN, `{fail_cnt}` FAIL)",
        "- Skills obrigatorias do Agente Critico (segundo agente): `watch`, `shot-director`, `webapp-testing`",
        "",
        "## 1. Tabela dos 6 Checks Tecnicos Automaticos",
        "",
        "| # | Check Tecnico | Status | Medicao Real | Detalhe |",
        "|---|---|---|---|---|",
    ]

    for idx, chk in enumerate(relatorio.get("checks") or [], start=1):
        medida = _formatar_medida_tabela(chk).replace("|", "/")
        detalhe = str(chk.get("resumo", "")).replace("|", "/")
        nome = str(chk.get("nome", "")).replace("|", "/")
        linhas.append(f"| {idx} | {nome} | **{chk.get('status', 'FAIL')}** | {medida} | {detalhe} |")

    linhas.extend(
        [
            "",
            "## 2. Os 4 Blocos Obrigatorios de Inspecao Visual (`folha_comparativa_ref01.jpg`)",
            "",
            "Instrucao para o segundo agente (Agente Critico): abra `folha_comparativa_ref01.jpg` "
            "(e use `watch`, `shot-director` e `webapp-testing` para inspecionar o player/quadros em detalhe). "
            "Marque `[x]` SOMENTE quando o criterio estiver comprovadamente aprovado visualmente. "
            "Enquanto houver qualquer `FAIL` tecnico OU qualquer item `[ ]` pendente, o render Turbo 1080p permanece bloqueado.",
            "",
        ]
    )

    for cid, titulo, desc in MANDATORY_CRITIC_BLOCKS:
        linhas.append(f"### {titulo}")
        linhas.append(f"- [ ] **[{cid}]** {desc}")
        linhas.append("")

    linhas.extend(
        [
            "## 3. Notas do Agente Critico",
            "- Observacoes visuais (preencher antes de liberar o gate): pendente de revisao visual.",
            "",
            "## 4. Comando de Liberacao do Gate Pre-Turbo 1080p",
            "```bash",
            f"python3 fabrica_v2/auditor_visual_rea.py --out-dir \"{out_path}\" --verificar-aprovacao",
            "```",
            "Retorna codigo de saida `0` apenas quando `fail == 0` nos checks tecnicos E 4/4 blocos criticos estiverem marcados `[x]` (caso contrario retorna codigo `2`).",
            "",
        ]
    )

    content = "\n".join(linhas)
    # Garantia interna de higiene no arquivo gerado
    if HYGIENE_FORBIDDEN_RE.search(content):
        content = HYGIENE_FORBIDDEN_RE.sub("-", content)

    md_file.write_text(content, encoding="utf-8")
    return md_file


def _parse_checklist_critico(md_path: Path) -> dict[str, Any]:
    if not md_path.is_file():
        return {
            "existe": False,
            "total_itens": 0,
            "marcados": 0,
            "pendentes": [],
            "ids_obrigatorios_faltantes": list(MANDATORY_CRITIC_IDS),
            "todos_aprovados": False,
        }

    text = md_path.read_text(encoding="utf-8")
    checkbox_re = re.compile(r"^\s*-\s*\[([ xX])\]\s*(.+)$")

    total = 0
    marcados = 0
    pendentes: list[str] = []
    ids_marcados: set[str] = set()
    ids_encontrados: set[str] = set()

    for line in text.splitlines():
        m = checkbox_re.match(line)
        if not m:
            continue
        total += 1
        checked = m.group(1).lower() == "x"
        label = m.group(2).strip()
        if checked:
            marcados += 1
        else:
            pendentes.append(label)
        for cid in MANDATORY_CRITIC_IDS:
            if f"[{cid}]" in label:
                ids_encontrados.add(cid)
                if checked:
                    ids_marcados.add(cid)

    ids_faltantes = [cid for cid in MANDATORY_CRITIC_IDS if cid not in ids_encontrados]
    ids_nao_marcados = [cid for cid in MANDATORY_CRITIC_IDS if cid not in ids_marcados]
    todos_aprovados = (
        total >= len(MANDATORY_CRITIC_IDS)
        and len(pendentes) == 0
        and len(ids_faltantes) == 0
        and len(ids_nao_marcados) == 0
    )

    return {
        "existe": True,
        "total_itens": total,
        "marcados": marcados,
        "pendentes": pendentes,
        "ids_obrigatorios_faltantes": ids_faltantes,
        "ids_obrigatorios_pendentes": ids_nao_marcados,
        "todos_aprovados": todos_aprovados,
    }


def _atualizar_banner_status_checklist(md_path: Path, liberado: bool) -> None:
    if not md_path.is_file():
        return
    txt = md_path.read_text(encoding="utf-8")
    novo_banner = "**STATUS DO GATE:** LIBERADO PARA TURBO 1080P" if liberado else "**STATUS DO GATE:** BLOQUEADO PARA TURBO 1080P"
    novo_txt, count = re.subn(
        r"^\*\*STATUS DO GATE:\*\*.*$",
        novo_banner,
        txt,
        count=1,
        flags=re.MULTILINE,
    )
    if count > 0 and novo_txt != txt:
        md_path.write_text(novo_txt, encoding="utf-8")


def verificar_aprovacao_turbo(
    out_dir: Path | str,
    relatorio: dict[str, Any] | None = None,
) -> tuple[bool, dict[str, Any]]:
    """
    Valida o gate de liberacao do Turbo 1080p:
      - 0 FAIL tecnicos em `auditoria_visual_rea.json` (ou `relatorio` fornecido)
      - 4/4 blocos criticos obrigatorios marcados `[x]` em `CHECKLIST_CRITICO.md` (zero `[ ]`)
    Retorna `(aprovado, detalhe)`.
    """
    out_path = Path(out_dir)
    json_path = out_path / "auditoria_visual_rea.json"
    md_path = out_path / "CHECKLIST_CRITICO.md"

    motivos_bloqueio: list[str] = []

    if relatorio is None:
        if not json_path.is_file():
            motivos_bloqueio.append(f"Relatorio tecnico ausente: {json_path}")
        else:
            try:
                relatorio = json.loads(json_path.read_text(encoding="utf-8"))
            except Exception as exc:
                motivos_bloqueio.append(f"Falha ao ler {json_path.name}: {exc}")

    falhas_tecnicas: list[str] = []
    if relatorio is not None:
        for chk in relatorio.get("checks") or []:
            if chk.get("status") == "FAIL":
                falhas_tecnicas.append(f"{chk.get('id')}: {chk.get('resumo')}")
        if falhas_tecnicas:
            motivos_bloqueio.append(f"{len(falhas_tecnicas)} falha(s) tecnica(s) ativa(s)")

    cl = _parse_checklist_critico(md_path)
    if not cl["existe"]:
        motivos_bloqueio.append(f"Checklist critico ausente: {md_path}")
    else:
        if cl["ids_obrigatorios_faltantes"]:
            motivos_bloqueio.append(
                "Blocos criticos obrigatorios ausentes no checklist: "
                + ", ".join(cl["ids_obrigatorios_faltantes"])
            )
        if cl["pendentes"]:
            motivos_bloqueio.append(
                f"{len(cl['pendentes'])} item(ns) critico(s) ainda pendente(s) [ ] em CHECKLIST_CRITICO.md"
            )

    aprovado = (relatorio is not None) and (len(falhas_tecnicas) == 0) and bool(cl["todos_aprovados"]) and (len(motivos_bloqueio) == 0)

    if cl["existe"]:
        _atualizar_banner_status_checklist(md_path, liberado=aprovado)

    if relatorio is not None and json_path.parent.is_dir():
        relatorio["checks_tecnicos_aprovados"] = len(falhas_tecnicas) == 0
        relatorio["checklist_critico_aprovado"] = bool(cl["todos_aprovados"])
        relatorio["bloqueia_turbo"] = not aprovado
        relatorio["verificado_em_utc"] = utc_now_iso()
        json_path.write_text(json.dumps(relatorio, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    return aprovado, {
        "aprovado_turbo_1080p": aprovado,
        "bloqueia_turbo": not aprovado,
        "falhas_tecnicas": falhas_tecnicas,
        "checklist": cl,
        "motivos_bloqueio": motivos_bloqueio,
    }


def _inferir_frames_dir(episodio_dir: Path) -> Path:
    for rel in ("frames", "out/frames", "previa_540x960", "frames_540"):
        cand = episodio_dir / rel
        if cand.is_dir() and listar_imagens_ordenadas(cand):
            return cand
    if listar_imagens_ordenadas(episodio_dir):
        return episodio_dir
    return episodio_dir / "frames"


def _build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Auditor Visual e Tecnico REA (Folha comparativa ref01 + 6 checks Lote 01 + Gate Pre-Turbo 1080p)."
    )
    parser.add_argument("--episodio-dir", type=Path, default=None, help="Diretorio raiz do episodio.")
    parser.add_argument("--frames-dir", type=Path, default=None, help="Diretorio contendo os quadros do episodio (540x960 ou 1080x1920).")
    parser.add_argument("--audio", type=Path, default=None, help="Caminho para o arquivo de audio (WAV/MP3/MP4) do episodio.")
    parser.add_argument("--refs-dir", type=Path, default=DEFAULT_REFS_DIR, help="Diretorio com os quadros-chave da referencia ancora (padrao: ref01).")
    parser.add_argument("--out-dir", type=Path, default=None, help="Diretorio de saida para folha JPG, JSON e CHECKLIST_CRITICO.md.")
    parser.add_argument("--pares", type=int, default=8, help="Quantidade de pares na folha comparativa (padrao: 8, maximo: 12).")
    parser.add_argument(
        "--mostrar-zona-legenda",
        action="store_true",
        help="Marca a zona segura de legenda (66%%..78%% e base 71.6%%) nas bordas externas da folha comparativa.",
    )
    parser.add_argument(
        "--verificar-aprovacao",
        action="store_true",
        help="Valida o gate final Pre-Turbo 1080p (retorna 0 somente se 0 FAIL tecnicos e 4/4 blocos [x] em CHECKLIST_CRITICO.md; senao retorna 2).",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = _build_arg_parser()
    args = parser.parse_args(argv)

    ep_dir: Path | None = args.episodio_dir.resolve() if args.episodio_dir else None
    frames_dir: Path | None = args.frames_dir.resolve() if args.frames_dir else None
    audio_path: Path | None = args.audio.resolve() if args.audio else None
    refs_dir: Path = args.refs_dir.resolve()

    if ep_dir is None and frames_dir is not None:
        ep_dir = frames_dir.parent

    if args.out_dir is not None:
        out_dir = args.out_dir.resolve()
    elif ep_dir is not None:
        out_dir = ep_dir / "out"
    else:
        parser.error("Informe ao menos --out-dir, --episodio-dir ou --frames-dir.")

    # Modo gate final (--verificar-aprovacao)
    if args.verificar_aprovacao:
        relatorio_atual: dict[str, Any] | None = None
        if frames_dir is not None or (ep_dir is not None and not (out_dir / "auditoria_visual_rea.json").is_file()):
            f_dir = frames_dir if frames_dir is not None else _inferir_frames_dir(ep_dir)  # type: ignore[arg-type]
            relatorio_atual = executar_auditoria_tecnica(
                frames_dir=f_dir,
                audio_path=audio_path,
                episodio_dir=ep_dir,
                out_dir=out_dir,
                refs_dir=refs_dir,
            )

        aprovado, detalhe = verificar_aprovacao_turbo(out_dir=out_dir, relatorio=relatorio_atual)
        if aprovado:
            cl = detalhe["checklist"]
            print(
                f"[GATE LIBERADO] TURBO 1080P APROVADO: 0 falhas tecnicas e "
                f"{cl['marcados']}/{cl['total_itens']} itens criticos marcados [x] em {out_dir / 'CHECKLIST_CRITICO.md'}."
            )
            return 0

        print(f"[GATE BLOQUEADO] TURBO 1080P RECUSADO em {out_dir}:")
        for motivo in detalhe["motivos_bloqueio"]:
            print(f"  - {motivo}")
        for falha in detalhe["falhas_tecnicas"]:
            print(f"  - [FAIL TECNICO] {falha}")
        for pend in (detalhe["checklist"].get("pendentes") or [])[:10]:
            print(f"  - [PENDENTE] {pend}")
        return 2

    # Modo auditoria completa + geracao de folha + CHECKLIST_CRITICO.md
    if frames_dir is None:
        if ep_dir is None:
            parser.error("Informe --frames-dir ou --episodio-dir para executar a auditoria.")
        frames_dir = _inferir_frames_dir(ep_dir)

    out_dir.mkdir(parents=True, exist_ok=True)
    folha_info: dict[str, Any] | None = None
    ep_imgs = listar_imagens_ordenadas(frames_dir)
    if ep_imgs and listar_imagens_ordenadas(refs_dir):
        folha_info = gerar_folha_comparativa_ref01(
            frames_source=ep_imgs,
            out_target=out_dir / "folha_comparativa_ref01.jpg",
            refs_dir=refs_dir,
            pares=args.pares,
            mostrar_zona_legenda=args.mostrar_zona_legenda,
        )
        print(
            f"[FOLHA] Salva em {folha_info['arquivo']} "
            f"({folha_info['largura']}x{folha_info['altura']}, {folha_info['total_pares']} pares, "
            f"zona_legenda={folha_info['mostrar_zona_legenda']})."
        )
    else:
        print(f"[AVISO] Folha comparativa nao gerada (quadros_ep={len(ep_imgs)}, refs_dir={refs_dir}).")

    relatorio = executar_auditoria_tecnica(
        frames_dir=frames_dir,
        audio_path=audio_path,
        episodio_dir=ep_dir,
        out_dir=out_dir,
        refs_dir=refs_dir,
        folha_info=folha_info,
    )

    checklist_path = gerar_checklist_critico_md(
        relatorio=relatorio,
        out_dir=out_dir,
        folha_path=folha_info["arquivo"] if folha_info else None,
        refs_dir=refs_dir,
        episodio_dir=ep_dir,
    )

    for chk in relatorio["checks"]:
        print(f"[{chk['status']}] {chk['nome']}: {chk['resumo']}")

    cnt = relatorio["resumo_contagem"]
    print(
        f"[RESUMO] Tecnico={relatorio['status_tecnico']} "
        f"({cnt['pass']}/{cnt['total_checks']} PASS, {cnt['warn']} WARN, {cnt['fail']} FAIL) | "
        f"JSON={out_dir / 'auditoria_visual_rea.json'} | Checklist={checklist_path}"
    )

    if cnt["fail"] > 0:
        print("[BLOQUEIO] Falha(s) tecnica(s) detectada(s). Corrija antes de seguir para revisao critica/Turbo 1080p.")
        return 1

    print(
        "[PROXIMO PASSO] Checks tecnicos aprovados. Aguardando revisao visual do Agente Critico em "
        f"{checklist_path} e validacao via --verificar-aprovacao."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
