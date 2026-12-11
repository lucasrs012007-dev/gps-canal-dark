#!/usr/bin/env python3
"""Renderizador da demo de validacao de 12s (540x960 @ 30 fps) para ep04_efeito_espinho.

Gera:
  1. 360 quadros em 540x960 (out/frames_demo/) via motor oficial fabrica_v2/engine/render.py
  2. MP4 da demo em out/demo_12s_540x960.mp4 (usando audio/mix_final.wav se sintetizado
     com Gemini Orus, ou audio/sfx_bed_demo.wav para validacao visual imediata)
  3. Folha de contato 3x2 com 6 quadros-chave da demo em contact_sheet_demo.png
     na raiz da pasta do episodio para revisao critica antes do 60s / Turbo 1080p.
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

# 6 quadros-chave cobrindo todos os 6 planos das 3 cenas (12s @ 30 fps)
SIX_KEYFRAMES: list[tuple[int, str]] = [
    (12, "Q1 | 0.40s | Cena 1A: Avenida ensolarada"),
    (84, "Q2 | 2.80s | Cena 1B: Espinho no volante"),
    (144, "Q3 | 4.80s | Cena 2A: Cidade colorida"),
    (208, "Q4 | 6.93s | Cena 2B: Chefe + PARE + batida"),
    (272, "Q5 | 9.07s | Cena 3A: Cinto + sorriso"),
    (316, "Q6 | 10.53s | Cena 3B: Acelerando + batida fundo"),
]


def _load_font(size: int, candidates: list[str] | None = None) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for p in (candidates or FONT_CANDIDATES):
        if pathlib.Path(p).is_file():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def _carregar_blocos_legenda(ts_path: pathlib.Path) -> tuple[list[dict], float, float]:
    """Le blocos de legenda e baseline vertical travada (15% a 18% da base) de timestamps.json."""
    data = json.loads(ts_path.read_text(encoding="utf-8"))
    blocos = data.get("blocos_legenda") or data.get("blocos") or []
    cfg = data.get("legenda_config") or {}
    y_baseline_ratio = float(cfg.get("y_baseline_ratio", 0.848))
    fps = float(data.get("fps", 30.0))
    return blocos, y_baseline_ratio, fps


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
    blocos, y_baseline_ratio, fps = _carregar_blocos_legenda(ts_path)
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

        # Mantem sempre em linha unica fixa sem subir ou descer entre cenas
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
        # Sombra projetada sutil + contorno preto grosso + preenchimento branco puro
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


def gerar_folha_6_quadros(frames_dir: pathlib.Path, out_png: pathlib.Path) -> pathlib.Path:
    """Monta contact_sheet_demo.png (grade 3x2 nitida com 6 quadros-chave da demo)."""
    tiles: list[tuple[Image.Image, str]] = []
    for fidx, label in SIX_KEYFRAMES:
        fp = frames_dir / f"f_{fidx:04d}.jpg"
        if not fp.is_file():
            raise FileNotFoundError(f"Quadro-chave ausente para folha de contato: {fp}")
        tiles.append((Image.open(fp).convert("RGB"), label))

    tw, th = tiles[0][0].size
    pad = 16
    bar_h = 38
    header_h = 54
    cols, rows = 3, 2

    W = cols * tw + (cols + 1) * pad
    H = header_h + rows * (th + bar_h) + (rows + 1) * pad
    sheet = Image.new("RGB", (W, H), (22, 26, 34))
    draw = ImageDraw.Draw(sheet)

    title_font = _load_font(24)
    label_font = _load_font(18)
    draw.text(
        (pad, 14),
        "EP04 EFEITO ESPINHO - DEMO VALIDACAO 12s V2 (540x960, 99% RICKS CLIPS THREE.JS)",
        fill=(248, 248, 245),
        font=title_font,
    )

    for i, (im, label) in enumerate(tiles):
        col = i % cols
        row = i // cols
        x0 = pad + col * (tw + pad)
        y0 = header_h + pad + row * (th + bar_h + pad)
        draw.rectangle([x0, y0, x0 + tw, y0 + bar_h], fill=(36, 44, 58))
        draw.text((x0 + 10, y0 + 8), label, fill=(244, 239, 230), font=label_font)
        sheet.paste(im, (x0, y0 + bar_h))

    out_png.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(out_png, format="PNG")
    return out_png


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Renderiza demo 12s em 540x960 + contact_sheet_demo.png.")
    parser.add_argument("--workers", type=int, default=2, help="Numero de workers Playwright (padrao: 2).")
    parser.add_argument("--sheet-only", action="store_true", help="Renderiza apenas os 6 quadros-chave + folha.")
    parser.add_argument("--skip-preflight", action="store_true", help="Pula preflight (somente com --sheet-only).")
    args = parser.parse_args(argv)

    out_dir = EP_DIR / "out"
    frames_dir = out_dir / "frames_demo"
    frames_dir.mkdir(parents=True, exist_ok=True)

    # 1. Preflight deterministico 100% dos 360 quadros (zero erro JS/console)
    if not (args.sheet_only and args.skip_preflight):
        pre = engine_render.run_3d_preflight(EP_DIR)
        if not pre.get("ok"):
            print("[EP04][ERRO] Preflight falhou:", pre.get("erros"), file=sys.stderr)
            return 1
        print(f"[EP04] Preflight OK: {pre['frames_verificados']}/{pre['total_frames']} quadros em {pre['duracao_s']}s")

    # 2. Captura em 540x960
    if args.sheet_only:
        frames_to_render = [idx for idx, _ in SIX_KEYFRAMES]
    else:
        frames_to_render = list(range(360))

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

    # 3. Gera contact_sheet_demo.png na pasta do episodio
    sheet_path = gerar_folha_6_quadros(frames_dir, EP_DIR / "contact_sheet_demo.png")
    print(f"[EP04] Folha de contato gerada: {sheet_path}")

    if args.sheet_only:
        return 0

    # 4. Muxa MP4 540x960 @ 30 fps com audio (Orus mix_final.wav se existir, senao sfx_bed_demo.wav)
    audio_wav = EP_DIR / "audio" / "mix_final.wav"
    if not audio_wav.is_file():
        audio_wav = EP_DIR / "audio" / "sfx_bed_demo.wav"
    out_mp4 = out_dir / "demo_12s_540x960.mp4"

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
    print(f"[EP04] MP4 da demo 12s gerado: {out_mp4} (audio={audio_wav.name if audio_wav.is_file() else 'nenhum'})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
