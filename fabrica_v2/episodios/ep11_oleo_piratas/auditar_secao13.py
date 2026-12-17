#!/usr/bin/env python3
"""Auditoria EP11 pre/post Turbo: obrigatorios, 2148 quadros (71.6s), legenda 0.848,
higiene deterministica (sem aleatorio/relogio/segredo em JS/HTML/JSON) e,
com --mp4, 1080x1920, duracao +-0,1s, 2148 quadros, audio presente.
Exit 0 so se tudo PASS. Uso: python3 auditar_secao13.py [--mp4 out/x.mp4]
[--duracao 60] [--fps 30] [--permitir-estimado]"""
import argparse, json, re, subprocess, sys
from pathlib import Path

AQUI = Path(__file__).resolve().parent
falhas = []
def checa(nome, ok, detalhe=""):
    print(("PASS " if ok else "FAIL ") + nome + (f" — {detalhe}" if detalhe else ""))
    if not ok:
        falhas.append(nome)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mp4", default=None)
    ap.add_argument("--duracao", type=float, default=71.6)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument("--permitir-estimado", action="store_true",
                    help="preview local: aceita timestamps estimados/sem mix_final")
    args = ap.parse_args()
    obrigatorios = ["render.py", "auditar_secao13.py", "player.html", "timestamps.json",
                    "roteiro.json", "episodio.json", "scene_ep11.js"]
    for nome in obrigatorios:
        checa(f"arquivo {nome}", (AQUI / nome).exists())
    mix = AQUI / "audio" / "mix_final.wav"
    checa("audio/mix_final.wav (final Nikolas)", mix.exists() or args.permitir_estimado,
          "ausente: sem mix_final" if not mix.exists() else f"{mix.stat().st_size} bytes")
    ts = json.loads((AQUI / "timestamps.json").read_text(encoding="utf-8"))
    checa("total_frames=dur*30", ts.get("total_frames") == round(ts.get("duracao_s",0)*30), str(ts.get("total_frames")))
    checa("fps=30", ts.get("fps") == args.fps)
    checa("duracao confere", abs(ts.get("duracao_s", 0) - args.duracao) < 0.01)
    blocos = ts.get("blocos_legenda", [])
    checa("blocos_legenda>0", len(blocos) > 0, f"{len(blocos)} blocos")
    continuo = all(abs(blocos[i]["t1"] - blocos[i + 1]["t0"]) < 0.02
                   for i in range(len(blocos) - 1)) if blocos else False
    checa("legenda continua sem buracos", continuo)
    checa("legenda 1-3 palavras", all(1 <= len(b["texto"].split()) <= 3 for b in blocos))
    ratio = ts.get("legenda_config", {}).get("y_baseline_ratio", 0)
    checa("y_baseline_ratio~0.848", abs(ratio - 0.848) < 0.002, str(ratio))
    checa("timestamps nao estimados", not ts.get("estimado") or args.permitir_estimado,
          "ESTIMADO: regenerar apos voz real" if ts.get("estimado") else "alinhado")
    rot = json.loads((AQUI / "roteiro.json").read_text(encoding="utf-8"))
    n = len(rot["texto"].split())
    checa("roteiro 252 palavras", n == 252, f"{n} palavras")
    checa("25 atos", len(rot.get("atos", [])) == 25)
    proibido = re.compile(r"Math\.random|Date\.now|GEMINI_API_KEY\s*=\s*['\"][^'\"]+|sk-[A-Za-z0-9]{10,}")
    sujos = []
    for ext in ("*.js", "*.html", "*.json"):
        for f in AQUI.glob(ext):
            if proibido.search(f.read_text(encoding="utf-8", errors="ignore")):
                sujos.append(f.name)
    checa("higiene deterministica/sem segredo", not sujos, ",".join(sujos))
    if args.mp4:
        r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                            "-count_frames", "-show_entries",
                            "stream=width,height,nb_read_frames:format=duration",
                            "-of", "json", args.mp4], capture_output=True, text=True)
        info = json.loads(r.stdout or "{}")
        st = (info.get("streams") or [{}])[0]
        checa("mp4 1080x1920", st.get("width") == 1080 and st.get("height") == 1920,
              f"{st.get('width')}x{st.get('height')}")
        checa("mp4 2148 quadros", int(st.get("nb_read_frames", 0)) == 2148,
              str(st.get("nb_read_frames")))
        dur = float(info.get("format", {}).get("duration", 0))
        checa("mp4 duracao 71.6+-0,1s", abs(dur - args.duracao) <= 0.1, f"{dur:.2f}s")
        r2 = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a",
                             "-show_entries", "stream=codec_name", "-of", "csv=p=0", args.mp4],
                            capture_output=True, text=True)
        checa("mp4 audio presente", bool(r2.stdout.strip()), r2.stdout.strip())
    print("RESULTADO:", "PASS" if not falhas else f"FAIL ({len(falhas)}): {', '.join(falhas)}")
    sys.exit(1 if falhas else 0)

if __name__ == "__main__":
    main()
