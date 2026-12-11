#!/usr/bin/env python3
"""Auditoria objetiva automatizada do EP04 (ep04_efeito_espinho - 60s / 1800 quadros).

Adaptada de ep03_zeca_predio_30_andares/auditar_secao13.py e mundo_zeca_ep02_ima/auditar_secao13.py
para o contrato do workflow Turbo (.github/workflows/render_zeca_3d_turbo.yml) e para a estetica
aprovada 99% Ricks Clips do EP04 (60.0s, 1800 quadros @ 30fps, narracao Orus custo zero,
legenda branca bold com contorno preto em linha unica fixa a 16.5% da base).
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import subprocess
import sys
from typing import Any

import numpy as np
from PIL import Image, ImageDraw, ImageFont

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2 import auditor_visual_rea as avr  # noqa: E402

EXPECTED_DURATION_S = 60.0
EXPECTED_FPS = 30
EXPECTED_TOTAL_FRAMES = 1800
HYGIENE_RE = re.compile(r"[\U0001F300-\U0001FAFF\U00002600-\U000027BF\U0001F1E0-\U0001F1FF\uFE0F\u2014\u2013]")

CAPTION_FONT_CANDIDATES = [
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-ExtraBold.ttf"),
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-Bold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]


def _load_caption_font(size: int) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    for cand in CAPTION_FONT_CANDIDATES:
        if pathlib.Path(cand).is_file():
            return ImageFont.truetype(cand, size)
    return ImageFont.load_default()


def check_audio_ep04(audio_path: pathlib.Path, ts_data: dict[str, Any]) -> dict[str, Any]:
    """Reusa check Lote 01 (ebur128 + Mid/Side) + valida 60.00s e zero ElevenLabs (Orus)."""
    base_chk = avr.check_audio_ebur128_lote01(audio_path)
    erros: list[str] = []
    if base_chk.get("status") != "PASS":
        erros.append(str(base_chk.get("resumo", "Audio falhou Lote 01")))

    m = dict(base_chk.get("metricas") or {})
    dur = m.get("duracao_s")
    if dur is None or abs(float(dur) - EXPECTED_DURATION_S) > 0.08:
        erros.append(f"Duracao fora de {EXPECTED_DURATION_S:.2f}s: {dur}")

    audio_meta = ts_data.get("tts") or ts_data.get("audio_metricas") or {}
    creditos_el = int(audio_meta.get("creditos_elevenlabs", 0) or 0)
    if creditos_el != 0:
        erros.append(f"creditos_elevenlabs={creditos_el} (exigido 0)")

    ok = len(erros) == 0
    m["duracao_esperada_s"] = EXPECTED_DURATION_S
    m["creditos_elevenlabs"] = creditos_el
    m["provedor"] = audio_meta.get("provider") or audio_meta.get("provedor", "gemini")
    m["speaker"] = audio_meta.get("speaker", "Orus")
    resumo = (
        f"Audio EP04 aprovado: {dur:.3f}s, LUFS={m.get('integrated_lufs')}, "
        f"LRA={m.get('lra_lu')} LU, TP={m.get('true_peak_dbtp')} dBTP, "
        f"S-M={m.get('side_minus_mid_db')} dB, speaker={m['speaker']}, ElevenLabs=0."
        if ok
        else "Falha de audio EP04: " + " | ".join(erros)
    )
    return {
        "id": "ep04_check_audio",
        "nome": "Audio Lote 01 + 60.0s + Orus (zero ElevenLabs)",
        "status": "PASS" if ok else "FAIL",
        "resumo": resumo,
        "metricas": m,
    }


def check_timestamps_e_legendas_ep04(ts_data: dict[str, Any], frames: list[pathlib.Path]) -> dict[str, Any]:
    """Valida 1800 quadros @ 30fps, blocos curtos em linha unica, ajuste lateral em 1080x1920 e presenca visual."""
    erros: list[str] = []
    fps = int(round(float(ts_data.get("fps", 0))))
    total_frames = int(ts_data.get("total_frames", 0))
    dur_raw = ts_data.get("duracao_s") if ts_data.get("duracao_s") is not None else ts_data.get("duracao", 0.0)
    dur = float(dur_raw)

    if fps != EXPECTED_FPS:
        erros.append(f"fps={fps} (esperado {EXPECTED_FPS})")
    if total_frames != EXPECTED_TOTAL_FRAMES:
        erros.append(f"total_frames={total_frames} (esperado {EXPECTED_TOTAL_FRAMES})")
    if abs(dur - EXPECTED_DURATION_S) > 0.05:
        erros.append(f"duracao={dur:.3f}s (esperado {EXPECTED_DURATION_S:.2f}s)")

    blocos = ts_data.get("blocos_legenda") or ts_data.get("blocos") or []
    if not isinstance(blocos, list) or len(blocos) < 10:
        erros.append(f"blocos_legenda ausente ou curto ({len(blocos) if isinstance(blocos, list) else 0})")
        blocos = []

    cfg = ts_data.get("legenda_config") or {}
    y_base = float(cfg.get("y_baseline_ratio", 0.848))
    if not (0.80 <= y_base <= 0.88):
        erros.append(f"y_baseline_ratio={y_base:.3f} fora da faixa fixa Ricks Clips (0.80..0.88)")

    fora_palavras = 0
    all_caps = 0
    higiene_bad = 0
    max_width_1080 = 0
    max_allowed_1080 = int(1080 * 0.88)

    probe_img = Image.new("RGB", (1080, 1920), (0, 0, 0))
    probe = ImageDraw.Draw(probe_img)
    font_cache: dict[int, ImageFont.FreeTypeFont | ImageFont.ImageFont] = {}

    for blk in blocos:
        txt = str(blk.get("texto") or blk.get("text") or "").strip()
        words = [w for w in txt.split() if w]
        if not (1 <= len(words) <= 4):
            fora_palavras += 1
        letters = [ch for ch in txt if ch.isalpha()]
        if len(letters) >= 3 and all(ch.isupper() for ch in letters):
            all_caps += 1
        if HYGIENE_RE.search(txt):
            higiene_bad += 1

        # Simula exatamente a regra de ajuste de render.py em 1080x1920 (scale=2.0)
        font_sz = 72
        stroke_w = 13
        while font_sz > 48:
            if font_sz not in font_cache:
                font_cache[font_sz] = _load_caption_font(font_sz)
            bbox = probe.textbbox((0, 0), txt, font=font_cache[font_sz], stroke_width=stroke_w)
            w_px = bbox[2] - bbox[0]
            if w_px <= int(1080 * 0.86):
                break
            font_sz -= 4
        if font_sz not in font_cache:
            font_cache[font_sz] = _load_caption_font(font_sz)
        bbox = probe.textbbox((0, 0), txt, font=font_cache[font_sz], stroke_width=stroke_w)
        max_width_1080 = max(max_width_1080, int(bbox[2] - bbox[0]))

    if fora_palavras > 0:
        erros.append(f"{fora_palavras} bloco(s) fora da faixa 1..4 palavras")
    if all_caps > 0:
        erros.append(f"{all_caps} bloco(s) em ALL CAPS")
    if higiene_bad > 0:
        erros.append(f"{higiene_bad} bloco(s) com emoji ou travessao")
    if max_width_1080 > max_allowed_1080:
        erros.append(f"Largura maxima de legenda em 1080p={max_width_1080}px > {max_allowed_1080}px")

    # Confere presenca visual da legenda branca com contorno preto na faixa inferior (76%..90%)
    quadros_analisados = 0
    quadros_com_legenda = 0
    if frames:
        idxs = avr.amostrar_indices_uniformes(len(frames), min(len(frames), 30))
        for idx in idxs:
            fp = frames[idx]
            with Image.open(fp) as im:
                rgb = np.asarray(im.convert("RGB"), dtype=np.float32)
            h, w, _ = rgb.shape
            y0 = int(round(h * 0.76))
            y1 = int(round(h * 0.90))
            band = rgb[y0:y1, :, :]
            r, g, b = band[:, :, 0], band[:, :, 1], band[:, :, 2]
            luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
            max_c = np.maximum(r, np.maximum(g, b))
            min_c = np.minimum(r, np.minimum(g, b))
            white = (r >= 205.0) & (g >= 205.0) & (b >= 205.0) & ((max_c - min_c) <= 42.0)
            dark_dil = avr._dilatar_mascara_bool(luma <= 70.0, max(5, int(round(w * 0.016))))
            px = int(np.sum(white & dark_dil))
            scale_area = (w / 540.0) ** 2
            quadros_analisados += 1
            if px >= max(75, int(round(110.0 * scale_area))):
                quadros_com_legenda += 1
        if quadros_analisados > 0 and quadros_com_legenda < max(1, int(quadros_analisados * 0.5)):
            erros.append(
                f"Legenda branca detectada em poucos quadros na faixa 76%..90%: "
                f"{quadros_com_legenda}/{quadros_analisados}"
            )

    ok = len(erros) == 0
    return {
        "id": "ep04_check_timestamps_legendas",
        "nome": "Timestamps 1800q (60s @ 30fps) + Legenda fixa Ricks Clips (16.5% base)",
        "status": "PASS" if ok else "FAIL",
        "resumo": (
            f"1800q @ 30fps OK, {len(blocos)} blocos (1..4 pal, 0 ALL CAPS), "
            f"y_base={y_base:.3f}, max_w_1080={max_width_1080}px, "
            f"visual_76_90={quadros_com_legenda}/{quadros_analisados}."
            if ok
            else "Falha de timestamps/legenda: " + " | ".join(erros)
        ),
        "metricas": {
            "fps": fps,
            "total_frames": total_frames,
            "duracao_s": dur,
            "total_blocos": len(blocos),
            "y_baseline_ratio": y_base,
            "max_width_1080px": max_width_1080,
            "quadros_analisados": quadros_analisados,
            "quadros_com_legenda_visual": quadros_com_legenda,
        },
    }


def check_higiene_ep04() -> dict[str, Any]:
    """Garante zero emoji, zero travessao longo/medio e zero Math.random()/Date.now() no EP04."""
    erros: list[str] = []
    exts = {".js", ".html", ".py", ".json", ".md"}
    verificados = 0
    for p in sorted(EP_DIR.rglob("*")):
        if not p.is_file() or p.suffix.lower() not in exts:
            continue
        rel = p.relative_to(EP_DIR)
        if rel.parts and rel.parts[0] == "out":
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        verificados += 1
        if HYGIENE_RE.search(txt):
            erros.append(f"{rel}: contem emoji ou travessao longo/medio")
        if p.suffix.lower() in {".js", ".html"}:
            if "Math.random(" in txt or "Date.now(" in txt:
                erros.append(f"{rel}: chamada nao deterministica a Math.random()/Date.now()")
    ok = len(erros) == 0
    return {
        "id": "ep04_check_higiene",
        "nome": "Higiene EP04 (zero emoji/travessao/random)",
        "status": "PASS" if ok else "FAIL",
        "resumo": f"{verificados} arquivos validados com 0 violacoes." if ok else " | ".join(erros),
        "metricas": {"arquivos_verificados": verificados, "erros": erros},
    }


def check_video_mp4_ep04(mp4_path: pathlib.Path) -> dict[str, Any]:
    """Valida MP4 final 1080x1920 @ 30fps, 1800 quadros, 60.0s e audio AAC 48kHz quando existir."""
    if not mp4_path.is_file():
        return {
            "id": "ep04_check_video_mp4",
            "nome": "Video final 1080x1920 MP4 (1800 quadros, 60.0s, AAC)",
            "status": "SKIP",
            "resumo": f"MP4 ainda nao existe (pre-Turbo): {mp4_path.name}",
            "metricas": {"arquivo": str(mp4_path), "existe": False},
        }

    info = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-show_entries",
                "format=duration,size",
                "-show_entries",
                "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames,sample_rate",
                "-of",
                "json",
                str(mp4_path),
            ],
            text=True,
        )
    )
    v = next((s for s in info.get("streams", []) if s.get("codec_type") == "video"), None)
    a = next((s for s in info.get("streams", []) if s.get("codec_type") == "audio"), None)
    dur = float(info.get("format", {}).get("duration", 0.0))

    erros: list[str] = []
    if not v:
        erros.append("stream de video ausente")
    else:
        if int(v.get("width", 0)) != 1080 or int(v.get("height", 0)) != 1920:
            erros.append(f"resolucao={v.get('width')}x{v.get('height')} (esperado 1080x1920)")
        if str(v.get("r_frame_rate")) != f"{EXPECTED_FPS}/1":
            erros.append(f"fps={v.get('r_frame_rate')} (esperado {EXPECTED_FPS}/1)")
        if int(v.get("nb_frames", 0)) != EXPECTED_TOTAL_FRAMES:
            erros.append(f"nb_frames={v.get('nb_frames')} (esperado {EXPECTED_TOTAL_FRAMES})")
    if abs(dur - EXPECTED_DURATION_S) > 0.08:
        erros.append(f"duracao={dur:.3f}s (esperado {EXPECTED_DURATION_S:.2f}s)")
    if not a or a.get("codec_name") != "aac":
        erros.append(f"audio={a.get('codec_name') if a else 'ausente'} (esperado aac)")

    ok = len(erros) == 0
    return {
        "id": "ep04_check_video_mp4",
        "nome": "Video final 1080x1920 MP4 (1800 quadros, 60.0s, AAC)",
        "status": "PASS" if ok else "FAIL",
        "resumo": (
            f"{mp4_path.name}: {v['width']}x{v['height']} @ {v['r_frame_rate']}, "
            f"{v.get('nb_frames')}q, {dur:.3f}s, audio={a['codec_name']}."
            if ok and v and a
            else "Falha no MP4 final: " + " | ".join(erros)
        ),
        "metricas": {
            "arquivo": str(mp4_path),
            "existe": True,
            "duracao_s": round(dur, 3),
            "video": v,
            "audio": a,
        },
    }


def _resolver_mp4_padrao(out_dir: pathlib.Path) -> pathlib.Path:
    pref = out_dir / f"{EP_DIR.name}_1080x1920.mp4"
    if pref.is_file():
        return pref
    cands = sorted(out_dir.glob("*_1080x1920.mp4"))
    return cands[0] if cands else pref


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Auditoria objetiva (Secao 13) de ep04_efeito_espinho.")
    ap.add_argument("--episodio-dir", type=pathlib.Path, default=EP_DIR)
    ap.add_argument("--frames-dir", type=pathlib.Path, default=None)
    ap.add_argument("--audio", type=pathlib.Path, default=None)
    ap.add_argument("--mp4", type=pathlib.Path, default=None)
    ap.add_argument("--out-dir", type=pathlib.Path, default=None)
    ap.add_argument("--mostrar-zona-legenda", action="store_true")
    ap.add_argument("--verificar-aprovacao", action="store_true")
    args = ap.parse_args(argv)

    ep_dir = args.episodio_dir.resolve()
    out_dir = args.out_dir.resolve() if args.out_dir else (ep_dir / "out")
    frames_dir = args.frames_dir.resolve() if args.frames_dir else (out_dir / "frames_preview")
    audio_path = args.audio.resolve() if args.audio else (ep_dir / "audio" / "mix_final.wav")
    mp4_path = args.mp4.resolve() if args.mp4 else _resolver_mp4_padrao(out_dir)

    ts_path = ep_dir / "timestamps.json"
    if not ts_path.is_file():
        print(f"[FAIL] timestamps.json ausente em {ep_dir}", file=sys.stderr)
        return 1
    ts_data = json.loads(ts_path.read_text(encoding="utf-8"))

    frames = avr.listar_imagens_ordenadas(frames_dir) if frames_dir.is_dir() else []
    checks: list[dict[str, Any]] = []

    if frames:
        checks.append(avr.check_resolucao_quadros(frames))
        checks.append(avr.check_frame0_sem_fade_preto(frames))
        if avr.listar_imagens_ordenadas(avr.DEFAULT_REFS_DIR):
            out_dir.mkdir(parents=True, exist_ok=True)
            folha = avr.gerar_folha_comparativa_ref01(
                frames_source=frames,
                out_target=out_dir / "folha_comparativa_ref01.jpg",
                refs_dir=avr.DEFAULT_REFS_DIR,
                pares=8,
                mostrar_zona_legenda=args.mostrar_zona_legenda,
            )
            print(f"[FOLHA] Comparativa salva em {folha['arquivo']} ({folha['total_pares']} pares).")
    else:
        checks.append(
            {
                "id": "check_1_resolucao",
                "nome": "Resolucao dos quadros (out/frames_preview)",
                "status": "SKIP",
                "resumo": f"Sem quadros em {frames_dir} (execucao pre-merge).",
                "metricas": {"total_quadros": 0},
            }
        )

    checks.append(check_audio_ep04(audio_path, ts_data))
    checks.append(check_timestamps_e_legendas_ep04(ts_data, frames))
    checks.append(check_higiene_ep04())
    checks.append(check_video_mp4_ep04(mp4_path))

    fails = [c for c in checks if c.get("status") == "FAIL"]
    passes = [c for c in checks if c.get("status") == "PASS"]
    skips = [c for c in checks if c.get("status") == "SKIP"]

    out_dir.mkdir(parents=True, exist_ok=True)
    report_path = out_dir / "auditoria_secao13_ep04.json"
    report = {
        "episodio": ep_dir.name,
        "duracao_esperada_s": EXPECTED_DURATION_S,
        "total_frames_esperado": EXPECTED_TOTAL_FRAMES,
        "status": "PASS" if not fails else "FAIL",
        "contagem": {"pass": len(passes), "skip": len(skips), "fail": len(fails)},
        "checks": checks,
    }
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for c in checks:
        print(f"[{c['status']}] {c['nome']}: {c['resumo']}")
    print(
        f"[RESUMO EP04] status={report['status']} "
        f"(PASS={len(passes)}, SKIP={len(skips)}, FAIL={len(fails)}) | JSON={report_path}"
    )

    if fails:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
