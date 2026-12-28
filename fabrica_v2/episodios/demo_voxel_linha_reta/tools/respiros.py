#!/usr/bin/env python3
"""Abre respiros na voz oficial SEM regenerar: corta no ponto mais silencioso entre frases e insere silencio.
Entrada: audio/voice-lax.mp3 + audio/alinhamento-base.json. Saida: audio/voice-lax-respiros.wav + audio-manifest.json (60 fps)."""
import json, pathlib, re, subprocess, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"
B = json.loads((A / "alinhamento-base.json").read_text()); W = B["words"]
# (indice da palavra que TERMINA antes do respiro, segundos). Nada dentro da maldicao (41 a 54).
RESP = [(8, .20), (12, .15), (14, .25), (26, .55), (32, .20), (54, .25), (55, .20), (58, .85), (70, .40), (83, .25)]
c0 = B["curse"]["first"]; assert not [i for i, _ in RESP if c0 <= i < c0 + 13]
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(A / "voice-lax.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
k = int(.012 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")); f = int(.006 * SR); out = []; cur = 0; cuts = []
for i, d in RESP:
    a, b = int((W[i]["end"] - .03) * SR), int((W[i + 1]["start"] + .03) * SR); j = a + int(np.argmin(env[a:b])); n = round(d * SR)
    s = x[cur:j].copy(); s[-f:] *= np.linspace(1, 0, f)
    if cur: s[:f] *= np.linspace(0, 1, f)
    out += [s, np.zeros(n)]; cuts.append({"apos": W[i]["w"], "corte": round(j / SR, 5), "respiro": n / SR, "nivel_db": round(20 * float(np.log10(env[j] + 1e-9)), 1)}); cur = j
s = x[cur:].copy(); s[:f] *= np.linspace(0, 1, f); y = np.concatenate(out + [s])
with wave.open(str(A / "voice-lax-respiros.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
sh = lambda t: round(t + sum(c["respiro"] for c in cuts if t >= c["corte"] - 1e-6), 3)
words = [{**w, "start": sh(w["start"]), "end": round(sh(w["start"]) + w["end"] - w["start"], 3)} for w in W]
C = {n: [sh(t) for t in v] if isinstance(v, list) else sh(v) for n, v in B["cuePoints"].items()}
w_ = lambda i: words[i]
C.update(laughStart=round(w_(26)["end"] + .06, 3), coneHit=round(w_(38)["start"] + .04, 3), stairsCrash=round(w_(58)["end"] - .05, 3), stairsBlock=round(w_(58)["end"] + .3, 3), stairsLaugh=round(w_(58)["end"] + .34, 3), hookHits=[0.0, .95, 1.72])
gap = max(words[i + 1]["start"] - words[i]["end"] for i in range(c0, c0 + 13)); assert abs(gap - B["curse"]["maxGap"]) < .002
M = {**B, "voice": "audio/voice-lax-respiros.wav", "voiceOriginal": "audio/voice-lax.mp3", "totalDuration": round(len(y) / SR, 3), "fps": FPS, "cuePoints": C, "respiros": cuts, "words": words}
(EP / "audio-manifest.json").write_text(json.dumps(M, ensure_ascii=False, indent=1)); print(json.dumps(cuts, ensure_ascii=False)); print(json.dumps(C)); print("original", len(x) / SR, "nova", len(y) / SR)
