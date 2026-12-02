#!/usr/bin/env python3
"""End-to-end 3D Short renderer for fabrica_3d_proto (ep3d_teste_capacete.mp4).

Pipeline (100% isolated inside fabrica_3d_proto/):
1. Generates 5 narration clips with edge-tts (pt-BR-AntonioNeural, +12%) + WordBoundary timestamps
   and measures exact durations via ffprobe -> out/timeline_ep3d.json
2. Synthesizes clean deterministic SFX (impact cut, scene whooshes, royal payoff chime, poll pop)
   and mixes narration + 0.22s pre-payoff silence + SFX in -14 LUFS via ffmpeg
3. Captures 3x2 visual proof sheet -> out/ep3d_storyboard_check.png
4. Renders all 720x1280 @ 24 FPS frames in 4 parallel Playwright workers using window.renderJpeg(t, 0.90)
5. Upscales cleanly with ffmpeg lanczos to 1080x1920 MP4 (libx264, yuv420p, crf 22, aac 128k, < 8 MB)
   and validates final MP4 with ffprobe.
"""
from __future__ import annotations

import argparse
import asyncio
import base64
from concurrent.futures import ProcessPoolExecutor
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import io
import json
import math
import os
from pathlib import Path
import shutil
import struct
import subprocess
import threading
import time
import urllib.parse
import wave

import edge_tts
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

PROTO_DIR = Path(__file__).resolve().parent
OUT_DIR = PROTO_DIR / "out"
TIMELINE_PATH = OUT_DIR / "timeline_ep3d.json"
STORYBOARD_PATH = OUT_DIR / "ep3d_storyboard_check.png"
MP4_PATH = OUT_DIR / "ep3d_teste_capacete.mp4"
REPORT_PATH = OUT_DIR / "render_report.json"

RENDER_W = 720
RENDER_H = 1280
FPS = 24
VOICE = "pt-BR-AntonioNeural"
RATE = "+12%"
SILENCIO_PRE_PAYOFF = 0.22

CHROME_ARGS = [
    "--no-sandbox",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
]

SCENES_SPEC = [
    {
        "id": "gancho",
        "hud": "CAPACETE TRAVADO!",
        "fala": "Você piscou e caiu na Idade Média com um capacete espacial travado na cabeça!",
        "gap_after": 0.12,
        "silencio_pre": 0.0,
    },
    {
        "id": "poder",
        "hud": "A PROVA DE FLECHA",
        "fala": "Nenhuma flecha atravessa o visor. Os guardas fogem achando que você é um deus de ferro.",
        "gap_after": 0.12,
        "silencio_pre": 0.0,
    },
    {
        "id": "problema",
        "hud": "SOPA NO CANUDINHO",
        "fala": "O problema? O capacete nunca mais abre. Pra comer, só passando sopa pelo respirador.",
        "gap_after": 0.0,
        "silencio_pre": 0.0,
    },
    {
        "id": "virada",
        "hud": "REI EM 5 MINUTOS",
        "fala": "Em troca, você vira o rei invencível do castelo em cinco minutos.",
        "gap_after": 0.22,
        "silencio_pre": SILENCIO_PRE_PAYOFF,
    },
    {
        "id": "enquete",
        "hud": "ESCOLHA AGORA",
        "fala": "Toparia virar rei sem nunca mais tirar o capacete?",
        "gap_after": 0.0,
        "silencio_pre": 0.0,
        "min_duration": 3.00,
        "tail_hold": 0.65,
        "poll_left": "SIM, VIRO REI",
        "poll_right": "NEM FERRANDO",
    },
]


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
    handler = functools.partial(QuietHandler, directory=str(PROTO_DIR))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    server.daemon_threads = True
    port = server.server_address[1]
    t = threading.Thread(target=server.serve_forever, daemon=True)
    t.start()
    return server, port


def ffprobe_json(path: Path) -> dict:
    cmd = [
        "ffprobe",
        "-v", "error",
        "-print_format", "json",
        "-show_format",
        "-show_streams",
        str(path),
    ]
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def ffprobe_duration(path: Path) -> float:
    info = ffprobe_json(path)
    return float(info["format"]["duration"])


