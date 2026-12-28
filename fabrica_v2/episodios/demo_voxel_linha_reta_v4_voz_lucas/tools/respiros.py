#!/usr/bin/env python3
"""Alinha a voz do Lucas e abre respiros de 0,15 / 0,4 / 0,7 s SEM regenerar. Whisper medium (audio/whisper-lucas-v4.json) da as palavras; inicios criticos
foram conferidos na forma de onda (oclusoes e fricativas) e em recortes com um segundo modelo. A cena da v4 nao muda: so este manifest."""
import json, pathlib, re, subprocess, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"; VOZ = A / "voice-lucas-v4.mp3"
# Texto como a voz fala: "sai ate 200" e "copiou na hora" (o MP3 da Lax dizia "sai a ate" e "copiou o truque"). A virgula em "ate," so separa a legenda.
TEXTO = ("E se você só pudesse andar em linha reta? Zeca acordou preso na regra, saiu da cama, tentou pegar café e PÁ, deu de cara no poste. "
 "Aí teve uma ideia genial, andar de costas. Funcionou, desviou até de cone, até a escada derrubar Zeca degrau por degrau. Parece impossível, né? "
 "Mas na natureza, um bicho vence isso todo dia. Você vai virar pai esse ano. Se não quer, comenta, segue, compartilha e curte. "
 "É a formiga do deserto, Cataglyphis. Ela sai até, 200 metros do ninho. O calor da areia apaga qualquer rastro de cheiro, mas ela volta em linha reta. "
 "É a integração de caminho. Usa a luz do céu de bússola e conta os passos. Zeca copiou na hora, contou passos, olhou pro céu e girou o mundo inteiro. "
 "E você, 1 andava só reto ou 2 girava o mundo? Comenta 1 ou 2!").split()
