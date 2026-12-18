#!/usr/bin/env python3
"""EP27 demo "Porta 03:14" — mixa os SFX (procedurais, CC0 por construção, custo zero) nos tempos do sfx_map.json.

Fonte única de tempo: sfx_map.json (a cena lê o MESMO arquivo). Saída: audio/sfx_mix.wav, 48 kHz estéreo, 10,000 s exatos.
Voz NÃO entra aqui (não gerada; ver audio/voice_manifest.json). Uso: python3 mix_sfx.py
"""
import json
import sys
import wave
from pathlib import Path

import numpy as np

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI.parents[1] / "engine"))
import gerar_audio as GA  # noqa: E402  (só os sintetizadores sfx_*; nada de voz/API)

SR = GA.SR
MAPA = json.loads((AQUI / "sfx_map.json").read_text(encoding="utf-8"))
DUR = 10.0
N = int(round(DUR * SR))
rng = np.random.default_rng(314)
mix = np.zeros((N, 2), np.float32)


def mono(x):
    x = np.asarray(x, np.float32)
    return x if x.ndim == 1 else x.mean(axis=1)


def poe(sinal, t, ganho=1.0, pan=0.0):
    """soma `sinal` (mono ou estéreo) começando em t segundos; pan −1 (esq) .. +1 (dir)."""
    s = np.asarray(sinal, np.float32)
    if s.ndim == 1:
        s = np.stack([s * np.sqrt((1 - pan) / 2) * 1.414, s * np.sqrt((1 + pan) / 2) * 1.414], axis=1)
    i = int(round(t * SR))
    if i >= N:
        return
    j = min(N, i + len(s))
    if i < 0:
        s, i = s[-i:], 0
        j = min(N, len(s))
    mix[i:j] += ganho * s[: j - i]


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a, d):
    return GA._env(n, a, d)


def ruido(n):
    return rng.standard_normal(n).astype(np.float32)


def pb(x, f):
    return GA._passa_baixa(x.astype(np.float32), f)


def pa(x, f):
    return GA._passa_alta(x.astype(np.float32), f)


def norm(x, p=1.0):
    m = np.max(np.abs(x)) or 1.0
    return (x / m * p).astype(np.float32)


# ---------------- sintetizadores próprios ----------------
def chuva(dur, abafada):
    n = int(dur * SR)
    lr = []
    for _ in range(2):
        r = pb(ruido(n), 1800 if abafada else 5200) * 0.5 + pa(ruido(n), 3000) * (0.05 if abafada else 0.25)
        gotas = np.zeros(n, np.float32)
        for k in rng.integers(0, n - 2000, int(dur * (25 if abafada else 70))):
            g = norm(pa(ruido(900), 2500)) * env(900, .0005, .006) * rng.uniform(.2, 1)
            gotas[k:k + 900] += g
        lr.append(norm(r + (0.2 if abafada else 0.45) * gotas))
    return np.stack(lr, 1)


def trovao():
    n = int(2.6 * SR)
    crack = norm(pa(ruido(int(.5 * SR)), 1200)) * env(int(.5 * SR), .002, .09)
    ronco = norm(pb(ruido(n), np.linspace(900, 120, n))) * env(n, .04, .9)
    out = np.zeros(n, np.float32)
    out[: len(crack)] += crack
    boom = norm(mono(GA.sfx_boom(2.2, 1.0)))[:n]
    out += 0.9 * ronco
    out[: len(boom)] += 0.7 * boom
    return norm(out)


def caixa_registradora():
    t = t_(1.0)
    sino = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(2093, 1), (2637, .6), (4186, .3), (5274, .15)]) * np.exp(-t * 3.2)
    clack = np.zeros_like(t, dtype=np.float32)
    for k, d in [(0, .02), (.05, .015), (.09, .03)]:
        i = int(k * SR)
        m = int(.06 * SR)
        clack[i:i + m] += norm(pa(ruido(m), 800)) * env(m, .001, d)
    gaveta = norm(pb(ruido(len(t)), 400)) * env(len(t), .1, .18) * (t > .1)
    return norm(0.55 * sino + 0.6 * clack + 0.35 * gaveta)


def risada_debochada():  # 3 "ha" curtos pelo nariz (sem texto na tela)
    out = np.zeros(int(.8 * SR), np.float32)
    for k, f in enumerate([170, 160, 150]):
        t = t_(.16)
        saw = 2 * ((t * f) % 1) - 1
        s = pb(saw + .3 * ruido(len(t)), 1400) * env(len(t), .01, .06)
        i = int(k * .19 * SR)
        out[i:i + len(s)] += s
    return norm(out)


def sting_porta():
    t = t_(1.6)
    grave = sum(np.sin(2 * np.pi * f * t + .6 * np.sin(2 * np.pi * 5.5 * t)) for f in (55, 58.3, 110, 116.5))
    hit = norm(pb(ruido(len(t)), 300)) * env(len(t), .003, .12)
    return norm((0.7 * grave + 1.2 * hit) * env(len(t), .005, .3))