async def synth_scene_edge_tts(text: str, mp3_path: Path) -> list[dict]:
    """Generate MP3 and exact WordBoundary timestamps via edge-tts with clean retry."""
    last_err: Exception | None = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(text=text, voice=VOICE, rate=RATE, boundary="WordBoundary")
            audio_chunks = bytearray()
            words: list[dict] = []
            async for chunk in comm.stream():
                ctype = chunk.get("type")
                if ctype == "audio":
                    audio_chunks.extend(chunk["data"])
                elif ctype == "WordBoundary":
                    start_s = chunk["offset"] / 10_000_000.0
                    dur_s = chunk["duration"] / 10_000_000.0
                    words.append({
                        "text": str(chunk["text"]).strip(),
                        "start": round(start_s, 4),
                        "end": round(start_s + dur_s, 4),
                    })
            if len(audio_chunks) < 512:
                raise RuntimeError("Empty audio received from edge-tts")
            mp3_path.write_bytes(bytes(audio_chunks))
            return words
        except Exception as exc:
            last_err = exc
            await asyncio.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"edge-tts failed after retries: {last_err}")


def generate_narration_and_timeline(audio_tmp: Path) -> dict:
    """Generate all 5 voice clips, trim dead air + calibrate pace (~20s total), and build timeline_ep3d.json."""
    audio_tmp.mkdir(parents=True, exist_ok=True)
    cursor = 0.0
    scenes_out: list[dict] = []
    cut_helmet_t = 0.70
    pace_atempo = 1.18

    for idx, spec in enumerate(SCENES_SPEC):
        raw_mp3 = audio_tmp / f"raw_cena_{idx + 1}_{spec['id']}.mp3"
        clean_wav = audio_tmp / f"cena_{idx + 1}_{spec['id']}.wav"
        raw_words = asyncio.run(synth_scene_edge_tts(spec["fala"], raw_mp3))
        raw_dur = ffprobe_duration(raw_mp3)

        # Trim exact leading/trailing dead air from edge-tts using WordBoundary bounds (safe 0.04s/0.09s margins)
        if raw_words:
            trim_start = max(0.0, float(raw_words[0]["start"]) - 0.04)
            trim_end = min(raw_dur, float(raw_words[-1]["end"]) + 0.09)
        else:
            trim_start, trim_end = 0.0, raw_dur
        if trim_end <= trim_start + 0.2:
            trim_start, trim_end = 0.0, raw_dur

        subprocess.run(
            [
                "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
                "-i", str(raw_mp3),
                "-ss", f"{trim_start:.4f}",
                "-to", f"{trim_end:.4f}",
                "-filter:a", f"atempo={pace_atempo:.3f}",
                "-ar", "48000", "-ac", "1",
                str(clean_wav),
            ],
            check=True,
        )
        audio_dur = ffprobe_duration(clean_wav)

        sil_pre = float(spec.get("silencio_pre", 0.0))
        scene_start = cursor
        audio_start = scene_start + sil_pre
        gap_after = float(spec.get("gap_after", 0.0))
        tail_hold = float(spec.get("tail_hold", 0.0))
        min_dur = float(spec.get("min_duration", 0.0))
        scene_dur = max(sil_pre + audio_dur + gap_after + tail_hold, min_dur)
        scene_end = scene_start + scene_dur

        shifted_words = [
            {
                "text": w["text"],
                "start": round(audio_start + max(0.0, (w["start"] - trim_start) / pace_atempo), 4),
                "end": round(audio_start + max(0.0, (w["end"] - trim_start) / pace_atempo), 4),
            }
            for w in raw_words
            if w["text"]
        ]

        # Scene 1: hard cut to DamagedHelmet right at impact of word "capacete" (always >= 0.70s)
        if spec["id"] == "gancho":
            cap_word = next((w for w in shifted_words if "capacete" in w["text"].lower()), None)
            if cap_word is not None:
                cut_helmet_t = round(max(0.70, min(cap_word["start"] - 0.03, scene_end - 0.80)), 4)
            else:
                cut_helmet_t = 1.40

        rec = {
            "index": idx + 1,
            "id": spec["id"],
            "hud": spec["hud"],
            "fala": spec["fala"],
            "audio_file": clean_wav.name,
            "start": round(scene_start, 4),
            "audio_start": round(audio_start, 4),
            "audio_duration": round(audio_dur, 4),
            "silencio_pre": sil_pre,
            "end": round(scene_end, 4),
            "duration": round(scene_dur, 4),
            "words": shifted_words,
        }
        if "poll_left" in spec:
            rec["poll_left"] = spec["poll_left"]
            rec["poll_right"] = spec["poll_right"]
        scenes_out.append(rec)
        cursor = scene_end
        print(
            f"  [tts] Cena {idx + 1} ({spec['id']}): raw={raw_dur:.2f}s -> clean={audio_dur:.2f}s | "
            f"window=[{scene_start:.2f}s..{scene_end:.2f}s] | words={len(shifted_words)}"
        )

    total_words = sum(len(s["fala"].split()) for s in SCENES_SPEC)
    timeline = {
        "titulo": "E se você caísse na Idade Média com um capacete espacial?",
        "voz": VOICE,
        "rate": RATE,
        "pace_atempo": pace_atempo,
        "render_width": RENDER_W,
        "render_height": RENDER_H,
        "output_width": 1080,
        "output_height": 1920,
        "fps": FPS,
        "total_words": total_words,
        "silencio_pre_payoff": SILENCIO_PRE_PAYOFF,
        "cut_helmet_t": cut_helmet_t,
        "duration_sec": round(cursor, 4),
        "total_frames": math.ceil(cursor * FPS),
        "scenes": scenes_out,
    }
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    TIMELINE_PATH.write_text(json.dumps(timeline, indent=2, ensure_ascii=False), encoding="utf-8")
    print(
        f"[timeline] Saved {TIMELINE_PATH} | total={cursor:.2f}s | frames={timeline['total_frames']} @ {FPS}fps | "
        f"words={total_words} | cut_helmet_t={cut_helmet_t:.2f}s"
    )
    return timeline


