#!/usr/bin/env python3
"""Renderizador deterministico do EP05 (ep05_nariz_mentira - 60s / 1800 quadros @ 30 fps).

IMPORTANTE (licao do Turbo de 11/12/2026): a cena do EP05 e standalone
(scene_ep05.js + characters_ep05.js, player.html proprio). Ela NAO usa o
player da engine (fabrica_v2/engine/player.html): sem `scene_module`
exportando buildScene(ctx) no episodio.json, a engine cai na cena padrao
generica (boneco vermelho / esfera dourada) sem erro nenhum. Por isso este
render.py dirige o player.html DESTE episodio via Playwright, servindo a
raiz do repo por HTTP (o importmap aponta para ../../engine/vendor3d/).

A legenda e o placar ja sao desenhados pela cena (HUD, legenda a 16,5% da
base, igual ao preview aprovado); este render NAO queima legenda de novo.

Modos (compativeis com .github/workflows/render_zeca_3d_turbo.yml):
  --mode shard --shard-index N --shard-total 6 --workers 3
      Renderiza a fatia de quadros em 1080x1920 e gera
      out/chunks/chunk_0N.mp4 sem audio.
  --mode merge --shard-total 6
      Concatena os chunks (1800 quadros exatos), muxa audio/mix_final.wav
      (AAC 192k 48kHz), gera out/ep05_nariz_mentira_1080x1920.mp4 e
      out/folha_contato_1fps_1080.png.
  --mode preflight : varre os 1800 quadros (270x480) validando 0 erros JS.
  --mode preview   : captura 1 quadro por segundo em 540x960.
  --mode final     : renderiza os 1800 quadros em 1080x1920 + mux do audio.
"""
from __future__ import annotations

import argparse
import concurrent.futures
import functools
import http.server
import json
import pathlib
import shutil
import socket
import subprocess
import threading

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
FPS = 30
TOTAL_FRAMES = 1800

CHROME_ARGS = [
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]


def _porta_livre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _iniciar_http() -> tuple[http.server.ThreadingHTTPServer, int]:
    porta = _porta_livre()
    class _Silencioso(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):  # noqa: D401
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", porta),
        functools.partial(_Silencioso, directory=str(REPO_ROOT)),
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, porta


def _url_player(porta: int, w: int, h: int) -> str:
    rel = EP_DIR.relative_to(REPO_ROOT).as_posix()
    return f"http://127.0.0.1:{porta}/{rel}/player.html?w={w}&h={h}"


def _abrir_pagina(browser, porta: int, w: int, h: int, erros: list[str]):
    ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
    page = ctx.new_page()
    page.on("pageerror", lambda e: erros.append(f"PAGEERROR: {e}"))
    page.on(
        "console",
        lambda m: erros.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None,
    )
    page.goto(_url_player(porta, w, h), wait_until="load")
    page.wait_for_function("() => window.__READY__ === true", timeout=60000)
    page.evaluate("() => document.fonts.ready")
    return ctx, page


def _capturar(porta: int, w: int, h: int, indices: list[int], frames_dir: pathlib.Path,
              quality: float) -> list[str]:
    from playwright.sync_api import sync_playwright

    erros: list[str] = []
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
            _ctx, page = _abrir_pagina(browser, porta, w, h, erros)
            for f in indices:
                page.evaluate("(t) => window.renderFrame(t)", f / FPS)
                out = frames_dir / f"f_{f:04d}.jpg"
                page.screenshot(path=str(out), type="jpeg", quality=int(quality * 100))
                if out.stat().st_size <= 2000:
                    erros.append(f"Quadro {out.name} suspeito/vazio ({out.stat().st_size} bytes)")
                if erros:
                    break
        finally:
            browser.close()
    return erros


