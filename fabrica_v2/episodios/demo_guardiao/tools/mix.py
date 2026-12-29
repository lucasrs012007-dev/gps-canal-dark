#!/usr/bin/env python3
"""Demo "O nucleo do guardiao": voz do Lucas + SFX CC0 reais + cama de vento de neve em audio/master-audio.wav (48 kHz estereo) e sfx-map.json.
Voz -14 LUFS / pico -3 dB; ducking SO na cama; teto -1 dBTP. Tempos do audio-manifest.json; se out/audit.json existir, usa info.eventos (whips, passosElite, vapor)."""
import json, math, os, pathlib, re, subprocess, wave
import numpy as np
SR = 48000; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"
PASTAS = [A / "sfx", EP.parent / "demo_voxel_linha_reta_v4" / "audio" / "sfx", EP.parent / "demo_voxel_linha_reta" / "audio" / "sfx"]  # novos daqui; os antigos so por leitura
onde = lambda n: next(p for p in (d / f"{n}.wav" for d in PASTAS) if p.exists())
M = json.loads((EP / "audio-manifest.json").read_text()); C = M["cuePoints"]; W = M["words"]; N = round(round(M["totalDuration"] * M["fps"]) / M["fps"] * SR)

def ff(args, inp=None): return subprocess.run(["ffmpeg", "-hide_banner", "-nostats", *args], input=inp, capture_output=True, check=True)
def load(p, ch=1): return np.frombuffer(ff(["-v", "error", "-i", str(p), "-ac", str(ch), "-ar", str(SR), "-f", "f32le", "-"]).stdout, np.float32).astype(np.float64)
def filt(x, af, ch=1): return np.frombuffer(ff(["-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-af", af, "-ar", str(SR), "-f", "f32le", "-"], x.astype(np.float32).tobytes()).stdout, np.float32).astype(np.float64)
def meter(x, ch=1):
    e = ff(["-f", "f32le", "-ar", str(SR), "-ac", str(ch), "-i", "-", "-af", "ebur128=peak=true", "-f", "null", "-"], x.astype(np.float32).tobytes()).stderr.decode().split("Summary:")[1]
    return float(re.search(r"I:\s+(-?[\d.]+)", e)[1]), float(re.search(r"Peak:\s+(-?[\d.]+)", e)[1])
