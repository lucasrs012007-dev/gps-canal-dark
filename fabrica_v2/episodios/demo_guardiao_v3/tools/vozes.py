#!/usr/bin/env python3
"""Monta a voz da v3 SEM regenerar nada: tres MP3 enviados pelo Lucas (narrador v2, informativo 65N e prefeita/Fernanda), cortados so em silencio e postos na linha do tempo.
Inicios e fins conferidos no envelope de 20 ms contra Whisper medium e large-v3-turbo. Grava audio/voz-v3.wav e audio-manifest.json (tempos da cena, dos SFX e abertura da boca, 60 por segundo)."""
import json, pathlib, re, subprocess, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()))
FONTE = {"lucas": A / "voice-lucas-v2.mp3", "info": A / "voice-info-65n.mp3", "prefeita": A / "voice-prefeita.mp3"}
def le(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def lufs(x):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stderr.decode(); return float(re.search(r"I:\s+(-?[\d.]+)", e.split("Summary:")[1])[1])
X = {k: le(p) for k, p in FONTE.items()}; NIV = {k: lufs(x) for k, x in X.items()}; GANHO = {k: round(10 ** ((NIV["lucas"] - NIV[k]) / 20), 4) for k in X}  # so nivela o volume; nada de tom ou velocidade
# trechos: (fonte, palavras com inicio e fim no MP3). O texto e o que se ouve no audio.
def P(txt, ini, fim): w = txt.split(); f = fim if isinstance(fim, list) else ini[1:] + [fim]; assert len(w) == len(ini) == len(f), (txt, len(w), len(ini)); return [(a, b, c) for a, b, c in zip(w, ini, f)]
T = [
 ("regra", "lucas", 0, P("Nenhum guardião acerta quem montou o núcleo dele.", [.09, .36, .66, 1.04, 1.21, 1.47, 1.55, 1.82], 2.09)),
 ("punho", "lucas", 1.79, P("O punho parou a um dedo do meu nariz.", [2.38, 2.54, 2.78, 3.0, 3.1, 3.23, 3.46, 3.56, 3.68], 4.22)),
 ("pena", "info", .1, P("Ele não travou por pena de mim.", [.06, .2, .42, .76, .9, 1.14, 1.26], 1.5)),
 ("travou", "lucas", .13, P("TRAVOU:", [4.69], 5.1)),
 ("um", "lucas", .36, P("um!", [5.71], 6.02)),
 ("forca", "info", .16, P("Robô colaborativo de verdade para na força:", [1.8, 2.3, 2.88, 3.0, 3.42, 3.6, 3.7], 4.06)),
 ("limite", "info", .13, P("no rosto, o limite é 65 newtons.", [4.54, 4.68, 4.96, 5.04, 5.32, 5.42, 6.16], 6.54)),
 ("assina", "info", .14, P("O meu núcleo só reconhece uma assinatura.", [9.76, 9.84, 9.98, 10.28, 10.42, 10.86, 11.06], 11.7)),
 ("maldicao", "lucas", .15, P("Você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte.", [6.53, 6.72, 6.86, 7.18, 7.4, 7.64, 7.86, 7.98, 8.1, 8.28, 8.76, 9.32, 10.09, 10.24], [6.72, 6.86, 7.18, 7.4, 7.64, 7.86, 7.98, 8.1, 8.28, 8.72, 9.22, 10.02, 10.24, 10.68])),
 ("elite", "lucas", 1.05, P("A prefeita ligou o guardião dela.", [11.44, 11.54, 11.9, 12.35, 12.4, 12.8], 13.18)),
 ("fernanda", "prefeita", .66, P("Falta o meu, o Valdir me entregou hoje, ainda tá quente.", [.13, .38, .44, .66, .78, 1.08, 1.18, 1.54, 2.04, 2.28, 2.4], [.38, .44, .64, .78, 1.08, 1.18, 1.54, 1.8, 2.28, 2.4, 2.8])),
 ("tampa", "lucas", 1.8, P("A tampa soltou.", [18.64, 18.72, 19.02], 19.5)),
 ("engrena", "lucas", 1.55, P("Engrenagem.", [19.99], 20.7)),
 ("marca", "lucas", 1.68, P("A marca do meu avô.", [21.32, 21.46, 21.76, 21.84, 21.97], 22.34)),
]; CAUDA = 1.55
W = []; cur = 0.; TR = []; f = int(.006 * SR); k = int(.012 * SR); ENV = {n: np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")) for n, x in X.items()}
def corte(n, a, b): a, b = int(max(0, a) * SR), int(b * SR); return a + int(np.argmin(ENV[n][a:b])) if b > a else a  # ponto mais silencioso
USADAS = {n: sorted([(p[1], p[2]) for _, m, _, L in T if m == n for p in L] + ([(7.16, 9.08), (12.22, 13.28)] if n == "info" else [(14.06, 18.32), (13.58, 14.06)] if n == "lucas" else [])) for n in X}
for nome, n, gap, L in T:
    a, b = L[0][1], L[-1][2]; ant = max([q[1] for q in USADAS[n] if q[1] <= a + 1e-6], default=-9); dep = min([q[0] for q in USADAS[n] if q[0] >= b - 1e-6], default=len(X[n]) / SR + 9)
    ca = 0 if ant < 0 else corte(n, max(ant + .04, a - .3), a - .02); cb = len(X[n]) if dep > len(X[n]) / SR else corte(n, b + .02, min(dep - .02, b + .45)); ini = round((cur + gap) * SR) if W else round(a * SR); of = ini - round(a * SR)
    if not W: of = 0
    TR.append({"nome": nome, "fonte": n, "de": ca, "ate": cb, "desloca": of, "ganho": GANHO[n], "nivel_corte_db": [None if c in (0, len(X[n])) else round(float(20 * np.log10(ENV[n][c] + 1e-9)), 1) for c in (ca, cb)]})
    for w, p, q in L: W.append({"i": len(W), "w": w, "start": round(p + of / SR, 3), "end": round(q + of / SR, 3), "quem": "prefeita" if n == "prefeita" else "zeca", "trecho": nome, **({"fala": "sessenta e cinco"} if w == "65" else {})})
    cur = W[-1]["end"]
NF = round((cur + CAUDA) * FPS); y = np.zeros(NF * SR // FPS)
for i, t in enumerate(TR):
    s = X[t["fonte"]][t["de"]:t["ate"]] * t["ganho"]; g = min(f, len(s) // 2)
    if t["de"]: s[:g] *= np.linspace(0, 1, g)
    s[-g:] *= np.linspace(1, 0, g); a = t["de"] + t["desloca"]; s = s[max(0, -a):]; a = max(0, a); b = min(len(y), a + len(s)); y[a:b] += s[:b - a]
with wave.open(str(A / "voz-v3.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
DUR = round(len(y) / SR, 4); N = len(W); vol = []
for q in range(NF):  # abertura da boca: volume da voz em janela de 28 ms; zero fora das palavras
    c = round(q / FPS * SR); j = y[max(0, c - 670):c + 670]; db = 20 * np.log10(np.sqrt((j ** 2).mean()) + 1e-9) if len(j) else -99; t = q / FPS
    vol.append(round(float(np.clip((db + 36) / 20, 0, 1)) if any(w["start"] - .02 <= t <= w["end"] + .02 for w in W) else 0., 3))
I0 = {t["nome"]: next(w["i"] for w in W if w["trecho"] == t["nome"]) for t in TR}
s = lambda n, j=0, d=0.: round(W[I0[n] + j]["start"] + d, 3); e = lambda n, j=0, d=0.: round(W[I0[n] + j]["end"] + d, 3); G = .16; cut = round(round((e("marca", 4) + .41) * FPS) / FPS, 4); c0 = I0["maldicao"]
assert " ".join(norm(w["w"]) for w in W[c0:c0 + 14]) == "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte"
C = {"soco1": s("regra", 2, .13), "nucleoDele": s("regra", 6), "dele": s("regra", 7), "vira": e("regra", 7, .3), "fistStop": s("punho", 2, .02), "gapPush": s("punho", 5), "nariz": s("punho", 8), "pena": s("pena"), "glitch": s("travou", 0, -1.02), "signStart": s("travou", 0, -.12), "signHit": s("travou"), "signFlip": s("um"),
 "infoStart": s("um", 0, 1.04), "infoLargo": s("forca", 4, -.12), "infoSoco": s("forca", 6, .02), "infoGolpe": s("forca", 6, .12), "infoPerto": s("limite", 0, -.06), "infoSobe": s("limite", 5, -.1), "info65": s("limite", 5, .5), "infoNewtons": s("limite", 6), "assinaStart": s("assina", 0, -.1), "assinaNucleo": s("assina", 2), "assinaWord": s("assina", 6), "assinaFim": e("assina", 6),
 "curseStart": s("maldicao"), "curseEnd": e("maldicao", 13), "curseButtons": [s("maldicao", i) for i in (9, 10, 11, 13)], "curseWords": {"pai": s("maldicao", 3), "se": s("maldicao", 6)},
 "nightStart": e("maldicao", 13, .22), "leverPull": s("elite", 2), "eliteOn": s("elite", 2, .12), "eliteShot": s("elite", 4, -.02), "eliteStomp": s("elite", 5), "faltaStart": s("fernanda", 0, -.2), "faltaMeu": s("fernanda", 2),
 "crateStart": s("fernanda", 3, -.03), "crateOpen": s("fernanda", 4), "wEntregou": s("fernanda", 6), "wHoje": s("fernanda", 7), "hotStart": s("fernanda", 8, -.12), "hotWord": s("fernanda", 10), "passaShot": e("fernanda", 10, .12), "passa": e("fernanda", 10, .42), "zPega": e("fernanda", 10, .92),
 "macroStart": s("tampa", 0, -.12), "lidRattle": s("tampa", 0, .02), "lidPop": s("tampa", 2, .1), "gearShot": s("engrena", 0, -.14), "gearWord": s("engrena"), "marcaShot": e("engrena", 0, .2), "marcaAcende": e("engrena", 0, .85), "marcaWord": s("marca", 1), "passos": [s("tampa", 2, 1.2), e("engrena", 0, .3), s("marca", 0, -.12)], "twistStart": s("marca", 2), "wAvo": s("marca", 4), "voiceEnd": e("marca", 4), "golpe": round(cut - G, 4), "twistCut": cut}
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13)); m0, m1 = s("maldicao"), e("maldicao", 13)
json.dump({"voice": "audio/voz-v3.wav", "vozes": {k: {"arquivo": f"audio/{p.name}", "quem": {"lucas": "Lucas (narrador e Zeca)", "info": "Lucas (informativo 65N)", "prefeita": "Fernanda (prefeita)"}[k], "lufs": NIV[k], "ganho": GANHO[k]} for k, p in FONTE.items()}, "engine": "faster-whisper medium + large-v3-turbo pt word_timestamps, bordas conferidas na forma de onda", "totalDuration": DUR, "fps": FPS, "wordCount": N, "cauda": round(DUR - W[-1]["end"], 3),
 "fora": {"info": ["Passou disso, ele corta na hora.", "a de quem montou ele."], "lucas": ["Falta o meu, ela disse.", "O Valdir me entregou hoje.", "Ainda tá quente."]}, "trechos": TR,
 "nota": "Entre 'ligou' e 'guardiao' a fala embola uma silaba no MP3 original. A legenda usa a frase da v1: 'ligou o guardiao dela'.",
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3), "inicio_pct": round(100 * m0 / DUR, 2), "meio_pct": round(50 * (m0 + m1) / DUR, 2), "fim_pct": round(100 * m1 / DUR, 2)}, "cuePoints": C, "words": W, "boca": vol}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("duracao", DUR, "palavras", N, "maldicao", m0, m1, [round(100 * v / DUR, 2) for v in (m0, (m0 + m1) / 2, m1)], "info", C["infoStart"], round(m0 - C["infoStart"], 2), "LUFS", NIV, GANHO)
for t in TR: print(t["nome"], t["fonte"], round(t["de"] / SR, 3), round(t["ate"] / SR, 3), t["nivel_corte_db"])
print(" ".join(f"{w['w']}[{w['start']:.2f}-{w['end']:.2f}]" for w in W)); print(json.dumps(C))