norm = lambda s: {"1": "um", "2": "dois", "para": "pra"}.get(k := re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())), k)
Q = json.loads((A / "whisper-lucas-v4.json").read_text()); assert len(Q) == len(TEXTO) == 147
# 63: na passada longa o Whisper escreveu "pa"; em recorte, medium e large-v3-turbo ouvem "pai" (0,96 a 1,00)
dif = [(i, r, a[0]) for i, (r, a) in enumerate(zip(TEXTO, Q)) if norm(r) != norm(a[0])]; assert dif == [(63, "pai", "pá")], dif
W = [{"i": i, "w": r, "asr": a[0], "start": a[1], "end": a[2], "prob": a[3]} for i, (r, a) in enumerate(zip(TEXTO, Q))]
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOZ), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
k = int(.012 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")); at = lambda t: 20 * np.log10(env[int(t * SR)] + 1e-9)
# respiro depois da palavra i: (ponto de silencio, segundos). 0,15 virgula/continua, 0,4 ponto, 0,7 reveal e risada
RESP = {8: (2.05, .15), 21: (6.8, .15), 26: (8.5, .15), 31: (10.4, .15), 34: (11.8, .15), 39: (14.0, .15), 47: (16.45, .7), 50: (17.7, .4), 53: (18.54, .4), 59: (20.15, .4), 73: (24.3, .4), 78: (25.65, .15), 79: (26.7, .7),
        86: (28.85, .7), 95: (31.05, .7), 101: (32.5, .7), 106: (33.84, .7), 117: (36.4, .4), 121: (37.7, .7), 131: (40.73, .7), 133: (41.5, .15), 142: (44.5, .4)}
VALE = {13: 3.72, 19: 5.6, 20: 6.3, 35: 12.6, 134: 42.06, 137: 43.12}; SIL = {}  # silencios reais sem respiro extra
for i, t in {**{i: r[0] for i, r in RESP.items()}, **VALE}.items():
    a = b = int(t * SR); lim = 10 ** (-42 / 20)
    if env[a] < lim:
        while env[a] < lim: a -= 1
        while env[b] < lim: b += 1
    SIL[i] = (a / SR, b / SR); W[i]["end"], W[i + 1]["start"] = round(a / SR, 3), round(b / SR, 3)
W[134]["end"] = 42.0  # cauda nasal de "um" acima do piso de ruido
INI = {1: .17, 20: 5.935, 39: 13.465, 45: 15.56, 46: 15.875, 47: 15.96, 55: 18.71, 58: 19.48, 63: 20.95, 66: 21.605, 68: 21.845, 69: 21.995, 70: 22.39, 71: 22.875, 72: 23.615, 73: 23.785, 82: 27.35, 83: 27.6, 91: 29.63, 117: 35.775, 123: 38.206, 124: 38.63, 125: 38.94, 126: 39.08, 128: 39.45, 139: 43.33}
fixo = {i + 1 for i in SIL} | set(INI)
for i, t in INI.items(): W[i]["start"] = t
W[143]["start"] = round(W[143]["start"] - .01, 3)  # slam final: legenda entra 1 quadro antes do agachamento
for i in range(1, 147):  # sem marca acustica: o medium atrasa ~0,04 s em relacao ao large-v3-turbo
    if i not in fixo: W[i]["start"] = round(W[i]["start"] - .035, 3)
for i in range(146):
    if i not in SIL: W[i]["end"] = W[i + 1]["start"]
W[68]["end"], W[70]["end"], W[71]["end"], W[72]["end"], W[146]["end"] = 21.935, 22.79, 23.55, 23.68, 46.09
for w in W: assert w["end"] - w["start"] > .045, w
alvo = "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte".split(); n_ = [norm(w["w"]) for w in W]; c0 = next(i for i in range(147) if n_[i:i + 14] == alvo); assert c0 == 60
f = int(.006 * SR); out = []; cur = 0; cuts = []
for i, (_, d) in RESP.items():
    assert not (c0 <= i < c0 + 13) and d in (.15, .4, .7); a, b = SIL[i]; j = int(a * SR) + (int(np.argmin(env[int(a * SR):int(b * SR)])) if b > a else 0); n = round(d * SR); s = x[cur:j].copy(); s[-f:] *= np.linspace(1, 0, f)
    if cur: s[:f] *= np.linspace(0, 1, f)
    out += [s, np.zeros(n)]; cuts.append({"i": i, "apos": W[i]["w"], "corte": round(j / SR, 5), "respiro": n / SR, "nivel_db": round(float(at(j / SR)), 1)}); cur = j
s = x[cur:].copy(); s[:f] *= np.linspace(0, 1, f); y = np.concatenate(out + [s])
with wave.open(str(A / "voice-lucas-v4-respiros.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
sh = lambda t: t + sum(c["respiro"] for c in cuts if t >= c["corte"] - 1e-6)
for w in W: d = w["end"] - w["start"]; w["start"] = round(sh(w["start"]), 3); w["end"] = round(w["start"] + d, 3)
# A cena da v4 le algumas palavras por posicao (roteiro de 148). A voz tem 147: um marcador mudo entra no silencio depois de "caminho." e devolve as posicoes. Ele nao desenha nada na legenda.
t0 = round(W[107]["start"] - .001, 3); W.insert(107, {"i": 107, "w": ".", "asr": "", "start": t0, "end": t0, "prob": 1, "marcador": True})
for i, w in enumerate(W): w["i"] = i
s = lambda i, d=0.0: round(W[i]["start"] + d, 3); e = lambda i, d=0.0: round(W[i]["end"] + d, 3)
C = {"hookStart": 0.0, "wakeStart": e(8, .25), "straightWord": s(13), "coffeeStart": e(16), "coffeeWord": round(s(21) - .80, 3), "wVirar": e(16, .24), "poleHit": s(21), "dizzyCut": s(23), "laughStart": e(26, .05),
 "ideaStart": s(27, -.02), "wIdeia": s(30), "backwardsStart": s(32, -.03), "coneCut": s(36, -.04), "coneHit": s(38, .1), "stairsStart": s(40, -.06), "heelVoid": s(42, .1), "slipStart": s(44, .04), "bumps": [s(45), s(46, -.055), s(47, .1), e(47, -.05)], "stairsLaugh": e(47, .12),
 "sandStart": s(48, -.12), "sandWave": s(51, -.25), "sandAnt": s(58, -1.29), "curseStart": s(60), "curseEnd": e(73), "curseButtons": [s(i) for i in (69, 70, 71, 73)], "curseWords": {"pai": s(63), "se": s(66)},
 "antStart": s(74, -.15), "antName": s(79, -.04), "zigStart": s(80, -.34), "w200": s(83), "wMetros": s(84), "heatStart": s(87, -.2), "wApaga": s(91), "backStart": s(96, -.06), "wLinha": s(100), "signStart": s(102, -.12), "wInteg": s(104), "wCaminho": s(106),
 "compStart": s(108, -.12), "wBussola": s(114), "countStart": s(115, -.03), "copyStart": s(119, -.14), "copyCount": s(123, -.4), "worldStart": s(125, -.2), "wCeu": s(127), "worldSpinStart": s(129), "vote0": s(133, -.42), "vote1Start": s(135), "vote2Start": s(140), "finalBanner": s(144, -.12)}  # a voz emenda "passos olhou": sem respiro ali. Pancada do banner antes do C de "Comenta"
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13)); assert mg < .6
json.dump({"voice": "audio/voice-lucas-v4-respiros.wav", "voiceOriginal": "audio/voice-lucas-v4.mp3", "voiceName": "Lucas", "engine": "faster-whisper medium pt word_timestamps + bordas conferidas na forma de onda", "totalDuration": round(len(y) / SR, 3), "fps": FPS, "wordCount": 147,
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3)}, "cuePoints": C, "respiros": cuts, "words": W}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, indent=1)
print("original", round(len(x) / SR, 3), "nova", round(len(y) / SR, 3)); print("cortes", [(c["apos"], c["respiro"], c["nivel_db"]) for c in cuts])
V = json.loads((EP.parent / "demo_voxel_linha_reta_v4" / "audio-manifest.json").read_text()); O = V["cuePoints"]; ks = ["hookStart", "wakeStart", "coffeeStart", "coffeeWord", "poleHit", "dizzyCut", "ideaStart", "backwardsStart", "coneCut", "coneHit", "stairsStart", "heelVoid", "slipStart", "sandStart", "sandWave", "sandAnt", "curseStart", "antStart", "antName", "zigStart", "heatStart", "wApaga", "backStart", "wLinha", "signStart", "compStart", "countStart", "copyStart", "copyCount", "worldStart", "wCeu", "worldSpinStart", "vote0", "vote1Start", "vote2Start", "finalBanner"]
print("janela v4 -> nova:", " | ".join(f"{a} {(O.get(b, V['totalDuration']) if b else V['totalDuration']) - O[a]:.2f}>{(C[b] if b else len(y) / SR) - C[a]:.2f}" for a, b in zip(ks, ks[1:] + [None])))
print("bumps", O["bumps"], C["bumps"], "| maldicao", C["curseStart"], C["curseEnd"], C["curseButtons"], "| maior vao", max((round(W[i + 1]["start"] - W[i]["end"], 2), W[i]["w"]) for i in range(147)))
