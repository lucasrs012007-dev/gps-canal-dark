#!/usr/bin/env python3
"""Renderizador headless hibrido da Fabrica V2 (Canvas 2D Legado + Three.js REA).

Mantem 100% de retrocompatibilidade com fabrica_v2/episodios/ep01..ep25 (modo 2D CDP)
e acopla nativamente o motor Three.js REA (Playwright + Chromium SwiftShader + FFmpeg)
com suporte a preflight 100% dos quadros, previa 540x960, render final 1080x1920 e
modo Turbo em shards (--mode shard / --mode merge) com trava exata de quadros.

Uso (legado 2D - inalterado):
  python3 fabrica_v2/engine/render.py --ep fabrica_v2/episodios/ep01_velocidade
  python3 fabrica_v2/engine/render.py --ep <ep> --stills 0.5,8,20
  python3 fabrica_v2/engine/render.py --ep <ep> --auditoria --estrito

Uso (Three.js REA):
  python3 fabrica_v2/engine/render.py --ep <ep> --mode preflight
  python3 fabrica_v2/engine/render.py --ep <ep> --mode preview --largura 540 --altura 960
  python3 fabrica_v2/engine/render.py --ep <ep> --mode final --workers 2
  python3 fabrica_v2/engine/render.py --ep <ep> --mode shard --shard-index 0 --shard-total 6 --workers 3
  python3 fabrica_v2/engine/render.py --ep <ep> --mode merge --shard-total 6
"""
from __future__ import annotations

import argparse
import base64
import concurrent.futures
import http.server
import json
import mimetypes
import shutil
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.request
from pathlib import Path
from typing import Any

ENGINE_DIR = Path(__file__).resolve().parent
FABRICA_DIR = ENGINE_DIR.parent
EP_PADRAO = FABRICA_DIR / "episodios" / "ep01_velocidade"
LARGURA, ALTURA, FPS = 1080, 1920, 30
PREFLIGHT_W, PREFLIGHT_H = 180, 320

CHROME_3D_ARGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("application/javascript", ".mjs")
mimetypes.add_type("application/json", ".json")
mimetypes.add_type("model/gltf-binary", ".glb")
mimetypes.add_type("model/gltf+json", ".gltf")
mimetypes.add_type("application/octet-stream", ".hdr")


def porta_livre() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def _criar_handler(engine_dir: Path, ep_dir: Path):
    fabrica_dir = engine_dir.parent

    class _FabricaHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):  # noqa: D401
            pass

        def end_headers(self):
            self.send_header("Cache-Control", "no-store")
            super().end_headers()

        def translate_path(self, path: str) -> str:
            limpo = path.split("?", 1)[0].split("#", 1)[0]
            if limpo == "/threejs_helpers_cc0.js" or limpo == "/lib/threejs_helpers_cc0.js":
                return str((fabrica_dir / "threejs_helpers_cc0.js").resolve())
            if limpo == "/ep" or limpo.startswith("/ep/"):
                rel = limpo[4:].lstrip("/")
                return str((ep_dir / rel).resolve())
            rel = limpo.lstrip("/")
            return str((engine_dir / rel).resolve())

    return _FabricaHandler


def iniciar_http(ep_dir: Path) -> tuple[http.server.ThreadingHTTPServer, int]:
    porta = porta_livre()
    handler = _criar_handler(ENGINE_DIR, ep_dir)
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", porta), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, porta


def achar_chrome() -> str:
    for nome in ("google-chrome", "google-chrome-stable", "chromium", "chromium-browser"):
        p = shutil.which(nome)
        if p:
            return p
    raise SystemExit("Chrome/Chromium nao encontrado no PATH.")


class CDP:
    def __init__(self, ws_url: str):
        import websocket  # websocket-client (lazy import para manter 3D independente)

        self.ws = websocket.create_connection(ws_url, max_size=None, timeout=120, suppress_origin=True)
        self.n = 0

    def call(self, metodo: str, params: dict | None = None) -> dict:
        self.n += 1
        mid = self.n
        self.ws.send(json.dumps({"id": mid, "method": metodo, "params": params or {}}))
        while True:
            msg = json.loads(self.ws.recv())
            if msg.get("id") == mid:
                if "error" in msg:
                    raise RuntimeError(f"CDP {metodo}: {msg['error']}")
                return msg.get("result", {})

    def js(self, expr: str, aguardar: bool = False):
        r = self.call("Runtime.evaluate", {"expression": expr, "returnByValue": True, "awaitPromise": aguardar})
        if "exceptionDetails" in r:
            raise RuntimeError(
                f"JS falhou: {r['exceptionDetails'].get('exception', {}).get('description') or r['exceptionDetails']}"
            )
        return r.get("result", {}).get("value")


