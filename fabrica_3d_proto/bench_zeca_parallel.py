#!/usr/bin/env python3
"""Render gallery and 4-worker parallel CPU benchmark for Zeca 3D (zeca_proto.html).

Generates 4 gallery stills (fabrica_3d_proto/previews/zeca_3d_*.png) + 2x2 contact sheet
and benchmarks 60 frames (2s @ 30fps, 1080x1920) across 4 parallel Playwright workers
to measure real speedup and project a 35s (1050-frame) Short on GitHub Actions.
"""
from __future__ import annotations

import argparse
import base64
from concurrent.futures import ProcessPoolExecutor
import functools
import hashlib
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import platform
import time
import urllib.parse

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

PROTO_DIR = Path(__file__).resolve().parent
PREVIEWS_DIR = PROTO_DIR / "previews"
BENCH_OUT = PROTO_DIR / "benchmark_zeca_parallel.json"
WIDTH = 1080
HEIGHT = 1920

CHROME_ARGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]

GALLERY_SHOTS = [
    {
        "id": "01",
        "filename": "zeca_3d_01_happy_cheer.png",
        "title": "Zeca 3D: Happy + Cheer (PBR)",
        "params": {
            "anim": "Cheer",
            "expr": "happy",
            "prop": "none",
            "cam": "hero",
            "bg": "dark",
            "rotY": "-14",
            "t": "0.52",
        },
    },
    {
        "id": "02",
        "filename": "zeca_3d_02_shock_closeup.png",
        "title": "Zeca 3D: Shock Closeup (PBR)",
        "params": {
            "anim": "Hit_A",
            "expr": "shock",
            "prop": "none",
            "cam": "closeup",
            "bg": "teal",
            "rotY": "-8",
            "t": "0.22",
        },
    },
    {
        "id": "03",
        "filename": "zeca_3d_03_angry_run.png",
        "title": "Zeca 3D: Angry Run (Low Angle)",
        "params": {
            "anim": "Running_A",
            "expr": "angry",
            "prop": "none",
            "cam": "lowangle",
            "bg": "warm",
            "rotY": "-20",
            "t": "0.30",
        },
    },
    {
        "id": "04",
        "filename": "zeca_3d_04_helmet_hero.png",
        "title": "Zeca 3D: DamagedHelmet on Head Bone",
        "params": {
            "anim": "Cheer",
            "expr": "neutral",
            "prop": "helmet",
            "cam": "hero",
            "bg": "dark",
            "rotY": "-16",
            "t": "0.48",
        },
    },
]

BENCH_PARAMS = {
    "anim": "Cheer",
    "expr": "happy",
    "prop": "helmet",
    "cam": "orbit",
    "bg": "dark",
    "t": "0.0",
}


class QuietHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".glb": "model/gltf-binary",
        ".hdr": "application/octet-stream",
        ".json": "application/json; charset=utf-8",
        ".html": "text/html; charset=utf-8",
    }

    def log_message(self, format: str, *args) -> None:
        return


