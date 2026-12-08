#!/usr/bin/env python3
"""
Gera a narracao oficial do Mundo do Zeca Ep 1 ("E se voce morasse no predio do Zeca?", 30 fps)
usando a voz Nikolas - Animation - Narrative (voice_id qFUlzR6oDn8rdvk5O5jr) via ElevenLabs
REST /v1/text-to-speech/{voice_id}/with-timestamps (eleven_flash_v2_5, language_code="pt",
stability=0.30, similarity_boost=0.80, style=0.35, speed=1.07, use_speaker_boost=True).

Inclui recalibracao dinamica exata de quadros/amostras (n_samples = total_frames * 1600),
cama musical de bairro comica/energetica (> -38 dB do quadro 0 ao ultimo) e SFX deterministicos.

Uso:
  python3 gerar_audio.py
  python3 gerar_audio.py --provider elevenlabs --voice-id qFUlzR6oDn8rdvk5O5jr --model eleven_flash_v2_5
"""
import argparse
import asyncio
import base64
import json
import math
import os
import pathlib
import subprocess
import urllib.error
import urllib.request
import wave

import numpy as np

BASE = pathlib.Path(__file__).resolve().parent
ROTEIRO_PATH = BASE / "roteiro.json"
AUDIO_DIR = BASE / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30

# Voz oficial do Mundo do Zeca: Nikolas - Animation - Narrative (pt-BR energetico)
DEFAULT_PROVIDER = "elevenlabs"
DEFAULT_EL_VOICE_NAME = "Nikolas - Animation - Narrative"
DEFAULT_EL_VOICE_ID = "qFUlzR6oDn8rdvk5O5jr"
DEFAULT_EL_MODEL = "eleven_flash_v2_5"
DEFAULT_EL_LANG = "pt"
DEFAULT_STABILITY = 0.30
DEFAULT_SIMILARITY = 0.80
DEFAULT_STYLE = 0.35
DEFAULT_SPEED = 1.07

# (texto_para_tts, lista_tokens_legenda)
FRASES = [
    (
        "E se você morasse no prédio do Zeca?",
        ["E", "se", "você", "morasse", "no", "prédio", "do", "Zeca?"],
    ),
    (
        "Aqui, todo dia tem uma coisa maluca acontecendo!",
        ["Aqui,", "todo", "dia", "tem", "uma", "coisa", "maluca", "acontecendo!"],
    ),
    (
        "No terceiro andar, a Dona Marta até hoje procura a frigideira que o superímã puxou.",
        ["No", "terceiro", "andar,", "a", "Dona", "Marta", "até", "hoje", "procura", "a", "frigideira", "que", "o", "superímã", "puxou."],
    ),
    (
        "Na portaria, o Seu Antônio já viu de tudo e nem larga o café no meio do caos.",
        ["Na", "portaria,", "o", "Seu", "Antônio", "já", "viu", "de", "tudo", "e", "nem", "larga", "o", "café", "no", "meio", "do", "caos."],
    ),
    (
        "E lá no topo do mirante, o turista distraído deixa mais uma moeda escapar pra rua!",
        ["E", "lá", "no", "topo", "do", "mirante,", "o", "turista", "distraído", "deixa", "mais", "uma", "moeda", "escapar", "pra", "rua!"],
    ),
    (
        "Só que hoje o Zeca inventou de ir pro meio da rua tentar farmar aura.",
        ["Só", "que", "hoje", "o", "Zeca", "inventou", "de", "ir", "pro", "meio", "da", "rua", "tentar", "farmar", "aura."],
    ),
    (
        "Botou óculos escuro, fez pose de cinema e jurava que ia parar o bairro.",
        ["Botou", "óculos", "escuro,", "fez", "pose", "de", "cinema", "e", "jurava", "que", "ia", "parar", "o", "bairro."],
    ),
    (
        "Pisou numa casca de banana, voou pro alto e perdeu até os óculos no asfalto!",
        ["Pisou", "numa", "casca", "de", "banana,", "voou", "pro", "alto", "e", "perdeu", "até", "os", "óculos", "no", "asfalto!"],
    ),
    (
        "Enquanto o Seu Antônio só dá um gole no café, o Zeca levanta rindo e olha pra você.",
        ["Enquanto", "o", "Seu", "Antônio", "só", "dá", "um", "gole", "no", "café,", "o", "Zeca", "levanta", "rindo", "e", "olha", "pra", "você."],
    ),
    (
        "E aí, o que o Zeca faz no próximo episódio?",
        ["E", "aí,", "o", "que", "o", "Zeca", "faz", "no", "próximo", "episódio?"],
    ),
    (
        "Comenta aí que o próximo vídeo atende o seu pedido!",
        ["Comenta", "aí", "que", "o", "próximo", "vídeo", "atende", "o", "seu", "pedido!"],
    ),
    (
        "Afinal, aqui nunca tem um dia normal... agora me diz:",
        ["Afinal,", "aqui", "nunca", "tem", "um", "dia", "normal...", "agora", "me", "diz:"],
    ),
]


