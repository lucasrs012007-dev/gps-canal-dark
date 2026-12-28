#!/usr/bin/env python3
"""Transcreve o MP4 final e compara com o roteiro (prova de voz inteligivel com SFX). Cada divergencia da passada longa e reconferida
em recorte isolado da frase, tirado do mesmo MP4, por dois modelos; as duas transcricoes tem de bater com o roteiro."""
import difflib, hashlib, json, pathlib, re, subprocess, unicodedata
import numpy as np
from faster_whisper import WhisperModel
EP = pathlib.Path(__file__).resolve().parent.parent; F = EP / "out" / "demo-voxel-v4-voz-lucas-1080.mp4"
def norm(s):
    s = re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())); return "cataglyphis" if s.startswith("catagl") else {"1": "um", "2": "dois", "para": "pra"}.get(s, s)  # nome cientifico: varia a grafia, nao o som
def junta(L):  # "pra o" = "pro"
    o = []
    for p in L:
        if p == "o" and o and o[-1] == "pra": o[-1] = "pro"
        else: o.append(p)
    return o
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(F), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
T = lambda m, y: junta([norm(w.word) for s in m.transcribe(y, language="pt", word_timestamps=True)[0] for w in s.words])
W = [w for w in json.loads((EP / "audio-manifest.json").read_text())["words"] if not w.get("marcador")]; r = [norm(w["w"]) for w in W]
med = WhisperModel("medium", device="cpu", compute_type="int8"); a = T(med, x); dif = [o for o in difflib.SequenceMatcher(None, r, a, autojunk=False).get_opcodes() if o[0] != "equal"]; ig = len(r) - sum(max(i2 - i1, 0) for _, i1, i2, _, _ in dif)
rec = []; tur = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8") if dif else None
for _, i1, i2, j1, j2 in dif:
    p, q = min(i1, len(r) - 1), max(i2, i1 + 1)
    while p > 0 and W[p]["start"] - W[p - 1]["end"] < .2: p -= 1
    while q < len(r) and W[q]["start"] - W[q - 1]["end"] < .2: q += 1
    ini = (W[p - 1]["end"] + W[p]["start"]) / 2 if p else 0; fim = (W[q - 1]["end"] + W[q]["start"]) / 2 if q < len(r) else len(x) / 16000; y = np.pad(x[int(ini * 16000):int(fim * 16000)], (6000, 8000)); t = {"medium": T(med, y), "turbo": T(tur, y)}
    rec.append({"roteiro": " ".join(r[i1:i2]), "passada_longa": " ".join(a[j1:j2]), "frase": " ".join(r[p:q]), "recorte": {k: " ".join(v) for k, v in t.items()}, "ok": all(v == r[p:q] for v in t.values())})
o = {"sha256": hashlib.sha256(F.read_bytes()).hexdigest(), "iguais": ig, "recortes": rec, "ok": all(c["ok"] for c in rec), "texto": " ".join(a)}
(EP / "out" / "asr-final-v4-voz-lucas.json").write_text(json.dumps(o, ensure_ascii=False, indent=1)); print(o["ok"], ig, "/", len(r), rec)
