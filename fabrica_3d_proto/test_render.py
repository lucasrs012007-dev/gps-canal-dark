#!/usr/bin/env python3
"""
Headless CPU WebGL renderer, visual gallery generator, and 60-frame benchmark
for fabrica_3d_proto/player_3d.html.

Outputs (isolated inside fabrica_3d_proto/):
  - previews/01_robot_pbr_hero.png .. 08_helmet_pbr_closeup.png (1080x1920)
  - previews/contact_sheet.png (4x2 labeled comparison grid)
  - benchmark.json (real 60-frame CPU benchmark PBR vs Clay + 1050-frame projection)
"""

from __future__ import annotations

import argparse
import functools
import hashlib
import http.server
import json
import os
import platform
import socketserver
import statistics
import sys
import threading
import time
import urllib.parse
from pathlib import Path
from typing import Any

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import Browser, ConsoleMessage, Page, Request, Response, sync_playwright

BASE_DIR = Path(__file__).resolve().parent
PREVIEWS_DIR = BASE_DIR / "previews"
BENCHMARK_PATH = BASE_DIR / "benchmark.json"

VIEWPORT_W = 1080
VIEWPORT_H = 1920
BENCHMARK_FRAMES = 60
BENCHMARK_FPS = 30.0
PROJECTION_SECONDS = 35
PROJECTION_FRAMES = int(PROJECTION_SECONDS * BENCHMARK_FPS)

CHROMIUM_CPU_ARGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]

GALLERY_SHOTS: list[dict[str, Any]] = [
    {
        "id": "01",
        "filename": "01_robot_pbr_hero.png",
        "title": "RobotExpressive (PBR)",
        "tag": "PBR vs Clay",
        "params": {
            "model": "assets/RobotExpressive.glb",
            "anim": "Wave",
            "look": "pbr",
            "cam": "hero",
            "bg": "studio",
            "rotY": "-28",
            "t": "0.78",
        },
    },
    {
        "id": "02",
        "filename": "02_robot_clay_hero.png",
        "title": "RobotExpressive (Clay)",
        "tag": "PBR vs Clay",
        "params": {
            "model": "assets/RobotExpressive.glb",
            "anim": "Wave",
            "look": "clay",
            "cam": "hero",
            "bg": "warm",
            "rotY": "-28",
            "t": "0.78",
        },
    },
    {
        "id": "03",
        "filename": "03_robot_truck_scene_clay.png",
        "title": "Robot + MilkTruck (Clay)",
        "tag": "Cena + Prop",
        "params": {
            "model": "assets/RobotExpressive.glb",
            "prop": "assets/CesiumMilkTruck.glb",
            "propX": "-0.45",
            "propZ": "-2.35",
            "propScale": "0.92",
            "propRotY": "32",
            "anim": "Dance",
            "look": "clay",
            "cam": "hero",
            "bg": "warm",
            "t": "1.20",
        },
    },
    {
        "id": "04",
        "filename": "04_xbot_pbr_lowangle.png",
        "title": "Xbot Run (PBR)",
        "tag": "Low Angle",
        "params": {
            "model": "assets/Xbot.glb",
            "anim": "run",
            "look": "pbr",
            "cam": "lowangle",
            "bg": "dark",
            "t": "0.25",
        },
    },
    {
        "id": "05",
        "filename": "05_xbot_clay_closeup.png",
        "title": "Xbot Agree (Clay)",
        "tag": "Closeup",
        "params": {
            "model": "assets/Xbot.glb",
            "anim": "agree",
            "look": "clay",
            "cam": "closeup",
            "bg": "teal",
            "t": "0.70",
        },
    },
    {
        "id": "06",
        "filename": "06_soldier_pbr_hero.png",
        "title": "Soldier Run (PBR)",
        "tag": "Shake + rotY 180",
        "params": {
            "model": "assets/Soldier.glb",
            "rotY": "180",
            "anim": "Run",
            "look": "pbr",
            "cam": "hero",
            "bg": "dark",
            "t": "0.35",
            "shake": "0.20",
        },
    },
    {
        "id": "07",
        "filename": "07_fox_clay_orbit.png",
        "title": "Fox Run (Clay)",
        "tag": "Orbit",
        "params": {
            "model": "assets/Fox.glb",
            "anim": "Run",
            "look": "clay",
            "cam": "orbit",
            "bg": "warm",
            "t": "0.45",
        },
    },
    {
        "id": "08",
        "filename": "08_helmet_pbr_closeup.png",
        "title": "DamagedHelmet (PBR)",
        "tag": "Prop HDRI",
        "params": {
            "model": "assets/DamagedHelmet.glb",
            "look": "pbr",
            "cam": "lowangle",
            "bg": "dark",
            "rotY": "-22",
            "t": "0.50",
        },
    },
]