def abrir_chrome(perfil: str) -> tuple[subprocess.Popen, str]:
    porta = porta_livre()
    cmd = [
        achar_chrome(),
        "--headless=new",
        "--no-sandbox",
        "--disable-setuid-sandbox",
        "--disable-dev-shm-usage",
        "--disable-gpu",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-networking",
        "--disable-extensions",
        "--hide-scrollbars",
        "--mute-audio",
        "--remote-debugging-address=127.0.0.1",
        f"--window-size={LARGURA},{ALTURA}",
        f"--remote-debugging-port={porta}",
        f"--user-data-dir={perfil}",
        "about:blank",
    ]
    proc = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    fim = time.monotonic() + 45
    while time.monotonic() < fim:
        try:
            with opener.open(f"http://127.0.0.1:{porta}/json/list", timeout=1.5) as r:
                alvos = [a for a in json.loads(r.read()) if a.get("type") == "page"]
                if alvos:
                    return proc, alvos[0]["webSocketDebuggerUrl"]
        except Exception:
            pass
        time.sleep(0.2)
    proc.kill()
    raise SystemExit("Chrome nao abriu a porta CDP em 45s.")


def preparar(cdp: CDP, porta_http: int) -> float:
    cdp.call("Page.enable")
    cdp.call("Runtime.enable")
    cdp.call("Emulation.setDeviceMetricsOverride", {"width": LARGURA, "height": ALTURA, "deviceScaleFactor": 1, "mobile": False})
    cdp.call("Page.navigate", {"url": f"http://127.0.0.1:{porta_http}/player.html?ep=/ep"})
    for _ in range(300):
        time.sleep(0.1)
        try:
            if cdp.js("window.__ready === true"):
                break
            erro = cdp.js("window.__erro || null")
            if erro:
                raise SystemExit(f"Player falhou: {erro}")
        except RuntimeError:
            continue
    else:
        raise SystemExit("player.html nao ficou pronto.")
    dims = cdp.js("[document.getElementById('c').width, document.getElementById('c').height]")
    if dims != [LARGURA, ALTURA]:
        raise SystemExit(f"Canvas com tamanho inesperado: {dims}")
    fontes = cdp.js("document.fonts.check('92px \"Luckiest Guy\"') && document.fonts.check('76px \"Anton\"')")
    print(f"Player pronto | fontes Anton + Luckiest Guy carregadas: {fontes}", flush=True)
    cdp.js(
        "window.__cv = document.getElementById('c');"
        "window.__snap = (t, q) => { window.renderAt(t); return q ? window.__cv.toDataURL('image/jpeg', q).slice(23) : window.__cv.toDataURL('image/png').slice(22); };"
    )
    return float(cdp.js("window.getDuration()"))


# ---------------------------------------------------------------------------
# Motor Three.js REA (Playwright + Chromium WebGL SwiftShader + FFmpeg exato)
# ---------------------------------------------------------------------------

def compute_shard_slice(total_frames: int, shard_index: int, shard_total: int) -> tuple[int, int, int]:
    """Particao contigua deterministica [start, end) cobrindo exatamente 0..total_frames-1."""
    if shard_total < 1:
        raise ValueError(f"shard_total invalido: {shard_total}")
    if shard_index < 0 or shard_index >= shard_total:
        raise ValueError(f"shard_index {shard_index} fora do intervalo 0..{shard_total - 1}")
    base, rem = divmod(total_frames, shard_total)
    start = shard_index * base + min(shard_index, rem)
    count = base + (1 if shard_index < rem else 0)
    end = start + count
    return start, end, count


def _resolver_audio_ep(ep_dir: Path, audio_override: str = "") -> Path | None:
    if audio_override:
        p = Path(audio_override).resolve()
        return p if p.is_file() else None
    for cand in (ep_dir / "audio" / "mix_final.wav", ep_dir / "mix_final.wav", ep_dir / "audio" / "voz_master.wav"):
        if cand.is_file():
            return cand
    return None


def _carregar_total_frames_ep(ep_dir: Path) -> tuple[int, int, dict[str, Any], dict[str, Any]]:
    ts_path = ep_dir / "timestamps.json"
    ep_cfg_path = ep_dir / "episodio.json"
    ts_data = json.loads(ts_path.read_text(encoding="utf-8")) if ts_path.is_file() else {}
    ep_cfg = json.loads(ep_cfg_path.read_text(encoding="utf-8")) if ep_cfg_path.is_file() else {}
    fps = int(ep_cfg.get("fps") or ts_data.get("fps") or FPS)
    total = int(
        ep_cfg.get("total_frames")
        or ts_data.get("total_frames")
        or ts_data.get("total_quadros")
        or max(1, round(float(ep_cfg.get("duracao_s") or ts_data.get("duracao_s") or ts_data.get("duracao") or 3.0) * fps))
    )
    return total, fps, ts_data, ep_cfg