def load_env_key(var_name: str = "ELEVENLABS_API_KEY") -> str | None:
    val = (os.environ.get(var_name) or "").strip()
    if val:
        return val
    candidates = [
        BASE / ".env",
        BASE.parent.parent / ".env",
        pathlib.Path.cwd() / ".env",
    ]
    for env_path in candidates:
        if not env_path.is_file():
            continue
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == var_name:
                cleaned = v.strip().strip('"').strip("'")
                if cleaned:
                    return cleaned
    return None


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


def alignment_to_word_bounds(alignment: dict | None) -> list[dict]:
    if not alignment:
        return []
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    n = min(len(chars), len(starts), len(ends))

    punct = ".,!?:;\"'()[]{}"
    bounds = []
    cur_chars = []

    def flush():
        nonlocal cur_chars
        if not cur_chars:
            return
        start_idx = 0
        end_idx = len(cur_chars) - 1
        while start_idx <= end_idx and cur_chars[start_idx][0] in punct:
            start_idx += 1
        while end_idx >= start_idx and cur_chars[end_idx][0] in punct:
            end_idx -= 1
        if start_idx <= end_idx:
            word_slice = cur_chars[start_idx: end_idx + 1]
            clean_word = "".join(c for c, _, _ in word_slice)
            t0 = float(word_slice[0][1])
            t1 = max(t0 + 0.04, float(word_slice[-1][2]))
            bounds.append({"word": clean_word, "t0": t0, "t1": t1})
        cur_chars = []

    for i in range(n):
        ch = chars[i]
        s = float(starts[i])
        e = float(ends[i])
        if ch.isspace():
            flush()
        else:
            cur_chars.append((ch, s, e))
    flush()
    return bounds


def synth_sentence_elevenlabs(
    texto: str,
    api_key: str,
    voice_id: str,
    model_id: str,
    out_mp3: pathlib.Path,
    stability: float = DEFAULT_STABILITY,
    similarity: float = DEFAULT_SIMILARITY,
    style: float | None = DEFAULT_STYLE,
    speed: float = DEFAULT_SPEED,
    language_code: str = DEFAULT_EL_LANG,
    previous_text: str | None = None,
    next_text: str | None = None,
) -> tuple[list[dict], dict]:
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps?output_format=mp3_44100_128"

    def do_request(include_style: bool):
        voice_settings = {
            "stability": stability,
            "similarity_boost": similarity,
            "use_speaker_boost": True,
        }
        if not model_id.startswith("eleven_v4"):
            voice_settings["speed"] = speed
            if include_style and style is not None:
                voice_settings["style"] = style

        payload = {
            "text": texto,
            "model_id": model_id,
            "voice_settings": voice_settings,
        }
        if language_code and model_id != "eleven_multilingual_v2":
            payload["language_code"] = language_code
        if previous_text:
            payload["previous_text"] = previous_text
        if next_text:
            payload["next_text"] = next_text

        body = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            url,
            data=body,
            method="POST",
            headers={
                "xi-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
        )
        with urllib.request.urlopen(req, timeout=60) as resp:
            char_count = resp.headers.get("x-character-count", "?")
            req_id = resp.headers.get("request-id", "")
            data = json.loads(resp.read().decode("utf-8"))
        return data, char_count, req_id

    style_used = style is not None and not model_id.startswith("eleven_v4")
    try:
        data, char_count, req_id = do_request(include_style=style_used)
    except urllib.error.HTTPError as e:
        err_txt = e.read().decode("utf-8", errors="replace")
        if style_used and e.code in (400, 422):
            print(f"  [INFO] Modelo {model_id} nao aceitou style={style} (HTTP {e.code}); reenviando sem style.")
            style_used = False
            data, char_count, req_id = do_request(include_style=False)
        else:
            raise RuntimeError(f"ElevenLabs HTTP {e.code}: {err_txt[:300]}") from e

    audio_b64 = data.get("audio_base64")
    if not audio_b64:
        raise RuntimeError("Resposta ElevenLabs sem audio_base64.")
    out_mp3.write_bytes(base64.b64decode(audio_b64))

    alignment = data.get("alignment") or data.get("normalized_alignment")
    bounds = alignment_to_word_bounds(alignment)
    return bounds, {"characters_billed": char_count, "request_id": req_id, "style_used": style_used}


