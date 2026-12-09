#!/usr/bin/env python3
"""
Motor automatico REA (Engenharia Reversa de Referencias).

Varre refs/videos/ recursivamente por arquivos .mp4 (ignorando ocultos),
identifica videos novos ou alterados via SHA-256 (100% idempotente) e gera:
  - Folha de contato 2 fps com timestamp queimado em refs/folhas/folha_<slug>.jpg
  - 8 a 12 quadros-chave (0s, 1s, 2s, 3s, viradas de plano e loop final)
    em refs/quadros/<slug>/
  - Metadados e cortes de plano em refs/dados/cortes_<slug>.json
  - Metricas acusticas reais (e transcricao local se whisper existir)
    em refs/dados/transcricao_<slug>.json
  - Indice consolidado em refs/dados/indice_refs.json

Funciona sem erros mesmo quando refs/videos/ estiver vazio.
"""

from __future__ import annotations

import argparse
import datetime as dt
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path
from typing import Any


SCHEMA_VERSION = "1.0"
DEFAULT_CONTACT_FPS = 2.0
DEFAULT_SCENE_THRESHOLD = 0.30
FALLBACK_SCENE_THRESHOLD = 0.18
MIN_KEYFRAMES = 8
MAX_KEYFRAMES = 12

CANDIDATE_FONTS = [
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSansBold.ttf",
    "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
]


def utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat()


def format_hms(seconds: float) -> str:
    total = max(0.0, float(seconds))
    mins = int(total // 60)
    secs = total - (mins * 60)
    return f"{mins:02d}:{secs:05.2f}"


def slugify(text: str) -> str:
    normalized = unicodedata.normalize("NFKD", text)
    ascii_text = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "_", ascii_text).strip("_")
    return slug or "video_ref"


