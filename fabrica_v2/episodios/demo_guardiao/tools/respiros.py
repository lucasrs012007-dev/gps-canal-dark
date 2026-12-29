#!/usr/bin/env python3
"""Alinha a voz do Lucas e abre respiros de 0,15 / 0,4 / 0,7 s SEM regenerar. Palavras do Whisper medium; inicios conferidos na forma de onda
(oclusoes, fricativas) e com o large-v3-turbo. Grava audio/voice-lucas-demo-respiros.wav e audio-manifest.json (todos os tempos da cena e dos SFX)."""
import json, pathlib, re, subprocess, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"; VOZ = A / "voice-lucas-demo.mp3"; CAUDA = .92  # silencio final para o BOOM do twist
TEXTO = ("O punho do guardião parou a um dedo do meu nariz... TRAVOU: um! Você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte. "
 "A prefeita ligou o guardião dela. Falta o meu. O Valdir me entregou hoje... ainda tá quente. A engrenagem brilhava. Meu avô tá vivo!").split()
norm = lambda s: {"1": "um"}.get(k := re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())), k)
Q = json.loads((A / "whisper-lucas-demo.json").read_text()); assert [norm(a[0]) for a in Q] == [norm(w) for w in TEXTO] and len(Q) == 51
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOZ), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
INI = [.06, .18, .41, .53, 1.0, 1.28, 1.36, 1.62, 1.83, 1.94, 2.06, 3.07, 4.17, 5.007, 5.2, 5.31, 5.64, 5.8, 6.03, 6.36, 6.52, 6.64, 6.84, 7.31, 7.79, 8.7, 8.89,
       9.94, 10.08, 10.44, 10.66, 10.8, 11.17, 12.0, 12.36, 12.48, 13.42, 13.5, 13.86, 13.98, 14.36, 15.44, 15.76, 15.9, 17.08, 17.2, 17.72, 18.91, 19.1, 19.49, 19.66]
FIM = {10: 2.58, 11: 3.61, 12: 4.58, 22: 7.25, 24: 8.62, 26: 9.32, 32: 11.54, 35: 12.73, 40: 14.83, 43: 16.52, 46: 18.34, 50: 20.17}
W = [{"i": i, "w": w, "asr": a[0], "start": INI[i], "end": FIM.get(i, INI[min(i + 1, 50)]), "prob": a[3]} for i, (w, a) in enumerate(zip(TEXTO, Q))]
for a, b in zip(W, Q): assert abs(a["start"] - b[1]) < .55 and a["end"] - a["start"] > .06, (a, b)
RESP = {10: .7, 11: .15, 12: .7, 26: .7, 32: .4, 35: .4, 40: .4, 43: .7, 46: .7}  # 0,7 = antes da placa, da maldicao, da noite, da tampa e do twist
k = int(.012 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")); f = int(.006 * SR); out = []; cur = 0; cuts = []
c0 = next(i for i in range(51) if [norm(w["w"]) for w in W[i:i + 14]] == "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte".split()); assert c0 == 13
for i, d in RESP.items():
    assert not c0 <= i < c0 + 13; a, b = int(W[i]["end"] * SR), int(W[i + 1]["start"] * SR); a += int(.05 * SR); b -= int(.04 * SR); j = a + int(np.argmin(env[a:b])); n = round(d * SR); s = x[cur:j].copy(); s[-f:] *= np.linspace(1, 0, f)
    if cur: s[:f] *= np.linspace(0, 1, f)
    out += [s, np.zeros(n)]; cuts.append({"i": i, "apos": W[i]["w"], "corte": round(j / SR, 5), "respiro": n / SR, "nivel_db": round(float(20 * np.log10(env[j] + 1e-9)), 1)}); cur = j
s = x[cur:].copy(); s[:f] *= np.linspace(0, 1, f); y = np.concatenate(out + [s, np.zeros(round(CAUDA * SR))]); y = np.pad(y, (0, -len(y) % (SR // FPS)))
with wave.open(str(A / "voice-lucas-demo-respiros.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
sh = lambda t: t + sum(c["respiro"] for c in cuts if t >= c["corte"] - 1e-6)
for w in W: d = w["end"] - w["start"]; w["start"] = round(sh(w["start"]), 3); w["end"] = round(w["start"] + d, 3)
s = lambda i, d=0.0: round(W[i]["start"] + d, 3); e = lambda i, d=0.0: round(W[i]["end"] + d, 3); DUR = round(len(y) / SR, 4)
C = {"fistStop": s(4), "gapPush": s(5), "glitch": e(10, .1), "signStart": s(11, -.1), "signHit": s(11), "signFlip": s(12), "curseStart": s(13), "curseEnd": e(26), "curseButtons": [s(i) for i in (22, 23, 24, 26)], "curseWords": {"pai": s(16), "se": s(19)},
 "nightStart": e(26, .2), "leverPull": s(29), "eliteOn": s(29, .12), "eliteShot": s(30, -.02), "eliteStomp": s(32), "missingStart": s(33, -.16), "missingClunk": s(35, .02), "crateStart": s(36, -.2), "crateOpen": s(37), "wEntregou": s(39), "wHoje": s(40), "hotStart": s(41, -.2), "hotWord": s(43),
 "macroStart": e(43, .1), "lidRattle": e(43, .22), "lidPop": e(43, .62), "lidLand": round(e(43, .62) + .42, 3), "gearWord": s(45), "gearFlare": s(46), "twistStart": s(47, -.3), "wAvo": s(48), "twistCut": s(50), "voiceEnd": e(50)}
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13))
json.dump({"voice": "audio/voice-lucas-demo-respiros.wav", "voiceOriginal": "audio/voice-lucas-demo.mp3", "voiceName": "Lucas", "engine": "faster-whisper medium + large-v3-turbo pt word_timestamps, bordas conferidas na forma de onda", "totalDuration": DUR, "fps": FPS, "wordCount": 51, "cauda": round(DUR - e(50), 3),
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3)}, "cuePoints": C, "respiros": cuts, "words": W}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, indent=1)
print("original", round(len(x) / SR, 3), "nova", DUR); print([(c["apos"], c["respiro"], c["nivel_db"]) for c in cuts]); print(json.dumps(C)); print(" ".join(f"{w['w']}[{w['start']:.2f}]" for w in W))