async def synth_sentence_edge(texto: str, voz: str, rate: str, out_mp3: pathlib.Path) -> list[dict]:
    import edge_tts

    comm = edge_tts.Communicate(texto, voice=voz, rate=rate, boundary="WordBoundary")
    bounds = []
    with open(out_mp3, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                t0 = chunk["offset"] / 10_000_000.0
                dur = chunk["duration"] / 10_000_000.0
                bounds.append({"word": chunk["text"], "t0": t0, "t1": t0 + dur})
    return bounds


def load_wav_mono(path: pathlib.Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        assert wf.getframerate() == SR
        assert wf.getnchannels() == 1
        raw = wf.readframes(wf.getnframes())
    return np.frombuffer(raw, dtype=np.int16).astype(np.float64) / 32768.0


def save_wav_mono(path: pathlib.Path, data: np.ndarray) -> None:
    clipped = np.clip(data, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def trim_bounds(sig: np.ndarray, thresh: float = 0.010) -> tuple[float, float]:
    win = int(SR * 0.01)
    rms = np.sqrt(np.convolve(sig * sig, np.ones(win) / win, mode="same"))
    idx = np.where(rms > thresh)[0]
    if len(idx) == 0:
        return 0.0, len(sig) / SR
    return max(0.0, idx[0] / SR - 0.025), min(len(sig) / SR, idx[-1] / SR + 0.055)


def build_caption_blocks(words: list[dict], dur: float) -> list[dict]:
    """Blocos de 1 a 3 palavras, texto normal com pontuacao (sem caixa alta), inicio no f0."""
    sizes = [
        # F0 (8): E se / voce morasse / no predio / do Zeca?
        2, 2, 2, 2,
        # F1 (8): Aqui, / todo dia / tem uma / coisa maluca / acontecendo!
        1, 2, 2, 2, 1,
        # F2 (15): No terceiro / andar, / a Dona Marta / ate hoje / procura a / frigideira / que o superima / puxou.
        2, 1, 3, 2, 2, 1, 3, 1,
        # F3 (18): Na portaria, / o Seu Antonio / ja viu / de tudo / e nem larga / o cafe / no meio / do caos.
        2, 3, 2, 2, 3, 2, 2, 2,
        # F4 (16): E la / no topo / do mirante, / o turista / distraido / deixa mais / uma moeda / escapar / pra rua!
        2, 2, 2, 2, 1, 2, 2, 1, 2,
        # F5 (15): So que / hoje / o Zeca / inventou / de ir / pro meio / da rua / tentar / farmar aura.
        2, 1, 2, 1, 2, 2, 2, 1, 2,
        # F6 (14): Botou oculos / escuro, / fez pose / de cinema / e jurava / que ia / parar o / bairro.
        2, 1, 2, 2, 2, 2, 2, 1,
        # F7 (15): Pisou numa / casca de / banana, / voou pro / alto / e perdeu / ate os / oculos / no asfalto!
        2, 2, 1, 2, 1, 2, 2, 1, 2,
        # F8 (18): Enquanto o / Seu Antonio / so da / um gole / no cafe, / o Zeca / levanta rindo / e olha / pra voce.
        2, 2, 2, 2, 2, 2, 2, 2, 2,
        # F9 (10): E ai, / o que / o Zeca / faz no / proximo episodio?
        2, 2, 2, 2, 2,
        # F10 (10): Comenta ai / que o / proximo video / atende o / seu pedido!
        2, 2, 2, 2, 2,
        # F11 (10): Afinal, aqui / nunca tem / um dia / normal... / agora me diz:
        2, 2, 2, 1, 3,
    ]
    assert sum(sizes) == len(words), f"Soma de blocos {sum(sizes)} != palavras {len(words)}"

    blocks = []
    idx = 0
    for count in sizes:
        chunk = words[idx: idx + count]
        idx += count
        txt = " ".join(w["text"] for w in chunk)
        blocks.append({
            "text": txt,
            "t0": round(chunk[0]["t0"], 4),
            "t1": round(chunk[-1]["t1"], 4),
        })

    blocks[0]["t0"] = 0.0
    for i in range(len(blocks) - 1):
        blocks[i]["t1"] = blocks[i + 1]["t0"]
    blocks[-1]["t1"] = round(dur, 4)

    for b in blocks:
        b["f0"] = int(round(b["t0"] * FPS))
        b["f1"] = int(round(b["t1"] * FPS))
    return blocks


def synth_music_and_ambience(dur: float, n_samples: int, t_aura: float, t_slip: float, t_cta: float) -> np.ndarray:
    """
    Trilha de bairro comica e energetica 100% deterministica (marimba/pizzicato + baixo groove + pad + brisa urbana)
    com mudanca de clima na tentativa de farmar aura e retorno alegre no CTA/loop, piso continuo > -38 dB.
    """
    t = np.arange(n_samples, dtype=np.float64) / SR
    out = np.zeros(n_samples, dtype=np.float64)

    prog_bairro = [
        [261.63, 329.63, 392.00, 130.81],  # C
        [220.00, 261.63, 329.63, 110.00],  # Am
        [174.61, 220.00, 261.63, 87.31],   # F
        [196.00, 246.94, 293.66, 98.00],   # G
    ]
    prog_aura = [
        [293.66, 349.23, 440.00, 146.83],  # Dm
        [233.08, 293.66, 349.23, 116.54],  # Bb
        [261.63, 329.63, 392.00, 130.81],  # C
        [220.00, 277.18, 329.63, 110.00],  # A
    ]

    n_bars = max(16, int(round(dur / 1.75 / 4.0)) * 4)
    bar_dur = dur / n_bars

    for bi in range(n_bars):
        t0 = bi * bar_dur
        t1 = min(dur, (bi + 1) * bar_dur)
        mask = (t >= t0) & (t < t1)
        lt = t[mask] - t0
        in_aura = (t_aura - 0.15) <= t0 < (t_slip + 0.4)
        freqs = (prog_aura if in_aura else prog_bairro)[bi % 4]
        env = np.minimum(1.0, lt / 0.04) * np.minimum(1.0, (t1 - t0 - lt) / 0.07)
        pad = np.zeros_like(lt)
        for f in freqs[:3]:
            pad += 0.25 * np.sin(2 * math.pi * f * lt) + 0.05 * np.sin(2 * math.pi * f * 2 * lt)
        beat_t = lt % (bar_dur / 4.0)
        bass_gain = 0.36 if in_aura else 0.26
        bass = 0.56 * np.sin(2 * math.pi * freqs[3] * lt) * np.exp(-beat_t * 6.0)
        out[mask] += (pad * 0.22 + bass * bass_gain) * env

    motif_bairro = [
        523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 440.00,
        523.25, 659.25, 880.00, 783.99, 659.25, 587.33, 523.25, 392.00,
    ]
    motif_aura = [
        587.33, 587.33, 698.46, 659.25, 587.33, 523.25, 440.00, 523.25,
        587.33, 698.46, 880.00, 783.99, 698.46, 659.25, 587.33, 523.25,
    ]
    step = bar_dur / 8.0
    n_notes = int(dur / step)
    for i in range(n_notes):
        nt0 = i * step
        s0 = int(nt0 * SR)
        nlen = min(int(0.26 * SR), n_samples - s0)
        if nlen <= 0:
            break
        lt = np.arange(nlen, dtype=np.float64) / SR
        in_aura = (t_aura - 0.1) <= nt0 < (t_slip + 0.2)
        seq = motif_aura if in_aura else motif_bairro
        freq = seq[i % len(seq)]
        energy = 1.24 if in_aura else (1.12 if nt0 >= t_cta else 1.0)
        env = np.exp(-lt * 11.0) * (1.0 - np.exp(-lt * 240.0))
        note = (np.sin(2 * math.pi * freq * lt) + 0.22 * np.sin(2 * math.pi * freq * 3 * lt)) * env
        out[s0: s0 + nlen] += note * 0.13 * energy

    # Ambiencia urbana leve (garante piso minimo continuo > -38 dB)
    rng = np.random.default_rng(20261215)
    noise = rng.standard_normal(n_samples)
    k1 = np.ones(48) / 48.0
    breeze = np.convolve(np.convolve(noise, k1, mode="same"), k1, mode="same")
    out += breeze * 0.14
    return out


def add_sfx_whoosh(buf: np.ndarray, t_start: float, dur: float, gain: float, pitch_up: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    rng = np.random.default_rng(int(t_start * 1000) + 41)
    raw = rng.standard_normal(nlen)
    k = np.ones(16) / 16.0
    filt = np.convolve(raw, k, mode="same")
    f_sweep = (220.0 + 760.0 * (lt / dur)) if pitch_up else (940.0 - 650.0 * (lt / dur))
    tone = np.sin(2 * math.pi * np.cumsum(f_sweep) / SR) * 0.34
    env = np.sin(math.pi * lt / dur) ** 1.25
    buf[s0: s0 + nlen] += (filt * 1.30 + tone) * env * gain


def add_sfx_pan_clang(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.42 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    sig = (
        np.sin(2 * math.pi * 540.0 * lt) * 0.45
        + np.sin(2 * math.pi * 872.0 * lt) * 0.36
        + np.sin(2 * math.pi * 1410.0 * lt) * 0.25
        + np.sin(2 * math.pi * 2180.0 * lt) * 0.14
    ) * np.exp(-lt * 8.5)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_magnet_hum(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    env = np.sin(math.pi * lt / dur) ** 0.8
    sig = (np.sin(2 * math.pi * 110.0 * lt) * 0.65 + np.sin(2 * math.pi * 220.0 * lt) * 0.35) * env
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_coin_ping(buf: np.ndarray, t_start: float, gain: float, base_freq: float = 2250.0) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.32 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    sig = (
        np.sin(2 * math.pi * base_freq * lt) * 0.50
        + np.sin(2 * math.pi * (base_freq * 1.49) * lt) * 0.35
        + np.sin(2 * math.pi * (base_freq * 2.31) * lt) * 0.22
    ) * np.exp(-lt * 12.5)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_aura_hit(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.45 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_drop = 150.0 * np.exp(-lt * 8.0) + 46.0
    sub = np.sin(2 * math.pi * np.cumsum(f_drop) / SR) * np.exp(-lt * 6.5)
    shimmer = (np.sin(2 * math.pi * 1318.5 * lt) + 0.6 * np.sin(2 * math.pi * 1760.0 * lt)) * np.exp(-lt * 11.0) * 0.26
    buf[s0: s0 + nlen] += (sub * 0.85 + shimmer) * gain


def add_sfx_banana_slip(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.55 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    # Classico deslize comico subindo rapido + queda!
    f_sw = np.where(lt < 0.28, 380.0 + 1650.0 * (lt / 0.28) ** 1.2, 1850.0 - 1500.0 * ((lt - 0.28) / 0.27))
    sig = np.sin(2 * math.pi * np.cumsum(f_sw) / SR) * np.sin(math.pi * lt / 0.55) ** 0.85
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_impact_thud(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.28 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_drop = 140.0 * np.exp(-lt * 11.0) + 40.0
    thud = np.sin(2 * math.pi * np.cumsum(f_drop) / SR) * np.exp(-lt * 11.5)
    rng = np.random.default_rng(int(t_start * 1000) + 89)
    crackle = rng.standard_normal(nlen) * np.exp(-lt * 24.0) * 0.28
    buf[s0: s0 + nlen] += (thud * 0.85 + crackle) * gain


def main() -> None:
    ap = argparse.ArgumentParser(description="Gera narracao Nikolas (ElevenLabs) + mix_final.wav do Mundo do Zeca Ep 1.")
    ap.add_argument("--provider", choices=["auto", "elevenlabs", "edge"], default=os.environ.get("TTS_PROVIDER", DEFAULT_PROVIDER))
    ap.add_argument("--voice-id", default=os.environ.get("ELEVENLABS_VOICE_ID", DEFAULT_EL_VOICE_ID))
    ap.add_argument("--model", default=os.environ.get("ELEVENLABS_MODEL_ID", DEFAULT_EL_MODEL))
    ap.add_argument("--language-code", default=os.environ.get("ELEVENLABS_LANGUAGE_CODE", DEFAULT_EL_LANG))
    ap.add_argument("--stability", type=float, default=DEFAULT_STABILITY)
    ap.add_argument("--similarity", type=float, default=DEFAULT_SIMILARITY)
    ap.add_argument("--style", type=float, default=DEFAULT_STYLE)
    ap.add_argument("--speed", type=float, default=DEFAULT_SPEED)
    ap.add_argument("--rate", default="", help="Taxa de fala do Edge TTS em modo fallback")
    args = ap.parse_args()

    api_key = load_env_key("ELEVENLABS_API_KEY")
    roteiro = json.loads(ROTEIRO_PATH.read_text(encoding="utf-8"))

    provider = args.provider
    if provider == "auto":
        provider = "elevenlabs" if api_key else "edge"
    if provider == "elevenlabs" and not api_key:
        print("AVISO: ELEVENLABS_API_KEY nao encontrada; aplicando fallback para Edge TTS.")
        provider = "edge"

    el_voice_id = args.voice_id or roteiro.get("elevenlabs_voice_id") or DEFAULT_EL_VOICE_ID
    el_model_id = args.model or roteiro.get("elevenlabs_model_id") or DEFAULT_EL_MODEL
    el_lang = args.language_code or roteiro.get("language_code") or DEFAULT_EL_LANG
    edge_voz = roteiro.get("voz_fallback_edge", "pt-BR-AntonioNeural")
    edge_rate = args.rate or roteiro.get("rate_tts", "+8%")

    # Bloqueio explicito contra uso acidental do Liam neste episodio
    assert el_voice_id != "TX3LPaxmHKxFdv7VOQHJ", "ERRO: voz Liam proibida neste episodio; use Nikolas (qFUlzR6oDn8rdvk5O5jr)."

    print(
        f"Provedor TTS ativo: {provider}"
        + (
            f" (Nikolas voice_id={el_voice_id}, model={el_model_id}, lang={el_lang}, "
            f"stability={args.stability}, similarity={args.similarity}, style={args.style}, speed={args.speed})"
            if provider == "elevenlabs"
            else f" (voz={edge_voz}, rate={edge_rate})"
        )
    )

    chunks_audio = []
    all_words = []
    sent_words: list[list[dict]] = []
    cursor = 0.04
    inter_pause = 0.14 if provider == "elevenlabs" else 0.18
    style_accepted = False

    for si, (frase_tts, token_specs) in enumerate(FRASES):
        mp3_p = AUDIO_DIR / f"seg_{si}.mp3"
        wav_p = AUDIO_DIR / f"seg_{si}.wav"

        if provider == "elevenlabs":
            prev_txt = FRASES[si - 1][0] if si > 0 else None
            next_txt = FRASES[si + 1][0] if si + 1 < len(FRASES) else None
            bounds, meta = synth_sentence_elevenlabs(
                texto=frase_tts,
                api_key=api_key,
                voice_id=el_voice_id,
                model_id=el_model_id,
                out_mp3=mp3_p,
                stability=args.stability,
                similarity=args.similarity,
                style=args.style,
                speed=args.speed,
                language_code=el_lang,
                previous_text=prev_txt,
                next_text=next_txt,
            )
            style_accepted = style_accepted or bool(meta.get("style_used"))
        else:
            bounds = asyncio.run(synth_sentence_edge(frase_tts, edge_voz, edge_rate, mp3_p))

        run_ffmpeg(["-i", str(mp3_p), "-ac", "1", "-ar", str(SR), str(wav_p)])
        sig = load_wav_mono(wav_p)
        t_start, t_end = trim_bounds(sig)
        trimmed = sig[int(t_start * SR): int(t_end * SR)]
        seg_dur = len(trimmed) / SR

        assert len(bounds) == len(token_specs), (
            f"Frase {si}: bounds={len(bounds)} ({[b['word'] for b in bounds]}) != expected={len(token_specs)}"
        )

        cur_sent = []
        for b, tok_text in zip(bounds, token_specs):
            wt0 = max(0.0, b["t0"] - t_start) + cursor
            wt1 = min(cursor + seg_dur, max(wt0 + 0.05, (b["t1"] - t_start) + cursor))
            entry = {"text": tok_text, "t0": round(wt0, 4), "t1": round(wt1, 4)}
            all_words.append(entry)
            cur_sent.append(entry)
        sent_words.append(cur_sent)

        chunks_audio.append((cursor, trimmed))
        cursor += seg_dur + (inter_pause if si < len(FRASES) - 1 else 0.0)

    total_speech_end = max(cursor, all_words[-1]["t1"])
    total_frames = int(math.ceil((total_speech_end + 0.14) * FPS))
    dur = round(total_frames / FPS, 4)
    # Exatamente total_frames * 1600 amostras (48000 / 30 = 1600) para sincronia exata com o MP4
    n_samples = total_frames * (SR // FPS)
    print(f"Duracao natural das {len(FRASES)} frases ({provider}): {total_speech_end:.3f}s -> duracao calibrada: {dur:.3f}s ({total_frames} quadros @ {FPS}fps)")

    voice_raw_full = np.zeros(max(n_samples, int((total_speech_end + 0.4) * SR)), dtype=np.float64)
    for c_start, seg_arr in chunks_audio:
        s0 = int(c_start * SR)
        voice_raw_full[s0: s0 + len(seg_arr)] += seg_arr
    voice_concat_wav = AUDIO_DIR / "voz_concat.wav"
    save_wav_mono(voice_concat_wav, voice_raw_full[: int(total_speech_end * SR) + int(0.08 * SR)])

    voice_final_wav = AUDIO_DIR / "voz_final.wav"
    if provider == "elevenlabs":
        voice_eq = "highpass=f=85,equalizer=f=180:t=q:w=1.2:g=1.2,equalizer=f=2800:t=q:w=1.4:g=2.0,treble=g=1.5:f=6500"
    else:
        voice_eq = "highpass=f=85,equalizer=f=210:t=q:w=1.2:g=1.8,equalizer=f=3800:t=q:w=1.6:g=-2.6,treble=g=-2.2:f=6200"

    run_ffmpeg([
        "-i", str(voice_concat_wav),
        "-af", voice_eq,
        "-ac", "1", "-ar", str(SR),
        str(voice_final_wav),
    ])

    v_arr = load_wav_mono(voice_final_wav)
    voice_track = np.zeros(n_samples, dtype=np.float64)
    cn = min(len(v_arr), n_samples)
    voice_track[:cn] = v_arr[:cn]

    active = voice_track[: min(int((all_words[-1]["t1"] + 0.06) * SR), n_samples)]
    v_rms = math.sqrt(float(np.mean(active ** 2)) + 1e-12)
    voice_target_db = -15.6 if provider == "elevenlabs" else -16.2
    voice_track *= (10 ** (voice_target_db / 20.0)) / v_rms

    captions = build_caption_blocks(all_words, dur)

    def fw_sent(si: int, wi: int) -> dict:
        return sent_words[si][wi]

    def fw_in_sent(si: int, word: str) -> dict:
        for w in sent_words[si]:
            if w["text"].strip(".,!?:").lower() == word.lower():
                return w
        raise KeyError(f"Palavra {word!r} nao encontrada na frase {si}")

    # Marcos de quadros sincronizados diretamente nas palavras da narracao real do Nikolas
    f_aqui = int(round(fw_sent(1, 0)["t0"] * FPS))               # "Aqui,"
    f_terceiro = int(round(fw_sent(2, 0)["t0"] * FPS))           # "No terceiro andar..."
    f_frigideira = int(round(fw_in_sent(2, "frigideira")["t0"] * FPS))  # "frigideira"
    f_portaria = int(round(fw_sent(3, 0)["t0"] * FPS))           # "Na portaria,"
    f_cafe = int(round(fw_in_sent(3, "nem")["t0"] * FPS))        # "nem larga o cafe..."
    f_topo = int(round(fw_sent(4, 0)["t0"] * FPS))               # "E la no topo..."
    f_moeda = int(round(fw_in_sent(4, "moeda")["t0"] * FPS))     # "moeda escapar pra rua!"
    f_hoje = int(round(fw_sent(5, 0)["t0"] * FPS))               # "So que hoje o Zeca..."
    f_oculos = int(round(fw_sent(6, 0)["t0"] * FPS))             # "Botou oculos escuro..."
    f_lenda = int(round(fw_in_sent(6, "jurava")["t0"] * FPS))    # "jurava que ia parar o bairro." (zoom 6q + speedlines!)
    f_casca = int(round(fw_sent(7, 0)["t0"] * FPS))              # "Pisou numa casca de banana,"
    f_voou = int(round(fw_in_sent(7, "voou")["t0"] * FPS))       # "voou pro alto"
    f_perdeu = int(round(fw_in_sent(7, "perdeu")["t0"] * FPS))   # "perdeu ate os oculos no asfalto!"
    f_antonio2 = int(round(fw_sent(8, 0)["t0"] * FPS))           # "Enquanto o Seu Antonio..."
    f_levanta = int(round(fw_in_sent(8, "Zeca")["t0"] * FPS))    # "o Zeca levanta rindo e olha pra voce."
    f_eai = int(round(fw_sent(9, 0)["t0"] * FPS))                # "E ai, o que o Zeca faz..."
    f_comenta = int(round(fw_sent(10, 0)["t0"] * FPS))           # "Comenta ai que o proximo video..."
    f_loop = int(round(fw_sent(11, 0)["t0"] * FPS))              # "Afinal, aqui nunca tem um dia normal..."

    shots = [
        {"id": "S01_gancho_pov_porta",         "f0": 0,                 "f1": f_aqui,          "transicao": "abertura"},
        {"id": "S02_aberto_fachada_rua",       "f0": f_aqui,            "f1": f_terceiro - 8,  "transicao": "corte_seco_freio"},
        {"id": "S03_chicote_subindo_marta_8q", "f0": f_terceiro - 8,    "f1": f_terceiro,      "transicao": "chicote_vertical_8q"},
        {"id": "S04_sacada_dona_marta",        "f0": f_terceiro,        "f1": f_frigideira,    "transicao": "apos_chicote"},
        {"id": "S05_heroi_frigideira_ima_dof", "f0": f_frigideira,      "f1": f_portaria - 8,  "transicao": "corte_seco_freio"},
        {"id": "S06_chicote_descendo_port_8q", "f0": f_portaria - 8,    "f1": f_portaria,      "transicao": "chicote_vertical_8q"},
        {"id": "S07_portaria_seu_antonio",     "f0": f_portaria,        "f1": f_cafe,          "transicao": "apos_chicote"},
        {"id": "S08_contra_angulo_cafe",       "f0": f_cafe,            "f1": f_topo - 8,      "transicao": "corte_seco"},
        {"id": "S09_chicote_subindo_topo_8q",  "f0": f_topo - 8,        "f1": f_topo,          "transicao": "chicote_vertical_8q"},
        {"id": "S10_mirante_turista",          "f0": f_topo,            "f1": f_moeda,         "transicao": "apos_chicote"},
        {"id": "S11_detalhe_moeda_dof",        "f0": f_moeda,           "f1": f_hoje - 8,      "transicao": "corte_seco_freio"},
        {"id": "S12_chicote_descendo_rua_8q",  "f0": f_hoje - 8,        "f1": f_hoje,          "transicao": "chicote_vertical_8q"},
        {"id": "S13_aberto_rua_zeca_aura",     "f0": f_hoje,            "f1": f_oculos,        "transicao": "apos_chicote"},
        {"id": "S14_heroi_baixo_oculos",       "f0": f_oculos,          "f1": f_lenda,         "transicao": "corte_seco_freio"},
        {"id": "S15_close_zeca_speedlines",    "f0": f_lenda,           "f1": f_casca,         "transicao": "zoom_seco_6q"},
        {"id": "S16_detalhe_casca_banana",     "f0": f_casca,           "f1": f_voou,          "transicao": "corte_seco"},
        {"id": "S17_aberto_escorregao_caos",   "f0": f_voou,            "f1": f_perdeu,        "transicao": "corte_seco"},
        {"id": "S18_detalhe_oculos_voando",    "f0": f_perdeu,          "f1": f_antonio2 - 5,  "transicao": "corte_seco_freio"},
        {"id": "S19_fusao_reacao_5q",          "f0": f_antonio2 - 5,    "f1": f_antonio2,      "transicao": "fusao_5q"},
        {"id": "S20_reacao_antonio_cafe",      "f0": f_antonio2,        "f1": f_levanta,       "transicao": "apos_fusao"},
        {"id": "S21_zeca_levanta_rindo",       "f0": f_levanta,         "f1": f_eai,           "transicao": "corte_seco_freio"},
        {"id": "S22_cta_zeca_camera",          "f0": f_eai,             "f1": f_comenta,       "transicao": "corte_seco"},
        {"id": "S23_cta_aberto_predio_elenco", "f0": f_comenta,         "f1": f_loop - 5,      "transicao": "corte_seco"},
        {"id": "S24_fusao_loop_5q",            "f0": f_loop - 5,        "f1": f_loop,          "transicao": "fusao_5q"},
        {"id": "S25_loop_invisivel_porta",     "f0": f_loop,            "f1": total_frames,    "transicao": "apos_fusao"},
    ]
    for s in shots:
        assert s["f1"] > s["f0"], f"Plano invalido: {s}"

    bed = synth_music_and_ambience(dur, n_samples, f_hoje / FPS, f_casca / FPS, f_eai / FPS)
    b_rms = math.sqrt(float(np.mean(bed ** 2)) + 1e-12)
    bed *= (10 ** (-26.0 / 20.0)) / b_rms

    sfx = np.zeros(n_samples, dtype=np.float64)
    add_sfx_whoosh(sfx, (f_terceiro - 8) / FPS, 0.27, 0.25, True)
    add_sfx_magnet_hum(sfx, f_frigideira / FPS, 0.85, 0.16)
    add_sfx_pan_clang(sfx, f_frigideira / FPS + 0.16, 0.26)
    add_sfx_whoosh(sfx, (f_portaria - 8) / FPS, 0.27, 0.25, False)
    add_sfx_whoosh(sfx, (f_topo - 8) / FPS, 0.27, 0.25, True)
    add_sfx_coin_ping(sfx, f_moeda / FPS + 0.05, 0.24, 2280.0)
    add_sfx_whoosh(sfx, (f_hoje - 8) / FPS, 0.27, 0.25, False)
    add_sfx_aura_hit(sfx, f_oculos / FPS + 0.05, 0.24)
    add_sfx_whoosh(sfx, f_lenda / FPS, 0.24, 0.28, True)
    add_sfx_banana_slip(sfx, f_casca / FPS + 0.06, 0.26)
    add_sfx_impact_thud(sfx, f_voou / FPS + 0.35, 0.26)
    add_sfx_coin_ping(sfx, f_voou / FPS + 0.18, 0.18, 2400.0)
    add_sfx_pan_clang(sfx, f_perdeu / FPS + 0.22, 0.16)
    add_sfx_whoosh(sfx, f_levanta / FPS, 0.24, 0.20, True)

    mix = voice_track + bed + sfx
    cur_rms = math.sqrt(float(np.mean(mix ** 2)) + 1e-12)
    mix *= (10 ** (-17.0 / 20.0)) / cur_rms

    peak_limit = 10 ** (-2.5 / 20.0)
    if float(np.max(np.abs(mix))) > peak_limit:
        mix = np.tanh(mix / peak_limit) * peak_limit

    win = int(SR * 0.25)
    min_win_db = 0.0
    for i in range(0, n_samples - win, win // 2):
        r = math.sqrt(float(np.mean(mix[i: i + win] ** 2)) + 1e-12)
        min_win_db = min(min_win_db, 20.0 * math.log10(r))
    final_rms_db = 20.0 * math.log10(math.sqrt(float(np.mean(mix ** 2)) + 1e-12))
    final_peak_db = 20.0 * math.log10(float(np.max(np.abs(mix))) + 1e-12)

    mix_wav = AUDIO_DIR / "mix_final.wav"
    save_wav_mono(mix_wav, mix)

    for p in AUDIO_DIR.glob("seg_*"):
        p.unlink(missing_ok=True)
    for tmp_name in ["voz_concat.wav", "voz_final.wav"]:
        (AUDIO_DIR / tmp_name).unlink(missing_ok=True)

    roteiro["duracao_exata_s"] = dur
    roteiro["total_quadros"] = total_frames
    roteiro["provider_tts"] = provider
    roteiro["elevenlabs_voice_name"] = DEFAULT_EL_VOICE_NAME
    roteiro["elevenlabs_voice_id"] = el_voice_id
    roteiro["elevenlabs_model_id"] = el_model_id
    roteiro["language_code"] = el_lang
    roteiro["voice_settings"] = {
        "stability": args.stability,
        "similarity_boost": args.similarity,
        "use_speaker_boost": True,
        "speed": args.speed,
        **({"style": args.style} if style_accepted else {}),
    }
    roteiro["contagem_palavras"] = len(all_words)
    ROTEIRO_PATH.write_text(json.dumps(roteiro, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    ts_data = {
        "duracao": dur,
        "fps": FPS,
        "total_quadros": total_frames,
        "texto": roteiro["texto"],
        "palavras": all_words,
        "legendas": captions,
        "planos": shots,
        "marcos_quadros": {
            "f_aqui": f_aqui,
            "f_terceiro": f_terceiro,
            "f_frigideira": f_frigideira,
            "f_portaria": f_portaria,
            "f_cafe": f_cafe,
            "f_topo": f_topo,
            "f_moeda": f_moeda,
            "f_hoje": f_hoje,
            "f_oculos": f_oculos,
            "f_lenda": f_lenda,
            "f_casca": f_casca,
            "f_voou": f_voou,
            "f_perdeu": f_perdeu,
            "f_antonio2": f_antonio2,
            "f_levanta": f_levanta,
            "f_eai": f_eai,
            "f_comenta": f_comenta,
            "f_loop": f_loop,
        },
        "audio_metricas": {
            "provider": provider,
            "voice_name": DEFAULT_EL_VOICE_NAME if provider == "elevenlabs" else edge_voz,
            "voice_id": el_voice_id if provider == "elevenlabs" else edge_voz,
            "model_id": el_model_id if provider == "elevenlabs" else "edge-tts",
            "language_code": el_lang if provider == "elevenlabs" else "pt-BR",
            "style_aceito": style_accepted,
            "rms_db": round(final_rms_db, 2),
            "pico_db": round(final_peak_db, 2),
            "piso_min_250ms_db": round(min_win_db, 2),
            "duracao_fala_s": round(all_words[-1]["t1"], 3),
            "amostras_exatas": n_samples,
            "atempo_aplicado": 1.0,
        },
    }
    (BASE / "timestamps.json").write_text(
        json.dumps(ts_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(f"Mix salvo: {mix_wav} ({dur:.3f}s exatos, {total_frames} quadros, {n_samples} amostras)")
    print(f"Audio RMS: {final_rms_db:.2f} dB | Pico: {final_peak_db:.2f} dB | Piso min (250ms): {min_win_db:.2f} dB")
    print(f"Fala: {all_words[0]['t0']:.3f}s -> {all_words[-1]['t1']:.3f}s | {len(captions)} blocos de legenda | style_aceito={style_accepted}")
    print(f"Planos (quadros 0..{total_frames-1}):")
    for s in shots:
        print(f"  {s['id']:30s} f={s['f0']:4d}..{s['f1']:4d} ({s['f1']-s['f0']:3d}q, {(s['f1']-s['f0'])/30.0:.2f}s) [{s['transicao']}]")


if __name__ == "__main__":
    main()