lim = lambda x, db, ch=1: filt(x, f"aresample=192000,alimiter=limit={10 ** (db / 20):.5f}:attack=2:release=60:level=false:latency=true,aresample={SR}", ch)
db = lambda g: 10 ** (g / 20)
def faixa(x, hp=0, lp=0):  # filtro suave por FFT (24 dB/oitava), sem atraso
    X = np.fft.rfft(x, len(x) + SR // 4); f = np.fft.rfftfreq(len(x) + SR // 4, 1 / SR) + 1e-9
    if lp: X = X / (1 + (f / lp) ** 4)
    if hp: X = X / (1 + (hp / f) ** 4)
    return np.fft.irfft(X, len(x) + SR // 4)[:len(x)]

# --- VOZ (mono, sem corte, do primeiro ao ultimo segundo) ---
v = np.zeros(N); r = load(EP / M["voice"]); assert len(r) == N, (len(r), N); v[:] = r
v = filt(v, "highpass=f=70,acompressor=threshold=-22dB:ratio=3:attack=4:release=90:makeup=1")[:N]
g = -14 - meter(np.repeat(v, 2), 2)[0]  # medida em estereo dual-mono, como sai no arquivo
for _ in range(16):
    y = lim(v * db(g), -3.1)[:N]; I, P = meter(np.repeat(y, 2), 2); g += -14 - I
    if abs(I + 14) < .06: break
v = np.pad(y, (0, N - len(y))); vi, vp = meter(np.repeat(v, 2), 2)

# --- SFX (gravacoes reais; tom por reamostragem) ---
cache = {}; L = np.zeros(N); R = np.zeros(N); EV = []; TRIM = -5.0  # altos, mas a voz fica na frente
def s(n):
    if n not in cache:
        with wave.open(str(onde(n))) as w: cache[n] = np.frombuffer(w.readframes(w.getnframes()), "<i2") / 32768.0
    return cache[n]
def put(t, n, gain, why, pitch=1.0, pan=0.0, dur=None, off=0.0, fade=.04, sobe=0.0, end=False, hp=0, lp=0):
    x = s(n)[int(off * SR):]
    if pitch != 1: x = np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
    if hp or lp: x = faixa(x, hp, lp)
    if dur: x = x[:int(dur * SR)]
    x = x.copy(); f = min(len(x), int(fade * SR)); x[-f:] *= np.cos(np.linspace(0, math.pi / 2, f)) ** 2
    if sobe: k = min(len(x), int(sobe * SR)); x[:k] *= np.sin(np.linspace(0, math.pi / 2, k)) ** 2
    if end: t -= len(x) / SR
    i = round(t * SR); j0 = max(0, -i); i = max(0, i); x = x[j0:j0 + max(0, N - i)] * db(gain + TRIM); th = (pan + 1) * math.pi / 4
    L[i:i + len(x)] += x * math.cos(th) * 1.414 * .8; R[i:i + len(x)] += x * math.sin(th) * 1.414 * .8
    EV.append({"t": round(max(0, t), 3), "sfx": n, "acao": why, "db": round(gain + TRIM, 2), "pitch": round(pitch, 3), "dur": round(len(x) / SR, 3)})
AU = pathlib.Path(os.environ.get("AUDIT", EP / "out" / "audit.json")); INF = json.loads(AU.read_text())["info"] if AU.exists() else {}; EXTRA = INF.get("eventos") or {}

# B1 soco: whoosh de braco pesado + servo, TRAVA em fistStop e o vazio dramatico (so vento, rangido e tique)
h = C["fistStop"]
put(0, "corta_ar", 1, "whoosh do soco", .55, -.3, lp=600); put(0, "servo", -7, "servo do braco", 1.0, .2, dur=h, fade=.02, sobe=.2); put(.05, "pistao", -9, "pistao empurra", 1.1, .3, dur=.8); put(.12, "whoosh_giro", -5, "braco corta o ar", 1.3, -.2, dur=h - .12, sobe=.15)
put(h, "whoosh_rev", -3, "soco chega", .9, end=True)
put(h, "trava", 6, "TRAVA: clank enorme", .8, dur=.09, fade=.07); put(h, "trava", 5, "TRAVA: corpo do clank", .8, dur=.6, fade=.4, lp=450); put(h, "metal_grave", 4, "TRAVA: metal pesado", .9, dur=.7, fade=.4, lp=500); put(h, "bigorna", 0, "TRAVA: estalo de aco", .8, .1, dur=.08, fade=.065); put(h, "porta_aco", 0, "TRAVA: corpo do robo treme", 1.0, dur=.5, fade=.4, lp=700); put(h, "boom", -3, "TRAVA: peso", 1.1, dur=.35, fade=.25)
put(h + .02, "ar_curto", -14, "ar cortado no rosto", .9, 0, dur=.3, fade=.2); put(h + .05, "corta_ar", -4, "rajada passa pelo Zeca", .9, .5, lp=500)
g0 = C["gapPush"]; q = C["glitch"]; put(g0, "rangido", -11, "metal range de tanta forca", .8, .3, dur=q - g0, fade=.15, sobe=.1); put(g0 + .1, "rangido_fino", -16, "tensao", .75, -.3, dur=1.25, fade=.2)
put(h + .12, "servo", -10, "motor forcando", .62, -.2, dur=q - h - .12, fade=.06, sobe=.12, lp=1200); put(h + .3, "maquina", -8, "motor forcando", .7, .1, dur=q - h - .3, fade=.06, sobe=.9, lp=900); put(h + .34, "ar_curto", -15, "vapor da junta", .8, .5); put(g0 + .8, "jato", -14, "vapor da junta", .9, -.5, dur=.6, fade=.3)
for x, p in ((1.5, 0), (1.92, .5), (2.3, -.3), (2.6, .2)): put(x, "tique", -8, "tique de metal", 1.0 + .1 * p, p)
# B2 pane: faisca, desliga; plateia prende o ar
put(q - .06, "plateia_susto2", -7, "plateia prende o ar", 1.0, -.4, fade=.3); put(q, "estalo", -2, "curto", .9); put(q, "faisca", 6, "faiscas do nucleo", 1.0, .3, dur=.95, fade=.2); put(q + .13, "solda", -4, "curto no peito", 1.1, -.1, dur=.45, fade=.1); put(q + .1, "desliga", -2, "guardiao desliga", .8, dur=1.05, fade=.4); put(q + .62, "metal_grave", -8, "ombros caem", .7, dur=.5, fade=.3)
# B3 placa
p0 = C["signHit"]; put(p0, "whoosh_rev", -5, "placa cai", 1.0, end=True); put(p0, "porta", 2, "placa bate", .9); put(p0, "baque", 2, "placa bate"); put(p0, "porta_aco", -3, "placa bate", 1.2, dur=.5, fade=.3); put(p0 + .1, "corrente", -6, "corrente da placa", 1.0, .4); put(p0 + .47, "cadeado", -10, "corrente assenta", .9, -.4)
f = C["signFlip"]
for i, x in enumerate((.54, .4, .27, .15)): put(f - x, "estalo", -14 + 2 * i, "mostrador girando", 1.1 + .06 * i, .2)
put(f - .3, "engrenagem", -7, "mostrador girando", 1.6, .2, dur=.3); put(f - .05, "folha", 4, "folha vira 1", .9, dur=.09, fade=.07); put(f - .04, "estalo", -5, "folha vira 1", .7); put(f + .01, "sino", -16, "sino do 1", 1.0, dur=1.3, fade=.5); put(f + .4, "sino", -5, "sino do 1", 1.26, .2, dur=1.0, fade=.5)
put(f + .4, "plateia_ooh", 2, "plateia: ooh", 1.0, 0, dur=1.13, fade=.45); put(f + .5, "corrente", -13, "placa balanca", .9, -.4)
# B4 maldicao: slam + sub-drone (explosao real em 1/3 da velocidade), bebe em "pai", 4 pops ascendentes
cs = C["curseStart"]; B = C["curseButtons"]; put(cs, "boom", -3, "slam da maldicao", .9, dur=1.2, fade=.6); put(cs, "boom_grave", -4, "slam da maldicao"); put(cs, "porta", -8, "slam da maldicao", .8); put(cs, "boom_grave", -10, "sub-drone", .32, dur=3.9, fade=.6)
pai = C["curseWords"]["pai"]; put(pai, "whoosh_curto", -12, "bebe cai do ceu", 1.5, end=True); put(pai, "bloco", -3, "bebe pousa", .9); put(pai, "buzina", -9, "bebe pousa", 1.7); put(pai + .35, "bloco", -9, "bebe quica", 1.1)
put(C["curseWords"]["se"] - .04, "whoosh_curto", -8, "botoes entram", 1.1)
for i, t in enumerate(B): p = 2 ** (i * 4 / 12); put(t, "pop", -2, f"botao {i + 1} acende", p); put(t, "pop_seco", -7, f"botao {i + 1} acende", p); put(t, "sino", -16, f"botao {i + 1} acende", .8 * p, dur=.35)
# B5 noite: corte, alavanca, elite liga fumegando, pisada
put(f + 1.22, "rangido_fino", -14, "Zeca vira a cara devagar", 1.3, -.3, dur=.35, fade=.15); put(f + 1.27, "ar_curto", -13, "Zeca solta o ar", 1.1, -.2, dur=.3, fade=.15)
n0 = C["nightStart"]; put(n0, "whoosh_rev", -7, "suga para a noite", .9, end=True); put(n0, "boom_grave", -8, "corte para a noite", .7, dur=.9, fade=.6); put(n0, "porta_aco", -9, "corte para a noite", .7, dur=.8, fade=.5); put(n0 + .1, "maquina", -13, "laboratorio ronca", .8, .3, dur=1.4, fade=.2, sobe=.3); put(n0 + .5, "corrente", -14, "casaco e correntes", 1.2, -.3); put(C["leverPull"] - .34, "rangido_fino", -12, "mao na alavanca", 1.2, -.3, dur=.32)
a = C["leverPull"]; put(a, "alavanca", 3, "puxa a alavanca", .85, -.3); put(a, "disjuntor", 1, "contato eletrico", .9, -.3, dur=.7, fade=.3); put(a + .02, "faisca", 5, "faisca da alavanca", 1.1, -.4, dur=.5, fade=.15)
e = C["eliteOn"]; put(e, "liga", 0, "elite liga", .8, .2, dur=1.7, fade=.5); put(e, "solda", -4, "solda e faiscas", 1.0, .4, dur=.6, fade=.2); put(e + .08, "jato", -4, "vapor das chamines", 1.0, -.5); put(C["eliteShot"] + .12, "vapor", -6, "vapor das chamines", .9, .5, dur=1.5, fade=.4); put(e + .25, "servo", -9, "elite se ergue", .9, .3, dur=.36)
k = C["eliteStomp"]; put(k, "pisada", 5, "pisada do elite", .85); put(k, "boom", 0, "BOOM da pisada", .9, dur=1.0, fade=.6); put(k, "metal_grave", 1, "pisada do elite", .7); put(k + .03, "bloco", -9, "pedras pulam", .7, .4); put(k + .42, "jato", -5, "bufa vapor", .85, .4); put(k + .36, "plateia_viva", -4, "plateia comemora", 1.0, -.3, dur=.85, fade=.35, sobe=.12)
for t in EXTRA.get("passosElite", []):
    if abs(t - k) > .1: put(t, "pisada2", 0, "passo do elite", .85); put(t, "boom_grave", -8, "passo do elite", 1.0, dur=.4, fade=.25)
# B6 guardiao apagado: quase nada, um clunk oco
m0 = C["missingStart"]; put(m0, "desliga", -9, "corte: motor morre", .7, dur=.7, fade=.4); put(m0 + .05, "rangido_fino", -13, "lata velha range", .7, .4, dur=.6, fade=.3); c = C["missingClunk"]; put(c, "metal_grave", 1, "clunk do robo apagado", .75, -.1, lp=600); put(c, "trava", -8, "clunk do robo apagado", .6, .1, dur=.6, fade=.3); put(c + .3, "rangido", -12, "braco balanca", .7, -.3, dur=.75, fade=.4, sobe=.1); put(c + .5, "tique", -9, "parafuso solto", .8, .4); put(c + .72, "tique", -12, "parafuso solto", 1.0, .5)
# B7 caixa e nucleo
x0 = C["crateStart"]; put(x0 + .02, "bloco", -7, "maos na caixa", .7); o = C["crateOpen"]; put(o - .1, "caixa_abre", 3, "tampa da caixa range", 1.0, -.2, dur=.9, fade=.3); put(o, "caixa_quebra", 1, "caixa abre", .9); put(o + .05, "baque", -10, "tampa da caixa cai", 1.4, -.5, dur=.2)
u = C["wEntregou"]; put(u, "bau", -1, "nucleo sai da caixa", .9); put(u + .04, "corrente", -11, "metal raspa", 1.1, .3, dur=.4, fade=.2); put(u + .1, "whoosh_curto", -12, "ergue o nucleo", .8); put(u + .45, "engrenagem", -5, "engrenagem gira por dentro", 1.2, dur=1.2, fade=.4); put(C["wHoje"] + .52, "tique", -7, "nucleo estala", 1.2, -.3); put(C["wHoje"] + .8, "tique", -8, "nucleo estala", 1.3, .3); put(C["wHoje"] + 1.0, "brasa", -8, "brasa acorda", 1.0, dur=.4, off=.9)
# B8 quente: vapor
q = C["hotStart"]; put(q, "jato", 0, "solta vapor", 1.05, .4); put(q, "vapor_longo", -10, "chiado de vapor", 1.1, -.2, dur=C["macroStart"] - q + .1, fade=.2, sobe=.08); put(q + .1, "chiado", -9, "metal quente chia", 1.0, .3, dur=1.2, fade=.4); put(C["hotWord"], "ar_curto", -7, "baforada", .9, -.4); put(C["hotWord"] + .62, "jato", -9, "baforada", 1.2, .4, dur=.4, fade=.2)
# B9 macro: tampa treme, solta, bate, gira ate parar; brasa respira
z = C["macroStart"]; put(z, "boom_grave", -8, "corte macro", .6, dur=1.0, fade=.6); put(z, "brasa", -7, "brasa estala", 1.0, dur=C["twistStart"] - z, fade=.5, sobe=.1); r0 = C["lidRattle"]
for i in range(5): put(r0 + i * .075, "cadeado", -5 + i, "tampa treme", 1.3 + .1 * i, -.2 + .1 * i, dur=.1, fade=.05)
put(r0, "tampa_gira", -4, "tampa treme", 1.5, 0, dur=.4, off=.5, fade=.02, sobe=.1); d = C["lidPop"]; put(d, "tampa_solta", 3, "tampa solta", 1.0); put(d, "jato", 0, "pressao escapa", 1.15, 0, dur=.45, fade=.25); put(d, "pop", -5, "tampa solta", .6); put(d + .1, "whoosh_curto", -7, "tampa voa", .9, .2)
b = C["lidLand"]; put(b, "tampa_bate", 3, "tampa bate no chao", 1.0, 0, dur=.36, fade=.24); put(b, "metal_grave", -2, "tampa bate no chao", 1.2, dur=.4, fade=.25, lp=500); put(b + .05, "tampa_gira", -8, "tampa gira ate parar", 1.15, .2, hp=300, sobe=.3)
w = C["gearWord"]; put(w, "brasa_puxa", -4, "brasa respira", 1.0, 0); put(w + .1, "brasa", -4, "brasa estala", 1.2, .3, off=1.6, dur=1.2); fl = C["gearFlare"]; put(fl, "sino", -10, "marca brilha", .63, dur=1.5, fade=.6); put(fl, "metal_grave", -9, "marca brilha", 1.5, dur=.7, fade=.4); put(fl + .05, "brasa_puxa", -1, "brasa sopra forte", .75, 0); put(fl + .75, "engrenagem", -6, "engrenagem gira devagar", .8, .2, dur=.8, fade=.3); put(fl + .8, "tique", -6, "metal estala", 1.1, -.4)
# B10 twist: quase silencio, corte seco e BOOM com cauda ate o fim
tw = C["twistStart"]; put(tw, "brasa_puxa", -6, "suspiro", .8, -.2, dur=.8, fade=.5, sobe=.15); put(tw + .05, "tique", -13, "ultimo tique", .9, .4)
y = C["twistCut"]; GF = .16; put(y - GF, "whoosh_rev", -3, "golpe final: crescente seco", 1.0, off=.29, dur=GF, fade=.004, sobe=GF); put(y - GF, "rangido", -7, "golpe final: metal grita", 1.6, dur=GF, fade=.004, sobe=GF); put(y - GF, "solda", -9, "golpe final: brasa sobe", 1.4, dur=GF, fade=.004, sobe=GF)
RF = N / SR - y; put(y, "canhao", 6, "BOOM do twist", .8, lp=230, dur=RF, fade=1.2); put(y, "canhao", -4, "BOOM do twist: estalo do corte", .8, dur=.05, fade=.045); put(y, "boom", 2, "BOOM do twist", .75, lp=260, dur=RF, fade=1.1); put(y, "boom_grave", 4, "BOOM do twist", .6, dur=RF, fade=1.1, lp=400); put(y, "metal_grave", 1, "BOOM do twist", .5, dur=RF, fade=1.0, lp=300); put(y, "trava", -8, "corte seco", .6, dur=.08, fade=.07)
ve = C["voiceEnd"]; put(ve - .06, "canhao", 7, "cauda do BOOM", .8, off=(ve - .06 - y) * .8, sobe=.12, dur=N / SR - ve + .06, fade=1.15); put(ve - .04, "porta_aco", -2, "eco de metal", .45, dur=N / SR - ve, fade=.9, sobe=.1); put(ve, "vento", -8, "rajada na praca", 1.0, off=6, dur=N / SR - ve, sobe=.5, fade=.3)
# transicoes com whip-zoom (0,22 s centrado no corte), discretas sob a voz; o twist nao tem whip
for i, t in enumerate(EXTRA.get("whips", [])):
    if abs(t - y) > .05: put(t - .11, "whoosh_curto" if i % 2 else "corta_ar", -9 if i % 2 else -7, "whip-zoom", (1.0, 1.15, .9, 1.25)[i % 4], (-.5, .5)[i % 2], dur=.3, fade=.12)
for t in EXTRA.get("vapor", []):
    if not any(abs(x["t"] - t) < .15 and x["sfx"] in ("jato", "vapor", "ar_curto") for x in EV): put(t, "ar_curto", -11, "bafo de vapor", 1.0)

# --- CAMA continua: vento de neve, mais leve na maldicao e no quase silencio antes do twist; ducking pela voz so aqui ---
def cama(n, af):
    x = filt(load(onde(n)), af); k = int(.5 * SR); w = np.linspace(0, 1, k); x = np.concatenate([x[k:-k], x[-k:] * (1 - w) + x[:k] * w]); x = np.tile(x, N // len(x) + 1)[:N]
    k = int(.25 * SR); x = x / (np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")) + 1e-6) ** .6; return x * db(-26 - meter(np.repeat(x, 2), 2)[0])
tt = np.arange(N) / SR; deg = lambda t, d: np.clip((tt - t) / d + .5, 0, 1); lev = lambda t0, t1, g, d=.12: g * (deg(t0, d) - deg(t1, d))
bed = cama("vento_neve", "highpass=f=110") * db(lev(h + .1, C["glitch"], 3) + lev(cs, C["nightStart"], -6) + lev(C["missingStart"], x0, 3) + lev(tw, y, -4))
k = int(.08 * SR); env = np.sqrt(np.convolve(v ** 2, np.ones(k) / k, "same")); bed *= 1 - .4 * np.clip(env / .09, 0, 1); bi = meter(np.repeat(bed, 2), 2)[0]

def st(l, r): return np.stack([l, r], 1).ravel()
fim = np.ones(N); k = int(.09 * SR); fim[-k:] = np.cos(np.linspace(0, math.pi / 2, k)) ** 2; bedE = bed; bedD = np.roll(bed, 331)
pre = st((v + L + bedE) * fim, (v + R + bedD) * fim); m = lim(pre, -1.7, 2)[:2 * N]; m = np.pad(m, (0, 2 * N - len(m))); I, P = meter(m, 2); ajuste = min(0., -13.3 - I); m *= db(ajuste)  # master dentro de -14 +-1 LUFS
I, P = meter(m, 2); out = A / "master-audio.wav"
with wave.open(str(out), "wb") as w_: w_.setnchannels(2); w_.setsampwidth(2); w_.setframerate(SR); w_.writeframes((np.clip(m, -1, 1) * 32767).round().astype("<i2").tobytes())
nivel = lambda x: 20 * np.log10(np.sqrt((x[:len(x) // (SR // 10) * (SR // 10)].reshape(-1, SR // 10) ** 2).mean(1)) + 1e-9); lv = nivel(m.reshape(-1, 2).mean(1))
fv, fx = faixa(v, 300, 4000), faixa((L + R) / 2 + bed, 300, 4000); rms = lambda x, a, b: np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean()) + 1e-9
rel = [{"w": q["w"], "t": q["start"], "db": round(float(20 * np.log10(rms(fv, q["start"], q["end"]) / rms(fx, q["start"], q["end"]))), 1)} for q in W]
rep = {"voz_lufs": vi, "voz_pico_dbtp": vp, "ajuste_master_db": round(ajuste, 2), "cama_lufs": bi, "master_lufs": I, "master_tp": P, "duracao": N / SR, "nivel_min_100ms_db": round(float(lv.min()), 1), "nivel_min_em_s": round(float(lv.argmin()) / 10, 1), "n_sfx": len(EV), "ducking": "somente cama", "cama_sfx": "vento_neve", "eventos_da_cena": {a: len(b) for a, b in EXTRA.items()}, "voz_x_resto_min_db": min(rel, key=lambda q: q["db"])}
(EP / "sfx-map.json").write_text(json.dumps({"mix": rep, "voz_x_resto_300_4000hz": rel, "eventos": sorted(EV, key=lambda e: e["t"])}, ensure_ascii=False, indent=1)); print(json.dumps(rep, ensure_ascii=False)); print("voz x resto (dB):", " ".join(f"{q['w']}{q['db']:+.0f}" for q in rel))
if os.environ.get("NIVEIS"): print("nivel por 100 ms:", " ".join(f"{x:.0f}" for x in lv))
