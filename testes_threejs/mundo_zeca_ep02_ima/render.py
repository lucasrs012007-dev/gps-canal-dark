#!/usr/bin/env python3
"""
Renderizador headless deterministico (Playwright + Chromium WebGL SwiftShader + FFmpeg)
para testes_threejs/mundo_zeca_ep02_ima/ ("Mundo do Zeca Ep 2 - Poderes do Superima").

Suporta preflight obrigatorio de 100% dos quadros, folha comparativa 540x960,
render final monolitico (Plano B) e pipeline Turbo em shards paralelos (--mode shard / --mode merge)
com trava exata de quadros e audio sincronizado via FFmpeg.

Uso:
  python3 render.py --mode preflight --workers 2
  python3 render.py --mode compare --workers 2
  python3 render.py --mode final --workers 2
  python3 render.py --mode shard --shard-index 0 --shard-total 6 --workers 3
  python3 render.py --mode merge --shard-total 6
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
DEFAULT_OUT_DIR = BASE / "out"
AUDIO_WAV = BASE / "audio" / "mix_final.wav"
TS_JSON = BASE / "timestamps.json"
FINAL_MP4_NAME = "mundo_zeca_ep02_ima_1080x1920.mp4"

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


def compute_shard_slice(total_frames: int, shard_index: int, shard_total: int) -> tuple[int, int, int]:
    """Particao contigua deterministica [start, end) com cobertura exata de 0..total_frames-1."""
    if shard_total < 1:
        raise ValueError(f"shard_total invalido: {shard_total}")
    if shard_index < 0 or shard_index >= shard_total:
        raise ValueError(f"shard_index {shard_index} fora do intervalo 0..{shard_total - 1}")
    base, rem = divmod(total_frames, shard_total)
    start = shard_index * base + min(shard_index, rem)
    count = base + (1 if shard_index < rem else 0)
    end = start + count
    return start, end, count


def ffprobe_media(media_path: pathlib.Path) -> dict:
    return json.loads(subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size",
        "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames",
        "-of", "json", str(media_path),
    ], text=True))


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


def render_frame_list(frames: list[int], w: int, h: int, frame_dir: pathlib.Path, workers: int) -> None:
    if not frames:
        return
    httpd, port = start_local_server(BASE)
    t0 = time.time()
    n_workers = max(1, min(workers, len(frames)))
    buckets = [frames[i::n_workers] for i in range(n_workers) if frames[i::n_workers]]
    flat_buckets = [f for b in buckets for f in b]
    assert len(flat_buckets) == len(frames) and set(flat_buckets) == set(frames), (
        f"Particao de workers inconsistente: len={len(flat_buckets)} vs esperado={len(frames)}"
    )

    print(f"Renderizando {len(frames)} quadros em {w}x{h} com {len(buckets)} worker(s) (porta {port})...", flush=True)
    all_errors: list[str] = []
    try:
        with concurrent.futures.ThreadPoolExecutor(max_workers=len(buckets)) as ex:
            futs = [ex.submit(worker_render_range, port, w, h, b, frame_dir) for b in buckets]
            for fut in concurrent.futures.as_completed(futs):
                all_errors.extend(fut.result())
    finally:
        httpd.shutdown()

    elapsed = time.time() - t0
    print(
        f"{len(frames)} quadros capturados em {elapsed:.1f}s ({len(frames) / max(elapsed, 0.1):.2f} fps efetivos)",
        flush=True,
    )
    if all_errors:
        print("ERROS DE BROWSER DETECTADOS:", flush=True)
        for e in all_errors[:20]:
            print(" ", e, flush=True)
        raise SystemExit(1)


def make_contact_sheet(
    frame_paths: list[tuple[pathlib.Path, str]],
    out_path: pathlib.Path,
    cols: int,
    tile_w: int = 240,
    tile_h: int = 427,
) -> None:
    rows = (len(frame_paths) + cols - 1) // cols
    pad = 8
    sheet_w = cols * tile_w + (cols + 1) * pad
    sheet_h = rows * tile_h + (rows + 1) * pad
    sheet = Image.new("RGB", (sheet_w, sheet_h), (12, 16, 24))
    draw = ImageDraw.Draw(sheet)

    for i, (fp, label) in enumerate(frame_paths):
        im = Image.open(fp).convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
        x = pad + (i % cols) * (tile_w + pad)
        y = pad + (i // cols) * (tile_h + pad)
        sheet.paste(im, (x, y))
        draw.rectangle([x + 4, y + 4, x + tile_w - 4, y + 28], fill=(6, 5, 1))
        draw.text((x + 8, y + 8), label, fill=(255, 224, 90))

    sheet.save(out_path, optimize=True)
    print(f"Folha de contato salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(frame_paths)} quadros)")


def make_contact_sheet_from_mp4(mp4_path: pathlib.Path, out_path: pathlib.Path, fps: int = 30) -> None:
    tmp_dir = out_path.parent / "_tmp_contact_1fps"
    if tmp_dir.exists():
        shutil.rmtree(tmp_dir)
    tmp_dir.mkdir(parents=True, exist_ok=True)
    try:
        subprocess.run([
            "ffmpeg", "-y", "-v", "error",
            "-i", str(mp4_path),
            "-vf", "fps=1",
            "-q:v", "2",
            str(tmp_dir / "s_%04d.jpg"),
        ], check=True)
        extracted = sorted(tmp_dir.glob("s_*.jpg"))
        assert extracted, f"Nenhum quadro 1fps extraido de {mp4_path}"
        items = [(p, f"t={idx:02d}s (f{idx * fps:04d})") for idx, p in enumerate(extracted)]
        cols = min(7, len(items))
        make_contact_sheet(items, out_path, cols=cols, tile_w=240, tile_h=427)
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


def get_compare_pairs(ts: dict) -> list[tuple[str, int, str]]:
    m = ts["marcos_quadros"]
    shots_by_id = {s["id"]: s for s in ts["planos"]}

    def at(shot_id: str, ratio: float = 0.45) -> int:
        s = shots_by_id[shot_id]
        return min(s["f1"] - 1, max(s["f0"], int(round(s["f0"] + (s["f1"] - s["f0"]) * ratio))))

    return [
        ("ref_07_v2_medio_externo.png",      0,                                          "S01 Gancho f0: Frigideira voando + arcos 2D"),
        ("ref_10_v2_detalhe_placa_dof.png",  at("S02_detalhe_frigideira_arcos", 0.45),   "S02 Detalhe DoF: Frigideira + ovo + arcos 2D"),
        ("ref_05_v1_placa_personagem.png",   at("S04_dona_marta_janela", 0.45),          "S04 Sacada 3o andar: Dona Marta + frigideira"),
        ("ref_04_v1_chicote_velocidade.png", at("S05_talheres_voando_dof", 0.50),        "S05 Talheres cromados voando em DoF"),
        ("ref_11_v2_carro_acao.png",         at("S06_portao_entortando_carro", 0.65),    "S06 Portao entortando + carro azul deslizando"),
        ("ref_08_v2_aberto_estrada.png",     at("S07_aberto_zeca_rindo_caos", 0.55),     "S07 Aberto rua: Zeca rindo + carro deslizando"),
        ("ref_12_v2_gestos_letreiro.png",    at("S09_seu_antonio_lixeira", 0.50),        "S09 Portaria: Seu Antonio + lixeira voadora"),
        ("ref_05_v1_placa_personagem.png",   at("S10_mirante_turista_moeda", 0.55),      "S10 Mirante topo: Turista + moeda 1 REAL"),
        ("ref_06_v1_close_rosto.png",        min(m["f_aura"] - 4, m["f_moeda"] + 7),     "S11 Close aura speedlines + respiro no topo!"),
        ("ref_10_v2_detalhe_placa_dof.png",  at("S12_detalhe_moeda_flutuando", 0.50),    "S12 Macro DoF: Moeda 1 REAL limpa no ar"),
        ("ref_03_v1_profundidade_ponte.png", at("S14_aberto_tudo_vem_junto", 0.55),      "S14 Aberto caos: tudo vem junto pro Zeca!"),
        ("ref_01_v1_medio_acao.png",         at("S15_quarta_parede_panico", 0.50),       "S15 4a parede panico: Zeca olha pra camera!"),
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
        "MUNDO DO ZECA EP2 SUPERIMA (540x960): ESQUERDA = REF REAL (refs/)  |  DIREITA = EP2 10 TESLA (12 quadros-chave)",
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
        draw.text((vx + 12, y_img + 11), f"MZ-EP2: f{fnum:04d} ({fnum/30:.2f}s)", fill=(150, 255, 160))

    sheet.save(out_path, optimize=True)
    print(f"Folha comparativa salva: {out_path} ({sheet.size[0]}x{sheet.size[1]}, {len(pairs)} pares)")


def assert_frame_slice_complete(frame_dir: pathlib.Path, start: int, end: int) -> None:
    expected_count = end - start
    missing = []
    small = []
    for f in range(start, end):
        fp = frame_dir / f"f_{f:04d}.jpg"
        if not fp.is_file():
            missing.append(fp.name)
        elif fp.stat().st_size <= 2000:
            small.append(fp.name)
    assert not missing, (
        f"Quadros faltando em {frame_dir} [{start}..{end - 1}] ({len(missing)}/{expected_count}): {missing[:5]}"
    )
    assert not small, f"Quadros corrompidos ou vazios em {frame_dir}: {small[:5]}"


def encode_shard_chunk(
    frame_dir: pathlib.Path,
    out_chunk: pathlib.Path,
    start: int,
    count: int,
    fps: int = 30,
    crf: int = 18,
) -> None:
    assert_frame_slice_complete(frame_dir, start, start + count)
    out_chunk.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-framerate", str(fps),
        "-start_number", str(start),
        "-i", str(frame_dir / "f_%04d.jpg"),
        "-frames:v", str(count),
        "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
        "-pix_fmt", "yuv420p", "-r", str(fps),
        "-video_track_timescale", "15360",
        "-g", str(fps),
        "-an",
        str(out_chunk),
    ]
    subprocess.run(cmd, check=True)
    probe = ffprobe_media(out_chunk)
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    got_frames = int(v.get("nb_frames", 0))
    assert int(v["width"]) == 1080 and int(v["height"]) == 1920, f"Resolucao invalida no chunk: {v['width']}x{v['height']}"
    assert v["r_frame_rate"] == f"{fps}/1", f"FPS invalido no chunk: {v['r_frame_rate']}"
    assert got_frames == count, f"Chunk {out_chunk.name} gerou {got_frames} quadros, esperado {count}"
    size_kb = int(probe["format"]["size"]) / 1024.0
    print(
        f"SHARD CHUNK OK: {out_chunk.name} | range=[{start}..{start + count - 1}] "
        f"| frames={got_frames}/{count} | {v['width']}x{v['height']} @ {v['r_frame_rate']} | {size_kb:.1f} KiB",
        flush=True,
    )


def merge_shards(
    chunks_dir: pathlib.Path,
    out_mp4: pathlib.Path,
    contact_out: pathlib.Path,
    total_frames: int,
    shard_total: int,
    fps: int = 30,
) -> None:
    chunk_paths: list[pathlib.Path] = []
    sum_frames = 0
    for idx in range(shard_total):
        start, end, expected_count = compute_shard_slice(total_frames, idx, shard_total)
        cp = (chunks_dir / f"chunk_{idx:02d}.mp4").resolve()
        assert cp.is_file(), f"Chunk ausente para merge: {cp}"
        probe = ffprobe_media(cp)
        v = next(s for s in probe["streams"] if s["codec_type"] == "video")
        got = int(v.get("nb_frames", 0))
        assert int(v["width"]) == 1080 and int(v["height"]) == 1920, (
            f"Resolucao divergente em {cp.name}: {v['width']}x{v['height']}"
        )
        assert v["r_frame_rate"] == f"{fps}/1", f"FPS divergente em {cp.name}: {v['r_frame_rate']}"
        assert got == expected_count, (
            f"Contagem divergente em {cp.name} ([{start}..{end - 1}]): {got} vs esperado {expected_count}"
        )
        sum_frames += got
        chunk_paths.append(cp)

    assert sum_frames == total_frames, f"Soma dos chunks ({sum_frames}) != total_frames ({total_frames})"
    print(f"MERGE VALIDACAO OK: {shard_total} chunks somam exatamente {sum_frames}/{total_frames} quadros.", flush=True)

    chunks_txt = chunks_dir / "chunks.txt"
    lines = [f"file '{str(cp)}'" for cp in chunk_paths]
    chunks_txt.write_text("\n".join(lines) + "\n", encoding="utf-8")

    audio_sr = 48000
    exact_samples = int(round(total_frames * audio_sr / fps))
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-v", "error",
        "-f", "concat", "-safe", "0", "-i", str(chunks_txt),
        "-i", str(AUDIO_WAV),
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-af", f"aresample={audio_sr},apad,atrim=start_sample=0:end_sample={exact_samples}",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(audio_sr),
        "-movflags", "+faststart",
        str(out_mp4),
    ]
    subprocess.run(cmd, check=True)

    probe = ffprobe_media(out_mp4)
    v = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a = next(s for s in probe["streams"] if s["codec_type"] == "audio")
    got_frames = int(v.get("nb_frames", 0))
    assert int(v["width"]) == 1080 and int(v["height"]) == 1920, f"MP4 final resolucao invalida: {v['width']}x{v['height']}"
    assert v["r_frame_rate"] == f"{fps}/1", f"MP4 final FPS invalido: {v['r_frame_rate']}"
    assert got_frames == total_frames, f"MP4 final gerou {got_frames} quadros, esperado exatamente {total_frames}"
    d = float(probe["format"]["duration"])
    size_mb = int(probe["format"]["size"]) / (1024 * 1024)
    print(
        f"MERGE MP4 OK: {out_mp4.name} | {v['width']}x{v['height']} @ {v['r_frame_rate']} "
        f"| frames={got_frames} | dur={d:.3f}s | {size_mb:.2f} MiB | audio={a['codec_name']}",
        flush=True,
    )
    make_contact_sheet_from_mp4(out_mp4, contact_out, fps=fps)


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
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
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
    probe = ffprobe_media(out_mp4)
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
        f"| frames={got_frames} | dur={d:.3f}s | {size_mb:.2f} MiB | audio={a['codec_name']}",
        flush=True,
    )


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["preflight", "compare", "final", "shard", "merge"], required=True)
    ap.add_argument("--workers", type=int, default=min(2, os.cpu_count() or 2))
    ap.add_argument("--shard-index", type=int, default=0)
    ap.add_argument("--shard-total", type=int, default=1)
    ap.add_argument("--out-dir", type=str, default=str(DEFAULT_OUT_DIR))
    ap.add_argument("--resume", action="store_true")
    ap.add_argument("--max-frames", type=int, default=0)
    ap.add_argument("--keep-frames", action="store_true")
    ap.add_argument("--skip-preflight", action="store_true")
    args = ap.parse_args()

    out_dir = pathlib.Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    ts = json.loads(TS_JSON.read_text(encoding="utf-8"))
    total_frames = int(ts["total_quadros"])
    fps = int(ts.get("fps", 30))

    if args.mode == "preflight":
        run_preflight_all_frames(total_frames, workers=max(1, args.workers))
        return

    if args.mode == "merge":
        merge_shards(
            chunks_dir=out_dir / "chunks",
            out_mp4=out_dir / FINAL_MP4_NAME,
            contact_out=out_dir / "folha_contato_1fps_1080.png",
            total_frames=total_frames,
            shard_total=args.shard_total,
            fps=fps,
        )
        return

    if args.mode == "shard":
        start, end, count = compute_shard_slice(total_frames, args.shard_index, args.shard_total)
        frame_dir = out_dir / f"frames_shard_{args.shard_index:02d}"
        target_frames = list(range(start, end))

        if args.resume and frame_dir.exists():
            pending = [
                f for f in target_frames
                if not ((frame_dir / f"f_{f:04d}.jpg").is_file() and (frame_dir / f"f_{f:04d}.jpg").stat().st_size > 2000)
            ]
        else:
            pending = list(target_frames)
            if frame_dir.exists():
                shutil.rmtree(frame_dir)
        frame_dir.mkdir(parents=True, exist_ok=True)

        print(
            f"SHARD {args.shard_index}/{args.shard_total - 1}: slice=[{start}..{end - 1}] ({count} quadros, "
            f"{len(pending)} pendentes) em 1080x1920",
            flush=True,
        )
        render_frame_list(pending, 1080, 1920, frame_dir, workers=max(1, args.workers))
        encode_shard_chunk(
            frame_dir=frame_dir,
            out_chunk=out_dir / "chunks" / f"chunk_{args.shard_index:02d}.mp4",
            start=start,
            count=count,
            fps=fps,
            crf=18,
        )
        if not args.keep_frames:
            shutil.rmtree(frame_dir, ignore_errors=True)
        return

    # Modos compare e final (Plano B)
    w, h = (540, 960) if args.mode == "compare" else (1080, 1920)
    frame_dir = out_dir / f"frames_{w}x{h}"

    if args.mode == "compare":
        target_frames = sorted({f for _, f, _ in get_compare_pairs(ts)} | {total_frames - 1})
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

    render_frame_list(pending, w, h, frame_dir, workers=max(1, args.workers))

    still_missing = [
        f for f in target_frames
        if not ((frame_dir / f"f_{f:04d}.jpg").is_file() and (frame_dir / f"f_{f:04d}.jpg").stat().st_size > 2000)
    ]
    if still_missing:
        print(f"Lote concluido! Ainda faltam {len(still_missing)} quadros para completar {len(target_frames)}.")
        return

    if args.mode == "compare":
        build_compare_sheet(frame_dir, ts, out_dir / "folha_comparativa_mundo_zeca_ep02.png")
    else:
        assert len(target_frames) == total_frames and set(target_frames) == set(range(total_frames)), (
            f"target_frames invalido: esperado 0..{total_frames - 1}"
        )
        items_1fps = [(frame_dir / f"f_{f:04d}.jpg", f"f{f:04d} ({f / fps:.2f}s)") for f in range(0, total_frames, fps)]
        cols = min(7, len(items_1fps))
        make_contact_sheet(items_1fps, out_dir / "folha_contato_1fps_1080.png", cols=cols, tile_w=240, tile_h=427)
        encode_mp4(frame_dir, out_dir / FINAL_MP4_NAME, total_frames=total_frames, fps=fps, crf=18)

    if not args.keep_frames:
        shutil.rmtree(frame_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
