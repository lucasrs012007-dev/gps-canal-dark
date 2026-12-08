#!/usr/bin/env python3
"""
Renderizador headless deterministico (Playwright + Chromium WebGL SwiftShader + FFmpeg)
para testes_threejs/demo_01_palito_3d/.

Uso:
  python3 render.py --mode draft   # 540x960 + folhas de contato (2fps + cortes) + preview MP4
  python3 render.py --mode final   # 1080x1920 + MP4 final + folha de contato final
"""
import argparse
import base64
import concurrent.futures
import functools
import http.server
import json
import os
import pathlib
import shutil
import socketserver
import subprocess
import threading
import time

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

BASE = pathlib.Path(__file__).resolve().parent
OUT_DIR = BASE / "out"
OUT_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_WAV = BASE / "audio" / "mix_final.wav"
TS_JSON = BASE / "timestamps.json"

CHROME_ARGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


class ThreadedServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_local_server(directory: pathlib.Path):
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = ThreadedServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def worker_render_range(port: int, w: int, h: int, frames: list[int], out_frames: pathlib.Path) -> list[str]:
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        context = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
        page = context.new_page()
        page.on("pageerror", lambda err: errors.append(f"PAGEERROR: {err}"))
        page.on("console", lambda msg: errors.append(f"CONSOLE[{msg.type}]: {msg.text}") if msg.type == "error" else None)

        url = f"http://127.0.0.1:{port}/player.html?w={w}&h={h}"
        page.goto(url, wait_until="load")
        try:
            page.wait_for_function("() => window.__READY__ === true", timeout=60000)
        except Exception:
            if errors:
                print("WORKER ERRORS BEFORE TIMEOUT:", "\n".join(errors), flush=True)
            raise
        meta = page.evaluate("() => window.__META__")
        if not meta.get("fontsLoaded"):
            errors.append("WARN: Poppins Bold font check returned false")

        for idx, f in enumerate(frames, 1):
            b64 = page.evaluate("(n) => window.captureFrame(n, 0.94)", f)
            out_jpg = out_frames / f"f_{f:04d}.jpg"
            out_jpg.write_bytes(base64.b64decode(b64))
            if idx % 50 == 0 or idx == len(frames):
                print(f"  worker [{frames[0]}..]: {idx}/{len(frames)} quadros", flush=True)

        browser.close()
    return errors


def make_contact_sheet(
    frame_dir: pathlib.Path,
    items: list[tuple[int, str]],
    out_path: pathlib.Path,
    cols: int,
    tile_w: int = 360,
    tile_h: int = 640,
) -> None:
    rows = (len(items) + cols - 1) // cols
    pad = 8
    sheet_w = cols * tile_w + (cols + 1) * pad
    sheet_h = rows * tile_h + (rows + 1) * pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (12, 16, 24))
    draw = ImageDraw.Draw(sheet)

    for i, (f, tag) in enumerate(items):
        fp = frame_dir / f"f_{f:04d}.jpg"
        im = Image.open(fp).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        x = pad + (i % cols) * (tile_w + pad)
        y = pad + (i // cols) * (tile_h + pad)
        sheet.paste(im, (x, y))
        label = f"f{f:03d} ({f/30:.2f}s) {tag}".strip()
        draw.rectangle([x + 4, y + 4, x + tile_w - 4, y + 30], fill=(6, 5, 1))
        draw.text((x + 10, y + 9), label, fill=(255, 224, 90))

    sheet.save(out_path, optimize=True)
    print(f"Folha de contato salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(items)} quadros)")


def build_contact_sheets(frame_dir: pathlib.Path, ts: dict, suffix: str) -> None:
    # 1. 2 quadros por segundo (20 quadros: 0, 15, 30, ..., 285)
    items_2fps = [(f, "") for f in range(0, 300, 15)]
    make_contact_sheet(
        frame_dir, items_2fps, OUT_DIR / f"folha_contato_2fps{suffix}.png",
        cols=5, tile_w=360, tile_h=640,
    )

    # 2. Quadros em volta de CADA corte/transicao (antes, durante e depois)
    m = ts["marcos_quadros"]
    fp, fs, fl, f63, fe, fa, fm = (
        m["f_ponte"], m["f_sabe"], m["f_long"], m["f_1963"],
        m["f_esquilos"], m["f_atrop"], m["f_miniponte"],
    )
    cut_items = [
        (0, "S1_f0"), (18, "S1_pre"), (20, "S1_rush"), (21, "S1_end"), (22, "S2_in"), (27, "S2_brake"),
        (59, "S2_end"), (60, "S3_whip0"), (63, "S3_whipM"), (67, "S3_whipE"), (68, "S4_in"), (82, "S4_blink"),
        (96, "S4_end"), (97, "S5_cut"), (110, "S5_blink"), (127, "S5_end"), (128, "S6_cut"), (150, "S6_mid"),
        (170, "S6_end"), (171, "S7_zoom0"), (173, "S7_zoomM"), (176, "S7_close"), (184, "S7_lines"), (199, "S7_end"),
        (200, "S8_whip0"), (204, "S8_whipM"), (208, "S9_in"), (225, "S9_end"), (228, "S10_diss"), (231, "S11_in"),
    ]
    make_contact_sheet(
        frame_dir, cut_items, OUT_DIR / f"folha_contato_cortes{suffix}.png",
        cols=6, tile_w=320, tile_h=568,
    )


def encode_mp4(frame_dir: pathlib.Path, out_mp4: pathlib.Path, crf: int = 18) -> None:
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-framerate", "30",
        "-i", str(frame_dir / "f_%04d.jpg"),
        "-i", str(AUDIO_WAV),
        "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
        "-pix_fmt", "yuv420p", "-r", "30",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest", "-t", "10.000",
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True)
    probe = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size",
        "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames",
        "-of", "json", str(out_mp4),
    ], text=True))
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
    dur = float(probe["format"]["duration"])
    size_mb = int(probe["format"]["size"]) / (1024 * 1024)
    print(
        f"MP4 OK: {out_mp4.name} | {v['width']}x{v['height']} @ {v['r_frame_rate']} "
        f"| frames={v.get('nb_frames')} | dur={dur:.3f}s | {size_mb:.2f} MiB | audio={a['codec_name']}"
    )


