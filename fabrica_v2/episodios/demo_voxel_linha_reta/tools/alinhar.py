#!/usr/bin/env python3
"""Alinha a voz oficial (audio/voice-lax.mp3) e grava audio/alinhamento-base.json (respiros.py gera o audio-manifest.json).

Whisper da o tempo; o texto exibido vem SEMPRE do roteiro aprovado (o ASR nunca
muda palavra). Falha se a contagem nao bater ou se a maldicao nao for continua.
"""
import json, pathlib, re, subprocess, unicodedata
import numpy as np
from faster_whisper import WhisperModel

EP = pathlib.Path(__file__).resolve().parent.parent
VOZ = EP / "audio" / "voice-lax.mp3"
TEXTO = ("E se você só pudesse andar em linha reta? O Zeca acordou assim: só reto. "
 "Tentou virar pra pegar o café e bateu de cara no poste. Aí ele teve a ideia genial: "
 "andar de costas pra ir pro outro lado. Você vai virar pai esse ano, se não quer comenta, "
 "segue, compartilha e curte. Funcionou... até a escada. No fim, ele aprendeu a girar o mundo "
 "inteiro em volta dele. E você: 1, andava só reto pra sempre, ou 2, girava o mundo? Comenta 1 ou 2!")
MALDICAO = "você vai virar pai esse ano se não quer comenta segue compartilha e curte".split()

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))
    return {"1": "um", "2": "dois", "para": "pra"}.get(s, s)

dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                     "-of", "csv=p=0", str(VOZ)]))
pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(VOZ), "-ar", "16000", "-ac", "1", "-f", "f32le", "-"],
                     capture_output=True, check=True).stdout
segs, _ = WhisperModel("medium", device="cpu", compute_type="int8").transcribe(
    np.frombuffer(pcm, np.float32), language="pt", word_timestamps=True, beam_size=5)
asr = [w for s in segs for w in s.words]
rot = TEXTO.split()
assert len(asr) == len(rot), f"ASR {len(asr)} palavras x roteiro {len(rot)}"
div = [(r, a.word.strip()) for r, a in zip(rot, asr) if norm(r) != norm(a.word)]
assert not div, f"voz diverge do roteiro: {div}"

words = [{"i": i, "w": r, "asr": a.word.strip(), "start": round(float(a.start), 3), "end": round(float(a.end), 3),
          "prob": round(float(a.probability), 3)} for i, (r, a) in enumerate(zip(rot, asr))]
n = [norm(r) for r in rot]
alvo = [norm(m) for m in MALDICAO]
c0 = next(i for i in range(len(n)) if n[i:i + 14] == alvo)          # 14 palavras CONTINUAS
assert len(alvo) == 14
gap_m = max(words[i + 1]["start"] - words[i]["end"] for i in range(c0, c0 + 13))
assert gap_m < 0.6, f"maldicao com buraco de {gap_m:.2f}s"

def em(pal, depois=0):
    return next(w for w in words[depois:] if norm(w["w"]) == norm(pal))
cara = em("cara"); poste = em("poste"); ide = em("Aí")
v1 = next(w for w in words if w["w"] == "1,"); v2 = next(w for w in words if w["w"] == "2,")
cue = {
    "hookStart": 0.0,
    "wakeStart": em("O")["start"],
    "straightWord": em("só", 9)["start"],
    "coffeeStart": em("Tentou")["start"],
    "coffeeWord": em("café")["start"],
    "poleHit": cara["start"],
    "laughStart": round(poste["start"] + 0.25, 3),
    "ideaStart": ide["start"],
    "backwardsStart": em("andar", ide["i"])["start"],
    "curseStart": words[c0]["start"], "curseEnd": words[c0 + 13]["end"],
    "curseButtons": [em(p, c0)["start"] for p in ("comenta", "segue", "compartilha", "curte")],
    "stairsStart": em("Funcionou")["start"],
    "slipStart": em("até")["start"],
    "stairsCrash": round(em("escada")["start"] + 0.12, 3),
    "worldStart": em("No", c0 + 14)["start"],
    "worldSpinStart": em("girar")["start"],
    "vote0": em("E", v1["i"] - 2)["start"],
    "vote1Start": v1["start"], "vote2Start": v2["start"],
    "finalBanner": em("Comenta", v2["i"])["start"],
}
assert all(b > a for a, b in zip(cue["curseButtons"], cue["curseButtons"][1:]))
out = {"voice": "audio/voice-lax.mp3", "voiceName": "Lax (ElevenLabs)", "engine": "faster-whisper medium pt word_timestamps",
       "totalDuration": round(dur, 3), "fps": 30, "wordCount": len(words), "curse": {"first": c0, "count": 14,
       "contiguous": True, "maxGap": round(gap_m, 3)}, "cuePoints": cue, "words": words}
(EP / "audio" / "alinhamento-base.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(json.dumps(cue, indent=1)); print("OK", len(words), "palavras; maldicao", c0, "gap", round(gap_m, 3), "dur", dur)