BENCHMARK_SCENARIOS: list[dict[str, Any]] = [
    {
        "id": "scenario_a_pbr",
        "label": "Scenario A (PBR): RobotExpressive + CesiumMilkTruck, Dance, orbit, studio",
        "look": "pbr",
        "params": {
            "model": "assets/RobotExpressive.glb",
            "prop": "assets/CesiumMilkTruck.glb",
            "propX": "-0.95",
            "propZ": "-1.85",
            "propScale": "1.0",
            "propRotY": "28",
            "anim": "Dance",
            "look": "pbr",
            "cam": "orbit",
            "bg": "studio",
            "t": "0.0",
        },
    },
    {
        "id": "scenario_b_clay",
        "label": "Scenario B (Clay): RobotExpressive + CesiumMilkTruck, Dance, orbit, warm",
        "look": "clay",
        "params": {
            "model": "assets/RobotExpressive.glb",
            "prop": "assets/CesiumMilkTruck.glb",
            "propX": "-0.95",
            "propZ": "-1.85",
            "propScale": "1.0",
            "propRotY": "28",
            "anim": "Dance",
            "look": "clay",
            "cam": "orbit",
            "bg": "warm",
            "t": "0.0",
        },
    },
]


class QuietStaticHandler(http.server.SimpleHTTPRequestHandler):
    """Static HTTP handler with explicit MIME types for Three.js ES modules and GLB/HDR assets."""

    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "application/javascript; charset=utf-8",
        ".mjs": "application/javascript; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".glb": "model/gltf-binary",
        ".gltf": "model/gltf+json",
        ".hdr": "application/octet-stream",
        ".png": "image/png",
    }

    def log_message(self, format: str, *args: Any) -> None:
        return


class EphemeralHttpServer:
    """Context manager serving BASE_DIR on 127.0.0.1 with an OS-assigned ephemeral port."""

    def __init__(self, directory: Path) -> None:
        self.directory = directory
        self._server: socketserver.TCPServer | None = None
        self._thread: threading.Thread | None = None
        self.base_url: str = ""

    def __enter__(self) -> "EphemeralHttpServer":
        handler = functools.partial(QuietStaticHandler, directory=str(self.directory))
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        server.daemon_threads = True
        port = server.server_address[1]
        self._server = server
        self.base_url = f"http://127.0.0.1:{port}"
        self._thread = threading.Thread(target=server.serve_forever, daemon=True)
        self._thread.start()
        return self

    def __exit__(self, exc_type: Any, exc: Any, tb: Any) -> None:
        if self._server is not None:
            self._server.shutdown()
            self._server.server_close()
        if self._thread is not None:
            self._thread.join(timeout=2.0)


def build_player_url(base_url: str, params: dict[str, str]) -> str:
    query = urllib.parse.urlencode(params)
    return f"{base_url}/player_3d.html?{query}"


def read_cpu_model() -> str:
    cpuinfo = Path("/proc/cpuinfo")
    if cpuinfo.exists():
        for line in cpuinfo.read_text(encoding="utf-8", errors="ignore").splitlines():
            if line.lower().startswith("model name"):
                parts = line.split(":", 1)
                if len(parts) == 2 and parts[1].strip():
                    return parts[1].strip()
    return platform.processor() or "unknown"


