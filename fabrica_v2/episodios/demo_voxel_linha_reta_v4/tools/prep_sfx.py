#!/usr/bin/env python3
"""Corta e normaliza as gravacoes CC0 em audio/sfx/*.wav (48k mono, ataque em <= 5 ms).
uso: prep_sfx.py <pasta com mp3 brutos>"""
import pathlib, subprocess, sys, wave
import numpy as np
SR = 48000
RAW = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "audio" / "sfx"
# nome: (bruto, ini, fim) ; ini None = detecta ataque
CORTE = {"vento": ("vento", 4, 34), "chiado": ("chiado", None, 2.2), "areia": ("areia", None, .3), "inseto": ("inseto", None, .7)}  # os demais SFX vem da v3
OUT.mkdir(parents=True, exist_ok=True)
for n, (src, ini, d) in CORTE.items():
    a = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(RAW / f"{src}.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
                      capture_output=True, check=True).stdout, np.float32).copy()
    if ini is None:
        i0 = max(0, int(np.argmax(np.abs(a) > .12 * np.abs(a).max())) - int(.003 * SR))
    else: i0 = int(ini * SR)
    a = a[i0:i0 + int(d * SR)]
    f = min(len(a) // 4, int(.06 * SR)); a[:96] *= np.linspace(0, 1, 96); a[-f:] *= np.linspace(1, 0, f)
    a *= .9 / np.abs(a).max()
    with wave.open(str(OUT / f"{n}.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype("<i2").tobytes())
    print(n, round(len(a) / SR, 2), end=" | ")
