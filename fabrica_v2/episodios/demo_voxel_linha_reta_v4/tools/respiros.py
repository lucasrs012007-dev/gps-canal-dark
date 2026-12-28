#!/usr/bin/env python3
"""Alinha a voz v4 e abre respiros SEM regenerar. Whisper medium da o tempo (audio/whisper-v4.json, refeito com --asr);
as bordas das palavras sao ajustadas nos silencios reais do MP3. Saida: audio/voice-lax-v4-respiros.wav + audio-manifest.json (60 fps)."""
import json, pathlib, re, subprocess, sys, unicodedata, wave
import numpy as np
SR = 48000; FPS = 60; EP = pathlib.Path(__file__).resolve().parent.parent; A = EP / "audio"; VOZ = A / "voice-lax-v4.mp3"
TEXTO = ("E se você só pudesse andar em linha reta? Zeca acordou preso na regra, saiu da cama, tentou pegar café e PÁ, deu de cara no poste. "
 "Aí teve uma ideia genial, andar de costas. Funcionou, desviou até de cone, até a escada derrubar Zeca degrau por degrau. Parece impossível, né? "
 "Mas na natureza, um bicho vence isso todo dia. Você vai virar pai esse ano. Se não quer, comenta, segue, compartilha e curte. "
 "É a formiga do deserto, Cataglyphis. Ela sai a até 200 metros do ninho. O calor da areia apaga qualquer rastro de cheiro, mas ela volta em linha reta. "
 "É a integração de caminho. Usa a luz do céu de bússola e conta os passos. Zeca copiou o truque, contou passos, olhou pro céu e girou o mundo inteiro. "
 "E você, 1 andava só reto ou 2 girava o mundo? Comenta 1 ou 2!").split()
# (palavra que TERMINA antes do respiro, segundos). Nada dentro da maldicao (60 a 73).
RESP = [(8, .20), (19, .35), (21, .20), (26, .55), (31, .15), (34, .10), (39, .45), (47, .95), (50, .25), (59, .65), (73, .35), (79, .65), (87, .85),
        (96, .50), (102, .80), (107, .70), (118, .70), (122, .35), (124, .25), (127, .30), (132, .95), (134, .10), (143, .60)]
def pcm(sr): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOZ), "-ac", "1", "-ar", str(sr), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
if "--asr" in sys.argv:
    from faster_whisper import WhisperModel
    seg = WhisperModel("medium", device="cpu", compute_type="int8").transcribe(pcm(16000), language="pt", word_timestamps=True, beam_size=5)[0]
    (A / "whisper-v4.json").write_text(json.dumps([[w.word.strip(), round(w.start, 2), round(w.end, 2), round(w.probability, 2)] for s in seg for w in s.words], ensure_ascii=False))
norm = lambda s: {"1": "um", "2": "dois", "para": "pra", "cataglyphs": "cataglyphis"}.get(k := re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())), k)
Q = json.loads((A / "whisper-v4.json").read_text()); assert len(Q) == len(TEXTO) == 148, (len(Q), len(TEXTO))
dif = [(r, a[0]) for r, a in zip(TEXTO, Q) if norm(r) != norm(a[0])]; assert not dif, dif
W = [{"i": i, "w": r, "asr": a[0], "start": a[1], "end": a[2], "prob": a[3]} for i, (r, a) in enumerate(zip(TEXTO, Q))]
x = pcm(SR).astype(np.float64); k = int(.012 * SR); env = np.sqrt(np.convolve(x ** 2, np.ones(k) / k, "same")); q = env < 10 ** (-55 / 20); sil = []; i = 0
while i < len(q):
    if not q[i]: i += 1; continue
    j = i
    while j < len(q) and q[j]: j += 1
    if (j - i) / SR > .035: sil.append((i / SR, j / SR))
    i = j
SIL = {}  # silencio real depois da palavra n: corrige fim de n e inicio de n+1
for a, b in sil[1:-1]:
    n = min(range(147), key=lambda n: abs(W[n]["end"] - a) + abs(W[n + 1]["start"] - b)); SIL[n] = (a, b); W[n]["end"] = round(a, 3); W[n + 1]["start"] = round(b, 3)