def compute_sha256(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as fh:
        while True:
            chunk = fh.read(1024 * 1024)
            if not chunk:
                break
            hasher.update(chunk)
    return hasher.hexdigest()


def ensure_binaries() -> tuple[str, str]:
    ffmpeg_bin = shutil.which("ffmpeg")
    ffprobe_bin = shutil.which("ffprobe")
    if not ffmpeg_bin or not ffprobe_bin:
        missing = [name for name, path in [("ffmpeg", ffmpeg_bin), ("ffprobe", ffprobe_bin)] if not path]
        raise RuntimeError(f"Binarios obrigatorios ausentes no PATH: {', '.join(missing)}")
    return ffmpeg_bin, ffprobe_bin


def find_ttf_font() -> str | None:
    for candidate in CANDIDATE_FONTS:
        if os.path.isfile(candidate):
            return candidate
    fc_match = shutil.which("fc-match")
    if fc_match:
        proc = subprocess.run(
            [fc_match, "-f", "%{file}", "Sans"],
            capture_output=True,
            text=True,
            check=False,
        )
        font_path = proc.stdout.strip()
        if font_path and os.path.isfile(font_path):
            return font_path
    return None


def run_cmd(cmd: list[str], check: bool = True) -> subprocess.CompletedProcess[str]:
    proc = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if check and proc.returncode != 0:
        err = (proc.stderr or proc.stdout or "").strip()
        raise RuntimeError(f"Falha ao executar comando ({proc.returncode}): {' '.join(cmd)}\n{err}")
    return proc


def parse_fraction(value: str | None) -> float:
    if not value:
        return 0.0
    if "/" in value:
        parts = value.split("/", 1)
        try:
            num = float(parts[0])
            den = float(parts[1])
            return round(num / den, 4) if den != 0 else 0.0
        except ValueError:
            return 0.0
    try:
        return round(float(value), 4)
    except ValueError:
        return 0.0


def probe_media(ffprobe_bin: str, video_path: Path) -> dict[str, Any]:
    cmd = [
        ffprobe_bin,
        "-v",
        "error",
        "-print_format",
        "json",
        "-show_format",
        "-show_streams",
        str(video_path),
    ]
    proc = run_cmd(cmd, check=True)
    data = json.loads(proc.stdout)
    streams = data.get("streams", [])
    fmt = data.get("format", {})

    vstream = next((s for s in streams if s.get("codec_type") == "video"), None)
    astream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not vstream:
        raise RuntimeError(f"Nenhuma faixa de video encontrada em {video_path}")

    duracao_raw = fmt.get("duration") or vstream.get("duration") or "0"
    try:
        duracao_s = round(float(duracao_raw), 3)
    except ValueError:
        duracao_s = 0.0

    largura = int(vstream.get("width") or 0)
    altura = int(vstream.get("height") or 0)
    fps = parse_fraction(vstream.get("avg_frame_rate")) or parse_fraction(vstream.get("r_frame_rate"))
    if fps <= 0:
        fps = 30.0

    nb_frames_raw = vstream.get("nb_frames")
    if nb_frames_raw and str(nb_frames_raw).isdigit():
        total_frames = int(nb_frames_raw)
    else:
        total_frames = max(1, int(round(duracao_s * fps)))

    bitrate_raw = fmt.get("bit_rate") or vstream.get("bit_rate")
    bitrate_bps = int(bitrate_raw) if bitrate_raw and str(bitrate_raw).isdigit() else None

    gcd_val = math.gcd(largura, altura) if (largura > 0 and altura > 0) else 1
    aspect_ratio = f"{largura // gcd_val}:{altura // gcd_val}" if (largura > 0 and altura > 0) else "desconhecido"

    audio_meta: dict[str, Any] | None = None
    if astream:
        a_dur = astream.get("duration") or fmt.get("duration") or "0"
        try:
            a_dur_s = round(float(a_dur), 3)
        except ValueError:
            a_dur_s = duracao_s
        a_sr = astream.get("sample_rate")
        a_br = astream.get("bit_rate")
        audio_meta = {
            "codec": astream.get("codec_name") or "desconhecido",
            "sample_rate_hz": int(a_sr) if a_sr and str(a_sr).isdigit() else None,
            "canais": int(astream.get("channels") or 0),
            "channel_layout": astream.get("channel_layout") or "desconhecido",
            "bitrate_bps": int(a_br) if a_br and str(a_br).isdigit() else None,
            "duracao_audio_s": a_dur_s,
        }

    return {
        "duracao_s": duracao_s,
        "largura": largura,
        "altura": altura,
        "aspect_ratio": aspect_ratio,
        "fps": fps,
        "codec_video": vstream.get("codec_name") or "desconhecido",
        "bitrate_bps": bitrate_bps,
        "total_frames": total_frames,
        "audio_meta": audio_meta,
    }


def detect_scene_cuts(
    ffmpeg_bin: str,
    video_path: Path,
    duracao_s: float,
    threshold: float = DEFAULT_SCENE_THRESHOLD,
) -> tuple[list[dict[str, Any]], float]:
    def _run_pass(thr: float) -> list[dict[str, Any]]:
        vf = f"select='gt(scene,{thr})',metadata=print:file=-"
        cmd = [
            ffmpeg_bin,
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(video_path),
            "-vf",
            vf,
            "-fps_mode",
            "vfr",
            "-f",
            "null",
            "-",
        ]
        proc = run_cmd(cmd, check=True)
        raw_events: list[dict[str, Any]] = []
        current_time: float | None = None
        for line in proc.stdout.splitlines():
            m_time = re.search(r"pts_time:([0-9.]+)", line)
            if m_time:
                current_time = float(m_time.group(1))
                continue
            m_score = re.search(r"lavfi\.scene_score=([0-9.]+)", line)
            if m_score and current_time is not None:
                raw_events.append(
                    {
                        "tempo_s": round(current_time, 3),
                        "scene_score": round(float(m_score.group(1)), 4),
                    }
                )
                current_time = None

        # Filtra bordas (inicio/fim) e deduplica cortes muito proximos (< 0.30s)
        filtered: list[dict[str, Any]] = []
        for ev in sorted(raw_events, key=lambda x: x["tempo_s"]):
            t = ev["tempo_s"]
            if t < 0.15 or (duracao_s > 0.5 and t > duracao_s - 0.15):
                continue
            if filtered and abs(t - filtered[-1]["tempo_s"]) < 0.30:
                if ev["scene_score"] > filtered[-1]["scene_score"]:
                    filtered[-1] = ev
            else:
                filtered.append(ev)
        return filtered

    applied_thr = threshold
    cuts = _run_pass(applied_thr)
    if not cuts and duracao_s >= 3.0 and threshold > FALLBACK_SCENE_THRESHOLD:
        applied_thr = FALLBACK_SCENE_THRESHOLD
        cuts = _run_pass(applied_thr)

    indexed: list[dict[str, Any]] = []
    for idx, ev in enumerate(cuts, start=1):
        indexed.append(
            {
                "indice": idx,
                "tempo_s": ev["tempo_s"],
                "tempo_hms": format_hms(ev["tempo_s"]),
                "scene_score": ev["scene_score"],
            }
        )
    return indexed, applied_thr


def build_shots_and_stats(cuts: list[dict[str, Any]], duracao_s: float) -> tuple[list[dict[str, Any]], dict[str, Any]]:
    boundaries = [0.0] + [c["tempo_s"] for c in cuts]
    if duracao_s > 0 and (not boundaries or duracao_s - boundaries[-1] > 0.01):
        boundaries.append(round(duracao_s, 3))

    planos: list[dict[str, Any]] = []
    for i in range(len(boundaries) - 1):
        ini = round(boundaries[i], 3)
        fim = round(boundaries[i + 1], 3)
        dur = round(max(0.0, fim - ini), 3)
        if dur <= 0.0:
            continue
        planos.append(
            {
                "plano": len(planos) + 1,
                "inicio_s": ini,
                "fim_s": fim,
                "duracao_s": dur,
            }
        )

    if not planos and duracao_s > 0:
        planos.append(
            {
                "plano": 1,
                "inicio_s": 0.0,
                "fim_s": round(duracao_s, 3),
                "duracao_s": round(duracao_s, 3),
            }
        )

    durations = [p["duracao_s"] for p in planos]
    total_cortes = len(cuts)
    cortes_por_min = round((total_cortes / duracao_s) * 60.0, 2) if duracao_s > 0 else 0.0
    stats = {
        "total_cortes": total_cortes,
        "total_planos": len(planos),
        "duracao_media_s": round(sum(durations) / len(durations), 3) if durations else 0.0,
        "duracao_min_s": round(min(durations), 3) if durations else 0.0,
        "duracao_max_s": round(max(durations), 3) if durations else 0.0,
        "cortes_por_minuto": cortes_por_min,
    }
    return planos, stats


def generate_contact_sheet(
    ffmpeg_bin: str,
    video_path: Path,
    output_path: Path,
    duracao_s: float,
    largura: int,
    altura: int,
    font_path: str | None,
    fps: float = DEFAULT_CONTACT_FPS,
) -> dict[str, Any]:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    est_frames = max(1, int(math.ceil(max(duracao_s, 0.5) * fps)))
    if est_frames <= 12:
        cols = min(4, est_frames)
    elif est_frames <= 36:
        cols = 6
    elif est_frames <= 96:
        cols = 8
    else:
        cols = 10
    rows = max(1, int(math.ceil(est_frames / cols)))
    tile_w = 240 if altura >= largura else 320

    ts_expr = (
        "%{eif\\:trunc(t/60)\\:d\\:2}\\:"
        "%{eif\\:mod(trunc(t),60)\\:d\\:2}."
        "%{eif\\:mod(trunc(t*10),10)\\:d\\:1}"
    )

    if font_path:
        escaped_font = font_path.replace("\\", "/").replace(":", "\\:")
        drawtext = (
            f"drawtext=fontfile='{escaped_font}':text='{ts_expr}':"
            "x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=5"
        )
    else:
        drawtext = (
            f"drawtext=text='{ts_expr}':"
            "x=8:y=8:fontsize=20:fontcolor=white:box=1:boxcolor=black@0.75:boxborderw=5"
        )

    vf_with_text = (
        f"fps={fps},scale={tile_w}:-2:flags=lanczos,{drawtext},"
        f"tile={cols}x{rows}:padding=4:margin=4:color=0x111111"
    )
    cmd = [
        ffmpeg_bin,
        "-y",
        "-hide_banner",
        "-loglevel",
        "error",
        "-i",
        str(video_path),
        "-vf",
        vf_with_text,
        "-frames:v",
        "1",
        "-q:v",
        "3",
        str(output_path),
    ]
    proc = run_cmd(cmd, check=False)
    used_drawtext = True
    if proc.returncode != 0 or not output_path.is_file() or output_path.stat().st_size == 0:
        # Fallback seguro sem drawtext caso a compilacao do ffmpeg nao suporte libfreetype
        used_drawtext = False
        vf_plain = (
            f"fps={fps},scale={tile_w}:-2:flags=lanczos,"
            f"tile={cols}x{rows}:padding=4:margin=4:color=0x111111"
        )
        cmd_fallback = [
            ffmpeg_bin,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(video_path),
            "-vf",
            vf_plain,
            "-frames:v",
            "1",
            "-q:v",
            "3",
            str(output_path),
        ]
        run_cmd(cmd_fallback, check=True)

    return {
        "fps": fps,
        "colunas": cols,
        "linhas": rows,
        "largura_celula_px": tile_w,
        "timestamp_queimado": used_drawtext,
        "fonte_ttf": font_path if used_drawtext else None,
    }


def select_keyframe_timestamps(
    duracao_s: float,
    cuts: list[dict[str, Any]],
    min_frames: int = MIN_KEYFRAMES,
    max_frames: int = MAX_KEYFRAMES,
) -> list[dict[str, Any]]:
    if duracao_s <= 0.0:
        return [{"tempo_s": 0.0, "motivo": "gancho0s"}]

    end_margin = min(0.15, max(0.04, duracao_s * 0.02))
    fim_ts = round(max(0.0, duracao_s - end_margin), 3)
    tol = min(0.35, max(0.08, duracao_s / 14.0))

    selected: list[dict[str, Any]] = []

    def _is_close(ts: float, custom_tol: float = tol) -> bool:
        return any(abs(item["tempo_s"] - ts) < custom_tol for item in selected)

    # 1. Ancoras obrigatorias: 0s, 1s, 2s, 3s e loop final
    mandatory: list[tuple[float, str]] = [(0.0, "gancho0s")]
    for sec in (1.0, 2.0, 3.0):
        if duracao_s > sec + 0.05:
            mandatory.append((sec, f"gancho{int(sec)}s"))
    if fim_ts > 0.15:
        mandatory.append((fim_ts, "loop_final"))

    for ts, motivo in mandatory:
        ts_clamped = round(min(max(0.0, ts), fim_ts), 3)
        if not _is_close(ts_clamped, custom_tol=0.05):
            selected.append({"tempo_s": ts_clamped, "motivo": motivo})

    # 2. Principais viradas de plano (ordenadas por score decrescente, desempate por tempo)
    ranked_cuts = sorted(cuts, key=lambda c: (-float(c.get("scene_score", 0.0)), float(c["tempo_s"])))
    for cut in ranked_cuts:
        if len(selected) >= max_frames:
            break
        # Desloca +0.08s apos o corte para capturar o novo plano ja estabilizado
        ts = round(min(fim_ts, float(cut["tempo_s"]) + 0.08), 3)
        if not _is_close(ts):
            selected.append(
                {
                    "tempo_s": ts,
                    "motivo": "corte",
                    "scene_score": cut.get("scene_score"),
                }
            )

    # 3. Completa deterministicamente dividindo as maiores lacunas ate atingir min_frames (8)
    while len(selected) < min_frames and duracao_s >= 0.8:
        selected.sort(key=lambda x: x["tempo_s"])
        best_gap = 0.0
        best_mid: float | None = None
        for i in range(len(selected) - 1):
            a = selected[i]["tempo_s"]
            b = selected[i + 1]["tempo_s"]
            gap = b - a
            if gap > best_gap:
                best_gap = gap
                best_mid = round((a + b) / 2.0, 3)
        if best_mid is None or best_gap < max(0.10, tol * 0.8):
            break
        selected.append({"tempo_s": best_mid, "motivo": "ritmo"})

    selected.sort(key=lambda x: x["tempo_s"])
    return selected[:max_frames]


def extract_keyframes(
    ffmpeg_bin: str,
    video_path: Path,
    quadros_dir: Path,
    duracao_s: float,
    cuts: list[dict[str, Any]],
    repo_root: Path,
) -> list[dict[str, Any]]:
    if quadros_dir.exists():
        shutil.rmtree(quadros_dir)
    quadros_dir.mkdir(parents=True, exist_ok=True)

    plan = select_keyframe_timestamps(duracao_s, cuts)
    extracted: list[dict[str, Any]] = []

    for idx, item in enumerate(plan, start=1):
        ts = float(item["tempo_s"])
        motivo = str(item["motivo"])
        sec_int = int(ts)
        ms_int = int(round((ts - sec_int) * 1000))
        if ms_int >= 1000:
            sec_int += 1
            ms_int = 0
        filename = f"q{idx:02d}_{sec_int:02d}s{ms_int:03d}_{motivo}.jpg"
        out_file = quadros_dir / filename

        cmd = [
            ffmpeg_bin,
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-ss",
            f"{ts:.3f}",
            "-i",
            str(video_path),
            "-frames:v",
            "1",
            "-q:v",
            "2",
            str(out_file),
        ]
        proc = run_cmd(cmd, check=False)
        if proc.returncode != 0 or not out_file.is_file() or out_file.stat().st_size == 0:
            # Fallback seguro proximo ao fim do arquivo
            fallback_ts = max(0.0, ts - 0.25)
            cmd_fb = [
                ffmpeg_bin,
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-ss",
                f"{fallback_ts:.3f}",
                "-i",
                str(video_path),
                "-frames:v",
                "1",
                "-q:v",
                "2",
                str(out_file),
            ]
            run_cmd(cmd_fb, check=True)

        rel_file = out_file.relative_to(repo_root).as_posix()
        record: dict[str, Any] = {
            "indice": idx,
            "tempo_s": round(ts, 3),
            "tempo_hms": format_hms(ts),
            "motivo": motivo,
            "arquivo": rel_file,
        }
        if "scene_score" in item:
            record["scene_score"] = item["scene_score"]
        extracted.append(record)

    return extracted


def try_local_whisper(video_path: Path) -> tuple[str, str | None, list[dict[str, Any]], str]:
    """Tenta transcrever localmente se faster_whisper ou whisper estiverem instalados."""
    try:
        import numpy as np  # type: ignore
        from faster_whisper import WhisperModel  # type: ignore

        raw_pcm = subprocess.check_output(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(video_path),
                "-ac",
                "1",
                "-ar",
                "16000",
                "-f",
                "f32le",
                "-",
            ]
        )
        audio_np = np.frombuffer(raw_pcm, dtype=np.float32)
        model = WhisperModel("small", device="cpu", compute_type="int8")
        segments_iter, info = model.transcribe(audio_np, vad_filter=False, beam_size=1)
        segs: list[dict[str, Any]] = []
        texts: list[str] = []
        for s in segments_iter:
            txt = s.text.strip()
            if txt:
                texts.append(txt)
                segs.append(
                    {
                        "inicio_s": round(float(s.start), 3),
                        "fim_s": round(float(s.end), 3),
                        "texto": txt,
                    }
                )
        lang = getattr(info, "language", None)
        note = f"Transcricao local concluida com faster-whisper (idioma={lang})."
        return "transcrito_faster_whisper", " ".join(texts), segs, note
    except ImportError:
        pass
    except Exception as exc:
        return (
            "metricas_audio_ffmpeg",
            None,
            [],
            f"faster-whisper disponivel mas falhou na execucao ({type(exc).__name__}); mantidas metricas reais via ffmpeg.",
        )

    try:
        import whisper  # type: ignore

        model = whisper.load_model("small")
        result = model.transcribe(str(video_path))
        segs = []
        for s in result.get("segments", []):
            txt = str(s.get("text", "")).strip()
            if txt:
                segs.append(
                    {
                        "inicio_s": round(float(s.get("start", 0.0)), 3),
                        "fim_s": round(float(s.get("end", 0.0)), 3),
                        "texto": txt,
                    }
                )
        full_text = str(result.get("text", "")).strip()
        return "transcrito_whisper", full_text, segs, "Transcricao local concluida com openai-whisper."
    except ImportError:
        return (
            "metricas_audio_ffmpeg",
            None,
            [],
            "whisper/faster-whisper nao instalado neste ambiente; metricas acusticas reais extraidas via ffmpeg/ffprobe.",
        )
    except Exception as exc:
        return (
            "metricas_audio_ffmpeg",
            None,
            [],
            f"whisper disponivel mas falhou na execucao ({type(exc).__name__}); mantidas metricas reais via ffmpeg.",
        )