def get_cut_items():
    return [
        (0, "S1_f0"), (18, "S1_pre"), (20, "S1_rush"), (21, "S1_end"), (22, "S2_in"), (27, "S2_brake"),
        (59, "S2_end"), (60, "S3_whip0"), (63, "S3_whipM"), (67, "S3_whipE"), (68, "S4_in"), (82, "S4_blink"),
        (96, "S4_end"), (97, "S5_cut"), (110, "S5_blink"), (127, "S5_end"), (128, "S6_cut"), (150, "S6_mid"),
        (170, "S6_end"), (171, "S7_zoom0"), (173, "S7_zoomM"), (176, "S7_close"), (184, "S7_lines"), (199, "S7_end"),
        (200, "S8_whip0"), (204, "S8_whipM"), (208, "S9_in"), (225, "S9_end"), (228, "S10_diss"), (231, "S11_in"),
    ]


def build_compare_sheet(frame_dir: pathlib.Path, out_path: pathlib.Path, tile_w: int = 360, tile_h: int = 640) -> None:
    refs_dir = BASE / "refs"
    pairs = [
        ("ref_07_v2_medio_externo.png",   0,   "t=0.0s (f000) | S1 Gancho medio + ceu + legenda"),
        ("ref_10_v2_detalhe_placa_dof.png", 30, "t=1.0s (f030) | S2 Heroi 3D + placa + DoF"),
        ("ref_04_v1_chicote_velocidade.png", 64, "t=2.13s (f064) | S3 Chicote borrado"),
        ("ref_08_v2_aberto_estrada.png",  75,  "t=2.5s (f075) | S4 Plano aberto externo"),
        ("ref_12_v2_gestos_letreiro.png", 135, "t=4.5s (f135) | S6 2 bonecos assimetricos + placa"),
        ("ref_01_v1_medio_acao.png",      165, "t=5.5s (f165) | S6 Atuacao preocupada + push-in"),
        ("ref_06_v1_close_rosto.png",     177, "t=5.9s (f177) | S7 Close rosto + speedlines"),
        ("ref_11_v2_carro_acao.png",      210, "t=7.0s (f210) | S9 Carro 3D + esquilo na rua"),
        ("ref_03_v1_profundidade_ponte.png", 255, "t=8.5s (f255) | S11 Giro final ponte + esquilo"),
        ("ref_05_v1_placa_personagem.png", 285, "t=9.5s (f285) | S11 Fim limpo (placa unica, zero bug)"),
    ]

    pair_cols = 2
    pair_rows = (len(pairs) + pair_cols - 1) // pair_cols
    inner_gap = 6
    outer_pad = 16
    hdr_h = 34
    pair_w = tile_w * 2 + inner_gap
    pair_h = tile_h + hdr_h

    sheet_w = pair_cols * pair_w + (pair_cols + 1) * outer_pad
    sheet_h = pair_rows * pair_h + (pair_rows + 1) * outer_pad + 46
    sheet = Image.new("RGB", (sheet_w, sheet_h), (15, 18, 26))
    draw = ImageDraw.Draw(sheet)

    draw.rectangle([0, 0, sheet_w, 42], fill=(24, 30, 44))
    draw.text(
        (outer_pad, 14),
        "AUDITORIA COMPARATIVA (540x960): ESQUERDA = REFERENCIA REAL (refs/ Ricks Clips)   |   DIREITA = DEMO 01 V2",
        fill=(255, 232, 120),
    )

    for idx, (ref_name, fnum, desc) in enumerate(pairs):
        r, c = divmod(idx, pair_cols)
        px = outer_pad + c * (pair_w + outer_pad)
        py = 46 + outer_pad + r * (pair_h + outer_pad)

        # Cabecalho do par
        draw.rectangle([px, py, px + pair_w, py + hdr_h - 4], fill=(28, 35, 52))
        draw.text((px + 10, py + 9), f"#{idx+1:02d}  {desc}", fill=(240, 244, 252))

        ref_im = Image.open(refs_dir / ref_name).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        v2_im = Image.open(frame_dir / f"f_{fnum:04d}.jpg").convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)

        y_img = py + hdr_h
        sheet.paste(ref_im, (px, y_img))
        sheet.paste(v2_im, (px + tile_w + inner_gap, y_img))

        # Etiquetas claras em cada quadro
        draw.rectangle([px + 6, y_img + 6, px + 185, y_img + 28], fill=(12, 14, 20))
        draw.text((px + 12, y_img + 11), f"REF: {ref_name[:22]}", fill=(140, 220, 255))

        vx = px + tile_w + inner_gap
        draw.rectangle([vx + 6, y_img + 6, vx + 160, y_img + 28], fill=(12, 14, 20))
        draw.text((vx + 12, y_img + 11), f"V2: f{fnum:03d} ({fnum/30:.2f}s)", fill=(150, 255, 160))

    sheet.save(out_path, optimize=True)
    print(f"Folha comparativa salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(pairs)} pares)")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["compare", "sheet", "draft", "final"], required=True)
    ap.add_argument("--workers", type=int, default=min(2, os.cpu_count() or 2))
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--max-frames", type=int, default=0)
    ap.add_argument("--keep-frames", action="store_true")
    args = ap.parse_args()

    ts = json.loads(TS_JSON.read_text(encoding="utf-8"))
    w, h = (540, 960) if args.mode in ("compare", "sheet", "draft") else (1080, 1920)
    frame_dir = OUT_DIR / f"frames_{w}x{h}"
    if frame_dir.exists() and not args.resume:
        shutil.rmtree(frame_dir)
    frame_dir.mkdir(parents=True, exist_ok=True)

    if args.mode == "compare":
        target_frames = [0, 30, 64, 75, 135, 165, 177, 210, 255, 285]
    elif args.mode == "sheet":
        target_frames = sorted(set(list(range(0, 300, 15)) + [f for f, _ in get_cut_items()]))
    else:
        target_frames = list(range(300))

    pending = [
        f for f in target_frames
        if not ((frame_dir / f"f_{f:04d}.jpg").is_file() and (frame_dir / f"f_{f:04d}.jpg").stat().st_size > 2000)
    ]
    if args.max_frames > 0:
        pending = pending[: args.max_frames]

    if pending:
        httpd, port = start_local_server(BASE)
        t0 = time.time()
        buckets = [pending[i::args.workers] for i in range(args.workers) if pending[i::args.workers]]

        print(f"Renderizando {len(pending)} quadros pendentes em {w}x{h} com {len(buckets)} workers (porta {port})...")
        all_errors = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=len(buckets)) as ex:
            futs = [ex.submit(worker_render_range, port, w, h, b, frame_dir) for b in buckets]
            for fut in concurrent.futures.as_completed(futs):
                all_errors.extend(fut.result())
        httpd.shutdown()
        elapsed = time.time() - t0
        print(f"{len(pending)} quadros capturados em {elapsed:.1f}s ({len(pending)/max(elapsed,0.1):.2f} fps efetivos)")
        if all_errors:
            print("ERROS DE BROWSER DETECTADOS:")
            for e in all_errors[:20]:
                print(" ", e)
            raise SystemExit(1)

    still_missing = [
        f for f in target_frames
        if not ((frame_dir / f"f_{f:04d}.jpg").is_file() and (frame_dir / f"f_{f:04d}.jpg").stat().st_size > 2000)
    ]
    if still_missing:
        print(f"Lote concluido! Ainda faltam {len(still_missing)} quadros para completar {len(target_frames)}.")
        return

    if args.mode == "compare":
        build_compare_sheet(frame_dir, OUT_DIR / "folha_comparativa_refs_vs_v2.png")
    elif args.mode == "sheet":
        build_contact_sheets(frame_dir, ts, "_540_v2")
    elif args.mode == "draft":
        build_contact_sheets(frame_dir, ts, "_540")
        encode_mp4(frame_dir, OUT_DIR / "preview_540x960.mp4", crf=22)
    else:
        build_contact_sheets(frame_dir, ts, "_1080")
        encode_mp4(frame_dir, OUT_DIR / "demo_01_palito_3d_1080x1920.mp4", crf=18)

    if not args.keep_frames:
        shutil.rmtree(frame_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
