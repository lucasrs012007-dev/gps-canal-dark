#!/usr/bin/env python3
"""Alinha a voz nova do Lucas e abre respiros SEM regenerar. Inicios e fins conferidos no envelope de 20 ms (oclusoes e fricativas) contra Whisper medium e large-v3-turbo.
Grava audio/voice-lucas-v2-respiros.wav e audio-manifest.json: todos os tempos da cena, dos SFX e a abertura da boca (60 por segundo), que sai do volume da propria voz."""
import json, pathlib, re, subprocess, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"; VOZ = A / "voice-lucas-v2.mp3"
TEXTO = ("Nenhum guardião acerta quem montou o núcleo dele. O punho parou a um dedo do meu nariz. TRAVOU: um! Você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte. "
 "A prefeita ligou o guardião dela. Falta o meu, ela disse. O Valdir me entregou hoje. Ainda tá quente. A tampa soltou. Engrenagem. A marca do meu avô.").split(); N = len(TEXTO); assert N == 61
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()))
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOZ), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
INI = [.09, .36, .66, 1.04, 1.21, 1.47, 1.55, 1.82, 2.38, 2.54, 2.78, 3.0, 3.1, 3.23, 3.46, 3.56, 3.68, 4.69, 5.71,
       6.53, 6.72, 6.86, 7.18, 7.4, 7.64, 7.86, 7.98, 8.1, 8.28, 8.76, 9.32, 10.09, 10.24,
       11.44, 11.54, 11.9, 12.35, 12.4, 12.8, 13.58, 13.97, 14.06, 14.42, 14.64, 15.62, 15.71, 16.04, 16.14, 16.56, 17.44, 17.74, 17.87, 18.64, 18.72, 19.02, 19.99, 21.32, 21.46, 21.76, 21.84, 21.97]