def _det_noise(i: int) -> float:
    """100% deterministic pseudo-noise in [-1, 1] without any random module."""
    x = math.sin(i * 12.9898 + 78.233) * 43758.5453
    return (x - math.floor(x)) * 2.0 - 1.0


def write_wav_mono(path: Path, samples: list[float], sr: int = 48000) -> None:
    buf = bytearray()
    for s in samples:
        v = max(-1.0, min(1.0, s))
        buf.extend(struct.pack("<h", int(v * 32767.0)))
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(bytes(buf))


def synth_sfx_suite(audio_tmp: Path) -> dict[str, Path]:
    """Synthesize clean deterministic studio SFX (impact, whoosh, royal chime, poll pop)."""
    sr = 48000

    # 1) Impact cut (tight cinematic sub drop + metallic visor click, 0.34s)
    n_imp = int(sr * 0.34)
    imp: list[float] = []
    phase = 0.0
    for i in range(n_imp):
        t = i / sr
        freq = 128.0 * math.exp(-t * 9.0) + 42.0
        phase += 2.0 * math.pi * freq / sr
        env = math.exp(-t * 10.5) * min(1.0, t / 0.004)
        click = math.sin(2.0 * math.pi * 1650.0 * t) * math.exp(-t * 85.0) * 0.35
        imp.append((math.sin(phase) * 0.78 * env + click) * 0.72)
    p_imp = audio_tmp / "sfx_impact.wav"
    write_wav_mono(p_imp, imp, sr)

    # 2) Clean airy whoosh (0.24s) for scene transitions
    n_wh = int(sr * 0.24)
    wh: list[float] = []
    lp = 0.0
    for i in range(n_wh):
        t = i / sr
        u = t / 0.24
        env = math.sin(math.pi * u) ** 1.6
        cutoff = 0.04 + 0.14 * math.sin(math.pi * u)
        lp = lp + cutoff * (_det_noise(i + 101) - lp)
        tone = math.sin(2.0 * math.pi * (180.0 + 340.0 * u) * t) * 0.12
        wh.append((lp * 1.45 + tone) * env * 0.42)
    p_wh = audio_tmp / "sfx_whoosh.wav"
    write_wav_mono(p_wh, wh, sr)

    # 3) Royal payoff drop + warm chime (0.55s) at start of Scene 4 narration
    n_roy = int(sr * 0.55)
    roy: list[float] = []
    for i in range(n_roy):
        t = i / sr
        env_sub = math.exp(-t * 8.5) * min(1.0, t / 0.005)
        sub = math.sin(2.0 * math.pi * (95.0 * math.exp(-t * 5.0) + 48.0) * t) * env_sub * 0.48
        env_ch = math.exp(-t * 5.5) * min(1.0, t / 0.008)
        chime = (
            0.34 * math.sin(2.0 * math.pi * 523.25 * t)
            + 0.28 * math.sin(2.0 * math.pi * 659.25 * t)
            + 0.24 * math.sin(2.0 * math.pi * 783.99 * t)
            + 0.14 * math.sin(2.0 * math.pi * 1046.50 * t)
        ) * env_ch * 0.36
        roy.append((sub + chime) * 0.78)
    p_roy = audio_tmp / "sfx_royal.wav"
    write_wav_mono(p_roy, roy, sr)

    # 4) Crisp pop (0.18s) when Scene 5 binary poll cards appear
    n_pop = int(sr * 0.18)
    pop: list[float] = []
    ph = 0.0
    for i in range(n_pop):
        t = i / sr
        f = 420.0 + 520.0 * min(1.0, t / 0.045)
        ph += 2.0 * math.pi * f / sr
        env = math.exp(-t * 24.0) * min(1.0, t / 0.003)
        pop.append(math.sin(ph) * env * 0.62)
    p_pop = audio_tmp / "sfx_pop.wav"
    write_wav_mono(p_pop, pop, sr)

    return {"impact": p_imp, "whoosh": p_wh, "royal": p_roy, "pop": p_pop}


