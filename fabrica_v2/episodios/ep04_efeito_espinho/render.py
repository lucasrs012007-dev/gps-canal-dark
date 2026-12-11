#!/usr/bin/env python3
"""Renderizador do episodio completo de 60s (540x960 @ 30 fps) + folha de contato rapida
para ep04_efeito_espinho.

Modos:
  1. --sheet-60s (validacao rapida antes do Turbo 1080p):
     Roda preflight 100% dos 1800 quadros (a menos que --skip-preflight), captura os
     16 quadros-chave cobrindo todos os 8 atos em 540x960, aplica legendas brancas
     travadas a 16.5% da base (timestamps reais Orus + Whisper) e gera contact_sheet_60s.png.
  2. Padrao (sem --sheet-60s):
     Roda preflight 1800/1800, renderiza todos os quadros em 540x960, aplica legendas
     fixas, gera contact_sheet_60s.png e muxa out/ep04_60s_540x960.mp4 com audio/mix_final.wav.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2.engine import render as engine_render  # noqa: E402

FONT_CANDIDATES = [
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-Bold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]

CAPTION_FONT_CANDIDATES = [
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-ExtraBold.ttf"),
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-Bold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]

# 16 quadros-chave cobrindo todos os 8 atos dos 60s (4x4), com destaque na parafusadeira,
# placar mecanico 0 -> 1 -> 2 -> 30 e fechamento das duas maos no volante + banco pra tras.
SIXTEEN_KEYFRAMES_60S: list[tuple[int, str]] = [
    (18, "Q01 | 0.60s | Ato 1A: Avenida + fumaca"),
    (78, "Q02 | 2.60s | Ato 1B: Espinho + maos aro"),
    (237, "Q03 | 7.90s | Ato 2B: Chefe + PARE + batida"),
    (324, "Q04 | 10.80s | Ato 2D: Cinto 118 + maos"),
    (402, "Q05 | 13.40s | Ato 3A: Taxis freio corrida"),
    (472, "Q06 | 15.73s | Ato 3B: Taxis batendo"),
    (540, "Q07 | 18.00s | Ato 4A: Noite luz azul"),
    (612, "Q08 | 20.40s | Ato 4B: Parafusadeira"),
    (780, "Q09 | 26.00s | Ato 5A: Multidao persiana"),
    (868, "Q10 | 28.93s | Ato 5B: Chefe cafe"),
    (1020, "Q11 | 34.00s | Ato 6A: Placar 00 (20 anos)"),
    (1120, "Q12 | 37.33s | Ato 6B: Placar 30!"),
    (1200, "Q13 | 40.00s | Ato 7A: Compensacao Risco"),
    (1482, "Q14 | 49.40s | Ato 8A: Freio no amarelo"),
    (1610, "Q15 | 53.67s | Ato 8B: 2 maos + banco tras"),
    (1704, "Q16 | 56.80s | Ato 8C: CTA 1 vs 2"),
]


def _load_font(size: int, candidates: list[str] | None = None) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in (candidates or FONT_CANDIDATES):
        if pathlib.Path(p).is_file():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def _carregar_blocos_legenda(ts_path: pathlib.Path) -> tuple[list[dict], float, float, int]:
    """Le blocos de legenda, baseline travada (16.5% da base), fps e total_frames."""
    data = json.loads(ts_path.read_text(encoding="utf-8"))
    blocos = data.get("blocos_legenda") or data.get("blocos") or []
    cfg = data.get("legenda_config") or {}
    y_baseline_ratio = float(cfg.get("y_baseline_ratio", 0.848))
    fps = float(data.get("fps", 30.0))
    total_frames = int(data.get("total_frames", 1800))
    return blocos, y_baseline_ratio, fps, total_frames


def _texto_ativo(blocos: list[dict], t: float) -> str:
    for i, b in enumerate(blocos):
        t0 = float(b.get("t0", 0.0))
        t1 = float(b.get("t1", 0.0))
        is_last = i == len(blocos) - 1
        if (t >= t0 and t < t1) or (is_last and t >= t0 and t <= t1 + 0.05):
            return str(b.get("texto", "")).strip()
    return ""


def aplicar_legendas_fixas(frames_dir: pathlib.Path, frame_indices: list[int], ts_path: pathlib.Path) -> int:
    """Queima legenda branca bold com contorno preto em linha unica fixa (16.5% da base) nos quadros."""
    blocos, y_baseline_ratio, fps, _ = _carregar_blocos_legenda(ts_path)
    if not blocos:
        return 0

    font_cache: dict[int, ImageFont.FreeTypeFont | ImageFont.ImageFont] = {}

    def get_cap_font(sz: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
        if sz not in font_cache:
            font_cache[sz] = _load_font(sz, CAPTION_FONT_CANDIDATES)
        return font_cache[sz]

    aplicados = 0
    for fidx in frame_indices:
        fp = frames_dir / f"f_{fidx:04d}.jpg"
        if not fp.is_file():
            continue
        texto = _texto_ativo(blocos, fidx / fps)
        if not texto:
            continue

        im = Image.open(fp).convert("RGBA")
        w, h = im.size
        scale = w / 540.0
        base_size = max(24, int(round(36 * scale)))
        stroke_w = max(4, int(round(6.5 * scale)))
        max_text_w = int(w * 0.86)

        font_sz = base_size
        font = get_cap_font(font_sz)
        probe = ImageDraw.Draw(im)
        while font_sz > int(round(24 * scale)):
            bbox = probe.textbbox((0, 0), texto, font=font, stroke_width=stroke_w)
            if (bbox[2] - bbox[0]) <= max_text_w:
                break
            font_sz -= 2
            font = get_cap_font(font_sz)

        x_center = w // 2
        y_baseline = int(round(h * y_baseline_ratio))
        shadow_dy = max(2, int(round(3.5 * scale)))

        overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        odraw = ImageDraw.Draw(overlay)
        odraw.text(
            (x_center, y_baseline + shadow_dy),
            texto,
            font=font,
            fill=(0, 0, 0, 165),
            stroke_width=stroke_w + 1,
            stroke_fill=(0, 0, 0, 165),
            anchor="ms",
        )
        odraw.text(
            (x_center, y_baseline),
            texto,
            font=font,
            fill=(255, 255, 255, 255),
            stroke_width=stroke_w,
            stroke_fill=(6, 5, 1, 255),
            anchor="ms",
        )

        out_rgb = Image.alpha_composite(im, overlay).convert("RGB")
        out_rgb.save(fp, format="JPEG", quality=94, subsampling=0)
        aplicados += 1
    return aplicados


def gerar_folha_60s(frames_dir: pathlib.Path, out_png: pathlib.Path) -> pathlib.Path:
    """Monta contact_sheet_60s.png (grade 4x4 nitida com 16 quadros-chave dos 60s)."""
    tw, th = 360, 640
    tiles: list[tuple[Image.Image, str]] = []
    for fidx, label in SIXTEEN_KEYFRAMES_60S:
        fp = frames_dir / f"f_{fidx:04d}.jpg"
        if not fp.is_file():
            raise FileNotFoundError(f"Quadro-chave ausente para folha 60s: {fp}")
        im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        tiles.append((im, label))

    pad = 14
    bar_h = 34
    header_h = 52
    cols, rows = 4, 4

    W = cols * tw + (cols + 1) * pad
    H = header_h + rows * (th + bar_h) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), (22, 26, 34))
    draw = ImageDraw.Draw(sheet)

    title_font = _load_font(22)
    label_font = _load_font(15)
    draw.text(
        (pad, 14),
        "EP04 EFEITO ESPINHO - EPISODIO COMPLETO 60s (540x960 VALIDACAO PRE-TURBO | ORUS + WHISPER)",
        fill=(248, 248, 245),
        font=title_font,
    )

    for i, (im, label) in enumerate(tiles):
        col = i % cols
        row = i // cols
        x0 = pad + col * (tw + pad)
        y0 = header_h + pad + row * (th + bar_h + pad)
        draw.rectangle([x0, y0, x0 + tw, y0 + bar_h], fill=(36, 44, 58))
        draw.text((x0 + 8, y0 + 7), label, fill=(244, 239, 230), font=label_font)
        sheet.paste(im, (x0, y0 + bar_h))

    out_png.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_png, format="PNG")
    return out_png


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Renderiza EP04 60s em 540x960 + contact_sheet_60s.png.")
    parser.add_argument("--workers", type=int, default=4, help="Numero de workers Playwright (padrao: 4).")
    parser.add_argument("--sheet-60s", action="store_true", help="Renderiza apenas os 16 quadros-chave + contact_sheet_60s.png.")
    parser.add_argument("--skip-preflight", action="store_true", help="Pula preflight (somente para iteracao rapida com --sheet-60s).")
    args = parser.parse_args(argv)

    _, _, _, total_frames = _carregar_blocos_legenda(EP_DIR / "timestamps.json")
    out_dir = EP_DIR / "out"
    frames_dir = out_dir / "frames_60s"
    frames_dir.mkdir(parents=True, exist_ok=True)

    # 1. Preflight deterministico 100% dos 1800 quadros (zero erro JS/console)
    if not (args.sheet_60s and args.skip_preflight):
        pre = engine_render.run_3d_preflight(EP_DIR)
        if not pre.get("ok"):
            print("[EP04][ERRO] Preflight falhou:", pre.get("erros"), file=sys.stderr)
            return 1
        print(f"[EP04] Preflight OK: {pre['frames_verificados']}/{pre['total_frames']} quadros em {pre['duracao_s']}s")

    # 2. Captura em 540x960
    if args.sheet_60s:
        frames_to_render = [idx for idx, _ in SIXTEEN_KEYFRAMES_60S]
    else:
        frames_to_render = list(range(total_frames))

    res = engine_render.render_3d_frames(
        EP_DIR,
        frames_to_render,
        frames_dir,
        w=540,
        h=960,
        workers=args.workers,
        quality=0.94,
    )
    if not res.get("ok"):
        print("[EP04][ERRO] Render falhou:", res.get("erros"), file=sys.stderr)
        return 1
    print(f"[EP04] Quadros 540x960 renderizados: {res['frames_renderizados']} em {res['duracao_render_s']}s")

    # 2.5. Queima legendas brancas bold com contorno preto em linha unica travada (16.5% da base)
    n_caps = aplicar_legendas_fixas(frames_dir, frames_to_render, EP_DIR / "timestamps.json")
    print(f"[EP04] Legendas fixas aplicadas em {n_caps} quadros (linha unica a 16.5% da base)")

    # 3. Gera contact_sheet_60s.png na raiz do episodio
    sheet_path = gerar_folha_60s(frames_dir, EP_DIR / "contact_sheet_60s.png")
    print(f"[EP04] Folha de contato 60s gerada: {sheet_path}")

    if args.sheet_60s:
        return 0

    # 4. Muxa MP4 540x960 @ 30 fps com audio/mix_final.wav (Orus + Whisper + cama/SFX)
    audio_wav = EP_DIR / "audio" / "mix_final.wav"
    out_mp4 = out_dir / "ep04_60s_540x960.mp4"

    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-framerate", "30",
        "-i", str(frames_dir / "f_%04d.jpg"),
    ]
    if audio_wav.is_file():
        cmd += ["-i", str(audio_wav), "-map", "0:v:0", "-map", "1:a:0", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest"]
    else:
        cmd += ["-an"]

    cmd += [
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium", "-crf", "18",
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True)
    print(f"[EP04] MP4 60s gerado: {out_mp4} (audio={audio_wav.name if audio_wav.is_file() else 'nenhum'})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
