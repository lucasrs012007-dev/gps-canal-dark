#!/usr/bin/env python3
"""Transcreve o MP4 final e compara com o roteiro (prova de voz inteligivel com SFX)."""
import hashlib, json, pathlib, re, subprocess, unicodedata
import numpy as np
from faster_whisper import WhisperModel
EP = pathlib.Path(__file__).resolve().parent.parent; F = EP / "out" / "demo-voxel-v4-1080.mp4"
def norm(s):
    s = re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower())); return {"1": "um", "2": "dois", "para": "pra", "cataglyphs": "cataglyphis"}.get(s, s)
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(F), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True, check=True).stdout
a = [norm(w.word) for s in WhisperModel("medium", device="cpu", compute_type="int8").transcribe(np.frombuffer(pcm, np.float32), language="pt", word_timestamps=True)[0] for w in s.words]
r = [norm(w["w"]) for w in json.loads((EP / "audio-manifest.json").read_text())["words"]]
ig = sum(x == y for x, y in zip(a, r)); o = {"sha256": hashlib.sha256(F.read_bytes()).hexdigest(), "iguais": ig, "ok": a == r, "texto": " ".join(a)}
(EP / "out" / "asr-final-v4.json").write_text(json.dumps(o, ensure_ascii=False, indent=1)); print(o["ok"], ig, "/", len(r))