def mix_audio_master(timeline: dict, audio_tmp: Path, sfx: dict[str, Path]) -> Path:
    """Assemble all 5 narration clips + exact SFX cues into a -14 LUFS master M4A."""
    out_m4a = audio_tmp / "audio_mix.m4a"
    inputs: list[str] = []
    filter_parts: list[str] = []
    mix_labels: list[str] = []
    idx = 0

    # Add 5 narration clips at exact audio_start_ms
    for sc in timeline["scenes"]:
        clip_p = audio_tmp / sc["audio_file"]
        inputs.extend(["-i", str(clip_p)])
        delay_ms = max(0, int(round(sc["audio_start"] * 1000.0)))
        lbl = f"v{idx}"
        filter_parts.append(
            f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms},volume=1.05[{lbl}]"
        )
        mix_labels.append(f"[{lbl}]")
        idx += 1

    # Schedule SFX cues deterministically
    scenes = timeline["scenes"]
    sfx_events: list[tuple[Path, float, float]] = [
        (sfx["impact"], float(timeline["cut_helmet_t"]), 0.72),
        (sfx["whoosh"], max(0.0, float(scenes[1]["start"]) - 0.04), 0.55),
        (sfx["whoosh"], max(0.0, float(scenes[2]["start"]) - 0.04), 0.55),
        (sfx["royal"], float(scenes[3]["audio_start"]), 0.65),
        (sfx["whoosh"], max(0.0, float(scenes[4]["start"]) - 0.03), 0.50),
        (sfx["pop"], float(scenes[4]["start"]) + 0.05, 0.75),
        (sfx["pop"], float(scenes[4]["start"]) + 0.16, 0.60),
    ]
    for sfx_path, t_sec, vol in sfx_events:
        inputs.extend(["-i", str(sfx_path)])
        delay_ms = max(0, int(round(t_sec * 1000.0)))
        lbl = f"s{idx}"
        filter_parts.append(
            f"[{idx}:a]aresample=48000,aformat=channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms},volume={vol:.2f}[{lbl}]"
        )
        mix_labels.append(f"[{lbl}]")
        idx += 1

    total_dur = float(timeline["duration_sec"])
    filter_parts.append(
        "".join(mix_labels)
        + f"amix=inputs={len(mix_labels)}:duration=longest:normalize=0,"
        + f"apad=whole_dur={total_dur:.4f},"
        + f"atrim=0:{total_dur:.4f},"
        + "loudnorm=I=-14:TP=-1.5:LRA=9[aout]"
    )

    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        *inputs,
        "-filter_complex", ";".join(filter_parts),
        "-map", "[aout]",
        "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
        str(out_m4a),
    ]
    subprocess.run(cmd, check=True)
    dur_check = ffprobe_duration(out_m4a)
    print(f"[audio] Mixed master -14 LUFS: {out_m4a.name} | dur={dur_check:.2f}s | cues={len(sfx_events)}")
    return out_m4a