def detectar_modo_3d(ep_dir: Path, engine_arg: str = "auto", mode_arg: str = "") -> bool:
    if engine_arg == "3d" or bool(mode_arg):
        return True
    if engine_arg == "2d":
        return False
    if (ep_dir / "episodio.json").is_file() and not (ep_dir / "scenes.js").is_file():
        return True
    ts_path = ep_dir / "timestamps.json"
    if ts_path.is_file():
        try:
            ts = json.loads(ts_path.read_text(encoding="utf-8"))
            if ts.get("engine") == "threejs" or ts.get("modo") == "3d" or ts.get("engine_3d") is True:
                return True
        except Exception:
            pass
    return False


def _selecionar_quadros_preview(total_frames: int, fps: int, ep_cfg: dict[str, Any], step: int) -> list[int]:
    if total_frames <= 0:
        return []
    step_eff = max(1, int(step))
    picked: set[int] = {0, total_frames - 1}
    for f in range(0, total_frames, step_eff):
        picked.add(f)

    # Garante no minimo 12 amostras uniformes para folha comparativa ref01
    if len(picked) < min(12, total_frames):
        n = min(12, total_frames)
        for i in range(n):
            picked.add(int(round(i * (total_frames - 1) / max(1, n - 1))))

    # Garante inclusao de quadros-chave de cues (diagrama, termico, raiox, impacto)
    for cue in (ep_cfg.get("cues") or []):
        if not isinstance(cue, dict):
            continue
        f0 = int(round(float(cue["f0"]))) if "f0" in cue else int(round(float(cue.get("t0", 0.0)) * fps))
        if 0 <= f0 < total_frames:
            picked.add(f0)
        if "t1" in cue or "f1" in cue:
            f1 = int(round(float(cue["f1"]))) if "f1" in cue else int(round(float(cue.get("t1", 0.0)) * fps))
            fmid = (f0 + min(total_frames - 1, f1)) // 2
            if 0 <= fmid < total_frames:
                picked.add(fmid)

    return sorted(picked)


def run_3d_preflight(ep_dir: Path, w: int = PREFLIGHT_W, h: int = PREFLIGHT_H) -> dict[str, Any]:
    """Varre 100% dos quadros (0..total-1) em Playwright headless validando 0 erros JS/console."""
    from playwright.sync_api import sync_playwright

    total_frames, fps, _ts, _cfg = _carregar_total_frames_ep(ep_dir)
    srv, porta = iniciar_http(ep_dir)
    t0 = time.monotonic()
    errors: list[str] = []
    meta: dict[str, Any] = {}
    checked = 0
    frame0_info: dict[str, Any] = {}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=CHROME_3D_ARGS)
            try:
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
                page = ctx.new_page()
                page.on("pageerror", lambda err: errors.append(f"PAGEERROR: {err}"))
                page.on("console", lambda msg: errors.append(f"CONSOLE[{msg.type}]: {msg.text}") if msg.type == "error" else None)

                url = f"http://127.0.0.1:{porta}/player.html?ep=/ep&mode=3d&w={w}&h={h}"
                page.goto(url, wait_until="load")
                page.wait_for_function("() => window.__READY__ === true", timeout=60000)

                meta = page.evaluate("() => window.__META__ || {}")
                got_total = int(meta.get("totalFrames", -1))
                if got_total != total_frames:
                    errors.append(f"totalFrames divergente: player={got_total} vs esperado={total_frames}")

                js_batch = """
                (batch) => {
                  let f0 = null;
                  for (let i = 0; i < batch.length; i++) {
                    const f = batch[i];
                    try {
                      const info = window.renderFrame(f);
                      if (f === 0) f0 = info;
                    } catch (err) {
                      return { ok: false, frame: f, message: err && err.stack ? String(err.stack) : String(err) };
                    }
                  }
                  return { ok: true, count: batch.length, frame0: f0 };
                }
                """
                frames_all = list(range(total_frames))
                for start in range(0, len(frames_all), 30):
                    batch = frames_all[start : start + 30]
                    res = page.evaluate(js_batch, batch)
                    if not res.get("ok"):
                        errors.append(f"FRAME {res.get('frame')} ERROR: {res.get('message')}")
                        break
                    if res.get("frame0") is not None:
                        frame0_info = res["frame0"]
                    checked += int(res.get("count", 0))
                    if errors:
                        break
            finally:
                browser.close()
    finally:
        srv.shutdown()

    elapsed = round(time.monotonic() - t0, 2)
    return {
        "ok": len(errors) == 0 and checked == total_frames,
        "modo": "preflight",
        "episodio_dir": str(ep_dir),
        "resolucao": f"{w}x{h}",
        "fps": fps,
        "total_frames": total_frames,
        "frames_verificados": checked,
        "duracao_s": elapsed,
        "meta": meta,
        "frame0_info": frame0_info,
        "erros": errors,
    }


