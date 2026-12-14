#!/usr/bin/env python3
"""Auditoria Secao 13 (template generico Fabrica v2).

Valida o episodio ANTES do Turbo e o MP4 final DEPOIS do merge.
Padrao: 60s / 1800 quadros @30fps / 1080x1920 (ajuste via timestamps.json
e flags). Auditoria do EP07 adaptada para o EP09; exige mix_final.wav.

Uso:
  python auditar_secao13.py                 # pre-Turbo (arquivos+timestamps)
  python auditar_secao13.py --mp4 out/<ep>_1080x1920.mp4   # pos-merge
Saida: PASS/FAIL por item; exit 0 so se tudo passar.
"""
from __future__ import annotations
import argparse, json, pathlib, re, subprocess, sys

EP_DIR = pathlib.Path(__file__).resolve().parent
OBRIGATORIOS = ["render.py", "auditar_secao13.py", "episodio.json", "player.html",
                "scene_ep09.js", "characters_ep09.js", "textures_ep09.js",
                "timestamps.json", "audio/mix_final.wav"]
PROIBIDOS = [r"Math\.random", r"Date\.now", r"GEMINI_API_KEY\s*=\s*['\"][^'\"]+",
             r"ELEVENLABS_API_KEY\s*=\s*['\"][^'\"]+"]

def ffprobe(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "format=duration:stream=codec_type,width,height,r_frame_rate,nb_frames",
                          "-of", "json", str(path)], capture_output=True, text=True)
    return json.loads(out.stdout) if out.returncode == 0 else {}

def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mp4"); p.add_argument("--duracao", type=float, default=60.0)
    p.add_argument("--fps", type=int, default=30)
    args = p.parse_args()
    falhas = []
    def check(nome, ok, detalhe=""):
        print(f"[{'PASS' if ok else 'FAIL'}] {nome} {detalhe}")
        if not ok: falhas.append(nome)
    for rel in OBRIGATORIOS:
        check(f"arquivo {rel}", (EP_DIR / rel).is_file())
    ts = {}
    if (EP_DIR / "timestamps.json").is_file():
        ts = json.loads((EP_DIR / "timestamps.json").read_text(encoding="utf-8"))
    total = int(ts.get("total_frames", args.duracao * args.fps))
    check("total_frames", total == int(args.duracao * args.fps), f"({total})")
    blocos = ts.get("blocos_legenda") or ts.get("blocos") or []
    check("blocos de legenda", len(blocos) > 0, f"({len(blocos)} blocos)")
    cfg = ts.get("legenda_config") or {}
    check("baseline legenda 84,8% da altura", abs(float(cfg.get("y_baseline_ratio", 0.848)) - 0.848) < 0.02,
          f"(y_baseline_ratio={cfg.get('y_baseline_ratio')})")
    # higiene: sem random/Date.now/segredo nos JS/HTML/JSON do episodio
    viol = []
    for f in EP_DIR.rglob("*"):
        if f.suffix in {".js", ".html", ".json"} and "out" not in f.parts:
            txt = f.read_text(encoding="utf-8", errors="ignore")
            for pat in PROIBIDOS:
                if re.search(pat, txt): viol.append(f"{f.name}:{pat}")
    check("higiene (sem random/Date.now/segredo)", not viol, f"({viol})")
    if args.mp4:
        mp4 = pathlib.Path(args.mp4)
        info = ffprobe(mp4)
        vs = next((s for s in info.get("streams", []) if s["codec_type"] == "video"), {})
        dur = float(info.get("format", {}).get("duration", 0))
        check("mp4 1080x1920", (vs.get("width"), vs.get("height")) == (1080, 1920),
              f"({vs.get('width')}x{vs.get('height')})")
        check("mp4 duracao", abs(dur - args.duracao) < 0.1, f"({dur:.3f}s)")
        check("mp4 quadros", int(vs.get("nb_frames", 0)) == total, f"({vs.get('nb_frames')})")
        check("mp4 audio presente", any(s["codec_type"] == "audio" for s in info.get("streams", [])))
    print(f"RESULTADO: {'PASS' if not falhas else 'FAIL ' + str(falhas)}")
    return 0 if not falhas else 1

if __name__ == "__main__":
    raise SystemExit(main())