def build_player_url(port: int) -> str:
    qs = urllib.parse.urlencode({
        "w": str(RENDER_W),
        "h": str(RENDER_H),
        "timeline": "out/timeline_ep3d.json",
    })
    return f"http://127.0.0.1:{port}/ep3d_player.html?{qs}"


def open_ready_page(browser, url: str, timeout_ms: int = 90000):
    last_exc: Exception | None = None
    for attempt in range(2):
        page = browser.new_page(viewport={"width": RENDER_W, "height": RENDER_H}, device_scale_factor=1)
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
                raise RuntimeError(f"ep3d_player.html error: {err}")
            return page, cerrs, perrs, rerrs
        except Exception as exc:
            last_exc = exc
            try:
                page.close()
            except Exception:
                pass
            if attempt == 0:
                time.sleep(0.6)
    assert last_exc is not None
    raise last_exc


def render_storyboard_sheet(port: int, timeline: dict) -> Path:
    """Capture 6 key moments (1A shock, 1B helmet cut, Scenes 2-5) into a 3x2 visual proof sheet."""
    sc = timeline["scenes"]
    cut_t = float(timeline["cut_helmet_t"])
    stamps = [
        ("1A: Choque Sem Capacete", min(0.38, max(0.20, cut_t * 0.45))),
        ("1B: Corte Impacto Capacete", min(sc[0]["end"] - 0.35, cut_t + 0.35)),
        ("2: A Prova de Flecha (Run)", (sc[1]["start"] + sc[1]["end"]) * 0.50),
        ("3: Sopa no Canudinho (Orbit)", sc[2]["start"] + (sc[2]["end"] - sc[2]["start"]) * 0.62),
        ("4: Rei em 5 Minutos (Teal)", sc[3]["audio_start"] + (sc[3]["end"] - sc[3]["audio_start"]) * 0.55),
        ("5: Enquete Binaria Muda", sc[4]["start"] + (sc[4]["end"] - sc[4]["start"]) * 0.55),
    ]

    tiles: list[tuple[str, float, Image.Image]] = []
    url = build_player_url(port)
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
            page, cerrs, perrs, rerrs = open_ready_page(browser, url, timeout_ms=90000)
            try:
                for label, t_val in stamps:
                    data_url = page.evaluate(f"window.renderPng({t_val:.4f})")
                    raw = base64.b64decode(data_url.split(",", 1)[1])
                    im = Image.open(io.BytesIO(raw)).convert("RGB")
                    tiles.append((label, t_val, im))
            finally:
                try:
                    page.evaluate("() => window.__dispose && window.__dispose()")
                except Exception:
                    pass
                page.close()
        finally:
            browser.close()

    if cerrs or perrs or rerrs:
        raise RuntimeError(f"Storyboard browser errors: console={cerrs} page={perrs} req={rerrs}")

    # Compose crisp 3x2 grid
    tw, th = 480, 854
    pad = 20
    header_h = 74
    sheet_w = tw * 3 + pad * 4
    sheet_h = th * 2 + pad * 3 + header_h
    sheet = Image.new("RGB", (sheet_w, sheet_h), (8, 13, 22))
    draw = ImageDraw.Draw(sheet)
    draw.text(
        (pad, 16),
        f"EP3D STORYBOARD CHECK (3x2) | {timeline['duration_sec']:.2f}s @ {FPS}fps | 720x1280 -> 1080x1920",
        fill=(255, 212, 0),
    )
    draw.text(
        (pad, 42),
        "Safe zone check: Top HUD >= 15%, Captions & Binary Poll Cards <= 78%, Zero clipping",
        fill=(180, 206, 232),
    )

    for i, (label, t_val, im) in enumerate(tiles):
        r, c = divmod(i, 3)
        x0 = pad + c * (tw + pad)
        y0 = header_h + pad + r * (th + pad)
        sheet.paste(im.resize((tw, th), Image.Resampling.LANCZOS), (x0, y0))
        draw.rectangle([x0, y0 + th - 36, x0 + tw, y0 + th], fill=(8, 13, 22))
        draw.text((x0 + 10, y0 + th - 26), f"{label}  (t={t_val:.2f}s)", fill=(255, 212, 0))

    sheet.save(STORYBOARD_PATH)
    print(f"[storyboard] Saved {STORYBOARD_PATH} ({sheet_w}x{sheet_h}, errors=0)")
    return STORYBOARD_PATH