def analyze_audio(
    ffmpeg_bin: str,
    video_path: Path,
    duracao_s: float,
    audio_meta: dict[str, Any] | None,
) -> dict[str, Any]:
    if not audio_meta:
        return {
            "possui_audio": False,
            "transcricao_status": "sem_faixa_audio",
            "transcricao_observacao": "O arquivo MP4 nao contem faixa de audio.",
            "faixa_audio": None,
            "loudness": None,
            "segmentos_silencio": [],
            "segmentos_fala": [],
            "metricas_fala": {
                "tempo_total_fala_s": 0.0,
                "tempo_total_silencio_s": round(duracao_s, 3),
                "densidade_fala_pct": 0.0,
                "maior_pausa_s": round(duracao_s, 3),
                "pausas_acima_0_5s": 0,
            },
            "texto_completo": None,
            "segmentos_transcricao": [],
        }

    # 1. volumedetect + silencedetect
    cmd_vol = [
        ffmpeg_bin,
        "-hide_banner",
        "-i",
        str(video_path),
        "-vn",
        "-af",
        "volumedetect,silencedetect=noise=-35dB:d=0.25",
        "-f",
        "null",
        "-",
    ]
    proc_vol = run_cmd(cmd_vol, check=False)
    stderr_vol = proc_vol.stderr or ""

    mean_vol: float | None = None
    max_vol: float | None = None
    m_mean = re.search(r"mean_volume:\s*([-0-9.]+)\s*dB", stderr_vol)
    m_max = re.search(r"max_volume:\s*([-0-9.]+)\s*dB", stderr_vol)
    if m_mean:
        mean_vol = round(float(m_mean.group(1)), 2)
    if m_max:
        max_vol = round(float(m_max.group(1)), 2)

    silences: list[dict[str, Any]] = []
    open_start: float | None = None
    for line in stderr_vol.splitlines():
        m_start = re.search(r"silence_start:\s*([0-9.]+)", line)
        if m_start:
            open_start = float(m_start.group(1))
            continue
        m_end = re.search(r"silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)", line)
        if m_end:
            s_end = float(m_end.group(1))
            s_dur = float(m_end.group(2))
            s_start = open_start if open_start is not None else max(0.0, s_end - s_dur)
            silences.append(
                {
                    "inicio_s": round(s_start, 3),
                    "fim_s": round(s_end, 3),
                    "duracao_s": round(s_dur, 3),
                }
            )
            open_start = None

    dur_ref = max(duracao_s, float(audio_meta.get("duracao_audio_s") or 0.0))
    if open_start is not None and dur_ref > open_start:
        silences.append(
            {
                "inicio_s": round(open_start, 3),
                "fim_s": round(dur_ref, 3),
                "duracao_s": round(dur_ref - open_start, 3),
            }
        )

    # 2. ebur128 loudness (LUFS / LRA / True Peak)
    cmd_lufs = [
        ffmpeg_bin,
        "-hide_banner",
        "-i",
        str(video_path),
        "-vn",
        "-af",
        "ebur128=peak=true",
        "-f",
        "null",
        "-",
    ]
    proc_lufs = run_cmd(cmd_lufs, check=False)
    stderr_lufs = proc_lufs.stderr or ""
    integrated_lufs: float | None = None
    lra_lu: float | None = None
    true_peak_dbfs: float | None = None

    summary_idx = stderr_lufs.rfind("Summary:")
    summary_text = stderr_lufs[summary_idx:] if summary_idx != -1 else stderr_lufs
    m_i = re.search(r"\bI:\s*([-0-9.]+)\s*LUFS", summary_text)
    m_lra = re.search(r"\bLRA:\s*([-0-9.]+)\s*LU", summary_text)
    m_peak = re.search(r"\bPeak:\s*([-0-9.]+)\s*dBFS", summary_text)
    if m_i:
        integrated_lufs = round(float(m_i.group(1)), 2)
    if m_lra:
        lra_lu = round(float(m_lra.group(1)), 2)
    if m_peak:
        true_peak_dbfs = round(float(m_peak.group(1)), 2)

    # 3. Segmentos complementares de fala/atividade vocal
    speech_segments: list[dict[str, Any]] = []
    cursor = 0.0
    for sil in sorted(silences, key=lambda x: x["inicio_s"]):
        s_ini = max(0.0, sil["inicio_s"])
        s_fim = min(dur_ref, sil["fim_s"])
        if s_ini - cursor > 0.05:
            speech_segments.append(
                {
                    "inicio_s": round(cursor, 3),
                    "fim_s": round(s_ini, 3),
                    "duracao_s": round(s_ini - cursor, 3),
                }
            )
        cursor = max(cursor, s_fim)
    if dur_ref - cursor > 0.05:
        speech_segments.append(
            {
                "inicio_s": round(cursor, 3),
                "fim_s": round(dur_ref, 3),
                "duracao_s": round(dur_ref - cursor, 3),
            }
        )

    total_silencio = round(sum(s["duracao_s"] for s in silences), 3)
    total_fala = round(sum(s["duracao_s"] for s in speech_segments), 3)
    densidade_pct = round((total_fala / dur_ref) * 100.0, 2) if dur_ref > 0 else 0.0
    maior_pausa = round(max((s["duracao_s"] for s in silences), default=0.0), 3)
    pausas_05 = sum(1 for s in silences if s["duracao_s"] >= 0.5)

    status, texto, segs_txt, obs = try_local_whisper(video_path)

    return {
        "possui_audio": True,
        "transcricao_status": status,
        "transcricao_observacao": obs,
        "faixa_audio": audio_meta,
        "loudness": {
            "mean_volume_db": mean_vol,
            "max_volume_db": max_vol,
            "integrated_lufs": integrated_lufs,
            "lra_lu": lra_lu,
            "true_peak_dbfs": true_peak_dbfs,
        },
        "silencedetect_config": {
            "noise_db": -35.0,
            "min_duration_s": 0.25,
        },
        "segmentos_silencio": silences,
        "segmentos_fala": speech_segments,
        "metricas_fala": {
            "tempo_total_fala_s": total_fala,
            "tempo_total_silencio_s": total_silencio,
            "densidade_fala_pct": densidade_pct,
            "maior_pausa_s": maior_pausa,
            "pausas_acima_0_5s": pausas_05,
        },
        "texto_completo": texto,
        "segmentos_transcricao": segs_txt,
    }