def _worker_capture_frames_3d(
    porta: int,
    w: int,
    h: int,
    frames: list[int],
    frames_dir: Path,
    quality: float,
) -> tuple[list[dict[str, Any]], list[str], dict[str, Any]]:
    from playwright.sync_api import sync_playwright

    errors: list[str] = []
    telemetry: list[dict[str, Any]] = []
    meta: dict[str, Any] = {}

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_3D_ARGS)
        try:
            ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            page = ctx.new_page()
            page.on("pageerror", lambda err: errors.append(f"PAGEERROR: {err}"))
            page.on("console", lambda msg: errors.append(f"CONSOLE[{msg.type}]: {msg.text}") if msg.type == "error" else None)

            url = f"http://127.0.0.1:{porta}/player.html?ep=/ep&mode=3d&w={w}&h={h}"
            page.goto(url, wait_until="load")
            page.wait_for_function("() => window.__READY__ === true", timeout=60000)
            meta = page.evaluate("() => window.__META__ || {}")

            for f in frames:
                res = page.evaluate(
                    "([idx, q]) => { const b64 = window.captureFrame(idx, q); const info = window.getFrameInfo(); return { b64, info }; }",
                    [f, quality],
                )
                raw = base64.b64decode(res["b64"])
                out_file = frames_dir / f"f_{f:04d}.jpg"
                out_file.write_bytes(raw)
                if out_file.stat().st_size <= 2000:
                    errors.append(f"Quadro {out_file.name} suspeito/vazio ({out_file.stat().st_size} bytes)")
                info = res.get("info") or {}
                info["arquivo"] = out_file.name
                telemetry.append(info)
                if errors:
                    break
        finally:
            browser.close()

    return telemetry, errors, meta


def render_3d_frames(
    ep_dir: Path,
    frames: list[int],
    frames_dir: Path,
    w: int,
    h: int,
    workers: int = 1,
    quality: float = 0.94,
) -> dict[str, Any]:
    frames_dir.mkdir(parents=True, exist_ok=True)
    srv, porta = iniciar_http(ep_dir)
    t0 = time.monotonic()
    n_workers = max(1, min(int(workers), len(frames)))
    chunk_sz = (len(frames) + n_workers - 1) // n_workers
    buckets = [frames[i : i + chunk_sz] for i in range(0, len(frames), chunk_sz)]

    all_telemetry: list[dict[str, Any]] = []
    all_errors: list[str] = []
    meta_out: dict[str, Any] = {}

    try:
        if n_workers == 1:
            tel, errs, meta_out = _worker_capture_frames_3d(porta, w, h, buckets[0], frames_dir, quality)
            all_telemetry.extend(tel)
            all_errors.extend(errs)
        else:
            with concurrent.futures.ThreadPoolExecutor(max_workers=n_workers) as ex:
                futs = [
                    ex.submit(_worker_capture_frames_3d, porta, w, h, b, frames_dir, quality)
                    for b in buckets
                ]
                for fut in concurrent.futures.as_completed(futs):
                    tel, errs, m = fut.result()
                    all_telemetry.extend(tel)
                    all_errors.extend(errs)
                    if not meta_out and m:
                        meta_out = m
    finally:
        srv.shutdown()

    all_telemetry.sort(key=lambda x: int(x.get("frame", 0)))
    elapsed = round(time.monotonic() - t0, 2)
    return {
        "ok": len(all_errors) == 0 and len(all_telemetry) == len(frames),
        "resolucao": f"{w}x{h}",
        "frames_dir": str(frames_dir),
        "frames_renderizados": len(all_telemetry),
        "frames_esperados": len(frames),
        "duracao_render_s": elapsed,
        "meta": meta_out,
        "telemetria": all_telemetry,
        "erros": all_errors,
    }