def _render_worker(args: tuple[int, int, list[int], str]) -> dict:
    worker_id, port, frame_indices, frames_dir_str = args
    if worker_id > 0:
        time.sleep(worker_id * 0.45)

    frames_dir = Path(frames_dir_str)
    url = build_player_url(port)
    t0 = time.perf_counter()
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=CHROME_ARGS)
        try:
            page, cerrs, perrs, rerrs = open_ready_page(browser, url, timeout_ms=90000)
            load_s = time.perf_counter() - t0
            t_cap0 = time.perf_counter()
            for fi in frame_indices:
                t_val = fi / float(FPS)
                data_url = page.evaluate(f"window.renderJpeg({t_val:.6f}, 0.90)")
                raw = base64.b64decode(data_url.split(",", 1)[1])
                if raw[:2] != b"\xff\xd8":
                    raise RuntimeError(f"Worker {worker_id} frame {fi} invalid JPEG header")
                (frames_dir / f"frame_{fi:05d}.jpg").write_bytes(raw)
            t_cap1 = time.perf_counter()
            try:
                page.evaluate("() => window.__dispose && window.__dispose()")
            except Exception:
                pass
            page.close()
        finally:
            browser.close()

    if cerrs or perrs or rerrs:
        raise RuntimeError(f"Worker {worker_id} errors: console={cerrs} page={perrs} req={rerrs}")

    return {
        "worker_id": worker_id,
        "frames": len(frame_indices),
        "load_s": round(load_s, 3),
        "capture_s": round(t_cap1 - t_cap0, 3),
        "cap_start": t_cap0,
        "cap_end": t_cap1,
    }