FIM = {7: 2.09, 16: 4.22, 17: 5.1, 18: 6.02, 28: 8.72, 29: 9.22, 30: 10.02, 32: 10.68, 38: 13.18, 41: 14.28, 43: 15.02, 48: 16.94, 51: 18.32, 54: 19.5, 55: 20.7, 60: 22.34}
W = [{"i": i, "w": w, "start": INI[i], "end": FIM.get(i, INI[min(i + 1, N - 1)])} for i, w in enumerate(TEXTO)]; assert all(b["start"] >= a["end"] - 1e-9 and a["end"] - a["start"] > .04 for a, b in zip(W, W[1:]))
for i in (39, 40, 41): W[i]["quem"] = "prefeita"  # "Falta o meu" e fala dela; o resto e o Zeca contando
RESP = {7: 1.5, 16: 1.7, 17: .5, 18: 1.7, 54: .3, 55: .3}; CAUDA = 1.45  # espaco para os dois punhos, a placa e o suspense; a maldicao comeca em 40% da duracao
c0 = 19; assert " ".join(norm(w["w"]) for w in W[c0:c0 + 14]) == "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte"
k = int(.012 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")); f = int(.006 * SR); out = []; cur = 0; cuts = []
for i, d in RESP.items():
    assert not c0 <= i < c0 + 13; a, b = int((W[i]["end"] + .04) * SR), int((W[i + 1]["start"] - .03) * SR); j = a + int(np.argmin(env[a:b])); n = round(d * SR); s = x[cur:j].copy(); s[-f:] *= np.linspace(1, 0, f)
    if cur: s[:f] *= np.linspace(0, 1, f)
    out += [s, np.zeros(n)]; cuts.append({"i": i, "apos": W[i]["w"], "corte": round(j / SR, 5), "respiro": n / SR, "nivel_db": round(float(20 * np.log10(env[j] + 1e-9)), 1)}); cur = j
fim = int((W[-1]["end"] + .12) * SR); s = x[cur:].copy(); s[:f] *= np.linspace(0, 1, f); y = np.concatenate(out + [s]); ALVO = W[-1]["end"] + sum(RESP.values()) + CAUDA; y = np.pad(y, (0, max(0, round(ALVO * FPS) * SR // FPS - len(y))))
with wave.open(str(A / "voice-lucas-v2-respiros.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
sh = lambda t: t + sum(c["respiro"] for c in cuts if t >= c["corte"] - 1e-6)
for w in W: d = w["end"] - w["start"]; w["start"] = round(sh(w["start"]), 3); w["end"] = round(w["start"] + d, 3)
DUR = round(len(y) / SR, 4); NF = round(DUR * FPS)
# abertura da boca: volume da voz em janela de 28 ms, um valor por quadro; zero fora das palavras
vol = []
for q in range(NF):
    c = round(q / FPS * SR); j = y[max(0, c - 670):c + 670]; db = 20 * np.log10(np.sqrt((j ** 2).mean()) + 1e-9) if len(j) else -99; t = q / FPS
    vol.append(round(float(np.clip((db + 36) / 20, 0, 1)) if any(w["start"] - .02 <= t <= w["end"] + .02 for w in W) else 0., 3))
s = lambda i, d=0.0: round(W[i]["start"] + d, 3); e = lambda i, d=0.0: round(W[i]["end"] + d, 3); G = .16; cut = round(round((e(60) + .41) * FPS) / FPS, 4)
C = {"soco1": s(2, .13), "nucleoDele": s(6), "vira": e(7, .3), "fistStop": s(10, .02), "gapPush": s(13), "nariz": s(16), "glitch": e(16, .72), "signStart": s(17, -.12), "signHit": s(17), "signFlip": s(18), "alivio": e(18, .72), "curseStart": s(c0), "curseEnd": e(32), "curseButtons": [s(i) for i in (28, 29, 30, 32)], "curseWords": {"pai": s(22), "se": s(25)},
 "nightStart": e(32, .2), "leverPull": s(35), "eliteOn": s(35, .12), "eliteShot": s(37, -.02), "eliteStomp": s(38), "faltaStart": s(39, -.12), "faltaMeu": s(41), "disse": s(42, -.08), "crateStart": s(44, -.2), "crateOpen": s(45), "wEntregou": s(47), "wHoje": s(48), "hotStart": s(49, -.2), "hotWord": s(51),
 "macroStart": s(52, -.1), "lidRattle": s(52, .02), "lidPop": s(54, .1), "gearShot": s(55, -.14), "gearWord": s(55), "marcaShot": e(55, .13), "marcaAcende": e(55, .3), "marcaWord": s(57), "passos": [round(s(54, .72), 3), e(55, .12), s(56, -.12)], "twistStart": s(58), "wAvo": s(60), "voiceEnd": e(60), "golpe": round(cut - G, 4), "twistCut": cut}
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13)); m0, m1 = s(c0), e(32)
json.dump({"voice": "audio/voice-lucas-v2-respiros.wav", "voiceOriginal": "audio/voice-lucas-v2.mp3", "voiceName": "Lucas", "engine": "faster-whisper medium + large-v3-turbo pt word_timestamps, bordas conferidas na forma de onda", "totalDuration": DUR, "fps": FPS, "wordCount": N, "cauda": round(DUR - e(60), 3),
 "nota": "Entre 'ligou' e 'guardiao' a fala embola uma silaba (os modelos divergem: 'a ser', 'assim o', 'a seu', 'a seguir o'). A legenda usa a frase da v1: 'ligou o guardiao dela'.",
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3), "inicio_pct": round(100 * m0 / DUR, 2), "meio_pct": round(50 * (m0 + m1) / DUR, 2), "fim_pct": round(100 * m1 / DUR, 2)}, "cuePoints": C, "respiros": cuts, "words": W, "boca": vol}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, indent=None, separators=(",", ":"))
print("original", round(len(x) / SR, 3), "nova", DUR, "maldicao", m0, m1, round(100 * m0 / DUR, 2), round(50 * (m0 + m1) / DUR, 2)); print([(c["apos"], c["respiro"], c["nivel_db"]) for c in cuts]); print(json.dumps(C)); print(" ".join(f"{w['w']}[{w['start']:.2f}-{w['end']:.2f}]" for w in W))