def read_memory_gb() -> float | None:
    meminfo = Path("/proc/meminfo")
    if meminfo.exists():
        for line in meminfo.read_text(encoding="utf-8", errors="ignore").splitlines():
            if line.startswith("MemTotal:"):
                tokens = line.split()
                if len(tokens) >= 2 and tokens[1].isdigit():
                    return round(int(tokens[1]) / (1024 * 1024), 2)
    return None


def attach_error_listeners(page: Page) -> dict[str, list[str]]:
    logs: dict[str, list[str]] = {
        "console_errors": [],
        "console_warnings": [],
        "page_errors": [],
        "request_failures": [],
        "http_errors": [],
    }

    def on_console(msg: ConsoleMessage) -> None:
        if msg.type == "error":
            logs["console_errors"].append(msg.text)
        elif msg.type == "warning":
            logs["console_warnings"].append(msg.text)

    def on_pageerror(err: Any) -> None:
        logs["page_errors"].append(str(err))

    def on_requestfailed(req: Request) -> None:
        failure = req.failure
        logs["request_failures"].append(f"{req.url} ({failure})")

    def on_response(resp: Response) -> None:
        if resp.status >= 400:
            logs["http_errors"].append(f"HTTP {resp.status} {resp.url}")

    page.on("console", on_console)
    page.on("pageerror", on_pageerror)
    page.on("requestfailed", on_requestfailed)
    page.on("response", on_response)
    return logs


def wait_for_player_ready(page: Page, timeout_ms: int = 60000) -> dict[str, Any]:
    page.wait_for_function(
        "() => window.__ready === true || window.__error !== null",
        timeout=timeout_ms,
    )
    error_val = page.evaluate("() => window.__error")
    if error_val is not None:
        raise RuntimeError(f"player_3d.html reported window.__error: {error_val}")

    meta = page.evaluate(
        """async () => {
            await window.READY;
            return window.getMeta();
        }"""
    )
    if not isinstance(meta, dict):
        raise RuntimeError("window.getMeta() did not return a metadata object")
    return meta


def assert_zero_errors(label: str, logs: dict[str, list[str]]) -> None:
    problems: list[str] = []
    if logs["console_errors"]:
        problems.append(f"console_errors={logs['console_errors']}")
    if logs["page_errors"]:
        problems.append(f"page_errors={logs['page_errors']}")
    if logs["request_failures"]:
        problems.append(f"request_failures={logs['request_failures']}")
    if logs["http_errors"]:
        problems.append(f"http_errors={logs['http_errors']}")
    if problems:
        raise RuntimeError(f"[{label}] Runtime errors detected: " + "; ".join(problems))


