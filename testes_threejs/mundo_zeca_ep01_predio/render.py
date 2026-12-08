#!/usr/bin/env python3
"""
Renderizador headless deterministico (Playwright + Chromium WebGL SwiftShader + FFmpeg)
para testes_threejs/mundo_zeca_ep01_predio/ (duracao dinamica sincronizada via timestamps.json @ 30 fps).

Inclui preflight obrigatorio de varredura de 100% dos quadros sem captura de imagem e trava exata
de quadros no FFmpeg (assert de contagem + aresample/apad/atrim + -frames:v).

Uso:
  python3 render.py --mode preflight             # varredura JS/WebGL nos N quadros (0..N-1) sem captura de imagem
  python3 render.py --mode compare               # 540x960 -> out/folha_comparativa_mundo_zeca_ep01.png (12 pares vs refs/)
  python3 render.py --mode final --workers 2     # preflight automatico + 1080x1920 -> out/mundo_zeca_ep01_predio_1080x1920.mp4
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
REFS_DIR = BASE.parent / "demo_01_palito_3d" / "refs"
OUT_DIR = BASE / "out"
OUT_DIR.mkdir(parents=True, exist_ok=True)
AUDIO_WAV = BASE / "audio" / "mix_final.wav"
TS_JSON = BASE / "timestamps.json"

PREFLIGHT_W = 180
PREFLIGHT_H = 320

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


def worker_preflight_range(
    port: int,
    w: int,
    h: int,
    frames: list[int],
    expected_total: int,
    stop_event: threading.Event,
    batch_size: int = 20,
) -> tuple[int, list[str]]:
    errors: list[str] = []
    checked = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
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
                    print("PREFLIGHT ERRORS BEFORE TIMEOUT:", "\n".join(errors), flush=True)
                stop_event.set()
                raise

            meta = page.evaluate("() => window.__META__")
            got_total = int(meta.get("totalFrames", -1))
            if got_total != expected_total:
                errors.append(f"PREFLIGHT META MISMATCH: totalFrames={got_total}, esperado={expected_total}")
                stop_event.set()
                return checked, errors
            if not meta.get("fontsLoaded"):
                errors.append("WARN: Poppins ExtraBold font check returned false")
            if errors:
                stop_event.set()
                return checked, errors

            js_batch_runner = """
            (batch) => {
              for (let i = 0; i < batch.length; i++) {
                const f = batch[i];
                try {
                  window.renderFrame(f);
                } catch (err) {
                  return {
                    ok: false,
                    frame: f,
                    message: err && err.stack ? String(err.stack) : String(err),
                  };
                }
              }
              return { ok: true, count: batch.length };
            }
            """

            for start in range(0, len(frames), batch_size):
                if stop_event.is_set():
                    break
                batch = frames[start:start + batch_size]
                res = page.evaluate(js_batch_runner, batch)
                if not res.get("ok"):
                    errors.append(f"PREFLIGHT FRAME {res.get('frame')} ERROR: {res.get('message')}")
                    stop_event.set()
                    break
                if errors:
                    errors.append(f"PREFLIGHT BATCH [{batch[0]}..{batch[-1]}] DETECTOU ERRO NO BROWSER")
                    stop_event.set()
                    break
                checked += int(res.get("count", 0))
                if checked % 200 == 0 or checked == len(frames):
                    print(f"  preflight [{frames[0]}..{frames[-1]}]: {checked}/{len(frames)} quadros OK", flush=True)
        finally:
            browser.close()
    return checked, errors


def run_preflight_all_frames(
    total_frames: int,
    workers: int = 1,
    w: int = PREFLIGHT_W,
    h: int = PREFLIGHT_H,
) -> None:
    if total_frames <= 0:
        raise SystemExit(f"PREFLIGHT ERRO: total_quadros invalido ({total_frames})")

    n_workers = max(1, min(workers, total_frames))
    all_frames = list(range(total_frames))
    chunk = (total_frames + n_workers - 1) // n_workers
    buckets = [all_frames[i:i + chunk] for i in range(0, total_frames, chunk)]
    stop_event = threading.Event()

    httpd, port = start_local_server(BASE)
    t0 = time.time()
    print(
        f"Preflight: validando todos os {total_frames} quadros (0..{total_frames - 1}) "
        f"em {w}x{h} sem captura de imagem com {len(buckets)} worker(s) (porta {port})...",
        flush=True,
    )
    all_errors: list[str] = []
    total_checked = 0
    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=len(buckets)) as ex:
            futs = [
                ex.submit(worker_preflight_range, port, w, h, b, total_frames, stop_event)
                for b in buckets
            ]
            for fut in concurrent.futures.as_completed(futs):
                checked, errs = fut.result()
                total_checked += checked
                all_errors.extend(errs)
    finally:
        httpd.shutdown()

    elapsed = time.time() - t0
    if all_errors or total_checked != total_frames:
        print(
            f"PREFLIGHT FALHOU apos {elapsed:.1f}s ({total_checked}/{total_frames} quadros validados):",
            flush=True,
        )
        for e in all_errors[:20]:
            print(" ", e, flush=True)
        if not all_errors and total_checked != total_frames:
            print(f"  Contagem divergente: {total_checked} != {total_frames}", flush=True)
        raise SystemExit(1)

    print(
        f"PREFLIGHT OK: {total_checked}/{total_frames} quadros (0..{total_frames - 1}) "
        f"validados em {elapsed:.1f}s ({total_checked / max(elapsed, 0.1):.1f} fps, 0 erros)",
        flush=True,
    )


def worker_render_range(port: int, w: int, h: int, frames: list[int], out_frames: pathlib.Path) -> list[str]:
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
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
                errors.append("WARN: Poppins ExtraBold font check returned false")

            for idx, f in enumerate(frames, 1):
                b64 = page.evaluate("(n) => window.captureFrame(n, 0.94)", f)
                out_jpg = out_frames / f"f_{f:04d}.jpg"
                out_jpg.write_bytes(base64.b64decode(b64))
                if idx % 30 == 0 or idx == len(frames):
                    print(f"  worker [{frames[0]}..]: {idx}/{len(frames)} quadros", flush=True)
        finally:
            browser.close()
    return errors


def make_contact_sheet(
    frame_dir: pathlib.Path,
    items: list[tuple[int, str]],
    out_path: pathlib.Path,
    cols: int,
    tile_w: int = 270,
    tile_h: int = 480,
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
        label = f"f{f:04d} ({f/30:.2f}s) {tag}".strip()
        draw.rectangle([x + 4, y + 4, x + tile_w - 4, y + 28], fill=(6, 5, 1))
        draw.text((x + 8, y + 8), label, fill=(255, 224, 90))

    sheet.save(out_path, optimize=True)
    print(f"Folha de contato salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(items)} quadros)")


def get_compare_pairs(ts: dict) -> list[tuple[str, int, str]]:
    m = ts["marcos_quadros"]
    shots_by_id = {s["id"]: s for s in ts["planos"]}

    def at(shot_id: str, ratio: float = 0.45) -> int:
        s = shots_by_id[shot_id]
        return min(s["f1"] - 1, max(s["f0"], int(round(s["f0"] + (s["f1"] - s["f0"]) * ratio))))

    return [
        ("ref_07_v2_medio_externo.png",      0,                                       "S01 Gancho f0: Zeca na porta do predio"),
        ("ref_03_v1_profundidade_ponte.png", at("S02_aberto_fachada_rua", 0.50),      "S02 Aberto fachada do predio + rua"),
        ("ref_05_v1_placa_personagem.png",   at("S04_sacada_dona_marta", 0.45),       "S04 Sacada 3o andar: Dona Marta + frigideira"),
        ("ref_10_v2_detalhe_placa_dof.png",  at("S05_heroi_frigideira_ima_dof", 0.55),"S05 Heroi DoF: Frigideira + Superima 3D"),
        ("ref_12_v2_gestos_letreiro.png",    at("S07_portaria_seu_antonio", 0.48),    "S07 Portaria: Seu Antonio + cafe + Zeca atras"),
        ("ref_05_v1_placa_personagem.png",   at("S10_mirante_turista", 0.55),         "S10 Mirante topo: Turista + moeda alta escala"),
        ("ref_10_v2_detalhe_placa_dof.png",  at("S11_detalhe_moeda_dof", 0.45),       "S11 Moeda 3D limpa DoF (zero tubo translucido)"),
        ("ref_08_v2_aberto_estrada.png",     at("S13_aberto_rua_zeca_aura", 0.55),    "S13 Aberto avenida: Zeca entrando + banana"),
        ("ref_06_v1_close_rosto.png",        min(m["f_casca"] - 4, m["f_lenda"] + 7), "S15 Close speedlines c/ respiro no topo!"),
        ("ref_11_v2_carro_acao.png",         at("S17_aberto_escorregao_caos", 0.45),  "S17 Escorregao comico + moeda + frigideira"),
        ("ref_04_v1_chicote_velocidade.png", at("S18_detalhe_oculos_voando", 0.40),   "S18 Oculos escuros 3D voando em DoF"),
        ("ref_01_v1_medio_acao.png",         at("S22_cta_zeca_camera", 0.45),         "S22 CTA: Zeca olha pra camera + convite"),
    ]


def build_compare_sheet(frame_dir: pathlib.Path, ts: dict, out_path: pathlib.Path, tile_w: int = 340, tile_h: int = 604) -> None:
    pairs = get_compare_pairs(ts)
    pair_cols = 2
    pair_rows = (len(pairs) + pair_cols - 1) // pair_cols
    inner_gap = 6
    outer_pad = 14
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
        "MUNDO DO ZECA EP1 (540x960): ESQUERDA = REF REAL (Ricks Clips refs/)  |  DIREITA = EP1 PREDIO DO ZECA (12 quadros-chave)",
        fill=(255, 232, 120),
    )

    for idx, (ref_name, fnum, desc) in enumerate(pairs):
        r, c = divmod(idx, pair_cols)
        px = outer_pad + c * (pair_w + outer_pad)
        py = 46 + outer_pad + r * (pair_h + outer_pad)

        draw.rectangle([px, py, px + pair_w, py + hdr_h - 4], fill=(28, 35, 52))
        draw.text((px + 10, py + 9), f"#{idx+1:02d}  {desc}", fill=(240, 244, 252))

        ref_im = Image.open(REFS_DIR / ref_name).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        v2_im = Image.open(frame_dir / f"f_{fnum:04d}.jpg").convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)

        y_img = py + hdr_h
        sheet.paste(ref_im, (px, y_img))
        sheet.paste(v2_im, (px + tile_w + inner_gap, y_img))

        draw.rectangle([px + 6, y_img + 6, px + 188, y_img + 28], fill=(12, 14, 20))
        draw.text((px + 12, y_img + 11), f"REF: {ref_name[:22]}", fill=(140, 220, 255))

        vx = px + tile_w + inner_gap
        draw.rectangle([vx + 6, y_img + 6, vx + 196, y_img + 28], fill=(12, 14, 20))
        draw.text((vx + 12, y_img + 11), f"MZ-EP1: f{fnum:04d} ({fnum/30:.2f}s)", fill=(150, 255, 160))

    sheet.save(out_path, optimize=True)
    print(f"Folha comparativa salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(pairs)} pares)")


def encode_mp4(
    frame_dir: pathlib.Path,
    out_mp4: pathlib.Path,
    total_frames: int,
    fps: int = 30,
    crf: int = 18,
) -> None:
    expected_names = {f"f_{f:04d}.jpg" for f in range(total_frames)}
    actual_files = sorted(frame_dir.glob("f_*.jpg"))
    actual_names = {p.name for p in actual_files}
    missing = sorted(expected_names - actual_names)
    extra = sorted(actual_names - expected_names)
    assert not missing and not extra and len(actual_files) == total_frames, (
        f"Contagem de quadros invalida em {frame_dir}: esperado={total_frames} (0..{total_frames - 1}), "
        f"encontrado={len(actual_files)}, faltando={missing[:5]}, sobrando={extra[:5]}"
    )
    small = [p.name for p in actual_files if p.stat().st_size <= 2000]
    assert not small, f"Quadros corrompidos ou vazios em {frame_dir}: {small[:5]}"

    audio_sr = 48000
    exact_samples = int(round(total_frames * audio_sr / fps))
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-framerate", str(fps),
        "-start_number", "0",
        "-i", str(frame_dir / "f_%04d.jpg"),
        "-i", str(AUDIO_WAV),
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
        "-pix_fmt", "yuv420p", "-r", str(fps),
        "-frames:v", str(total_frames),
        "-af", f"aresample={audio_sr},apad,atrim=start_sample=0:end_sample={exact_samples}",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(audio_sr),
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
    got_frames = int(v.get("nb_frames", 0))
    assert got_frames == total_frames, (
        f"FFmpeg gerou {got_frames} quadros em {out_mp4.name}, esperado exatamente {total_frames}"
    )
    d = float(probe["format"]["duration"])
    size_mb = int(probe["format"]["size"]) / (1024 * 1024)
    print(
        f"MP4 OK: {out_mp4.name} | {v['width']}x{v['height']} @ {v['r_frame_rate']} "
        f"| frames={got_frames} | dur={d:.3f}s | {size_mb:.2f} MiB | audio={a['codec_name']}"
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["preflight", "compare", "final"], required=True)
    ap.add_argument("--workers", type=int, default=min(2, os.cpu_count() or 2))
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--max-frames", type=int, default=0)
    ap.add_argument("--keep-frames", action="store_true")
    ap.add_argument("--skip-preflight", action="store_true")
    args = ap.parse_args()

    ts = json.loads(TS_JSON.read_text(encoding="utf-8"))
    total_frames = int(ts["total_quadros"])
    fps = int(ts.get("fps", 30))

    if args.mode == "preflight":
        run_preflight_all_frames(total_frames, workers=max(1, args.workers))
        return

    w, h = (540, 960) if args.mode == "compare" else (1080, 1920)
    frame_dir = OUT_DIR / f"frames_{w}x{h}"

    if args.mode == "compare":
        target_frames = [f for _, f, _ in get_compare_pairs(ts)]
    else:
        target_frames = list(range(total_frames))

    if args.resume and frame_dir.exists():
        pending = [
            f for f in target_frames
            if not ((frame_dir / f"f_{f:04d}.jpg").is_file() and (frame_dir / f"f_{f:04d}.jpg").stat().st_size > 2000)
        ]
    else:
        pending = list(target_frames)

    if args.max_frames > 0:
        pending = pending[: args.max_frames]

    if args.mode == "final" and pending and not args.skip_preflight:
        run_preflight_all_frames(total_frames, workers=max(1, args.workers))

    if frame_dir.exists() and not args.resume:
        shutil.rmtree(frame_dir)
    frame_dir.mkdir(parents=True, exist_ok=True)

    if pending:
        httpd, port = start_local_server(BASE)
        t0 = time.time()
        buckets = [pending[i::args.workers] for i in range(args.workers) if pending[i::args.workers]]
        flat_buckets = [f for b in buckets for f in b]
        assert len(flat_buckets) == len(pending) and set(flat_buckets) == set(pending), (
            f"Particao de workers inconsistente: len={len(flat_buckets)} vs esperado={len(pending)}"
        )

        print(f"Renderizando {len(pending)} quadros pendentes em {w}x{h} com {len(buckets)} workers (porta {port})...")
        all_errors = []
        try:
            with concurrent.futures.ThreadPoolExecutor(max_workers=len(buckets)) as ex:
                futs = [ex.submit(worker_render_range, port, w, h, b, frame_dir) for b in buckets]
                for fut in concurrent.futures.as_completed(futs):
                    all_errors.extend(fut.result())
        finally:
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
        build_compare_sheet(frame_dir, ts, OUT_DIR / "folha_comparativa_mundo_zeca_ep01.png")
    else:
        assert len(target_frames) == total_frames and set(target_frames) == set(range(total_frames)), (
            f"target_frames invalido: esperado 0..{total_frames - 1}"
        )
        items_1fps = [(f, "") for f in range(0, total_frames, fps)]
        make_contact_sheet(frame_dir, items_1fps, OUT_DIR / "folha_contato_1fps_1080.png", cols=9, tile_w=240, tile_h=427)
        encode_mp4(frame_dir, OUT_DIR / "mundo_zeca_ep01_predio_1080x1920.mp4", total_frames=total_frames, fps=fps, crf=18)

    if not args.keep_frames:
        shutil.rmtree(frame_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