def discover_mp4_files(videos_dir: Path) -> list[Path]:
    if not videos_dir.exists():
        return []
    found: list[Path] = []
    for root, dirs, files in os.walk(videos_dir):
        # Ignora diretorios ocultos
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for name in sorted(files):
            if name.startswith("."):
                continue
            if name.lower().endswith(".mp4"):
                found.append(Path(root) / name)
    return sorted(found, key=lambda p: p.as_posix())


def load_index(index_path: Path, videos_rel: str) -> tuple[dict[str, Any], bool]:
    if not index_path.is_file():
        return (
            {
                "versao_schema": SCHEMA_VERSION,
                "atualizado_em": utc_now_iso(),
                "diretorio_videos": videos_rel,
                "total_videos_indexados": 0,
                "videos": {},
            },
            True,
        )
    with index_path.open("r", encoding="utf-8") as fh:
        data = json.load(fh)
    if not isinstance(data, dict) or not isinstance(data.get("videos"), dict):
        return (
            {
                "versao_schema": SCHEMA_VERSION,
                "atualizado_em": utc_now_iso(),
                "diretorio_videos": videos_rel,
                "total_videos_indexados": 0,
                "videos": {},
            },
            True,
        )
    return data, False


def save_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as fh:
        json.dump(payload, fh, ensure_ascii=False, indent=2)
        fh.write("\n")


