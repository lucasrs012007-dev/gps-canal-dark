#!/usr/bin/env python3
"""V4 com a voz do Lucas: mesma mix da v4, voz do Lucas + SFX CC0 + camas de rua e de vento em audio/master-audio.wav (48 kHz).
Voz -14 LUFS / pico -3 dB; ducking SO na cama; teto -1 dBTP. Tempos do audio-manifest.json."""
import json, math, pathlib, re, subprocess, wave
import numpy as np
SR = 48000; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"; V3 = EP.parent / "demo_voxel_linha_reta" / "audio" / "sfx"; V4 = EP.parent / "demo_voxel_linha_reta_v4" / "audio" / "sfx"  # SFX lidos da v3 e da v4
onde = lambda n: next(p for p in (V4 / f"{n}.wav", V3 / f"{n}.wav") if p.exists())
M = json.loads((EP / "audio-manifest.json").read_text()); C = M["cuePoints"]; N = round(round(M["totalDuration"] * M["fps"]) / M["fps"] * SR)
word = lambda x, d=0: next(w for w in M["words"][d:] if re.sub(r"[^a-zà-ú]", "", w["w"].lower()) == x)["start"]

def ff(args, inp=None): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], input=inp, capture_output=True, check=True)
def load(p, ch=1): return np.frombuffer(ff(["-v", "error", "-i", str(p), "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]).stdout, np.float32).astype(np.float64)
def filt(x, af, ch=1): return np.frombuffer(ff(["-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-af", af, "-ar", str(SR), "-f", "f32le", "-"], x.astype(np.float32).tobytes()).stdout, np.float32).astype(np.float64)
def meter(x, ch=1):
    e = ff(["-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"], x.astype(np.float32).tobytes()).stderr.decode().split("Summary:")[1]
    return float(re.search(r"I:\s+(-?[\d.]+)", e)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", e)[1])
lim = lambda x, db, ch=1: filt(x, f"aresample=192000,alimiter=limit={10 ** (db / 20):.5f}:attack=2:release=60:level=false:latency=true,aresample={SR}", ch)
db = lambda g: 10 ** (g / 20)

# --- VOZ (mono, sem corte, do primeiro ao ultimo segundo) ---
v = np.zeros(N); r = load(EP / M["voice"]); v[:min(N, len(r))] = r[:N]
v = filt(v, "highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=4:release=90:makeup=1")[:N]
g = -14 - meter(np.repeat(v, 2), 2)[0]  # medida em estereo dual-mono, como sai no arquivo
for _ in range(16):
    y = lim(v * db(g), -3.1)[:N]; I, P = meter(np.repeat(y, 2), 2); g += -14 - I
    if abs(I + 14) < .06: break
v = np.pad(y, (0, N - len(y))); vi, vp = meter(np.repeat(v, 2), 2)

# --- SFX (gravacoes reais; tom por reamostragem) ---
cache = {}
def s(n):
    if n not in cache:
        with wave.open(str(onde(n))) as w: cache[n] = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0
    return cache[n]
L = np.zeros(N); R = np.zeros(N); EV = []
PUNCH = 2.5  # reforco pedido em poste, escada e cone
TRIM = -5.5  # SFX altos, mas a voz fica na frente
def put(t, n, gain, why, pitch=1.0, pan=0.0, dur=None, off=0.0, fade=.03, end=False, punch=False, extra=0):
    gain = gain + TRIM + (PUNCH if punch else 0) + extra  # extra: +2 dB pedidos na v3 (cafe e risadinha)
    x = s(n)[int(off * SR):]
    if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
    if dur: x = x[:int(dur * SR)]
    x = x.copy(); f = min(len(x), int(fade * SR)); x[-f:] *= np.linspace(1, 0, f)
    if end: t -= len(x) / SR
    i = round(t * SR); j0 = max(0, -i); i = max(0, i); x = x[j0:j0 + max(0, N - i)] * db(gain); th = (pan + 1) * math.pi / 4
    L[i:i + len(x)] += x * math.cos(th) * 1.414 * .8; R[i:i + len(x)] += x * math.sin(th) * 1.414 * .8
    EV.append({"t": round(max(0, t), 3), "sfx": n, "acao": why, "db": round(gain, 2), "punch": PUNCH if punch else 0, "extra": extra, "pitch": round(pitch, 3), "dur": round(len(x) / SR, 3)})
AU = json.loads((EP / "out" / "audit.json").read_text()); FR = AU["frames"]; INF = AU["info"]
def steps(shot, gain, why, n="passo", alt="toc", ph="ph", p0=1.0, salto=1):  # pisada = fase da animacao cruzando multiplo de meio ciclo (lida da cena)
    k = 0; q = [f for f in FR if f["shot"] == shot]
    for a, b in zip(q, q[1:]):
        if a[ph] is None or b[ph] is None: continue
        x, y = a[ph] * 2, b[ph] * 2
        if math.floor(x) != math.floor(y):
            m = math.floor(max(x, y)); t = a["t"] + (b["t"] - a["t"]) * abs(m - x) / max(1e-9, abs(y - x)); k += 1
            if k % salto: continue
            put(t, n, gain, why, p0 * (1 + .06 * (k % 2))); put(t, alt, gain - 8, why, p0 * (.8 + .05 * (k % 3)))
B = C["curseButtons"]; H = C["poleHit"]
# B1 trilha: so passos, BOING/BEEP da barreira e whoosh da camera (nenhum impacto de poste)
HK = INF["hook"]; steps("S01", -5, "marcha na trilha"); put(HK["turn"], "whoosh_curto", -15, "vira pra barraquinha", 1.2, -.2, dur=.25)
put(HK["hit"], "boing", -3, "BOING da barreira", .95, -.35); put(HK["hit"], "bip_re", -8, "BEEP da barreira", 1.3, -.35, dur=.13, fade=.02); put(HK["hit"] + .24, "bip_re", -11, "BEEP da barreira", 1.3, -.35, dur=.13, fade=.02)
put(HK["hit"] + .34, "passo", -6, "volta pro trilho", .8); put(HK["whoosh"], "whoosh", -5, "camera abre: linha infinita", .8, .2)
# B2: bocejo, edredom, senta, escorrega, pes no chao, anda
w0 = C["wakeStart"]; put(w0, "bocejo", -13, "bocejo", 1.1, dur=.3); put(w0 + .24, "whoosh", -7, "edredom voa", .8, -.4); put(w0 + .42, "slide", -16, "senta na cama", 1.7, dur=.28); put(w0 + .68, "bloco", -14, "senta na cama", .7); put(w0 + .66, "baque", -16, "edredom cai no chao", 1.5, -.6, dur=.25)
for x in (.80, .97): put(w0 + x, "bloco", -13, "escorrega ate a beira", .8)
put(w0 + 1.13, "passo", -4, "pes no chao", .7); put(w0 + 1.13, "toc", -8, "pes no chao", .7); put(w0 + 1.15, "passo", -7, "pes no chao", .8)
steps("S02b", -7, "passos no quarto"); put(C["straightWord"], "bloco", -5, "seta 3D", 1.1); put(C["straightWord"], "whoosh_curto", -8, "seta 3D", 1.2)
# B3
cw = C["coffeeWord"]; put(C["coffeeStart"] - .02, "xicara", -8, "xicara no balcao", 1, .5, extra=2); steps("S02c", -9, "passos calcada"); put(C["wVirar"], "porta", -13, "corpo trava ao virar", 1.6, .2, dur=.45); put(cw - .34, "gole", -8, "gole no ar sem alcancar", 1.05, .5, dur=.42, extra=2)
put(cw + .14, "whoosh_curto", -10, "volta pro eixo"); steps("S03a", -7, "passos ate o poste"); put(H - .16, "toc", -11, "freia no susto", 1.5, dur=.1); put(H, "whoosh_rev", -9, "subida pro impacto", end=True)
put(H, "bonk", 0, "BONK madeira", punch=True); put(H, "bonk_oco", -4, "BONK madeira", .75, punch=True); put(H, "boom", -9, "peso do BONK", 1.2, dur=.6, punch=True); put(H + .05, "sino", -9, "sino da pancada", .8, punch=True); put(H + .12, "slide", -13, "bone desamassa com mola", 2.2, dur=.3); put(H + .3, "passaro", -9, "passarinhos", 1.05, -.3)
for t in INF["recoil"]: put(t, "passo", -7, "recua cambaleando", .85); put(t, "toc", -13, "recua cambaleando", .8)
put(C["laughStart"], "risada", -5, "risada humana", 1.0, .35, dur=1.0, fade=.25, extra=2)
# B4
wi = C["wIdeia"]; put(wi, "plim", -6, "lampada acende", 1.1); put(wi, "pop", -6, "lampada acende"); put(wi - .06, "whoosh_curto", -13, "pulo da ideia", 1.3); put(wi + .36, "passo", -8, "aterrissa", .75); put(C["backwardsStart"], "whoosh_rev", -5, "marcha re", end=True)
put(C["backwardsStart"], "bip_re", -13, "bip de re", 1, .2, dur=2.6, fade=.05); steps("S04b", -7, "passos de costas")
steps("S04c", -7, "passos de costas"); p0, pc, p1 = INF["pulo"]; put(p0, "whoosh_curto", -6, "pula o cone de costas", 1.15, .1, punch=True); put(pc, "slide", -17, "pula o cone de costas", 1.9, dur=.25); put(p1, "passo", -2, "aterrissa depois do cone", .7, punch=True); put(p1, "toc", -8, "aterrissa depois do cone", .7, punch=True); put(pc + .1, "bloco", -13, "cone balanca", 1.1, .3); put(p1 + .12, "plim", -13, "passou limpo", 1.4, dur=.7)
# B5 maldicao: slam + sub-drone (explosao real em 1/3 da velocidade), 4 pops ascendentes
cs = C["curseStart"]; put(cs, "boom", -3, "slam da maldicao", .9); put(cs, "boom_grave", -4, "slam da maldicao"); put(cs, "porta", -10, "slam da maldicao", .8)
put(cs, "boom_grave", -11, "sub-drone", .32, dur=3.8, fade=.5)
pai = C["curseWords"]["pai"]; put(pai - .22, "slide", -14, "bebe cai do ceu", 1.7, dur=.24); put(pai, "bloco", -4, "bebe pousa no bone", .9); put(pai, "buzina", -11, "bebe pousa no bone", 1.7); put(pai + .35, "bloco", -10, "bebe quica", 1.1)
put(C["curseWords"]["se"] - .04, "whoosh_curto", -9, "botoes entram", 1.1)
for i, t in enumerate(B):
    p = 2 ** (i * 4 / 12); put(t, "pop", -1, f"botao {i + 1} acende", p); put(t, "pop_seco", -5, f"botao {i + 1} acende", p); put(t, "sino", -17, f"botao {i + 1} acende", .8 * p, dur=.35)
# B6: anda de costas, calcanhar no vazio, tum-tum-tum-PA e risada humana no respiro
sl, tum = C["slipStart"], INF["bumps"]; pa = tum[3]
for i, t in enumerate(INF["passosCostas"]): put(t, "passo", -4, "anda de costas", .95 + i * .05, punch=True); put(t, "toc", -10, "anda de costas", .85, punch=True)
put(INF["vazio"] + .07, "whoosh_curto", -13, "calcanhar no vazio", 1.3, .2, dur=.3); put(sl, "slide", -9, "cai da escada", 1.3, dur=pa - sl, punch=True)
for i, t in enumerate(tum[:3]): put(t, "baque", -4, "tum no degrau", 1.45 - i * .1, .1 * i, dur=.3, punch=True); put(t, "toc", -4, "tum no degrau", .72 - i * .04, punch=True)
put(pa, "baque", 1, "PA na calcada", .95, punch=True); put(pa, "boom", -4, "PA na calcada", 1.1, dur=.7, punch=True); put(pa, "bloco", -5, "PA na calcada", .6, punch=True); put(pa + .1, "passaro", -13, "passarinho", 1.05, .3)
put(C["stairsLaugh"], "risada_tombo", -3, "risada humana do tombo", 1.0, -.25)
# S06: "Parece impossivel": a praca vira areia e a formiga sobe
w = INF["onda"][0]; put(C["sandStart"], "whoosh_curto", -10, "corte"); put(C["sandStart"] + .12, "passaro", -16, "ultimo passarinho", 1.0, .4, dur=.6); put(word("né"), "pop_seco", -11, "da de ombros", .7)
put(w, "whoosh_giro", -5, "praca vira areia", .75); put(w + .02, "pilha", -7, "ladrilhos viram", .8, -.3, dur=1.0); put(w + .08, "boom_grave", -10, "casas afundam", .6, dur=1.1, fade=.4); put(w + .15, "areia", -5, "areia se espalha", .5); put(INF["onda"][1], "slide", -15, "susto", 2.0, dur=.2); put(INF["onda"][1] + .36, "areia", -4, "pousa na areia", .8)
a, o, c, d = INF["sobe"]; put(a, "inseto", -13, "antenas aparecem", 1.2, .2); put(o, "areia", -8, "olhos aparecem", .6); put(o + .05, "inseto", -11, "olhos aparecem", .9, .2); put(c - .3, "whoosh_rev", -11, "sobe", end=False); put(c, "boom", -5, "formiga surge", .8, dur=.9); put(c + .02, "areia", -3, "areia voa", .55); put(d + .1, "bloco", -8, "mandibula", 1.3); put(d + .32, "slide", -10, "pulo de susto", 2.1, dur=.3); put(d + .42, "bloco", -9, "mandibula", 1.35); put(d + .74, "bloco", -9, "mandibula", 1.3)
# S08: a formiga chega, close, zigue-zague
n = C["antStart"]; put(n, "whoosh", -7, "formiga entra", .85, .5); steps("S08a", -10, "patas", "areia", "toc", "aph", 1.5); put(n + .55, "baque", -5, "freia", 1.2, .3, dur=.3); put(n + .55, "areia", -3, "freia na areia", .6, .3); put(n + .72, "inseto", -8, "formiga chia", 1.0, .3); put(n + .34, "slide", -15, "pulo de susto", 2.1, -.3, dur=.2)
for i, x in enumerate((0, .27, .5, .82)): put(C["antName"] + x, "bloco", -7, "mandibula", 1.25 + .06 * i, .1)
put(C["antName"] + .02, "sino", -13, "nome", .9, dur=.8); put(C["antName"] + .6, "inseto", -12, "inclina a cabeca", 1.1)
z0, z1 = INF["zig"]; put(z0 - .24, "areia", -3, "sai do ninho", .6); put(z0 - .24, "pop", -8, "sai do ninho", .7); steps("S08c", -13, "patas correndo", "areia", "toc", "aph", 1.7, 2)
for i in range(4): put(z0 + .28 + i * .52, "whoosh_curto", -13, "vira no zigue-zague", 1.2 + .06 * i, -.4 if i % 2 else .4, dur=.3)
put(C["w200"], "pop", -4, "placa 200", 1.0, .2); put(C["wMetros"], "pop", -4, "placa metros", 1.26, .2); put(z1 + .1, "sino", -10, "chegou na placa", 1.1, dur=.9); put(z1 + .35, "areia", -9, "pulinho", .9)
# S09: calor, rastro evapora, volta em linha reta
h = C["heatStart"]; put(h, "whoosh_giro", -11, "sol escaldante", .7, dur=1.0); put(h + .1, "chiado", -13, "calor", .8, dur=1.4)
for i in range(6): put(h + .15 + i * .286, "areia", -14, "pe quente", 1.6 + .1 * (i % 2))
e0, e1 = INF["some"]; put(e0, "chiado", -5, "rastro evapora", 1.15, -.2, dur=1.6)
for i in range(13): put(e0 + (e1 - e0) * i / 12, "pop_seco", -12, "ponto some", 1.0 + .07 * i, -.3 + .05 * i)
put(C["wApaga"] + .9, "slide", -15, "cade o rastro?", 1.5, dur=.35); put(C["wApaga"] + 1.42, "inseto", -10, "formiga decide", 1.25)
r0, r1 = INF["volta"]; put(r0, "whoosh_rev", -7, "arranca", end=True); put(r0, "whoosh", -4, "dispara em linha reta", .95); steps("S09c", -12, "patas correndo", "areia", "toc", "aph", 1.6, 2)
for i in range(8): put(r0 - .1 + i * .15, "bloco", -13, "faixa amarela", .9 + .09 * i)
put(r1, "baque", -6, "mergulha no ninho", 1.4, dur=.3); put(r1, "areia", -2, "mergulha no ninho", .55); put(r1 + .12, "plim", -6, "chegou em casa", 1.2, dur=1.0)
# S10: placa, bussola, contador
g0 = C["signStart"]; put(g0, "whoosh_curto", -9, "corte"); put(C["wInteg"] - .08, "porta", -9, "titulo encaixa", 1.2, dur=.3); put(C["wInteg"] - .08, "pop", -5, "titulo 1", .9); put(C["wCaminho"] - .18, "pop", -5, "titulo 2", 1.13)
for i in range(5): put(g0 + .15 + i * .15, "pop_seco", -13, "desenha zigue-zague", 1.0 + .08 * i)
put(C["wCaminho"] + .05, "slide", -13, "risca a reta", 1.9, dur=.45); put(C["wCaminho"] + .52, "sino", -9, "fecha a reta", 1.26, dur=.8)
q0 = C["compStart"]; put(q0, "whoosh", -9, "bussola surge", .8); put(q0 + .1, "engrenagem", -10, "agulha gira", 1.2, dur=1.0); put(C["wBussola"], "bloco", -6, "agulha trava", 1.1); put(C["wBussola"], "sino", -9, "agulha trava", 1.0, dur=.6)
steps("S10c", -9, "conta passo", "areia", "toc", "aph", 1.4); steps("S10c", -13, "contador", "bloco", "toc", "aph", 1.8)
# S11: copia, conta, olha pro ceu, gira
put(C["copyStart"], "whoosh_curto", -9, "corte"); steps("S11a", -6, "marcha na areia", "areia", "passo"); steps("S11a", -16, "patas", "areia", "toc", "aph", 1.7, 2); put(C["copyStart"] + .15, "slide", -15, "bracos viram antenas", 1.6, dur=.3); put(C["copyStart"] + .5, "inseto", -12, "imita a formiga", 1.4, .1); put(C["copyStart"] + 1.15, "inseto", -13, "imita a formiga", 1.5, .1)
steps("S11b", -3, "passo contado", "areia", "passo", p0=.85); steps("S11b", -8, "contador", "bloco", "sino", p0=1.5)
# B7: levanta, arma, empurra
ws, sp = C["worldStart"], C["worldSpinStart"] - .04; put(ws, "whoosh_curto", -9, "corte"); put(ws + .3, "bloco", -12, "fica de pe", .9); put(ws + .05, "engrenagem", -13, "engrenagem lenta", .8, dur=.9); put(sp, "whoosh_rev", -8, "arma o corpo", 1.0, end=True)
put(sp - .1, "whoosh_giro", -3, "mundo gira", .95, -.3)
for i in range(4): put(sp + .35 + i * .342, "whoosh_curto", -9, "empurra o ar", .85 + .05 * i, .5 if i % 2 else -.5)
put(sp + .5, "whoosh", -7, "mundo gira", .8, .5); put(sp + 1.1, "whoosh", -8, "mundo gira", .9, -.5); put(sp, "engrenagem", -7, "engrenagens", 1.15, dur=1.7); steps("S11c", -14, "pes empurram"); put(C["vote0"] - .32, "plim", -4, "PLIM", 1.25)
# B8
v0, v1, v2, fb = C["vote0"], C["vote1Start"], C["vote2Start"], C["finalBanner"]; put(v0, "whoosh", -9, "cards entram"); put(v0 + .05, "pop", -5, "card 1", .9, -.4); put(v0 + .12, "pop", -5, "card 2", 1.1, .4)
put(v1, "pop", -2, "destaca 1", 1, -.5); put(v1, "sino", -7, "sino do 1", 1, -.4, dur=.9); put(v1 + .7, "whoosh_curto", -8, "banner desce"); put(v1 + .9, "porta", -13, "banner encaixa", 1.4, dur=.3); put(v2, "pop", -2, "destaca 2", 1.26, .5); put(v2, "buzina", -6, "buzina do 2", 1, .4)
put(fb, "boom", -4, "slam do banner"); put(fb, "porta", -9, "slam do banner", .9); put(fb, "baque", -4, "slam do banner"); put(fb + .06, "sino", -11, "brilho final", 1.26); put(fb + .34, "passo", -8, "aterrissa", .75); put(fb + .8, "passo", -10, "aterrissa", .8)

# --- CAMAS continuas: rua na cidade e na maldicao, vento nas cenas de areia; -12 dB abaixo da voz, com ducking pela voz ---
def cama(n, af=None):
    b = load(onde(n)); b = filt(b, af) if af else b; x = int(.5 * SR); w = np.linspace(0, 1, x); laco = np.concatenate([b[:-x][x:], b[-x:] * (1 - w) + b[:x] * w]); b = np.tile(laco, N // len(laco) + 1)[:N]  # emenda com crossfade
    nb = int(.25 * SR); rms = np.sqrt(np.convolve(b ** 2, np.ones(nb) / nb, "same")) + 1e-6; b = b / rms ** .6; return b * db(-14 - 12 - meter(np.repeat(b, 2), 2)[0])
tt = np.arange(N) / SR; sub = lambda t, d=.35: np.clip((tt - t) / d + .5, 0, 1); areia = sub(C["sandWave"] + .4, .8) - sub(C["curseStart"], .1) + sub(C["antStart"], .1) - sub(C["worldStart"], .2)
bed = cama("rua") * np.cos(areia * math.pi / 2) + cama("vento", "highpass=f=180,acompressor=threshold=-40dB:ratio=6:attack=80:release=600:makeup=4") * np.sin(areia * math.pi / 2)
w = int(.08 * SR); env = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, "same")); duck = 1 - .4 * np.clip(env / .09, 0, 1); bed *= duck
bi = meter(np.repeat(bed, 2), 2)[0]

def st(l, r): return np.stack([l, r], 1).ravel()
sfx = st(L, R); pre = st(v, v) * .9999 + sfx + st(bed, np.roll(bed, 331)); m = lim(pre, -1.7, 2)[:2 * N]; m = np.pad(m, (0, 2 * N - len(m)))
I, P = meter(m, 2); out = A / "master-audio.wav"
with wave.open(str(out), "wb") as w_: w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(m, -1, 1) * 32767).round().astype("<i2").tobytes())
q = m.reshape(-1, 2).mean(1); k = SR // 10; lv = 20 * np.log10(np.sqrt((q[:len(q) // k * k].reshape(-1, k) ** 2).mean(1)) + 1e-9)
rep = {"voz_lufs": vi, "voz_pico_dbtp": vp, "cama_lufs": bi, "master_lufs": I, "master_tp": P, "duracao": N / SR, "nivel_min_100ms_db": round(float(lv.min()), 1), "n_sfx": len(EV), "ducking": "somente cama", "punch_db": PUNCH}
(EP / "sfx-map.json").write_text(json.dumps({"mix": rep, "eventos": sorted(EV, key=lambda e: e["t"])}, ensure_ascii=False, indent=1)); print(rep)
