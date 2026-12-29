#!/usr/bin/env python3
"""Monta a voz da v4 SEM regenerar nada: dois MP3 enviados pelo Lucas (narrador com tags e prefeita/Fernanda), cortados so em silencio e postos na linha do tempo.
Inicios e fins conferidos no envelope de 20 ms contra Whisper medium e large-v3-turbo. Grava audio/voz-v4.wav e audio-manifest.json (tempos da cena, dos SFX e abertura da boca, 60 por segundo)."""
import json, pathlib, re, subprocess, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()))
FONTE = {"narrador": A / "voice-narrador-v4.mp3", "prefeita": A / "voice-prefeita.mp3"}
def le(p): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(p), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32).astype(np.float64)
def lufs(x):
    e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", "ebur128", "-f", "null", "-"], input=x.astype(np.float32).tobytes(), capture_output=True, check=True).stderr.decode(); return float(re.search(r"I:\s+(-?[\d.]+)", e.split("Summary:")[1])[1])
X = {k: le(p) for k, p in FONTE.items()}; NIV = {k: lufs(x) for k, x in X.items()}; GANHO = {k: 1. if k == "narrador" else round(min(10 ** ((NIV["narrador"] - NIV[k]) / 20), .98 / np.abs(x).max()), 4) for k, x in X.items()}  # so nivela o volume, sem estourar o pico; nada de tom ou velocidade
# trechos: (fonte, palavras com inicio e fim no MP3). O texto e o que se ouve no audio.
def P(txt, ini, fim): w = txt.split(); f = fim if isinstance(fim, list) else ini[1:] + [fim]; assert len(w) == len(ini) == len(f), (txt, len(w), len(ini)); return [(a, b, c) for a, b, c in zip(w, ini, f)]
N_ = "narrador"
T = [  # (nome, fonte, respiro antes, palavras). Ordem do MP3, menos "O meu nucleo so reconhece uma assinatura", que entra quando o nucleo encaixa no elite
 ("regra", N_, 0, P("Nenhum guardião acerta quem montou o núcleo dele.", [.12, .52, 1.0, 1.55, 1.8, 2.21, 2.4, 2.78], [.52, 1.0, 1.5, 1.8, 2.21, 2.4, 2.78, 3.28])),
 ("punho", N_, .8, P("O punho parou a um dedo do meu nariz.", [4.74, 4.92, 5.25, 5.64, 5.77, 5.94, 6.26, 6.4, 6.55], 7.16)),
 ("travou", N_, .24, P("TRAVOU:", [8.06], 8.76)),
 ("um", N_, .16, P("um!", [8.99], 9.52)),
 ("pena", N_, .14, P("Ele não travou por pena de mim.", [10.2, 10.4, 10.55, 10.9, 11.1, 11.36, 11.56], 11.82)),
 ("forca", N_, .2, P("Robô colaborativo de verdade para na força:", [12.21, 12.68, 13.43, 13.65, 14.1, 14.36, 14.55], 15.03)),
 ("limite", N_, .14, P("no rosto, bater é proibido. O limite é 65 newtons.", [15.44, 15.6, 16.03, 16.3, 16.46, 17.31, 17.47, 17.77, 18.0, 18.66], [15.6, 16.0, 16.3, 16.46, 17.17, 17.47, 17.77, 18.0, 18.66, 19.31])),
 ("maldicao", N_, .2, P("Você vai virar pai esse ano, se não quer comenta, segue, compartilha e curte.", [22.71, 22.93, 23.1, 23.45, 23.73, 24.03, 24.56, 24.69, 24.85, 25.18, 25.72, 26.1, 26.66, 26.78], [22.93, 23.1, 23.45, 23.73, 24.03, 24.44, 24.69, 24.85, 25.1, 25.58, 26.0, 26.66, 26.78, 27.17])),
 ("elite", N_, .68, P("A prefeita ligou o guardião dela.", [27.97, 28.1, 28.55, 28.87, 29.02, 29.38], 29.95)),
 ("fernanda", "prefeita", 1.05, P("Falta o meu, o Valdir me entregou hoje, ainda tá quente.", [.13, .38, .44, .66, .78, 1.08, 1.18, 1.54, 2.04, 2.28, 2.4], [.38, .44, .64, .78, 1.08, 1.18, 1.54, 1.8, 2.28, 2.4, 2.8])),
 ("assina", N_, 2.05, P("O meu núcleo só reconhece uma assinatura.", [19.8, 19.92, 20.07, 20.42, 20.6, 21.18, 21.41], 22.17)),
 ("tampa", N_, .5, P("A tampa soltou.", [30.37, 30.55, 30.88], 31.6)),
 ("engrena", N_, .6, P("Engrenagem.", [31.84], 32.77)),
 ("marca", N_, .95, P("A marca do meu avô.", [33.03, 33.24, 33.53, 33.7, 33.89], 34.25)),

]; ARMA = .98; G = .16  # do fim de "avo" ate o golpe: o elite arma e o vento cresce; o golpe leva .16 s e o video acaba no quadro em que o punho chega
W = []; cur = 0.; TR = []; f = int(.006 * SR); k = int(.012 * SR); ENV = {n: np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")) for n, x in X.items()}
def corte(n, a, b): a, b = int(max(0, a) * SR), int(b * SR); return a + int(np.argmin(ENV[n][a:b])) if b > a else a  # ponto mais silencioso
USADAS = {n: sorted([(p[1], p[2]) for _, m, _, L in T if m == n for p in L]) for n in X}
for nome, n, gap, L in T:
    a, b = L[0][1], L[-1][2]; ant = max([q[1] for q in USADAS[n] if q[1] <= a + 1e-6], default=-9); dep = min([q[0] for q in USADAS[n] if q[0] >= b - 1e-6], default=len(X[n]) / SR + 9)
    ca = 0 if ant < 0 else corte(n, max(ant + .04, a - .3), a - .02); cb = len(X[n]) if dep > len(X[n]) / SR else corte(n, b + .02, min(dep - .02, b + .45)); ini = round((cur + gap) * SR) if W else round(a * SR); of = ini - round(a * SR)
    if not W: of = 0
    TR.append({"nome": nome, "fonte": n, "de": ca, "ate": cb, "desloca": of, "ganho": GANHO[n], "nivel_corte_db": [None if c in (0, len(X[n])) else round(float(20 * np.log10(ENV[n][c] + 1e-9)), 1) for c in (ca, cb)]})
    for w, p, q in L: W.append({"i": len(W), "w": w, "start": round(p + of / SR, 3), "end": round(q + of / SR, 3), "quem": "prefeita" if n == "prefeita" else "zeca", "trecho": nome, **({"fala": "sessenta e cinco"} if w == "65" else {})})
    cur = W[-1]["end"]
CQ = round((cur + ARMA + G) * FPS); NF = CQ + 1; y = np.zeros(NF * SR // FPS)
for i, t in enumerate(TR):
    s = X[t["fonte"]][t["de"]:t["ate"]] * t["ganho"]; g = min(f, len(s) // 2)
    if t["de"]: s[:g] *= np.linspace(0, 1, g)
    s[-g:] *= np.linspace(1, 0, g); a = t["de"] + t["desloca"]; s = s[max(0, -a):]; a = max(0, a); b = min(len(y), a + len(s)); y[a:b] += s[:b - a]
with wave.open(str(A / "voz-v4.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
DUR = round(len(y) / SR, 4); N = len(W); vol = []
for q in range(NF):  # abertura da boca: volume da voz em janela de 28 ms; zero fora das palavras
    c = round(q / FPS * SR); j = y[max(0, c - 670):c + 670]; db = 20 * np.log10(np.sqrt((j ** 2).mean()) + 1e-9) if len(j) else -99; t = q / FPS
    vol.append(round(float(np.clip((db + 36) / 20, 0, 1)) if any(w["start"] - .02 <= t <= w["end"] + .02 for w in W) else 0., 3))
I0 = {t["nome"]: next(w["i"] for w in W if w["trecho"] == t["nome"]) for t in TR}
s = lambda n, j=0, d=0.: round(W[I0[n] + j]["start"] + d, 3); e = lambda n, j=0, d=0.: round(W[I0[n] + j]["end"] + d, 3); cut = round(CQ / FPS, 4); c0 = I0["maldicao"]
assert " ".join(norm(w["w"]) for w in W[c0:c0 + 14]) == "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte"
C = {"soco1": s("regra", 2, .13), "nucleoDele": s("regra", 6), "dele": s("regra", 7), "vira": e("regra", 7, .06), "fistStop": s("punho", 2, .02), "gapPush": s("punho", 5), "nariz": s("punho", 8), "signStart": s("travou", 0, -.12), "signHit": s("travou"), "signFlip": s("um"), "glitch": s("pena", 0, -.08), "pena": s("pena"),
 "infoStart": e("pena", 6, .06), "infoLargo": s("forca", 4, -.14), "infoSoco": s("forca", 6, .02), "infoGolpe": s("forca", 6, .14), "infoRosto": s("limite", 0, -.04), "infoBater": s("limite", 2), "infoProibido": s("limite", 4, .04), "infoSobe": s("limite", 5, -.06), "info65": s("limite", 8, .42), "infoNewtons": s("limite", 9),
 "curseStart": s("maldicao"), "curseEnd": e("maldicao", 13), "curseButtons": [s("maldicao", i) for i in (9, 10, 11, 13)], "curseWords": {"pai": s("maldicao", 3), "se": s("maldicao", 6), "quer": s("maldicao", 8)},
 "nightStart": e("maldicao", 13, .2), "leverPull": s("elite", 2), "eliteOn": s("elite", 2, .12), "eliteShot": s("elite", 4, -.02), "eliteStomp": s("elite", 5), "vazioStart": e("elite", 5, .04), "faltaStart": s("fernanda", 0, -.16), "faltaMeu": s("fernanda", 2),
 "crateStart": s("fernanda", 3, -.03), "crateOpen": s("fernanda", 4), "wEntregou": s("fernanda", 6), "wHoje": s("fernanda", 7), "hotStart": s("fernanda", 8, -.12), "hotWord": s("fernanda", 10), "passaShot": e("fernanda", 10, .1), "passa": e("fernanda", 10, .44), "insereShot": e("fernanda", 10, .8), "encaixa": e("fernanda", 10, 1.16), "garras": e("fernanda", 10, 1.3),
 "meuStart": s("assina", 0, -.12), "assinaStart": s("assina", 3, -.04), "assinaWord": s("assina", 6), "assinaFim": e("assina", 6), "tampaStart": s("tampa", 0, -.2), "macroStart": s("tampa", 2, -.12), "lidRattle": s("tampa", 1, .1), "lidPop": s("tampa", 2, .14), "gearShot": s("engrena", 0, -.16), "gearWord": s("engrena"), "marcaShot": e("engrena", 0, .16), "marcaAcende": s("marca", 0, -.22), "marcaWord": s("marca", 1),
 "passos": [s("fernanda", 4, .1), s("fernanda", 7), s("fernanda", 9, .1), e("fernanda", 10, .16)], "avanca": [e("engrena", 0, .5), s("marca", 1, .1)], "twistStart": s("marca", 2, -.02), "wAvo": s("marca", 4), "voiceEnd": e("marca", 4), "golpe": round(cut - G, 4), "twistCut": cut}
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13)); m0, m1 = s("maldicao"), e("maldicao", 13)
json.dump({"voice": "audio/voz-v4.wav", "vozes": {k: {"arquivo": f"audio/{p.name}", "quem": {"narrador": "narrador e Zeca (voz masculina nova, com tags)", "prefeita": "Fernanda (prefeita)"}[k], "lufs": NIV[k], "ganho": GANHO[k]} for k, p in FONTE.items()}, "engine": "faster-whisper medium + large-v3-turbo pt word_timestamps, bordas conferidas na forma de onda", "totalDuration": DUR, "fps": FPS, "wordCount": N, "cauda": round(DUR - W[-1]["end"], 3),
 "fora": [], "trechos": TR,
 "ordem": "O MP3 do narrador diz 'O meu nucleo so reconhece uma assinatura' antes da maldicao; aqui a frase entra quando o nucleo encaixa no elite, para a maldicao comecar perto de 43%.",
 "nota": "Na maldicao a gravacao soa 'compartilhe'; legenda e botao mantem o texto fixo 'compartilha'.",
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3), "inicio_pct": round(100 * m0 / DUR, 2), "meio_pct": round(50 * (m0 + m1) / DUR, 2), "fim_pct": round(100 * m1 / DUR, 2)}, "cuePoints": C, "words": W, "boca": vol}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, separators=(",", ":"))
print("duracao", DUR, "palavras", N, "maldicao", m0, m1, [round(100 * v / DUR, 2) for v in (m0, (m0 + m1) / 2, m1)], "info", C["infoStart"], round(m0 - C["infoStart"], 2), "LUFS", NIV, GANHO)
for t in TR: print(t["nome"], t["fonte"], round(t["de"] / SR, 3), round(t["ate"] / SR, 3), t["nivel_corte_db"])
print(" ".join(f"{w['w']}[{w['start']:.2f}-{w['end']:.2f}]" for w in W)); print(json.dumps(C))