def outputs_exist(entry: dict[str, Any], repo_root: Path) -> bool:
    caminhos = entry.get("caminhos")
    if not isinstance(caminhos, dict):
        return False
    for key in ("folha_contato", "cortes_json", "transcricao_json"):
        rel = caminhos.get(key)
        if not rel or not (repo_root / rel).is_file():
            return False
    quadros_dir = caminhos.get("quadros_dir")
    quadros_arquivos = caminhos.get("quadros_arquivos")
    if not quadros_dir or not (repo_root / quadros_dir).is_dir():
        return False
    if not isinstance(quadros_arquivos, list) or not quadros_arquivos:
        return False
    return all((repo_root / rel).is_file() for rel in quadros_arquivos)


def resolve_unique_slug(video_path: Path, videos_dir: Path, used_slugs: set[str]) -> str:
    rel_no_ext = video_path.relative_to(videos_dir).with_suffix("")
    base = slugify("_".join(rel_no_ext.parts))
    candidate = base
    if candidate in used_slugs:
        suffix = hashlib.sha256(video_path.relative_to(videos_dir).as_posix().encode("utf-8")).hexdigest()[:6]
        candidate = f"{base}_{suffix}"
    used_slugs.add(candidate)
    return candidate


def process_refs(
    refs_dir: Path,
    force: bool = False,
    scene_threshold: float = DEFAULT_SCENE_THRESHOLD,
    contact_fps: float = DEFAULT_CONTACT_FPS,
) -> dict[str, Any]:
    refs_dir = refs_dir.resolve()
    repo_root = refs_dir.parent
    videos_dir = refs_dir / "videos"
    folhas_dir = refs_dir / "folhas"
    quadros_root = refs_dir / "quadros"
    dados_dir = refs_dir / "dados"
    index_path = dados_dir / "indice_refs.json"

    for folder in (videos_dir, folhas_dir, quadros_root, dados_dir):
        folder.mkdir(parents=True, exist_ok=True)

    videos_rel = videos_dir.relative_to(repo_root).as_posix()
    index_data, needs_write = load_index(index_path, videos_rel)
    videos_found = discover_mp4_files(videos_dir)

    summary = {
        "encontrados": len(videos_found),
        "processados": 0,
        "ignorados_idempotente": 0,
        "indice_criado_ou_atualizado": False,
        "slugs_processados": [],
    }

    if not videos_found:
        if needs_write:
            index_data["total_videos_indexados"] = len(index_data["videos"])
            save_json(index_path, index_data)
            summary["indice_criado_ou_atualizado"] = True
        print(
            f"[REA] Nenhum arquivo .mp4 encontrado em {videos_rel}/. "
            f"Indice valido em {index_path.relative_to(repo_root).as_posix()} "
            f"(total_videos_indexados={len(index_data['videos'])})."
        )
        return summary

    ffmpeg_bin, ffprobe_bin = ensure_binaries()
    font_path = find_ttf_font()

    used_slugs: set[str] = set()
    existing_by_path: dict[str, str] = {
        str(v.get("arquivo_origem")): k
        for k, v in index_data["videos"].items()
        if isinstance(v, dict) and v.get("arquivo_origem")
    }

    for video_path in videos_found:
        rel_origin = video_path.relative_to(repo_root).as_posix()
        stat = video_path.stat()
        sha256 = compute_sha256(video_path)

        if rel_origin in existing_by_path:
            slug = existing_by_path[rel_origin]
            used_slugs.add(slug)
        else:
            slug = resolve_unique_slug(video_path, videos_dir, used_slugs)

        prev_entry = index_data["videos"].get(slug)
        if (
            not force
            and isinstance(prev_entry, dict)
            and prev_entry.get("sha256") == sha256
            and prev_entry.get("arquivo_origem") == rel_origin
            and outputs_exist(prev_entry, repo_root)
        ):
            summary["ignorados_idempotente"] += 1
            print(f"[REA] Pulando (idempotente): {slug} ({rel_origin})")
            continue

        print(f"[REA] Processando: {slug} ({rel_origin})")
        media = probe_media(ffprobe_bin, video_path)
        duracao_s = float(media["duracao_s"])

        cuts, applied_thr = detect_scene_cuts(
            ffmpeg_bin=ffmpeg_bin,
            video_path=video_path,
            duracao_s=duracao_s,
            threshold=scene_threshold,
        )
        planos, shot_stats = build_shots_and_stats(cuts, duracao_s)

        folha_path = folhas_dir / f"folha_{slug}.jpg"
        folha_info = generate_contact_sheet(
            ffmpeg_bin=ffmpeg_bin,
            video_path=video_path,
            output_path=folha_path,
            duracao_s=duracao_s,
            largura=int(media["largura"]),
            altura=int(media["altura"]),
            font_path=font_path,
            fps=contact_fps,
        )

        quadros_dir = quadros_root / slug
        keyframes = extract_keyframes(
            ffmpeg_bin=ffmpeg_bin,
            video_path=video_path,
            quadros_dir=quadros_dir,
            duracao_s=duracao_s,
            cuts=cuts,
            repo_root=repo_root,
        )

        audio_analysis = analyze_audio(
            ffmpeg_bin=ffmpeg_bin,
            video_path=video_path,
            duracao_s=duracao_s,
            audio_meta=media["audio_meta"],
        )

        processed_at = utc_now_iso()
        cortes_json_path = dados_dir / f"cortes_{slug}.json"
        transcricao_json_path = dados_dir / f"transcricao_{slug}.json"

        cortes_payload = {
            "versao_schema": SCHEMA_VERSION,
            "slug": slug,
            "arquivo_origem": rel_origin,
            "sha256": sha256,
            "data_processamento": processed_at,
            "video": {
                "duracao_s": media["duracao_s"],
                "duracao_hms": format_hms(duracao_s),
                "largura": media["largura"],
                "altura": media["altura"],
                "aspect_ratio": media["aspect_ratio"],
                "fps": media["fps"],
                "codec_video": media["codec_video"],
                "bitrate_bps": media["bitrate_bps"],
                "total_frames": media["total_frames"],
            },
            "folha_contato": {
                "arquivo": folha_path.relative_to(repo_root).as_posix(),
                **folha_info,
            },
            "deteccao_cortes": {
                "metodo": "ffmpeg_select_scene_metadata",
                "threshold_inicial": scene_threshold,
                "threshold_aplicado": applied_thr,
            },
            "estatisticas_planos": shot_stats,
            "cortes": cuts,
            "planos": planos,
            "quadros_chave": keyframes,
        }
        save_json(cortes_json_path, cortes_payload)

        transcricao_payload = {
            "versao_schema": SCHEMA_VERSION,
            "slug": slug,
            "arquivo_origem": rel_origin,
            "sha256": sha256,
            "data_processamento": processed_at,
            **audio_analysis,
        }
        save_json(transcricao_json_path, transcricao_payload)

        loudness = audio_analysis.get("loudness") or {}
        metricas_fala = audio_analysis.get("metricas_fala") or {}
        faixa_audio = audio_analysis.get("faixa_audio") or {}

        index_data["videos"][slug] = {
            "slug": slug,
            "arquivo_origem": rel_origin,
            "nome_arquivo": video_path.name,
            "tamanho_bytes": stat.st_size,
            "mtime_epoch": round(stat.st_mtime, 3),
            "sha256": sha256,
            "data_processamento": processed_at,
            "caminhos": {
                "folha_contato": folha_path.relative_to(repo_root).as_posix(),
                "quadros_dir": quadros_dir.relative_to(repo_root).as_posix(),
                "quadros_arquivos": [k["arquivo"] for k in keyframes],
                "cortes_json": cortes_json_path.relative_to(repo_root).as_posix(),
                "transcricao_json": transcricao_json_path.relative_to(repo_root).as_posix(),
            },
            "resumo_video": {
                "duracao_s": media["duracao_s"],
                "largura": media["largura"],
                "altura": media["altura"],
                "fps": media["fps"],
            },
            "resumo_cortes": shot_stats,
            "resumo_audio": {
                "possui_audio": audio_analysis["possui_audio"],
                "codec": faixa_audio.get("codec"),
                "sample_rate_hz": faixa_audio.get("sample_rate_hz"),
                "canais": faixa_audio.get("canais"),
                "mean_volume_db": loudness.get("mean_volume_db"),
                "max_volume_db": loudness.get("max_volume_db"),
                "integrated_lufs": loudness.get("integrated_lufs"),
                "densidade_fala_pct": metricas_fala.get("densidade_fala_pct"),
                "transcricao_status": audio_analysis["transcricao_status"],
            },
        }

        summary["processados"] += 1
        summary["slugs_processados"].append(slug)
        needs_write = True
        print(
            f"[REA] Concluido: {slug} | duracao={duracao_s:.2f}s | "
            f"cortes={shot_stats['total_cortes']} | quadros={len(keyframes)} | "
            f"fala={metricas_fala.get('densidade_fala_pct', 0.0)}%"
        )

    if needs_write:
        index_data["versao_schema"] = SCHEMA_VERSION
        index_data["atualizado_em"] = utc_now_iso()
        index_data["diretorio_videos"] = videos_rel
        index_data["videos"] = dict(sorted(index_data["videos"].items()))
        index_data["total_videos_indexados"] = len(index_data["videos"])
        save_json(index_path, index_data)
        summary["indice_criado_ou_atualizado"] = True

    print(
        f"[REA] Resumo: encontrados={summary['encontrados']} | "
        f"processados={summary['processados']} | "
        f"ignorados_idempotente={summary['ignorados_idempotente']} | "
        f"total_indexados={len(index_data['videos'])}"
    )
    return summary


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Motor automatico REA para processar referencias .mp4 em refs/videos/."
    )
    parser.add_argument(
        "--refs-dir",
        type=Path,
        default=Path(__file__).resolve().parent,
        help="Diretorio base refs/ (padrao: diretorio deste script).",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Reprocessa todos os videos mesmo quando ja indexados com mesmo SHA-256.",
    )
    parser.add_argument(
        "--scene-threshold",
        type=float,
        default=DEFAULT_SCENE_THRESHOLD,
        help="Limiar inicial de deteccao de corte de cena no FFmpeg (padrao: 0.30).",
    )
    parser.add_argument(
        "--fps",
        type=float,
        default=DEFAULT_CONTACT_FPS,
        help="FPS da folha de contato (padrao: 2.0).",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)
    try:
        process_refs(
            refs_dir=args.refs_dir,
            force=args.force,
            scene_threshold=args.scene_threshold,
            contact_fps=args.fps,
        )
        return 0
    except Exception as exc:
        print(f"[REA][ERRO] {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
