#!/usr/bin/env python3
"""Corta e normaliza as gravacoes CC0 em audio/sfx/*.wav (48k mono, ataque em <= 5 ms).
uso: prep_sfx.py <pasta com mp3 brutos>"""
import pathlib, subprocess, sys, wave
import numpy as np
SR = 48000
RAW = pathlib.Path(sys.argv[1]); OUT = pathlib.Path(__file__).resolve().parent.parent / "audio" / "sfx"
# nome: (bruto, ini, fim) ; ini None = detecta ataque
CORTE = {"whoosh": ("whoosh", None, .7), "whoosh_curto": ("whoosh2", None, .45), "whoosh_giro": ("whoosh_giro", None, 1.8),
 "whoosh_rev": ("whoosh_rev", None, .56), "boom": ("boom", None, 1.6), "boom_grave": ("boom2", None, 1.3), "passo": ("passo2", None, .16),
 "toc": ("toc", None, .28), "bloco": ("blocos", None, .15), "xicara": ("xicara", None, .8), "gole": ("gole", .62, .75),
 "bonk": ("bonk", None, .5), "bonk_oco": ("bonk2", None, .5), "sino": ("sino", None, 1.6), "passaro": ("passaro", None, 1.4),
 "risada": ("risada", .32, 1.3), "bip_re": ("bip_re", 0, 2.6), "pop": ("pop", None, .3), "pop_seco": ("pop2", None, .12),
 "slide": ("slide", 0, 1.15), "baque": ("baque", None, .8), "pilha": ("pilha", None, 1.2), "engrenagem": ("engrenagem", 0, 2.0),
 "plim": ("plim", None, 1.7), "buzina": ("buzina", .55, .6), "bocejo": ("bocejo", None, 1.0), "porta": ("bsb0538", None, .9),
 "rua": ("bsb1713", 5, 30), "risada_tombo": ("risada2", None, .92), "boing": ("boing", None, .62)}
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