def render_frames(indices: list[int], frames_dir: pathlib.Path, w: int, h: int,
                  workers: int = 3, quality: float = 0.94) -> None:
    frames_dir.mkdir(parents=True, exist_ok=True)
    srv, porta = _iniciar_http()
    try:
        n = max(1, min(workers, len(indices)))
        # fatias contiguas por worker
        tam = (len(indices) + n - 1) // n
        buckets = [indices[i * tam:(i + 1) * tam] for i in range(n) if indices[i * tam:(i + 1) * tam]]
        erros: list[str] = []
        if len(buckets) == 1:
            erros = _capturar(porta, w, h, buckets[0], frames_dir, quality)
        else:
            with concurrent.futures.ThreadPoolExecutor(max_workers=len(buckets)) as ex:
                futs = [ex.submit(_capturar, porta, w, h, b, frames_dir, quality) for b in buckets]
                for fut in concurrent.futures.as_completed(futs):
                    erros.extend(fut.result())
        if erros:
            raise SystemExit(f"Render EP05 falhou: {erros[:5]}")
    finally:
        srv.shutdown()


def preflight() -> int:
    from playwright.sync_api import sync_playwright

    erros: list[str] = []
    srv, porta = _iniciar_http()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
            try:
                _ctx, page = _abrir_pagina(browser, porta, 270, 480, erros)
                # lotes de 60 quadros por evaluate (evita timeout de protocolo)
                for inicio in range(0, TOTAL_FRAMES, 60):
                    res = page.evaluate(
                        """([inicio, fim]) => {
                          for (let f = inicio; f < fim; f++) {
                            try { window.renderFrame(f / 30); }
                            catch (e) { return { ok: false, frame: f, msg: String(e && e.stack || e) }; }
                          }
                          return { ok: true };
                        }""",
                        [inicio, min(inicio + 60, TOTAL_FRAMES)],
                    )
                    if not res.get("ok"):
                        erros.append(f"FRAME {res.get('frame')}: {res.get('msg')}")
                        break
            finally:
                browser.close()
    finally:
        srv.shutdown()
    if erros:
        print(f"[EP05][ERRO] Preflight falhou: {erros[:5]}")
        return 1
    print(f"[EP05] Preflight OK: {TOTAL_FRAMES}/{TOTAL_FRAMES} quadros (cena scene_ep05.js)")
    return 0


def _shard_slice(total: int, idx: int, shards: int) -> tuple[int, int]:
    base, rem = divmod(total, shards)
    start = idx * base + min(idx, rem)
    return start, start + base + (1 if idx < rem else 0)


def executar_shard(args, out_dir: pathlib.Path) -> int:
    if args.shard_index is None or args.shard_total is None:
        raise SystemExit("--mode shard exige --shard-index e --shard-total.")
    w, h = int(args.largura or 1080), int(args.altura or 1920)
    start, end = _shard_slice(TOTAL_FRAMES, args.shard_index, args.shard_total)
    indices = list(range(start, end))
    tmp = out_dir / "chunks" / f"frames_shard_{args.shard_index:02d}"
    render_frames(indices, tmp, w, h, workers=args.workers, quality=float(args.qualidade_jpeg))
    chunk = out_dir / "chunks" / f"chunk_{args.shard_index:02d}.mp4"
    chunk.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS),
         "-start_number", str(start), "-i", str(tmp / "f_%04d.jpg"),
         "-frames:v", str(len(indices)), "-c:v", "libx264", "-preset", "medium",
         "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS),
         "-video_track_timescale", "15360", "-g", str(FPS), "-an", str(chunk)],
        check=True,
    )
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"[OK SHARD {args.shard_index:02d}/{args.shard_total}] [{start}..{end - 1}] -> {chunk}")
    return 0


def _ffprobe_frames(mp4: pathlib.Path) -> int:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-select_streams", "v:0",
         "-count_frames", "-show_entries", "stream=nb_read_frames",
         "-of", "json", str(mp4)],
        check=True, capture_output=True, text=True,
    ).stdout
    return int(json.loads(out)["streams"][0]["nb_read_frames"])


