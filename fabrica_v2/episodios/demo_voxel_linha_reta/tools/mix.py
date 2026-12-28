#!/usr/bin/env python3
"""Mixa voz Lax + SFX CC0 + cama de rua em audio/master-audio.wav (48 kHz).
Voz -14 LUFS / pico -3 dB; ducking SO na cama; teto -1 dBTP. Tempos do audio-manifest.json."""
import json, math, pathlib, re, subprocess, wave
import numpy as np
SR = 48000; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"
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
v = np.zeros(N); r = load(A / "voice-lax.mp3"); v[:min(N, len(r))] = r[:N]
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
        with wave.open(str(A / "sfx" / f"{n}.wav")) as w: cache[n] = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0
    return cache[n]
L = np.zeros(N); R = np.zeros(N); EV = []
TRIM = -5.5  # SFX altos, mas a voz fica na frente
def put(t, n, gain, why, pitch=1.0, pan=0.0, dur=None, off=0.0, fade=.03, end=False):
    gain = gain + TRIM
    x = s(n)[int(off * SR):]
    if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
    if dur: x = x[:int(dur * SR)]
    x = x.copy(); f = min(len(x), int(fade * SR)); x[-f:] *= np.linspace(1, 0, f)
    if end: t -= len(x) / SR
    i = round(t * SR); j0 = max(0, -i); i = max(0, i); x = x[j0:j0 + max(0, N - i)] * db(gain); th = (pan + 1) * math.pi / 4
    L[i:i + len(x)] += x * math.cos(th) * 1.414 * .8; R[i:i + len(x)] += x * math.sin(th) * 1.414 * .8
    EV.append({"t": round(max(0, t), 3), "sfx": n, "acao": why, "db": gain, "pitch": round(pitch, 3), "dur": round(len(x) / SR, 3)})
def steps(a, b, rate, gain, why, n="passo", alt="toc"):  # contato do pe = |sin(fase)| maximo, igual ao Z.walk da cena
    k = 0
    while (t := (.25 + .5 * k) / rate) < b:
        if t >= a - 1e-6: put(t, n, gain, why, 1 + .06 * (k % 2)); put(t, alt, gain - 8, why, .8 + .05 * (k % 3))
        k += 1
B = C["curseButtons"]; H = C["poleHit"]
# B1 gancho: boom + whoosh no quadro 0, cara no poste, estrelas/passarinhos
put(0, "boom", -5, "impacto quadro 0"); put(0, "whoosh", -6, "whoosh quadro 0", 1.1); put(0, "bonk", -4, "cara no poste"); put(0, "bonk_oco", -8, "madeira oca", .8); put(.18, "passaro", -13, "passarinhos girando", 1, .3)
steps(.35, C["wakeStart"], 2.6, -9, "passos no lugar"); put(1.14, "whoosh_curto", -11, "corte de camera", 1, -.3)
# B2
put(C["wakeStart"], "bocejo", -13, "bocejo", 1.1, dur=.35); put(2.42, "whoosh", -8, "levanta em prancha", .9); put(2.44, "slide", -15, "levanta em prancha", 1.9, dur=.3); put(2.86, "passo", -5, "pes na cama", .7)
steps(3.06, C["coffeeStart"], 2.6, -7, "passos no quarto"); put(C["straightWord"], "bloco", -5, "seta 3D", 1.1); put(C["straightWord"], "whoosh_curto", -8, "seta 3D", 1.2)
# B3
put(C["coffeeStart"] - .02, "xicara", -8, "xicara no balcao", 1, .5); steps(C["coffeeStart"], C["coffeeWord"], 2.6, -9, "passos calcada"); put(word("virar"), "porta", -13, "corpo trava ao virar", 1.6, .2, dur=.45); put(4.72, "gole", -8, "gole no ar sem alcancar", 1.05, .5, dur=.42)
put(C["coffeeWord"] + .14, "whoosh_curto", -10, "volta pro eixo"); steps(5.2, H - .05, 3, -7, "passos ate o poste"); put(H, "whoosh_rev", -9, "subida pro impacto", end=True)
put(H, "bonk", 0, "BONK madeira"); put(H, "bonk_oco", -4, "BONK madeira", .75); put(H, "boom", -9, "peso do BONK", 1.2, dur=.6); put(H + .05, "sino", -9, "sino da pancada", .8); put(H + .3, "passaro", -9, "passarinhos", 1.05, -.3)
put(C["laughStart"], "risada", -5, "risada humana", 1.0, .35)
# B4
put(word("ideia"), "plim", -6, "lampada acende", 1.1); put(word("ideia"), "pop", -6, "lampada acende"); put(C["backwardsStart"], "whoosh_rev", -5, "marcha re", end=True)
put(C["backwardsStart"], "bip_re", -13, "bip de re", 1, .2, dur=C["curseStart"] - C["backwardsStart"], fade=.05); steps(C["backwardsStart"], C["curseStart"] - .05, 2.6, -7, "passos de costas")
put(9.28, "bloco", -4, "bate no cone", .8, .3); put(9.28, "whoosh_curto", -9, "cone voa", 1, .4); put(9.78, "bloco", -9, "cone quica", 1, .5)
# B5 maldicao: slam + sub-drone (explosao real em 1/3 da velocidade), 4 pops ascendentes
cs = C["curseStart"]; put(cs, "boom", -3, "slam da maldicao", .9); put(cs, "boom_grave", -4, "slam da maldicao"); put(cs, "porta", -10, "slam da maldicao", .8)
put(cs, "boom_grave", -11, "sub-drone", .32, dur=3.8, fade=.5)
pai = word("pai"); put(pai - .22, "slide", -14, "bebe cai do ceu", 1.7, dur=.24); put(pai, "bloco", -4, "bebe pousa no bone", .9); put(pai, "buzina", -11, "bebe pousa no bone", 1.7); put(pai + .35, "bloco", -10, "bebe quica", 1.1)
put(word("se", M["curse"]["first"]) - .04, "whoosh_curto", -9, "botoes entram", 1.1)
for i, t in enumerate(B):
    p = 2 ** (i * 4 / 12); put(t, "pop", -1, f"botao {i + 1} acende", p); put(t, "pop_seco", -5, f"botao {i + 1} acende", p); put(t, "sino", -17, f"botao {i + 1} acende", .8 * p, dur=.35)