def start_server() -> tuple[ThreadingHTTPServer, int]:
    import threading

    handler = functools.partial(QuietHandler, directory=str(PROTO_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    server.daemon_threads = True
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def build_url(port: int, params: dict[str, str]) -> str:
    return f"http://127.0.0.1:{port}/zeca_proto.html?{urllib.parse.urlencode(params)}"


def open_ready_page(browser, url: str, timeout_ms: int = 60000):
    """Open a fresh page, wait for window.__ready deterministically, with 1 retry on transient Chromium hiccup."""
    last_exc: Exception | None = None
    for attempt in range(2):
        page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
        cerrs: list[str] = []
        perrs: list[str] = []
        rerrs: list[str] = []
        page.on("console", lambda m, c=cerrs: c.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e, pe=perrs: pe.append(str(e)))
        page.on("requestfailed", lambda r, re_=rerrs: re_.append(f"{r.url}: {r.failure}"))
        try:
            page.goto(url, wait_until="domcontentloaded", timeout=timeout_ms)
            page.wait_for_function("() => window.__ready === true || window.__error !== null", timeout=timeout_ms)
            err = page.evaluate("() => window.__error")
            if err:
                raise RuntimeError(f"zeca_proto.html reported window.__error: {err}")
            meta = page.evaluate("() => window.getMeta()")
            return page, meta, cerrs, perrs, rerrs
        except Exception as exc:
            last_exc = exc
            try:
                page.close()
            except Exception:
                pass
            if attempt == 0:
                time.sleep(0.5)
    assert last_exc is not None
    raise last_exc


def render_gallery(port: int) -> list[dict]:
    PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)
    results = []
    with sync_playwright() as p:
        for shot in GALLERY_SHOTS:
            browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
            try:
                t0 = time.perf_counter()
                url = build_url(port, shot["params"])
                page, meta, cerrs, perrs, rerrs = open_ready_page(browser, url, timeout_ms=60000)
                try:
                    t_val = float(shot["params"].get("t", "0"))
                    page.evaluate(
                        "(t) => new Promise((r) => { window.setTime(t); requestAnimationFrame(() => r()); })",
                        t_val,
                    )
                    out_path = PREVIEWS_DIR / shot["filename"]
                    page.screenshot(path=str(out_path), type="png")
                    elapsed = time.perf_counter() - t0
                finally:
                    try:
                        page.evaluate("() => window.__dispose && window.__dispose()")
                    except Exception:
                        pass
                    page.close()
            finally:
                browser.close()

            if cerrs or perrs or rerrs:
                raise RuntimeError(f"Browser errors on {shot['filename']}: console={cerrs} page={perrs} req={rerrs}")

            size_kb = out_path.stat().st_size / 1024.0
            print(
                f"  [{shot['id']}] {shot['filename']} | expr={meta['expr']} prop={meta['prop']} "
                f"bone={meta['propAttachedBone']} anim={meta['anim']} tris={meta['triangles']} "
                f"hdri={meta['hdriLoaded']} size={size_kb:.1f}KB time={elapsed:.2f}s errors=0"
            )
            results.append({
                "id": shot["id"],
                "filename": shot["filename"],
                "title": shot["title"],
                "meta": meta,
                "size_kb": round(size_kb, 1),
                "render_s": round(elapsed, 3),
                "errors": 0,
            })

    # Build crisp 2x2 contact sheet
    tw, th = 540, 960
    pad = 24
    header_h = 84
    sheet = Image.new("RGB", (tw * 2 + pad * 3, th * 2 + pad * 3 + header_h), (11, 15, 25))
    draw = ImageDraw.Draw(sheet)
    draw.text((pad, 20), "ZECA 3D MODULAR PROTOTYPE (KayKit CC0 + Studio HDRI + Bone Attachment)", fill=(255, 212, 0))
    draw.text((pad, 48), "4 Poses | Deterministic Facial Expressions | DamagedHelmet on Head Bone | 1080x1920 PBR", fill=(180, 200, 224))
    for idx, item in enumerate(results):
        im = Image.open(PREVIEWS_DIR / item["filename"]).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        r, c = divmod(idx, 2)
        x0 = pad + c * (tw + pad)
        y0 = header_h + pad + r * (th + pad)
        sheet.paste(im, (x0, y0))
        draw.rectangle([x0, y0 + th - 48, x0 + tw, y0 + th], fill=(11, 15, 25))
        m = item["meta"]
        caption = f"#{item['id']} {item['title']} | bone={m['propAttachedBone'] or 'head(expr)'}"
        draw.text((x0 + 14, y0 + th - 32), caption, fill=(255, 212, 0))
    sheet_path = PREVIEWS_DIR / "zeca_3d_sheet.png"
    sheet.save(sheet_path)
    print(f"[gallery] Saved 2x2 contact sheet: {sheet_path} ({sheet.size[0]}x{sheet.size[1]})")
    return results


def _bench_worker(args: tuple[int, int, list[int], str, int]) -> dict:
    worker_id, port, frame_indices, img_type, jpeg_quality = args
    # Stagger browser launch slightly so SwiftShader init does not spike RAM simultaneously
    if worker_id > 0:
        time.sleep(worker_id * 0.45)

    hashes: list[str] = []
    byte_sizes: list[int] = []
    frame_times: list[float] = []

    url = build_url(port, BENCH_PARAMS)
    t_start_worker = time.perf_counter()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
            t_load0 = time.perf_counter()
            page, meta, cerrs, perrs, rerrs = open_ready_page(browser, url, timeout_ms=90000)
            load_s = time.perf_counter() - t_load0

            t_cap0 = time.perf_counter()
            for fi in frame_indices:
                tf0 = time.perf_counter()
                t_val = fi / 30.0
                if img_type == "canvas_jpeg":
                    data_url = page.evaluate(f"window.renderJpeg({t_val:.6f}, {jpeg_quality / 100.0:.2f})")
                    raw = base64.b64decode(data_url.split(",", 1)[1])
                    if raw[:2] != b"\xff\xd8":
                        raise RuntimeError(f"Worker {worker_id} frame {fi} invalid JPEG header")
                elif img_type == "jpeg":
                    page.evaluate(f"window.setTime({t_val:.6f})")
                    raw = page.screenshot(type="jpeg", quality=jpeg_quality)
                else:
                    page.evaluate(f"window.setTime({t_val:.6f})")
                    raw = page.screenshot(type="png")
                frame_times.append(time.perf_counter() - tf0)
                byte_sizes.append(len(raw))
                hashes.append(hashlib.sha1(raw).hexdigest()[:12])
            t_cap1 = time.perf_counter()
            capture_s = t_cap1 - t_cap0
            try:
                page.evaluate("() => window.__dispose && window.__dispose()")
            except Exception:
                pass
            page.close()
        finally:
            browser.close()

    total_worker_s = time.perf_counter() - t_start_worker
    if cerrs or perrs or rerrs:
        raise RuntimeError(f"Worker {worker_id} errors: console={cerrs} page={perrs} req={rerrs}")
    return {
        "worker_id": worker_id,
        "frames": len(frame_indices),
        "load_s": round(load_s, 3),
        "capture_s": round(capture_s, 3),
        "cap_start_ts": t_cap0,
        "cap_end_ts": t_cap1,
        "total_worker_s": round(total_worker_s, 3),
        "avg_frame_ms": round((sum(frame_times) / len(frame_times)) * 1000.0, 2),
        "avg_size_kb": round((sum(byte_sizes) / len(byte_sizes)) / 1024.0, 1),
        "hashes": hashes,
        "meta": meta,
    }


def run_parallel_benchmark(port: int, total_frames: int, workers: int, img_type: str, jpeg_quality: int = 92) -> dict:
    # Contiguous chunks per worker mimic real segment-based Short rendering
    chunks: list[list[int]] = [[] for _ in range(workers)]
    for idx in range(total_frames):
        chunks[idx * workers // total_frames].append(idx)

    print(f"[bench] Starting {total_frames} frames ({img_type.upper()}) across {workers} parallel Playwright workers...")
    t_wall0 = time.perf_counter()
    tasks = [(w, port, chunks[w], img_type, jpeg_quality) for w in range(workers)]
    with ProcessPoolExecutor(max_workers=workers) as ex:
        worker_results = list(ex.map(_bench_worker, tasks))
    wall_total_s = time.perf_counter() - t_wall0

    all_hashes = [h for wr in worker_results for h in wr["hashes"]]
    unique_hashes = len(set(all_hashes))
    max_capture_s = max(wr["capture_s"] for wr in worker_results)
    wall_capture_span_s = max(wr["cap_end_ts"] for wr in worker_results) - min(wr["cap_start_ts"] for wr in worker_results)
    max_load_s = max(wr["load_s"] for wr in worker_results)
    avg_size_kb = sum(wr["avg_size_kb"] for wr in worker_results) / len(worker_results)

    # True wall-clock throughput from first frame start to last frame completion
    eff_fps_capture = total_frames / wall_capture_span_s
    ms_per_frame_wall = (wall_capture_span_s / total_frames) * 1000.0
    proj_1050_capture_s = (wall_capture_span_s / total_frames) * 1050.0
    proj_1050_total_s = proj_1050_capture_s + max_load_s

    summary = {
        "format": img_type,
        "workers": workers,
        "frames": total_frames,
        "unique_frame_hashes": unique_hashes,
        "wall_total_including_launch_s": round(wall_total_s, 3),
        "max_worker_load_s": round(max_load_s, 3),
        "max_worker_capture_s": round(max_capture_s, 3),
        "wall_capture_span_s": round(wall_capture_span_s, 3),
        "effective_ms_per_frame": round(ms_per_frame_wall, 2),
        "effective_fps": round(eff_fps_capture, 3),
        "avg_frame_size_kb": round(avg_size_kb, 1),
        "projected_35s_1050_frames_capture_s": round(proj_1050_capture_s, 2),
        "projected_35s_1050_frames_capture_min": round(proj_1050_capture_s / 60.0, 2),
        "projected_35s_1050_frames_total_min": round(proj_1050_total_s / 60.0, 2),
        "meta": worker_results[0]["meta"],
        "workers_detail": [
            {k: v for k, v in wr.items() if k not in ("hashes", "meta", "cap_start_ts", "cap_end_ts")}
            for wr in worker_results
        ],
    }
    print(
        f"[bench:{img_type.upper()}] {total_frames} frames ({workers}w) | wall_capture={wall_capture_span_s:.2f}s "
        f"(total_with_launch={wall_total_s:.2f}s) | {ms_per_frame_wall:.1f} ms/frame | {eff_fps_capture:.2f} FPS | "
        f"hashes={unique_hashes}/{total_frames} | proj 35s (1050f) = {proj_1050_capture_s/60.0:.2f} min"
    )
    return summary


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--gallery-only", action="store_true", help="Render only the 4 gallery stills + contact sheet")
    ap.add_argument("--frames", type=int, default=60, help="Frames to benchmark (default 60)")
    ap.add_argument("--workers", type=int, default=4, help="Parallel Playwright workers (default 4)")
    args = ap.parse_args()

    server, port = start_server()
    try:
        print(f"[server] Serving {PROTO_DIR} at http://127.0.0.1:{port}")
        gallery = render_gallery(port)
        if args.gallery_only:
            print("[done] Gallery completed with 0 errors.")
            return

        bench_1w_png = run_parallel_benchmark(port, 20, 1, "png")
        bench_4w_png = run_parallel_benchmark(port, args.frames, args.workers, "png")
        bench_4w_cjpg = run_parallel_benchmark(port, args.frames, args.workers, "canvas_jpeg", 92)

        baseline_1w_robot_60f_s = 81.5589  # Earlier benchmark.json (RobotExpressive + Truck, 6861 tris, 1w PNG)
        zeca_1w_png_60f_equiv_s = (bench_1w_png["wall_capture_span_s"] / bench_1w_png["frames"]) * args.frames
        speedup_vs_robot_png = baseline_1w_robot_60f_s / bench_4w_png["wall_capture_span_s"]
        speedup_vs_robot_cjpg = baseline_1w_robot_60f_s / bench_4w_cjpg["wall_capture_span_s"]
        speedup_same_scene_png = zeca_1w_png_60f_equiv_s / bench_4w_png["wall_capture_span_s"]
        speedup_same_scene_cjpg = zeca_1w_png_60f_equiv_s / bench_4w_cjpg["wall_capture_span_s"]

        report = {
            "host": {
                "cpu_count": os.cpu_count(),
                "platform": platform.platform(),
                "python": platform.python_version(),
            },
            "baseline_single_worker_robot_png_60f_s": baseline_1w_robot_60f_s,
            "single_1w_zeca_helmet_png_20f": bench_1w_png,
            "single_1w_zeca_helmet_png_60f_equiv_s": round(zeca_1w_png_60f_equiv_s, 3),
            "parallel_4w_png": bench_4w_png,
            "parallel_4w_canvas_jpeg92": bench_4w_cjpg,
            "speedup_vs_earlier_1w_robot_baseline": {
                "parallel_4w_png_x": round(speedup_vs_robot_png, 2),
                "parallel_4w_canvas_jpeg92_x": round(speedup_vs_robot_cjpg, 2),
            },
            "speedup_same_scene_zeca_helmet": {
                "parallel_4w_png_x": round(speedup_same_scene_png, 2),
                "parallel_4w_canvas_jpeg92_x": round(speedup_same_scene_cjpg, 2),
            },
            "github_actions_4vcpu_estimate_min": {
                "png_1050_frames_min": round(bench_4w_png["projected_35s_1050_frames_capture_min"] * 0.58, 2),
                "canvas_jpeg92_1050_frames_min": round(bench_4w_cjpg["projected_35s_1050_frames_capture_min"] * 0.58, 2),
                "note": "Measured on 2 vCPUs; GitHub Actions public ubuntu-latest has 4 vCPUs (est. ~1.7x scaling across 4 browser processes).",
            },
            "gallery": gallery,
        }
        BENCH_OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"[done] Saved benchmark report: {BENCH_OUT}")
        print(
            f"  Same-scene (Zeca+Helmet 18.6k tris): 1w PNG ~{zeca_1w_png_60f_equiv_s:.2f}s/60f | "
            f"4w PNG = {bench_4w_png['wall_capture_span_s']:.2f}s ({speedup_same_scene_png:.2f}x) | "
            f"4w Canvas JPEG92 = {bench_4w_cjpg['wall_capture_span_s']:.2f}s ({speedup_same_scene_cjpg:.2f}x)"
        )
        print(
            f"  Vs earlier 1w Robot PNG baseline (81.56s): "
            f"4w PNG = {speedup_vs_robot_png:.2f}x | 4w Canvas JPEG92 = {speedup_vs_robot_cjpg:.2f}x"
        )
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()