def render_frames_parallel(port: int, total_frames: int, workers: int, frames_dir: Path) -> dict:
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True, exist_ok=True)

    chunks: list[list[int]] = [[] for _ in range(workers)]
    for fi in range(total_frames):
        chunks[fi * workers // total_frames].append(fi)

    print(f"[render] Rendering {total_frames} frames ({RENDER_W}x{RENDER_H} @ {FPS}fps) across {workers} Playwright workers...")
    t_wall0 = time.perf_counter()
    tasks = [(w, port, chunks[w], str(frames_dir)) for w in range(workers)]
    with ProcessPoolExecutor(max_workers=workers) as ex:
        w_res = list(ex.map(_render_worker, tasks))
    wall_total_s = time.perf_counter() - t_wall0
    wall_capture_s = max(r["cap_end"] for r in w_res) - min(r["cap_start"] for r in w_res)
    eff_fps = total_frames / max(0.01, wall_capture_s)

    print(
        f"[render] Completed {total_frames} frames in {wall_total_s:.2f}s total "
        f"(capture_span={wall_capture_s:.2f}s | {eff_fps:.2f} FPS effective)"
    )
    return {
        "workers": workers,
        "total_frames": total_frames,
        "wall_total_s": round(wall_total_s, 3),
        "wall_capture_s": round(wall_capture_s, 3),
        "effective_fps": round(eff_fps, 3),
        "ms_per_frame_effective": round((wall_capture_s / total_frames) * 1000.0, 2),
        "workers_detail": [
            {k: v for k, v in r.items() if k not in ("cap_start", "cap_end")}
            for r in w_res
        ],
    }


def encode_final_mp4(frames_dir: Path, audio_m4a: Path) -> dict:
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-framerate", str(FPS),
        "-i", str(frames_dir / "frame_%05d.jpg"),
        "-i", str(audio_m4a),
        "-vf", "scale=1080:1920:flags=lanczos",
        "-c:v", "libx264",
        "-pix_fmt", "yuv420p",
        "-crf", "22",
        "-maxrate", "2400k",
        "-bufsize", "4800k",
        "-preset", "medium",
        "-c:a", "aac",
        "-b:a", "128k",
        "-movflags", "+faststart",
        "-shortest",
        str(MP4_PATH),
    ]
    t0 = time.perf_counter()
    subprocess.run(cmd, check=True)
    enc_s = time.perf_counter() - t0

    probe = ffprobe_json(MP4_PATH)
    vstream = next((s for s in probe["streams"] if s.get("codec_type") == "video"), None)
    astream = next((s for s in probe["streams"] if s.get("codec_type") == "audio"), None)
    if not vstream or not astream:
        raise RuntimeError("Final MP4 missing video or audio stream")

    width = int(vstream["width"])
    height = int(vstream["height"])
    dur = float(probe["format"]["duration"])
    size_bytes = MP4_PATH.stat().st_size
    size_mb = size_bytes / (1024.0 * 1024.0)

    if (width, height) != (1080, 1920):
        raise RuntimeError(f"Expected 1080x1920, got {width}x{height}")
    if not (16.0 <= dur <= 24.0):
        raise RuntimeError(f"Duration {dur:.2f}s outside [16s, 24s]")
    if size_mb >= 8.0:
        raise RuntimeError(f"MP4 size {size_mb:.2f} MB exceeds 8 MB limit")

    print(
        f"[mp4] Encoded {MP4_PATH} in {enc_s:.2f}s | {width}x{height} | "
        f"dur={dur:.2f}s | size={size_mb:.2f} MB | v={vstream['codec_name']} a={astream['codec_name']}"
    )
    return {
        "mp4_path": str(MP4_PATH),
        "width": width,
        "height": height,
        "duration_sec": round(dur, 3),
        "size_bytes": size_bytes,
        "size_mb": round(size_mb, 3),
        "video_codec": vstream["codec_name"],
        "pix_fmt": vstream.get("pix_fmt"),
        "audio_codec": astream["codec_name"],
        "encode_s": round(enc_s, 3),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description="Render full 3D Short MP4 (ep3d_teste_capacete)")
    ap.add_argument("--storyboard-only", action="store_true", help="Generate audio, timeline, and 3x2 storyboard sheet only")
    ap.add_argument("--encode-only", action="store_true", help="Encode MP4 directly from existing out/_frames_tmp and out/_audio_tmp")
    ap.add_argument("--workers", type=int, default=4, help="Parallel Playwright workers (default 4)")
    ap.add_argument("--keep-tmp", action="store_true", help="Keep temporary frames and intermediate audio files")
    args = ap.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    audio_tmp = OUT_DIR / "_audio_tmp"
    frames_tmp = OUT_DIR / "_frames_tmp"

    t_all0 = time.perf_counter()
    if args.encode_only:
        timeline = json.loads(TIMELINE_PATH.read_text(encoding="utf-8"))
        audio_m4a = audio_tmp / "audio_mix.m4a"
        render_stats = {
            "workers": args.workers,
            "total_frames": int(timeline["total_frames"]),
            "note": "Re-encoded from already-rendered 4-worker frames",
        }
    else:
        timeline = generate_narration_and_timeline(audio_tmp)
        sfx = synth_sfx_suite(audio_tmp)
        audio_m4a = mix_audio_master(timeline, audio_tmp, sfx)

        server, port = start_server()
        try:
            print(f"[server] Serving {PROTO_DIR} at http://127.0.0.1:{port}")
            render_storyboard_sheet(port, timeline)
            if args.storyboard_only:
                print("[done] Storyboard-only pass finished cleanly.")
                return

            render_stats = render_frames_parallel(port, int(timeline["total_frames"]), args.workers, frames_tmp)
        finally:
            server.shutdown()

    mp4_stats = encode_final_mp4(frames_tmp, audio_m4a)
    total_pipeline_s = time.perf_counter() - t_all0

    if not args.keep_tmp:
        shutil.rmtree(frames_tmp, ignore_errors=True)
        shutil.rmtree(audio_tmp, ignore_errors=True)

    report = {
        "titulo": timeline["titulo"],
        "host_vcpus": os.cpu_count(),
        "total_pipeline_s": round(total_pipeline_s, 3),
        "timeline_duration_sec": timeline["duration_sec"],
        "cut_helmet_t": timeline["cut_helmet_t"],
        "total_words": timeline["total_words"],
        "parallel_render": render_stats,
        "mp4": mp4_stats,
        "storyboard": str(STORYBOARD_PATH),
    }
    REPORT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"[done] Report saved: {REPORT_PATH} | total_pipeline={total_pipeline_s:.2f}s")


if __name__ == "__main__":
    main()