def load_font(size: int, bold: bool = False, mono: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates: list[str] = []
    if mono:
        candidates = [
            "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
            "/usr/share/fonts/truetype/liberation/LiberationMono-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        ]
    else:
        candidates = [
            "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
            "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        ]
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size=size)
    return ImageFont.load_default()


def clear_error_logs(logs: dict[str, list[str]]) -> None:
    for bucket in logs.values():
        bucket.clear()


def render_gallery(browser: Browser, base_url: str) -> list[dict[str, Any]]:
    PREVIEWS_DIR.mkdir(parents=True, exist_ok=True)
    results: list[dict[str, Any]] = []

    print(f"[gallery] Rendering {len(GALLERY_SHOTS)} shots at {VIEWPORT_W}x{VIEWPORT_H}...")
    context = browser.new_context(
        viewport={"width": VIEWPORT_W, "height": VIEWPORT_H},
        device_scale_factor=1,
    )
    page = context.new_page()
    logs = attach_error_listeners(page)
    try:
        for shot in GALLERY_SHOTS:
            clear_error_logs(logs)
            url = build_player_url(base_url, shot["params"])

            t0 = time.perf_counter()
            page.goto(url, wait_until="domcontentloaded", timeout=60000)
            meta = wait_for_player_ready(page)
            t_val = float(shot["params"].get("t", "0"))
            page.evaluate(
                """(t) => new Promise((resolve) => {
                    window.setTime(t);
                    requestAnimationFrame(() => resolve());
                })""",
                t_val,
            )
            out_path = PREVIEWS_DIR / shot["filename"]
            png_bytes = page.screenshot(type="png")
            out_path.write_bytes(png_bytes)
            assert_zero_errors(shot["filename"], logs)

            elapsed_s = time.perf_counter() - t0
            with Image.open(out_path) as img:
                w, h = img.size
            if (w, h) != (VIEWPORT_W, VIEWPORT_H):
                raise RuntimeError(f"Expected {VIEWPORT_W}x{VIEWPORT_H} for {shot['filename']}, got {w}x{h}")

            record = {
                "id": shot["id"],
                "filename": shot["filename"],
                "path": str(out_path),
                "title": shot["title"],
                "tag": shot["tag"],
                "params": shot["params"],
                "width": w,
                "height": h,
                "size_kb": round(len(png_bytes) / 1024.0, 1),
                "render_total_sec": round(elapsed_s, 3),
                "meta": meta,
                "console_errors": len(logs["console_errors"]),
                "page_errors": len(logs["page_errors"]),
                "console_warnings": len(logs["console_warnings"]),
            }
            results.append(record)
            print(
                f"  [{shot['id']}] {shot['filename']} | look={meta.get('look')} cam={meta.get('cam')} "
                f"anim={meta.get('anim')} tris={meta.get('triangles')} hdri={meta.get('hdriLoaded')} "
                f"size={record['size_kb']}KB time={record['render_total_sec']}s errors=0"
            )
            # Release WebGL resources cleanly before loading next scene
            page.goto("about:blank", wait_until="load")
    finally:
        context.close()

    return results


def build_contact_sheet(gallery_results: list[dict[str, Any]]) -> Path:
    cols = 4
    rows = 2
    tile_w = 540
    tile_h = 960
    footer_h = 124
    pad_x = 32
    pad_y = 32
    header_h = 138
    outer_pad = 36

    sheet_w = outer_pad * 2 + cols * tile_w + (cols - 1) * pad_x
    sheet_h = outer_pad * 2 + header_h + rows * (tile_h + footer_h) + (rows - 1) * pad_y

    bg_color = (14, 18, 26)
    card_bg = (22, 28, 39)
    border_color = (52, 64, 84)
    text_primary = (240, 244, 250)
    text_secondary = (165, 178, 198)
    text_muted = (122, 136, 158)

    badge_pbr_bg = (30, 64, 108)
    badge_pbr_fg = (212, 234, 255)
    badge_clay_bg = (116, 74, 40)
    badge_clay_fg = (255, 236, 214)

    canvas = Image.new("RGB", (sheet_w, sheet_h), bg_color)
    draw = ImageDraw.Draw(canvas)

    font_header_title = load_font(42, bold=True)
    font_header_sub = load_font(22, bold=False)
    font_card_title = load_font(24, bold=True)
    font_badge = load_font(18, bold=True, mono=True)
    font_meta = load_font(17, bold=False, mono=True)
    font_stats = load_font(16, bold=False, mono=True)

    # Header block
    renderer_label = gallery_results[0]["meta"].get("renderer", "Three.js WebGL") if gallery_results else "Three.js WebGL"
    title_text = "FABRICA 3D PROTO: GALERIA 1080x1920 (PBR vs CLAY)"
    sub_text = (
        "4 Personagens (RobotExpressive, Xbot, Soldier, Fox) | 2 Props (CesiumMilkTruck, DamagedHelmet) | "
        "4 Cameras (hero, closeup, orbit, lowangle)"
    )
    sub_text_2 = f"Motor: player_3d.html | HDRI: studio.hdr | Render CPU Headless: {renderer_label}"

    draw.text((outer_pad, outer_pad), title_text, fill=text_primary, font=font_header_title)
    draw.text((outer_pad, outer_pad + 56), sub_text, fill=text_secondary, font=font_header_sub)
    draw.text((outer_pad, outer_pad + 88), sub_text_2, fill=text_muted, font=font_stats)

    # Subtle separator line under header
    sep_y = outer_pad + header_h - 14
    draw.line([(outer_pad, sep_y), (sheet_w - outer_pad, sep_y)], fill=border_color, width=2)

    for idx, item in enumerate(gallery_results):
        r = idx // cols
        c = idx % cols
        x0 = outer_pad + c * (tile_w + pad_x)
        y0 = outer_pad + header_h + r * (tile_h + footer_h + pad_y)
        card_h = tile_h + footer_h

        # Full card background + 4-sided hairline border
        draw.rectangle([x0 - 1, y0 - 1, x0 + tile_w, y0 + card_h], fill=card_bg, outline=border_color, width=2)

        with Image.open(item["path"]) as src_img:
            resized = src_img.convert("RGB").resize((tile_w, tile_h), Image.Resampling.LANCZOS)
            canvas.paste(resized, (x0, y0))

        # Divider between image and footer
        fy = y0 + tile_h
        draw.line([(x0, fy), (x0 + tile_w, fy)], fill=border_color, width=1)

        params = item["params"]
        meta = item["meta"]
        look = str(meta.get("look", params.get("look", "pbr"))).upper()
        cam = str(meta.get("cam", params.get("cam", "hero")))
        bg = str(params.get("bg", "studio"))
        anim = str(meta.get("anim") or "static")
        t_str = str(params.get("t", "0"))

        # Row 1: ID + Title + Look badge
        label_title = f"#{item['id']} {item['title']}"
        draw.text((x0 + 16, fy + 14), label_title, fill=text_primary, font=font_card_title)

        badge_text = look
        bbox = draw.textbbox((0, 0), badge_text, font=font_badge)
        bw = (bbox[2] - bbox[0]) + 22
        bh = 28
        bx1 = x0 + tile_w - 16
        bx0 = bx1 - bw
        by0 = fy + 14
        by1 = by0 + bh
        b_bg = badge_clay_bg if look == "CLAY" else badge_pbr_bg
        b_fg = badge_clay_fg if look == "CLAY" else badge_pbr_fg
        draw.rounded_rectangle([bx0, by0, bx1, by1], radius=6, fill=b_bg)
        draw.text((bx0 + 11, by0 + 4), badge_text, fill=b_fg, font=font_badge)

        # Row 2: Camera, anim, bg, t
        line2 = f"cam: {cam} | anim: {anim} | bg: {bg} | t: {t_str}s"
        draw.text((x0 + 16, fy + 52), line2, fill=text_secondary, font=font_meta)

        # Row 3: Geometry + tag + HDRI status
        tris = meta.get("triangles", 0)
        meshes = meta.get("meshes", 0)
        mesh_unit = "mesh" if meshes == 1 else "meshes"
        hdri_flag = "OK" if meta.get("hdriLoaded") else "FALLBACK"
        line3 = f"{item['tag']} | {meshes} {mesh_unit} | {tris:,} tris | HDRI: {hdri_flag}"
        draw.text((x0 + 16, fy + 84), line3, fill=text_muted, font=font_stats)

    out_path = PREVIEWS_DIR / "contact_sheet.png"
    canvas.save(out_path, format="PNG", optimize=True)
    print(f"[gallery] Contact sheet saved: {out_path} ({sheet_w}x{sheet_h})")
    return out_path


def run_single_benchmark(browser: Browser, base_url: str, scenario: dict[str, Any]) -> dict[str, Any]:
    context = browser.new_context(
        viewport={"width": VIEWPORT_W, "height": VIEWPORT_H},
        device_scale_factor=1,
    )
    page = context.new_page()
    logs = attach_error_listeners(page)
    url = build_player_url(base_url, scenario["params"])

    print(f"[benchmark] Starting {scenario['label']} ({BENCHMARK_FRAMES} frames @ {int(BENCHMARK_FPS)}fps)...")
    t_load_start = time.perf_counter()
    try:
        page.goto(url, wait_until="domcontentloaded", timeout=60000)
        meta = wait_for_player_ready(page)
        load_sec = time.perf_counter() - t_load_start

        frame_totals_ms: list[float] = []
        set_time_ms_list: list[float] = []
        screenshot_ms_list: list[float] = []
        frame_sizes_bytes: list[int] = []
        frame_hashes: set[str] = set()

        t_bench_start = time.perf_counter()
        for i in range(BENCHMARK_FRAMES):
            sim_t = i / BENCHMARK_FPS
            tf0 = time.perf_counter()
            page.evaluate(
                """(t) => new Promise((resolve) => {
                    window.setTime(t);
                    requestAnimationFrame(() => resolve());
                })""",
                sim_t,
            )
            tf1 = time.perf_counter()
            png_bytes = page.screenshot(type="png")
            tf2 = time.perf_counter()

            if not png_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
                raise RuntimeError(f"[{scenario['id']}] Frame {i} did not produce valid PNG bytes")

            set_time_ms_list.append((tf1 - tf0) * 1000.0)
            screenshot_ms_list.append((tf2 - tf1) * 1000.0)
            frame_totals_ms.append((tf2 - tf0) * 1000.0)
            frame_sizes_bytes.append(len(png_bytes))
            frame_hashes.add(hashlib.sha256(png_bytes).hexdigest()[:16])

        t_bench_end = time.perf_counter()
        assert_zero_errors(scenario["id"], logs)
        page.goto("about:blank", wait_until="load")
    finally:
        context.close()

    total_60_sec = t_bench_end - t_bench_start
    avg_frame_ms = (total_60_sec / BENCHMARK_FRAMES) * 1000.0
    effective_fps = BENCHMARK_FRAMES / total_60_sec
    projected_1050_sec = (total_60_sec / BENCHMARK_FRAMES) * PROJECTION_FRAMES
    projected_1050_with_load_sec = projected_1050_sec + load_sec

    sorted_totals = sorted(frame_totals_ms)
    p95_idx = min(len(sorted_totals) - 1, int(round(0.95 * (len(sorted_totals) - 1))))

    summary = {
        "id": scenario["id"],
        "label": scenario["label"],
        "look": scenario["look"],
        "params": scenario["params"],
        "meta": meta,
        "frames_captured": BENCHMARK_FRAMES,
        "unique_frame_hashes": len(frame_hashes),
        "scene_load_sec": round(load_sec, 4),
        "total_60_frames_sec": round(total_60_sec, 4),
        "avg_ms_per_frame": round(avg_frame_ms, 2),
        "avg_set_time_ms": round(statistics.mean(set_time_ms_list), 2),
        "avg_screenshot_ms": round(statistics.mean(screenshot_ms_list), 2),
        "min_frame_ms": round(min(frame_totals_ms), 2),
        "median_frame_ms": round(statistics.median(frame_totals_ms), 2),
        "p95_frame_ms": round(sorted_totals[p95_idx], 2),
        "max_frame_ms": round(max(frame_totals_ms), 2),
        "effective_fps": round(effective_fps, 3),
        "avg_png_kb": round(statistics.mean(frame_sizes_bytes) / 1024.0, 1),
        "projected_35s_1050_frames_sec": round(projected_1050_sec, 2),
        "projected_35s_1050_frames_min": round(projected_1050_sec / 60.0, 2),
        "projected_35s_with_load_sec": round(projected_1050_with_load_sec, 2),
        "projected_35s_with_load_min": round(projected_1050_with_load_sec / 60.0, 2),
        "console_errors": len(logs["console_errors"]),
        "page_errors": len(logs["page_errors"]),
        "console_warnings": len(logs["console_warnings"]),
    }

    print(
        f"  -> {scenario['look'].upper()}: load={summary['scene_load_sec']}s | "
        f"60 frames={summary['total_60_frames_sec']}s | "
        f"avg={summary['avg_ms_per_frame']} ms/frame "
        f"(setTime={summary['avg_set_time_ms']}ms, png={summary['avg_screenshot_ms']}ms) | "
        f"FPS={summary['effective_fps']} | unique_frames={summary['unique_frame_hashes']}/60 | "
        f"proj 1050f={summary['projected_35s_1050_frames_sec']}s "
        f"({summary['projected_35s_1050_frames_min']} min) | errors=0"
    )
    return summary


def build_benchmark_report(
    gallery_results: list[dict[str, Any]],
    bench_results: list[dict[str, Any]],
) -> dict[str, Any]:
    cpu_count = os.cpu_count() or 1
    cpu_model = read_cpu_model()
    mem_gb = read_memory_gb()

    by_look = {item["look"]: item for item in bench_results}
    pbr = by_look.get("pbr")
    clay = by_look.get("clay")

    comparison: dict[str, Any] = {}
    if pbr and clay:
        delta_ms = round(clay["avg_ms_per_frame"] - pbr["avg_ms_per_frame"], 2)
        delta_pct = round(((clay["avg_ms_per_frame"] - pbr["avg_ms_per_frame"]) / pbr["avg_ms_per_frame"]) * 100.0, 2)
        faster_mode = "clay" if clay["avg_ms_per_frame"] < pbr["avg_ms_per_frame"] else "pbr"
        comparison = {
            "pbr_avg_ms_per_frame": pbr["avg_ms_per_frame"],
            "clay_avg_ms_per_frame": clay["avg_ms_per_frame"],
            "clay_minus_pbr_ms": delta_ms,
            "clay_minus_pbr_pct": delta_pct,
            "faster_mode": faster_mode,
            "pbr_1050_frames_min": pbr["projected_35s_1050_frames_min"],
            "clay_1050_frames_min": clay["projected_35s_1050_frames_min"],
        }

    # Estimate GitHub Actions ubuntu-latest scaling carefully based on measured vCPU count
    # Public repo ubuntu-latest runs on 4 vCPUs (16 GB RAM); private repo standard runs on 2 vCPUs (7 GB RAM).
    # SwiftShader rasterization scales partially with vCPUs, while single-threaded PNG encoding + IPC scales ~1.0x.
    gha_notes: dict[str, Any] = {
        "local_vm_vcpus": cpu_count,
        "local_vm_cpu_model": cpu_model,
        "local_vm_memory_gb": mem_gb,
        "github_actions_ubuntu_latest_specs": {
            "public_repo_runner": "4 vCPUs, 16 GB RAM (Azure Standard_D4ads_v5 / EPYC or Xeon)",
            "private_repo_runner": "2 vCPUs, 7 GB RAM (Azure Standard_DS2_v2)",
        },
        "scaling_factor_notes": (
            f"This VM exposes {cpu_count} vCPUs ({cpu_model}). "
            "On a 2-vCPU private ubuntu-latest runner, expect roughly 0.9x to 1.15x of the measured time (near parity). "
            "On a 4-vCPU public ubuntu-latest runner, SwiftShader software rasterization benefits from extra threads "
            "(estimated 1.30x to 1.65x faster WebGL render), while Playwright PNG encoding and IPC remain largely single-threaded "
            "(overall blended speedup estimated around 1.20x to 1.45x, i.e., factor 0.69 to 0.83 of 2-vCPU wall time). "
            "Using parallel Chromium worker tabs or raw canvas readback / JPEG/PPM pipe can reduce total 1050-frame CI time further."
        ),
    }

    if pbr and clay:
        gha_notes["estimated_4vcpu_public_runner_1050_frames_min"] = {
            "pbr_conservative_1_20x": round(pbr["projected_35s_1050_frames_min"] / 1.20, 2),
            "pbr_optimistic_1_45x": round(pbr["projected_35s_1050_frames_min"] / 1.45, 2),
            "clay_conservative_1_20x": round(clay["projected_35s_1050_frames_min"] / 1.20, 2),
            "clay_optimistic_1_45x": round(clay["projected_35s_1050_frames_min"] / 1.45, 2),
        }

    report = {
        "schema_version": "1.0",
        "viewport": {"width": VIEWPORT_W, "height": VIEWPORT_H},
        "chromium_args": CHROMIUM_CPU_ARGS,
        "benchmark_config": {
            "frames": BENCHMARK_FRAMES,
            "fps": BENCHMARK_FPS,
            "duration_sec": BENCHMARK_FRAMES / BENCHMARK_FPS,
            "projection_seconds": PROJECTION_SECONDS,
            "projection_frames": PROJECTION_FRAMES,
            "capture_method": "window.setTime(i/30) + requestAnimationFrame + page.screenshot(type='png') in memory",
            "timing_methodology_note": (
                "window.setTime(t) updates animation mixers, skeletons, camera, and enqueues Three.js WebGL draw calls "
                "asynchronously to Chromium ANGLE/SwiftShader (~15 ms on the JS thread). SwiftShader CPU rasterization, "
                "compositor readback, and 1080x1920 PNG encoding flush synchronously during page.screenshot(type='png'). "
                "Total frame time (setTime + screenshot) therefore measures full end-to-end CPU render and PNG capture."
            ),
        },
        "environment": {
            "os": platform.platform(),
            "python_version": platform.python_version(),
            "cpu_count": cpu_count,
            "cpu_model": cpu_model,
            "memory_gb": mem_gb,
            "webgl_renderer": (
                bench_results[0]["meta"].get("renderer")
                if bench_results
                else (gallery_results[0]["meta"].get("renderer") if gallery_results else "unknown")
            ),
        },
        "comparison_pbr_vs_clay": comparison,
        "scenarios": bench_results,
        "github_actions_projection_notes": gha_notes,
        "gallery_summary": [
            {
                "id": item["id"],
                "filename": item["filename"],
                "look": item["meta"].get("look"),
                "cam": item["meta"].get("cam"),
                "anim": item["meta"].get("anim"),
                "triangles": item["meta"].get("triangles"),
                "hdriLoaded": item["meta"].get("hdriLoaded"),
                "size_kb": item["size_kb"],
                "render_total_sec": item["render_total_sec"],
                "console_errors": item["console_errors"],
                "page_errors": item["page_errors"],
            }
            for item in gallery_results
        ],
    }
    return report


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Render 8-shot 3D preview gallery + contact sheet + 60-frame CPU benchmark."
    )
    parser.add_argument(
        "--gallery-only",
        action="store_true",
        help="Only render the 8 gallery PNGs and contact_sheet.png (skip 60-frame benchmark).",
    )
    parser.add_argument(
        "--benchmark-only",
        action="store_true",
        help="Only run the 60-frame PBR vs Clay benchmark and write benchmark.json.",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.gallery_only and args.benchmark_only:
        print("Error: --gallery-only and --benchmark-only cannot be combined.", file=sys.stderr)
        return 2

    gallery_results: list[dict[str, Any]] = []
    bench_results: list[dict[str, Any]] = []

    with EphemeralHttpServer(BASE_DIR) as server:
        print(f"[server] Serving {BASE_DIR} at {server.base_url}")
        with sync_playwright() as p:
            if not args.benchmark_only:
                browser = p.chromium.launch(headless=True, args=CHROMIUM_CPU_ARGS)
                try:
                    gallery_results = render_gallery(browser, server.base_url)
                    build_contact_sheet(gallery_results)
                finally:
                    browser.close()

            if not args.gallery_only:
                for scenario in BENCHMARK_SCENARIOS:
                    browser = p.chromium.launch(headless=True, args=CHROMIUM_CPU_ARGS)
                    try:
                        res = run_single_benchmark(browser, server.base_url, scenario)
                        bench_results.append(res)
                    finally:
                        browser.close()

    if not args.gallery_only:
        report = build_benchmark_report(gallery_results, bench_results)
        BENCHMARK_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=True) + "\n", encoding="utf-8")
        print(f"[benchmark] Saved report: {BENCHMARK_PATH}")
        comp = report.get("comparison_pbr_vs_clay", {})
        if comp:
            print(
                f"[summary] PBR={comp['pbr_avg_ms_per_frame']} ms/f ({comp['pbr_1050_frames_min']} min/35s) | "
                f"CLAY={comp['clay_avg_ms_per_frame']} ms/f ({comp['clay_1050_frames_min']} min/35s) | "
                f"delta={comp['clay_minus_pbr_ms']} ms/f ({comp['clay_minus_pbr_pct']}%) | "
                f"vCPUs={report['environment']['cpu_count']}"
            )

    print("[done] All renders completed with 0 console errors and 0 page errors.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