def render_3d_preview(
    ep_dir: Path,
    out_dir: Path | None = None,
    frames_dir: Path | None = None,
    w: int = 540,
    h: int = 960,
    preview_step: int = 3,
    workers: int = 1,
    quality: float = 0.92,
) -> dict[str, Any]:
    """Renderiza previa 540x960 deterministica pronta para auditor_visual_rea.py."""
    total_frames, fps, _ts, ep_cfg = _carregar_total_frames_ep(ep_dir)
    out_path = (out_dir or (ep_dir / "out")).resolve()
    f_dir = (frames_dir or (out_path / "frames_preview")).resolve()
    if f_dir.exists():
        for old in f_dir.glob("f_*.jpg"):
            old.unlink()
    selected = _selecionar_quadros_preview(total_frames, fps, ep_cfg, preview_step)
    res = render_3d_frames(ep_dir, selected, f_dir, w=w, h=h, workers=workers, quality=quality)

    # Resumo objetivo dos cues observados na telemetria
    tel = res["telemetria"]
    resumo_cues = {
        "frame0_poster": bool(tel and tel[0].get("frame0Poster")),
        "quadros_com_legenda": sum(1 for x in tel if (x.get("caption") or {}).get("active")),
        "quadros_legenda_zona_segura": sum(1 for x in tel if (x.get("caption") or {}).get("inSafeZone66_78")),
        "quadros_com_destaque_f4b732": sum(1 for x in tel if len((x.get("caption") or {}).get("highlightedWords") or []) > 0),
        "quadros_com_diagrama": sum(1 for x in tel if (x.get("diagram") or {}).get("active")),
        "diagrama_sem_colisao_legenda": all(
            not (x.get("diagram") or {}).get("overlapsCaptionZone", False) for x in tel
        ),
        "quadros_com_impacto": sum(1 for x in tel if (x.get("impact") or {}).get("active")),
        "quadros_com_termico": sum(1 for x in tel if float(x.get("thermalStrength") or 0) > 0.05),
        "quadros_com_raiox": sum(1 for x in tel if float(x.get("xrayStrength") or 0) > 0.05),
    }
    res["modo"] = "preview"
    res["total_frames_episodio"] = total_frames
    res["fps"] = fps
    res["resumo_cues"] = resumo_cues

    out_path.mkdir(parents=True, exist_ok=True)
    meta_json = out_path / "preview_meta.json"
    meta_json.write_text(json.dumps(res, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    res["preview_meta_json"] = str(meta_json)
    return res


def _ffprobe_media(media_path: Path) -> dict[str, Any]:
    return json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration,size",
                "-show_entries",
                "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames",
                "-of",
                "json",
                str(media_path),
            ],
            text=True,
        )
    )


def _mux_final_exato(frames_dir: Path, total_frames: int, fps: int, audio_wav: Path, mp4_out: Path) -> dict[str, Any]:
    """Mux deterministico com trava exata de quadros e audio sincronizado (zero corte de ultimo quadro)."""
    for f in range(total_frames):
        fp = frames_dir / f"f_{f:04d}.jpg"
        assert fp.is_file() and fp.stat().st_size > 2000, f"Quadro ausente/corrompido: {fp}"

    exact_samples = int(round((total_frames / float(fps)) * 48000))
    mp4_out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-v",
        "error",
        "-y",
        "-framerate",
        str(fps),
        "-start_number",
        "0",
        "-i",
        str(frames_dir / "f_%04d.jpg"),
        "-i",
        str(audio_wav),
        "-map",
        "0:v:0",
        "-map",
        "1:a:0",
        "-frames:v",
        str(total_frames),
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "18",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(fps),
        "-video_track_timescale",
        "15360",
        "-g",
        str(fps),
        "-af",
        f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact_samples}",
        "-c:a",
        "aac",
        "-b:a",
        "192k",
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        str(mp4_out),
    ]
    subprocess.run(cmd, check=True)
    info = _ffprobe_media(mp4_out)
    return {"mp4": str(mp4_out), "ffprobe": info}