# B6
ss, sl, cr = C["stairsStart"], C["slipStart"] + .06, C["stairsCrash"]; t, d = ss + .06, .19
while t < sl - .02: put(t, "toc", -4, "sobe degrau", .9 + (t - ss) * .4); put(t, "passo", -7, "sobe degrau"); t += d; d *= .84
put(sl, "slide", -6, "escorrega", 1.9)
for i in range(4): put(sl + (cr - sl) * (i + .5) / 4.2, "toc", -3, "bumbum no degrau", .75 - i * .04)
put(cr, "baque", 0, "queda", 1); put(cr, "boom", -7, "queda", 1.1, dur=.7); put(cr - .08, "pilha", -3, "blocos desabam"); [put(cr + x, "bloco", -7, "blocos desabam", p, q) for x, p, q in ((.05, .8, -.5), (.13, 1.1, .5), (.21, .7, -.2), (.31, 1.2, .4))]
# B7
ws, sp = C["worldStart"], C["worldSpinStart"] - .04; put(ws, "whoosh_curto", -9, "corte"); put(ws + .05, "engrenagem", -13, "engrenagem lenta", .8, dur=.9)
put(sp - .1, "whoosh_giro", -3, "mundo gira", .95, -.3); put(sp + .5, "whoosh", -6, "mundo gira", .8, .5); put(sp + .95, "whoosh", -8, "mundo gira", .9, -.5); put(sp, "engrenagem", -7, "engrenagens", 1.15, dur=1.55); put(C["vote0"] - .28, "plim", -4, "PLIM", 1.25)
# B8
v0, v1, v2, fb = C["vote0"], C["vote1Start"], C["vote2Start"], C["finalBanner"]; put(v0, "whoosh", -9, "cards entram"); put(v0 + .05, "pop", -5, "card 1", .9, -.4); put(v0 + .12, "pop", -5, "card 2", 1.1, .4)
put(v1, "pop", -2, "destaca 1", 1, -.5); put(v1, "sino", -7, "sino do 1", 1, -.4, dur=.9); put(v1 + .7, "whoosh_curto", -8, "banner desce"); put(v1 + .9, "porta", -13, "banner encaixa", 1.4, dur=.3); put(v2, "pop", -2, "destaca 2", 1.26, .5); put(v2, "buzina", -6, "buzina do 2", 1, .4)
put(fb, "boom", -4, "slam do banner"); put(fb, "porta", -9, "slam do banner", .9); put(fb, "baque", -4, "slam do banner"); put(fb + .06, "sino", -11, "brilho final", 1.26)

# --- CAMA de rua continua: -12 dB abaixo da voz, com ducking pela voz ---
bed = load(A / "sfx" / "rua.wav")[:N]; bed = np.pad(bed, (0, N - len(bed)), mode="wrap") if len(bed) < N else bed
nb = int(.25 * SR); rms = np.sqrt(np.convolve(bed ** 2, np.ones(nb) / nb, "same")) + 1e-6; bed = bed / rms ** .6; bed *= db(-14 - 12 - meter(np.repeat(bed, 2), 2)[0])   # nivela a rua (sem buraco)
w = int(.08 * SR); env = np.sqrt(np.convolve(v ** 2, np.ones(w) / w, "same")); duck = 1 - .4 * np.clip(env / .09, 0, 1); bed *= duck
bi = meter(np.repeat(bed, 2), 2)[0]

def st(l, r): return np.stack([l, r], 1).ravel()
sfx = st(L, R); pre = st(v, v) * .9999 + sfx + st(bed, np.roll(bed, 331)); m = lim(pre, -1.7, 2)[:2 * N]; m = np.pad(m, (0, 2 * N - len(m)))
I, P = meter(m, 2); out = A / "master-audio.wav"
with wave.open(str(out), "wb") as w_: w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(m, -1, 1) * 32767).round().astype("<i2").tobytes())
q = m.reshape(-1, 2).mean(1); k = SR // 10; lv = 20 * np.log10(np.sqrt((q[:len(q) // k * k].reshape(-1, k) ** 2).mean(1)) + 1e-9)
rep = {"voz_lufs": vi, "voz_pico_dbtp": vp, "cama_lufs": bi, "master_lufs": I, "master_tp": P, "duracao": N / SR, "nivel_min_100ms_db": round(float(lv.min()), 1), "n_sfx": len(EV), "ducking": "somente cama"}
(EP / "sfx-map.json").write_text(json.dumps({"mix": rep, "eventos": sorted(EV, key=lambda e: e["t"])}, ensure_ascii=False, indent=1)); print(rep)