def caneta(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    mod = (0.5 + 0.5 * np.cos(2 * np.pi * 9 * t)) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 2.3 * t))
    s = pa(pb(ruido(n), 6000), 1500) * mod
    s[: 400] *= np.linspace(0, 1, 400)
    s[-800:] *= np.linspace(1, 0, 800)
    return norm(s)


def plim():
    out = np.zeros(int(.7 * SR), np.float32)
    for k, f in enumerate([1318.5, 1760.0]):
        t = t_(.45)
        s = (np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-t * 9)
        i = int(k * .09 * SR)
        out[i:i + len(s)] += s
    return norm(out)


def clique_0314():
    tq = mono(GA.sfx_tique())
    t = t_(.5)
    clunk = np.sin(2 * np.pi * 140 * t) * np.exp(-t * 22) + .6 * norm(pb(ruido(len(t)), 900)) * env(len(t), .001, .03)
    out = np.zeros(len(t), np.float32)
    out[: len(tq)] += norm(tq)[: len(t)]
    return norm(out + clunk)


def luz_pisca():
    t = t_(.28)
    zumbido = np.sign(np.sin(2 * np.pi * 60 * t)) * .5 + .4 * np.sin(2 * np.pi * 120 * t)
    estalo = (rng.random(len(t)) > .9985) * ruido(len(t)) * 3
    return norm(pb(zumbido + estalo, 2500) * env(len(t), .005, .12))


def batida():  # nó do dedo na madeira: baque grave + estalo
    t = t_(.35)
    baque = np.sin(2 * np.pi * 95 * t * (1 - .25 * t)) * np.exp(-t * 28)
    estalo = norm(pb(ruido(len(t)), 2200)) * env(len(t), .0005, .012)
    corpo = norm(pb(ruido(len(t)), 500)) * env(len(t), .001, .05)
    return norm(1.0 * baque + .7 * estalo + .5 * corpo)


def macaneta(dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    gate = (np.sin(2 * np.pi * 38 * t) > .2).astype(np.float32)
    s = pa(ruido(n), 2500) * gate + .4 * np.sin(2 * np.pi * 1900 * t) * gate * np.exp(-((t * 38) % 1) * 6)
    return norm(s * env(n, .005, dur))


def rangido(dur):  # porta rangendo: atrito "stick-slip" com tom subindo
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 210 + 260 * (t / dur) + 35 * np.sin(2 * np.pi * 7 * t)
    fase = 2 * np.pi * np.cumsum(f) / SR
    pulsos = (np.sin(fase) > .85).astype(np.float32)
    s = pb(pulsos * (0.7 + 0.3 * np.sin(2 * np.pi * 13 * t)), 3500) + .15 * pa(ruido(n), 2000) * pulsos
    s = s * np.minimum(1, t / .04)
    return norm(s)


# ---------------- mixagem nos tempos do mapa ----------------
cue = {c["id"]: c for c in MAPA["cues"]}
fora = chuva(2.1 + .15, abafada=False)
dentro = chuva(DUR - 2.1 + .1, abafada=True)
xf = int(.06 * SR)
fora[-xf:] *= np.linspace(1, 0, xf)[:, None]
dentro[:xf] *= np.linspace(0, 1, xf)[:, None]
poe(fora, 0.0, .22)
poe(dentro, 2.1 - .03, .10)

poe(trovao(), cue["trovao"]["t"], .95)
for c in MAPA["cues"]:
    if c["id"].startswith("whoosh_corte"):
        poe(mono(GA.sfx_whoosh_curto()), c["t"] - .09, .65)
poe(caixa_registradora(), cue["caixa_registradora"]["t"], .8, .15)
poe(risada_debochada(), cue["risada_debochada"]["t"], .55, .25)
poe(sting_porta(), cue["sting_porta"]["t"], .95)
cn = cue["caneta_rabisco"]
poe(caneta(cn["ate"] - cn["t"]), cn["t"], .8, .1)
poe(plim(), cue["plim_celular"]["t"], .6, .1)
poe(clique_0314(), cue["clique_0314"]["t"], .9)
poe(luz_pisca(), cue["luz_pisca"]["t"], .35, .3)
for k in (1, 2, 3):  # porta na parede ESQUERDA → pan à esquerda
    poe(batida(), cue[f"batida_porta_{k}"]["t"], .95, -.55)
mg = cue["macaneta_gira"]
poe(macaneta(mg["ate"] - mg["t"]), mg["t"], .5, -.55)
rg = cue["rangido_porta"]
poe(rangido(rg["ate"] - rg["t"]), rg["t"], .85, -.55)

# corte seco no 10,000 s: sem cauda (só 5 ms de rampa anti-clique)
mix[-240:] *= np.linspace(1, 0, 240)[:, None]
pico = float(np.max(np.abs(mix)))
mix *= 10 ** (-1 / 20) / pico  # pico −1 dBFS
out = AQUI / "audio" / "sfx_mix.wav"
out.parent.mkdir(exist_ok=True)
with wave.open(str(out), "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes())
print(f"{out.relative_to(AQUI)}: {N} amostras = {N / SR:.3f} s, 48 kHz estéreo, pico −1 dBFS, {len(MAPA['cues'])} cues")