def _executar_modo_3d(args: argparse.Namespace, ep_dir: Path) -> int:
    mode = (args.mode or "preview").lower()
    out_dir = Path(args.out_dir).resolve() if args.out_dir else (ep_dir / "out")
    total_frames, fps, _ts, _cfg = _carregar_total_frames_ep(ep_dir)

    if mode == "preflight":
        res = run_3d_preflight(ep_dir)
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            status = "PASS" if res["ok"] else "FAIL"
            print(
                f"[{status} PREFLIGHT 3D] {res['frames_verificados']}/{res['total_frames']} quadros "
                f"({res['resolucao']}) em {res['duracao_s']}s | erros={len(res['erros'])}"
            )
            for e in res["erros"]:
                print(f"  - {e}")
        return 0 if res["ok"] else 1

    if mode in ("preview", "compare"):
        w = int(args.largura or 540)
        h = int(args.altura or 960)
        f_dir = Path(args.frames_dir).resolve() if args.frames_dir else (out_dir / "frames_preview")
        res = render_3d_preview(
            ep_dir=ep_dir,
            out_dir=out_dir,
            frames_dir=f_dir,
            w=w,
            h=h,
            preview_step=args.preview_step,
            workers=args.workers,
            quality=args.qualidade_jpeg,
        )
        if args.json:
            print(json.dumps(res, ensure_ascii=False, indent=2))
        else:
            status = "PASS" if res["ok"] else "FAIL"
            rc = res["resumo_cues"]
            print(
                f"[{status} PREVIEW 3D] {res['frames_renderizados']} quadros ({w}x{h}) -> {res['frames_dir']} "
                f"em {res['duracao_render_s']}s | frame0={rc['frame0_poster']} | "
                f"destaque_#F4B732={rc['quadros_com_destaque_f4b732']} | diagrama={rc['quadros_com_diagrama']} | "
                f"impacto={rc['quadros_com_impacto']} | erros={len(res['erros'])}"
            )
            for e in res["erros"]:
                print(f"  - {e}")
        return 0 if res["ok"] else 1

    if mode == "shard":
        if args.shard_index is None or args.shard_total is None:
            raise SystemExit("--mode shard exige --shard-index e --shard-total.")
        w = int(args.largura or LARGURA)
        h = int(args.altura or ALTURA)
        start, end, count = compute_shard_slice(total_frames, args.shard_index, args.shard_total)
        tmp_frames = out_dir / "chunks" / f"frames_shard_{args.shard_index:02d}"
        res = render_3d_frames(ep_dir, list(range(start, end)), tmp_frames, w=w, h=h, workers=args.workers, quality=args.qualidade_jpeg)
        if not res["ok"]:
            raise SystemExit(f"Shard {args.shard_index} falhou: {res['erros']}")
        chunk_mp4 = out_dir / "chunks" / f"chunk_{args.shard_index:02d}.mp4"
        chunk_mp4.parent.mkdir(parents=True, exist_ok=True)
        cmd = [
            "ffmpeg", "-v", "error", "-y",
            "-framerate", str(fps), "-start_number", str(start),
            "-i", str(tmp_frames / "f_%04d.jpg"),
            "-frames:v", str(count),
            "-c:v", "libx264", "-preset", "medium", "-crf", "18",
            "-pix_fmt", "yuv420p", "-r", str(fps), "-video_track_timescale", "15360",
            "-g", str(fps), "-an", str(chunk_mp4),
        ]
        subprocess.run(cmd, check=True)
        shutil.rmtree(tmp_frames, ignore_errors=True)
        print(f"[OK SHARD {args.shard_index:02d}/{args.shard_total}] quadros [{start}..{end - 1}] ({count}) -> {chunk_mp4}")
        return 0

    if mode == "merge":
        if args.shard_total is None:
            raise SystemExit("--mode merge exige --shard-total.")
        audio_wav = _resolver_audio_ep(ep_dir, args.audio)
        if not audio_wav:
            raise SystemExit("Audio mix_final.wav nao encontrado para merge.")
        chunks_dir = out_dir / "chunks"
        list_file = chunks_dir / "chunks.txt"
        soma = 0
        lines = []
        for idx in range(args.shard_total):
            cp = chunks_dir / f"chunk_{idx:02d}.mp4"
            assert cp.is_file(), f"Chunk ausente: {cp}"
            info = _ffprobe_media(cp)
            vstream = next(s for s in info["streams"] if s["codec_type"] == "video")
            soma += int(vstream["nb_frames"])
            lines.append(f"file '{cp.resolve()}'")
        assert soma == total_frames, f"Soma dos chunks ({soma}) != total_frames ({total_frames})"
        list_file.write_text("\n".join(lines) + "\n", encoding="utf-8")
        mp4_out = Path(args.saida).resolve() if args.saida else (out_dir / f"{ep_dir.name}_1080x1920.mp4")
        exact_samples = int(round((total_frames / float(fps)) * 48000))
        subprocess.run(
            [
                "ffmpeg", "-v", "error", "-y",
                "-f", "concat", "-safe", "0", "-i", str(list_file),
                "-i", str(audio_wav),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy",
                "-af", f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact_samples}",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                "-movflags", "+faststart", str(mp4_out),
            ],
            check=True,
        )
        print(f"[OK MERGE] {mp4_out} ({soma} quadros exatos)")
        return 0

    if mode == "final":
        w = int(args.largura or LARGURA)
        h = int(args.altura or ALTURA)
        audio_wav = _resolver_audio_ep(ep_dir, args.audio)
        if not audio_wav:
            raise SystemExit("Audio mix_final.wav nao encontrado para --mode final.")
        pre = run_3d_preflight(ep_dir)
        if not pre["ok"]:
            raise SystemExit(f"Preflight 3D falhou: {pre['erros']}")
        tmp_frames = Path(tempfile.mkdtemp(prefix="fabrica_v2_3d_final_"))
        try:
            res = render_3d_frames(ep_dir, list(range(total_frames)), tmp_frames, w=w, h=h, workers=args.workers, quality=args.qualidade_jpeg)
            if not res["ok"]:
                raise SystemExit(f"Render 3D final falhou: {res['erros']}")
            mp4_out = Path(args.saida).resolve() if args.saida else (out_dir / f"{ep_dir.name}_1080x1920.mp4")
            mux = _mux_final_exato(tmp_frames, total_frames, fps, audio_wav, mp4_out)
            print(f"[OK FINAL 3D] {mux['mp4']} ({total_frames} quadros @ {fps} fps)")
            return 0
        finally:
            shutil.rmtree(tmp_frames, ignore_errors=True)

    raise SystemExit(f"Modo 3D desconhecido: {mode}")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--ep", default=str(EP_PADRAO), help="diretorio do episodio (padrao: fabrica_v2/episodios/ep01_velocidade)")
    ap.add_argument("--saida", default="", help="caminho do MP4 de saida (padrao: <ep>/video_final.mp4)")
    ap.add_argument("--stills", default="", help="lista de tempos (s) separados por virgula (modo 2D legado)")
    ap.add_argument("--dir-stills", default="/tmp/fabrica_v2_check")
    ap.add_argument("--auditoria", action="store_true")
    ap.add_argument("--estrito", action="store_true", help="falha (exit 1) na --auditoria se houver gap visual > 2.0s")
    ap.add_argument("--inicio", type=float, default=0.0)
    ap.add_argument("--fim", type=float, default=None)
    ap.add_argument("--qualidade-jpeg", type=float, default=0.95)
    # Opcoes do motor Three.js REA
    ap.add_argument("--engine", choices=("auto", "2d", "3d"), default="auto", help="Seleciona motor 2D legado ou Three.js REA.")
    ap.add_argument("--mode", choices=("preflight", "preview", "compare", "final", "shard", "merge"), default="", help="Modo de execucao Three.js REA.")
    ap.add_argument("--largura", type=int, default=0, help="Largura em pixels no modo 3D (padrao: 540 preview / 1080 final).")
    ap.add_argument("--altura", type=int, default=0, help="Altura em pixels no modo 3D (padrao: 960 preview / 1920 final).")
    ap.add_argument("--out-dir", default="", help="Diretorio de saida no modo 3D (padrao: <ep>/out).")
    ap.add_argument("--frames-dir", default="", help="Diretorio de quadros no modo preview/compare 3D.")
    ap.add_argument("--preview-step", type=int, default=3, help="Passo de quadros no --mode preview (padrao: 3).")
    ap.add_argument("--audio", default="", help="Caminho explicito do audio WAV para mux 3D.")
    ap.add_argument("--workers", type=int, default=1, help="Numero de workers Playwright no modo 3D.")
    ap.add_argument("--shard-index", type=int, default=None, help="Indice do shard (0..shard_total-1).")
    ap.add_argument("--shard-total", type=int, default=None, help="Total de shards no modo Turbo.")
    ap.add_argument("--json", action="store_true", help="Imprime resumo JSON no modo 3D.")
    args = ap.parse_args(argv)

    ep_dir = Path(args.ep).resolve()

    if detectar_modo_3d(ep_dir, args.engine, args.mode):
        return _executar_modo_3d(args, ep_dir)

    # Caminho 100% legado Canvas 2D (fabrica_v2/episodios/ep01..ep25)
    saida = Path(args.saida).resolve() if args.saida else (ep_dir / "video_final.mp4")
    audio = ep_dir / "mix_final.wav"
    if not (ep_dir / "scenes.js").exists():
        raise SystemExit(f"Arquivo nao encontrado: {ep_dir / 'scenes.js'}")
    if not (ep_dir / "timestamps.json").exists() or not audio.exists():
        raise SystemExit(f"Rode antes: python3 fabrica_v2/engine/gerar_audio.py --ep {args.ep}")

    srv, porta_http = iniciar_http(ep_dir)
    perfil = tempfile.mkdtemp(prefix="fabrica_v2_chrome_")
    proc = None
    try:
        proc, ws_url = abrir_chrome(perfil)
        cdp = CDP(ws_url)
        dur = preparar(cdp, porta_http)
        print(f"Episodio: {ep_dir.name} | Duracao do roteiro: {dur:.3f}s", flush=True)

        if args.auditoria:
            ev = cdp.js("window.getVisualEvents()")
            gaps = [(b - a, a) for a, b in zip(ev, ev[1:])]
            gaps.append((dur - ev[-1], ev[-1]))
            maior = max(gaps)
            status = "PASS (<= 2.0s)" if maior[0] <= 2.0 else "ALERTA (> 2.0s sem plano/acao nova)"
            print(f"Eventos visuais reais (sem legendas): {len(ev)} | maior gap visual: {maior[0]:.2f}s (em {maior[1]:.2f}s) | {status}")
            for g, a in sorted(gaps, reverse=True)[:5]:
                marca = " [! >2.0s]" if g > 2.0 else ""
                print(f"  {g:.2f}s em {a:.2f}s{marca}")

            layout = cdp.js("window.auditLayout ? window.auditLayout() : null") or {}
            overlaps = layout.get("overlaps") or []
            has_poll = bool(layout.get("hasPoll"))
            poll_dur = layout.get("pollDuration")
            min_poll = float(layout.get("minPollDuration") or 2.8)
            ov_status = "PASS (0 sobreposicoes)" if not overlaps else f"ALERTA ({len(overlaps)} sobreposicao(oes) no topo)"
            print(f"Auditoria HUD superior x tarjas/textos: {ov_status}")
            for ov in overlaps[:8]:
                print(f"  [OVERLAP] t={ov['t']:.2f}s cena={ov['scene']} tipo={ov['kind']} texto={ov['label']!r} box={ov['box']} topbar={ov['topbar']}")
            if has_poll:
                poll_ok = poll_dur is not None and poll_dur >= min_poll
                p_status = f"PASS (>= {min_poll:.1f}s)" if poll_ok else f"ALERTA (< {min_poll:.1f}s)"
                print(f"Enquete visual final: {poll_dur:.2f}s visiveis | {p_status}")

            if args.estrito:
                erros = []
                if maior[0] > 2.0:
                    erros.append(f"gap visual de {maior[0]:.2f}s em {maior[1]:.2f}s (> 2.0s)")
                if overlaps:
                    erros.append(f"{len(overlaps)} sobreposicao(oes) com HUD superior")
                if has_poll and (poll_dur is None or poll_dur < min_poll):
                    erros.append(f"enquete final visivel por apenas {poll_dur}s (< {min_poll:.1f}s)")
                if erros:
                    raise SystemExit("AUDITORIA ESTRITA FALHOU: " + "; ".join(erros))
            return 0

        if args.stills:
            out = Path(args.dir_stills)
            out.mkdir(parents=True, exist_ok=True)
            for tx in [float(x) for x in args.stills.split(",") if x.strip()]:
                b64 = cdp.js(f"window.__snap({tx:.4f}, 0)")
                p = out / f"check_{tx:06.2f}.png"
                p.write_bytes(base64.b64decode(b64))
                cena = cdp.js(f"window.getSceneAt({tx})")
                print(f"still {tx:.2f}s ({cena}) -> {p}", flush=True)
            return 0

        fim = min(dur, args.fim) if args.fim else dur
        q0, q1 = int(round(args.inicio * FPS)), int(round(fim * FPS))
        n = q1 - q0
        cmd = [
            "ffmpeg", "-v", "error", "-y",
            "-f", "image2pipe", "-c:v", "mjpeg", "-framerate", str(FPS), "-i", "-",
            "-ss", f"{q0 / FPS:.4f}", "-t", f"{n / FPS:.4f}", "-i", str(audio),
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-crf", "22", "-preset", "medium", "-tune", "animation", "-pix_fmt", "yuv420p",
            "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
            "-movflags", "+faststart", "-shortest", str(saida),
        ]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        t0 = time.monotonic()
        for i in range(q0, q1):
            b64 = cdp.js(f"window.__snap({i / FPS:.6f}, {args.qualidade_jpeg})")
            ff.stdin.write(base64.b64decode(b64))
            k = i - q0 + 1
            if k % 60 == 0 or k == n:
                el = time.monotonic() - t0
                print(f"  {k}/{n} quadros ({100 * k / n:5.1f}%) | {el:.0f}s | {k / max(el, 1e-3):.1f} q/s", flush=True)
        ff.stdin.close()
        if ff.wait() != 0:
            raise SystemExit("FFmpeg falhou.")
        print(f"OK: {saida} ({saida.stat().st_size / 1e6:.2f} MB) em {time.monotonic() - t0:.0f}s")
        return 0
    finally:
        if proc:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except Exception:
                proc.kill()
        srv.shutdown()
        shutil.rmtree(perfil, ignore_errors=True)


if __name__ == "__main__":
    raise SystemExit(main())
