#!/usr/bin/env python3
"""Auditoria completa EP09 antes de postar (ordem Lucas 14/12: revisar 10x)."""
import hashlib, json, pathlib, subprocess, sys
AQUI = pathlib.Path(__file__).resolve().parent
VIDEO = AQUI / "out" / "ep09_final_1080x1920.mp4"
ok = []
def check(nome, cond, detalhe=""):
    ok.append(cond); print(("PASS" if cond else "FAIL"), nome, detalhe)

probe = json.loads(subprocess.check_output(["ffprobe","-v","error","-show_streams","-show_format","-of","json",str(VIDEO)],text=True))
v = [s for s in probe["streams"] if s["codec_type"]=="video"][0]
a = [s for s in probe["streams"] if s["codec_type"]=="audio"][0]
dur = float(probe["format"]["duration"])
check("1 duracao 60s", abs(dur-60) < 0.15, f"{dur:.3f}s")
check("2 resolucao 1080x1920", (v["width"],v["height"])==(1080,1920), f'{v["width"]}x{v["height"]}')
fps = eval(v["avg_frame_rate"])
check("3 fps 30", abs(fps-30) < 0.1, str(fps))
nb = int(v.get("nb_frames") or 0)
check("4 frames 1800", nb == 1800, str(nb))
# frames unicos (hash de frames amostrados densos 5-8s e total via framemd5 parcial)
out = subprocess.check_output(["ffmpeg","-v","error","-i",str(VIDEO),"-vf","select='between(n\\,150\\,240)'","-vsync","0","-f","framemd5","-"],text=True)
hashes = [l.split(",")[-1].strip() for l in out.splitlines() if l and not l.startswith("#")]
unicos = len(set(hashes))
check("5 fluidez 5-8s frames unicos", unicos >= 85, f"{unicos}/{len(hashes)} unicos")
# freeze detect
r = subprocess.run(["ffmpeg","-i",str(VIDEO),"-vf","freezedetect=n=-60dB:d=1.5","-f","null","-"],capture_output=True,text=True)
freezes = r.stderr.count("freeze_start")
check("6 sem freeze >=1.5s", freezes == 0, f"{freezes} freezes")
# loudness
r = subprocess.run(["ffmpeg","-i",str(VIDEO),"-af","loudnorm=print_format=json","-f","null","-"],capture_output=True,text=True)
import re
m = re.search(r'"input_i"\s*:\s*"([-\d.]+)"', r.stderr)
lufs = float(m.group(1)) if m else 0
check("7 loudness ~-14.4 LUFS", -16.5 < lufs < -12.5, f"{lufs} LUFS")
check("8 audio presente 48k", int(a["sample_rate"]) == 48000, a["sample_rate"])
# roteiro/CTA/legenda
roteiro = json.loads((AQUI/"roteiro.json").read_text())
ts = json.loads((AQUI/"timestamps.json").read_text())
cta = [at for at in roteiro["atos"] if at["nome"]=="cta_maldicao"][0]
check("9 CTA exato no roteiro", cta["fala"]=="você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte", cta["fala"])
palavras = [p["palavra"].lower().strip(".,!?'") for p in ts["palavras"]]
check("10 legenda cobre roteiro + blocos", len(ts["blocos_legenda"])>=40 and "plim" in palavras and "pai" in palavras,
      f'{len(ts["blocos_legenda"])} blocos, {len(palavras)} palavras')
print("AUDITORIA", "PASS" if all(ok) else "FAIL", f"{sum(ok)}/{len(ok)}")
sys.exit(0 if all(ok) else 1)