def executar_merge(args, out_dir: pathlib.Path) -> int:
    if args.shard_total is None:
        raise SystemExit("--mode merge exige --shard-total.")
    audio = pathlib.Path(args.audio).resolve() if args.audio else EP_DIR / "audio" / "mix_final.wav"
    if not audio.is_file():
        raise SystemExit(f"Audio mix_final.wav nao encontrado: {audio}")
    chunks_dir = out_dir / "chunks"
    lines, soma = [], 0
    for idx in range(args.shard_total):
        cp = chunks_dir / f"chunk_{idx:02d}.mp4"
        if not cp.is_file():
            raise SystemExit(f"Chunk ausente: {cp}")
        soma += _ffprobe_frames(cp)
        lines.append(f"file '{cp.resolve()}'")
    if soma != TOTAL_FRAMES:
        raise SystemExit(f"Soma dos chunks ({soma}) != total_frames ({TOTAL_FRAMES})")
    lista = chunks_dir / "chunks.txt"
    lista.write_text("\n".join(lines) + "\n", encoding="utf-8")
    mp4_out = pathlib.Path(args.saida).resolve() if args.saida else out_dir / f"{EP_DIR.name}_1080x1920.mp4"
    mp4_out.parent.mkdir(parents=True, exist_ok=True)
    exact = int(round((TOTAL_FRAMES / FPS) * 48000))
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lista),
         "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
         "-af", f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact}",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", str(mp4_out)],
        check=True,
    )
    folha = out_dir / "folha_contato_1fps_1080.png"
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-i", str(mp4_out),
         "-vf", "fps=1,scale=270:480,tile=10x6", "-frames:v", "1", str(folha)],
        check=True,
    )
    print(f"[OK MERGE] {mp4_out} ({soma} quadros exatos) + {folha}")
    return 0


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description="Renderiza EP05 60s (player standalone scene_ep05.js).")
    p.add_argument("--ep", default=str(EP_DIR))
    p.add_argument("--engine", default="3d")
    p.add_argument("--mode", default="final",
                   choices=["shard", "merge", "preflight", "preview", "final"])
    p.add_argument("--shard-index", type=int)
    p.add_argument("--shard-total", type=int)
    p.add_argument("--workers", type=int, default=3)
    p.add_argument("--largura", type=int)
    p.add_argument("--altura", type=int)
    p.add_argument("--qualidade-jpeg", type=float, default=0.94)
    p.add_argument("--audio")
    p.add_argument("--saida")
    p.add_argument("--out-dir", default=str(EP_DIR / "out"))
    args, _desconhecidos = p.parse_known_args(argv)
    out_dir = pathlib.Path(args.out_dir).resolve()

    if args.mode == "preflight":
        return preflight()
    if args.mode == "shard":
        return executar_shard(args, out_dir)
    if args.mode == "merge":
        return executar_merge(args, out_dir)
    if args.mode == "preview":
        frames = out_dir / "frames_preview"
        render_frames(list(range(0, TOTAL_FRAMES, FPS)), frames,
                      int(args.largura or 540), int(args.altura or 960),
                      workers=args.workers)
        print(f"[EP05] Preview 1fps em {frames}")
        return 0
    # final: 1800 quadros 1080x1920 + mux
    if preflight() != 0:
        return 1
    frames = out_dir / "frames_final_1080"
    render_frames(list(range(TOTAL_FRAMES)), frames,
                  int(args.largura or 1080), int(args.altura or 1920),
                  workers=args.workers, quality=float(args.qualidade_jpeg))
    audio = pathlib.Path(args.audio).resolve() if args.audio else EP_DIR / "audio" / "mix_final.wav"
    mp4_out = pathlib.Path(args.saida).resolve() if args.saida else out_dir / f"{EP_DIR.name}_1080x1920.mp4"
    mp4_out.parent.mkdir(parents=True, exist_ok=True)
    exact = int(round((TOTAL_FRAMES / FPS) * 48000))
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS),
         "-i", str(frames / "f_%04d.jpg"), "-i", str(audio),
         "-map", "0:v:0", "-map", "1:a:0", "-frames:v", str(TOTAL_FRAMES),
         "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
         "-r", str(FPS),
         "-af", f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact}",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", str(mp4_out)],
        check=True,
    )
    shutil.rmtree(frames, ignore_errors=True)
    print(f"[OK FINAL EP05] {mp4_out} ({TOTAL_FRAMES} quadros @ {FPS} fps)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