# 'cafe [pausa] e PA': a oclusao do p esta em 6,14-6,20 s na forma de onda (o Whisper juntava a pausa ao 'e')
SIL[19] = SIL.get(19) or SIL.pop(20); W[19]["end"], W[20]["start"], W[20]["end"], W[21]["start"] = round(SIL[19][0], 3), round(SIL[19][1], 3), 6.13, 6.21
for w in W: assert w["end"] - w["start"] > .03, w
W[-1]["end"] = round(sil[-1][0], 3)
n_ = [norm(w["w"]) for w in W]; alvo = "voce vai virar pai esse ano se nao quer comenta segue compartilha e curte".split(); c0 = next(i for i in range(148) if n_[i:i + 14] == alvo); assert c0 == 60
f = int(.006 * SR); out = []; cur = 0; cuts = []
for i, d in RESP:
    assert not (c0 <= i < c0 + 13); a, b = SIL[i]; j = int(a * SR) + int(np.argmin(env[int(a * SR):int(b * SR)])); n = round(d * SR); s = x[cur:j].copy(); s[-f:] *= np.linspace(1, 0, f)
    if cur: s[:f] *= np.linspace(0, 1, f)
    out += [s, np.zeros(n)]; cuts.append({"i": i, "apos": W[i]["w"], "corte": round(j / SR, 5), "respiro": n / SR, "nivel_db": round(20 * float(np.log10(env[j] + 1e-9)), 1)}); cur = j
s = x[cur:].copy(); s[:f] *= np.linspace(0, 1, f); y = np.concatenate(out + [s])
with wave.open(str(A / "voice-lax-v4-respiros.wav"), "wb") as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(y, -1, 1) * 32767).round().astype("<i2").tobytes())
sh = lambda t: t + sum(c["respiro"] for c in cuts if t >= c["corte"] - 1e-6)
for w in W: d = w["end"] - w["start"]; w["start"] = round(sh(w["start"]), 3); w["end"] = round(w["start"] + d, 3)
s = lambda i, d=0.0: round(W[i]["start"] + d, 3); e = lambda i, d=0.0: round(W[i]["end"] + d, 3)
C = {"hookStart": 0.0, "wakeStart": e(8, .16), "straightWord": s(13), "coffeeStart": e(16), "coffeeWord": round(s(21) - .80, 3), "wVirar": e(16, .24), "poleHit": s(21), "dizzyCut": s(23), "laughStart": e(26, .05),
 "ideaStart": s(27, -.02), "wIdeia": s(30), "backwardsStart": s(32, -.03), "coneCut": s(36, -.04), "coneHit": s(38, .1), "stairsStart": s(40, -.06), "heelVoid": s(42, .04), "slipStart": s(44, .04), "bumps": [s(45), s(46, -.03), s(47, .0), e(47, .0)], "stairsLaugh": e(47, .12),
 "sandStart": s(48, -.12), "sandWave": s(51, -.05), "sandAnt": s(54, -.04), "curseStart": s(60), "curseEnd": e(73), "curseButtons": [s(i) for i in (69, 70, 71, 73)], "curseWords": {"pai": s(63), "se": s(66)},
 "antStart": s(74, -.15), "antName": s(79, -.04), "zigStart": s(80, -.12), "w200": s(84), "wMetros": s(85), "heatStart": s(88, -.1), "wApaga": s(92), "backStart": s(97, -.06), "wLinha": s(101), "signStart": s(103, -.12), "wInteg": s(105), "wCaminho": s(107),
 "compStart": s(108, -.12), "wBussola": s(114), "countStart": s(115, -.03), "copyStart": s(119, -.14), "copyCount": s(123, -.1), "worldStart": s(125, -.08), "wCeu": s(127), "worldSpinStart": s(129), "vote0": s(133, -.42), "vote1Start": s(135), "vote2Start": s(140), "finalBanner": s(144)}
mg = max(W[i + 1]["start"] - W[i]["end"] for i in range(c0, c0 + 13)); assert mg < .6
json.dump({"voice": "audio/voice-lax-v4-respiros.wav", "voiceOriginal": "audio/voice-lax-v4.mp3", "voiceName": "Lax (ElevenLabs)", "engine": "faster-whisper medium pt word_timestamps + bordas nos silencios reais", "totalDuration": round(len(y) / SR, 3), "fps": FPS, "wordCount": 148,
 "curse": {"first": c0, "count": 14, "contiguous": True, "maxGap": round(mg, 3)}, "cuePoints": C, "respiros": cuts, "words": W}, open(EP / "audio-manifest.json", "w"), ensure_ascii=False, indent=1)
print("original", len(x) / SR, "nova", len(y) / SR, "| pior corte", max(c["nivel_db"] for c in cuts), "dB | maior vao", max((round(W[i + 1]["start"] - W[i]["end"], 2), W[i]["w"]) for i in range(147)), "| maldicao", C["curseStart"], C["curseEnd"])
print(json.dumps(C)); print(" ".join(f"{w['w']}@{w['start']}" for w in W))
