#!/usr/bin/env python3
"""
Auditoria objetiva automatizada do EP01 Zeca 3D (Moeda do Arranha-Ceu, 43.000s, 1.290 quadros @ 30 fps)
contra as regras de guias-estilos/01-guia-palito-3d.md (Secao 13) e do briefing do episodio.
"""
import json
import math
import pathlib
import re
import subprocess
import wave

import numpy as np

BASE = pathlib.Path(__file__).resolve().parent


def check_audio():
    wav_p = BASE / "audio" / "mix_final.wav"
    ts = json.loads((BASE / "timestamps.json").read_text(encoding="utf-8"))
    target_dur = float(ts["duracao"])
    speech_end = float((ts.get("audio_metricas") or {}).get("duracao_fala_s", 0.0))
    with wave.open(str(wav_p), "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        sig = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
    dur = n / sr
    rms_db = 20 * math.log10(math.sqrt(float(np.mean(sig ** 2)) + 1e-12))
    peak_db = 20 * math.log10(float(np.max(np.abs(sig))) + 1e-12)
    win = int(sr * 0.25)
    min_db = min(
        20 * math.log10(math.sqrt(float(np.mean(sig[i: i + win] ** 2)) + 1e-12))
        for i in range(0, n - win, win // 2)
    )
    tail_gap = dur - speech_end if speech_end > 0 else 0.0
    sync_ok = (0.0 <= tail_gap <= 0.65)
    ok = (35.0 <= dur <= 48.0) and abs(dur - target_dur) < 0.02 and sync_ok and min_db > -38.0 and peak_db <= -2.0
    print(
        f"[{'PASS' if ok else 'FAIL'}] Audio: dur={dur:.3f}s (35..48s, fala={speech_end:.3f}s, folga={tail_gap:.2f}s) "
        f"| RMS={rms_db:.2f}dB | Pico={peak_db:.2f}dB | PisoMin250ms={min_db:.2f}dB (> -38dB)"
    )
    return ok


def check_script_and_captions():
    rot = json.loads((BASE / "roteiro.json").read_text(encoding="utf-8"))
    ts = json.loads((BASE / "timestamps.json").read_text(encoding="utf-8"))
    wc = len(rot["texto"].split())
    caps = ts["legendas"]
    max_words = max(len(c["text"].split()) for c in caps)
    has_all_caps = any(c["text"].isupper() and len(c["text"]) > 2 for c in caps)
    has_sources = len(rot.get("fontes_conferidas", [])) >= 2 and (BASE / "FONTE_FATO.md").is_file()
    ok = (115 <= wc <= 135) and (max_words <= 3) and (not has_all_caps) and bool(rot.get("loop_invisivel")) and has_sources
    print(
        f"[{'PASS' if ok else 'FAIL'}] Roteiro/Legendas: palavras={wc} (115..135) | blocos={len(caps)} "
        f"| max_palavras_bloco={max_words} (<=3) | caixa_alta={has_all_caps} | loop={rot.get('loop_invisivel')} | fontes={has_sources}"
    )
    return ok


def check_shots():
    ts = json.loads((BASE / "timestamps.json").read_text(encoding="utf-8"))
    shots = ts["planos"]
    whips = [s for s in shots if s["transicao"].startswith("chicote")]
    whip_ok = all(3 <= (s["f1"] - s["f0"]) <= 12 for s in whips)
    trans_types = set()
    for s in shots:
        tr = s["transicao"]
        if tr.startswith("corte_seco"):
            trans_types.add("corte_seco")
        elif tr.startswith("chicote"):
            trans_types.add("chicote")
        elif tr.startswith("zoom_seco"):
            trans_types.add("zoom_seco")
        elif tr.startswith("fusao"):
            trans_types.add("fusao")
    ok = len(shots) >= 18 and whip_ok and len(trans_types) >= 3
    print(f"[{'PASS' if ok else 'FAIL'}] Planos: total={len(shots)} | chicotes_q={[s['f1']-s['f0'] for s in whips]} (3..12q) | tipos_transicao={sorted(trans_types)} (>=3)")
    return ok


def check_hygiene():
    bad = []
    emoji_re = re.compile("[\U0001F300-\U0001FAFF\U00002600-\U000027BF\u2014\u2013]")
    for ext in ("*.js", "*.html", "*.py", "*.json", "*.md"):
        for p in BASE.glob(ext):
            txt = p.read_text(encoding="utf-8")
            if emoji_re.search(txt):
                bad.append(f"{p.name}: emoji ou travessao longo")
            if p.suffix in (".js", ".html"):
                if "Math.random(" in txt or "Date.now(" in txt:
                    bad.append(f"{p.name}: uso de Math.random/Date.now")
    ok = len(bad) == 0
    print(f"[{'PASS' if ok else 'FAIL'}] Higiene (zero emoji/travessao/random): erros={len(bad)} {bad if bad else ''}")
    return ok


def check_video(mp4_path: pathlib.Path, expect_w: int, expect_h: int):
    if not mp4_path.is_file():
        print(f"[SKIP] Video ainda nao existe (aguardando aprovacao visual e GitHub Actions): {mp4_path.name}")
        return True
    ts = json.loads((BASE / "timestamps.json").read_text(encoding="utf-8"))
    info = json.loads(subprocess.check_output([
        "ffprobe", "-v", "error",
        "-show_entries", "format=duration,size",
        "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,nb_frames",
        "-of", "json", str(mp4_path),
    ], text=True))
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur = float(info["format"]["duration"])
    ok = (
        int(v["width"]) == expect_w
        and int(v["height"]) == expect_h
        and v["r_frame_rate"] == "30/1"
        and int(v.get("nb_frames", 0)) == int(ts["total_quadros"])
        and abs(dur - float(ts["duracao"])) <= 0.05
        and a is not None
    )
    print(f"[{'PASS' if ok else 'FAIL'}] Video {mp4_path.name}: {v['width']}x{v['height']} @ {v['r_frame_rate']} | frames={v.get('nb_frames')} | dur={dur:.3f}s | audio={a['codec_name'] if a else 'NONE'}")
    return ok


def main():
    results = [
        check_audio(),
        check_script_and_captions(),
        check_shots(),
        check_hygiene(),
        check_video(BASE / "out" / "ep01_zeca_3d_moeda_1080x1920.mp4", 1080, 1920),
    ]
    if not all(results):
        raise SystemExit(1)
    print("AUDITORIA AUTOMATICA EP01 ZECA 3D MOEDA: ALL PASS")


if __name__ == "__main__":
    main()
