#!/usr/bin/env python3
"""Transcreve o MP4 final e compara com o roteiro (prova de voz inteligivel com SFX). Cada divergencia da passada longa e reconferida
em recorte isolado da frase, tirado do mesmo MP4, por dois modelos; as duas transcricoes tem de bater com o roteiro.
uso: asr_final.py [arquivo de video ou audio] [saida.json]   (o audio vai sempre como array decodificado pelo ffmpeg)"""
import difflib, hashlib, json, pathlib, re, subprocess, sys, unicodedata
import numpy as np
from faster_whisper import WhisperModel
EP = pathlib.Path(__file__).resolve().parent.parent; F = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else EP / "out" / "demo-guardiao-v4-1080.mp4"; S = pathlib.Path(sys.argv[2]) if len(sys.argv) > 2 else EP / "out" / "asr-final-guardiao-v4.json"
# homofonos em portugues: "hum"/"um" (h mudo) e "roubou"/"robo" (ou = o fechado); 65 por extenso
norm = lambda s: {"1": "um", "hum": "um", "roubou": "robo", "waldir": "valdir"}.get(k := re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())), k)
x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-i", str(F), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
def T(m, y):
    l = [k for s in m.transcribe(y, language="pt", word_timestamps=True)[0] for w in s.words for k in ([norm(w.word)] if norm(w.word) != "65n" else ["65", "n"]) if k]
    return ["newtons" if k == "n" and i and l[i - 1] == "65" else k for i, k in enumerate(l)]  # "65 N" e so o jeito de escrever 65 newtons
M = json.loads((EP / "audio-manifest.json").read_text()); W = M["words"]; r = [norm(w["w"]) for w in W]
med = WhisperModel("medium", device="cpu", compute_type="int8", cpu_threads=2); a = T(med, x); dif = [o for o in difflib.SequenceMatcher(None, r, a, autojunk=False).get_opcodes() if o[0] != "equal"]; ig = len(r) - sum(i2 - i1 for _, i1, i2, _, _ in dif)
VZ = EP / "out" / "voz-na-mix.f32"; vz = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "48000", "-ac", "1", "-i", str(VZ), "-ar", "16000", "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32) if VZ.exists() else None
rec = []; tur = WhisperModel("large-v3-turbo", device="cpu", compute_type="int8", cpu_threads=2) if dif else None
for _, i1, i2, j1, j2 in dif:
    p, q = min(i1, len(r) - 1), max(i2, i1 + 1)
    while p > 0 and W[p]["start"] - W[p - 1]["end"] < .2 and W[p]["trecho"] == W[p - 1]["trecho"]: p -= 1
    while q < len(r) and W[q]["start"] - W[q - 1]["end"] < .2 and W[q]["trecho"] == W[q - 1]["trecho"]: q += 1
    ini = (W[p - 1]["end"] + W[p]["start"]) / 2 if p else 0; fim = (W[q - 1]["end"] + W[q]["start"]) / 2 if q < len(r) else len(x) / 16000; y = np.pad(x[int(ini * 16000):int(fim * 16000)], (6000, 8000)); t = {"medium": T(med, y), "turbo": T(tur, y)}
    # recorte seco nao bateu: o mesmo modelo ouve de novo com 0,6 s de contexto de cada lado (como no video) e a frase tem de sair inteira e seguida
    alvo = " ".join(r[p:q]); z = np.pad(x[max(0, int((ini - .6) * 16000)):int((fim + .6) * 16000)], (6000, 8000)); ctx = {k: " ".join(T(m, z)) for k, m in (("medium", med), ("turbo", tur)) if t[k] != r[p:q]}
    # controle: o mesmo recorte sem nenhum SFX em cima da palavra (0,15 s de cada lado). Se o modelo erra igual, quem erra e ele, nao a mix
    con = {}
    if vz is not None and any(t[k] != r[p:q] and f" {alvo} " not in f" {ctx[k]} " for k in t):
        u = x.copy(); a0, b0 = int((W[i1]["start"] - .15) * 16000), int((W[max(i1, i2 - 1)]["end"] + .15) * 16000); u[a0:b0] = vz[a0:b0]; u = np.pad(u[int(ini * 16000):int(fim * 16000)], (6000, 8000)); con = {k: " ".join(T(m, u)) for k, m in (("medium", med), ("turbo", tur)) if t[k] != r[p:q]}
    rec.append({"roteiro": " ".join(r[i1:i2]), "passada_longa": " ".join(a[j1:j2]), "frase": " ".join(r[p:q]), "recorte": {k: " ".join(v) for k, v in t.items()}, "com_contexto": ctx, "controle_sem_sfx_na_palavra": con, "ok": all(v == r[p:q] or f" {alvo} " in f" {ctx[k]} " for k, v in t.items())})
c = M["curse"]; mal = " ".join(r[c["first"]:c["first"] + c["count"]]); o = {"sha256": hashlib.sha256(F.read_bytes()).hexdigest(), "iguais": ig, "palavras": len(r), "maldicao_na_passada_longa": f" {mal} " in f" {' '.join(a)} ", "recortes": rec, "ok": all(k["ok"] for k in rec), "texto": " ".join(a)}
S.write_text(json.dumps(o, ensure_ascii=False, indent=1)); print("ASR", "ok" if o["ok"] else "DIVERGE", ig, "/", len(r), "maldicao", o["maldicao_na_passada_longa"], rec)
