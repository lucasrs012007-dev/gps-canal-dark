#!/usr/bin/env python3
"""
Gera a narracao do EP01 Zeca 3D (Moeda do Arranha-Ceu, 30 fps) com ElevenLabs TTS
(padrao oficial do Zeca: Liam TX3LPaxmHKxFdv7VOQHJ, eleven_flash_v2_5, language_code="pt")
via REST /v1/text-to-speech/{voice_id}/with-timestamps, fallback automatico para Edge TTS
se ELEVENLABS_API_KEY estiver ausente, recalibracao dinamica exata de duracao/quadros/planos
(zero segundo morto e zero fala cortada) e preservacao integral da cama musical e SFX locais.

Uso:
  # Gerar o mix_final.wav completo + timestamps.json (padrao: ElevenLabs Liam Flash v2.5):
  python3 gerar_audio.py

  # Trocar voz/modelo/provedor via CLI:
  python3 gerar_audio.py --provider elevenlabs --voice-id TX3LPaxmHKxFdv7VOQHJ --model eleven_flash_v2_5
  python3 gerar_audio.py --provider edge

  # Gerar apenas amostras curtas das 2 primeiras frases em audio/amostras_voz/:
  python3 gerar_audio.py --amostras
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
AMOSTRAS_DIR = AUDIO_DIR / "amostras_voz"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
FPS = 30

# Voz oficial aprovada do Zeca (amostra 6: Liam Flash v2.5 em pt-BR com ritmo de Short)
DEFAULT_PROVIDER = "elevenlabs"
DEFAULT_EL_VOICE_ID = "TX3LPaxmHKxFdv7VOQHJ"  # Liam
DEFAULT_EL_MODEL = "eleven_flash_v2_5"
DEFAULT_EL_LANG = "pt"
DEFAULT_STABILITY = 0.30
DEFAULT_SIMILARITY = 0.80
DEFAULT_STYLE = 0.35
DEFAULT_SPEED = 1.07

CANDIDATOS_VOZ = [
    ("01_brian_multilingual_v2.mp3",  "Brian",  "nPczCjzI2devNBz1zQrb", "eleven_multilingual_v2"),
    ("02_daniel_multilingual_v2.mp3", "Daniel", "onwK4e9ZLuTAKqWW03F9", "eleven_multilingual_v2"),
    ("03_liam_multilingual_v2.mp3",   "Liam",   "TX3LPaxmHKxFdv7VOQHJ", "eleven_multilingual_v2"),
    ("04_adam_multilingual_v2.mp3",   "Adam",   "pNInz6obpgDQGcFmaJgB", "eleven_multilingual_v2"),
    ("05_bill_multilingual_v2.mp3",   "Bill",   "pqHfZKP75CvOlQylNhV4", "eleven_multilingual_v2"),
    ("06_liam_flash_v2_5.mp3",        "Liam",   "TX3LPaxmHKxFdv7VOQHJ", "eleven_flash_v2_5"),
    ("07_brian_flash_v2_5.mp3",       "Brian",  "nPczCjzI2devNBz1zQrb", "eleven_flash_v2_5"),
]

FALLBACK_CANDIDATO = ("04_george_multilingual_v2.mp3", "George", "JBFqnCBsd6RMkjVDRZzb", "eleven_multilingual_v2")

# (texto_para_tts, especificacao_tokens_legenda)
# Cada item e string (1 token TTS) ou tupla (texto_legenda, qtd_tokens_tts).
FRASES = [
    (
        "Uma moeda despenca do arranha-céu direto na cabeça do Zeca!",
        ["Uma", "moeda", "despenca", "do", "arranha-céu", "direto", "na", "cabeça", "do", "Zeca!"],
    ),
    (
        "Lá no alto do prédio, ela escapa da mão de um turista distraído.",
        ["Lá", "no", "alto", "do", "prédio,", "ela", "escapa", "da", "mão", "de", "um", "turista", "distraído."],
    ),
    (
        "O Zeca trava na calçada lembrando da lenda famosa.",
        ["O", "Zeca", "trava", "na", "calçada", "lembrando", "da", "lenda", "famosa."],
    ),
    (
        "Na mente dele, aquela moeda pequena vira uma bala.",
        ["Na", "mente", "dele,", "aquela", "moeda", "pequena", "vira", "uma", "bala."],
    ),
    (
        "Ele imagina o carro amassado, a calçada rachada e o boné voando!",
        ["Ele", "imagina", "o", "carro", "amassado,", "a", "calçada", "rachada", "e", "o", "boné", "voando!"],
    ),
    (
        "O brilho dourado corta as nuvens descendo cada vez mais rápido.",
        ["O", "brilho", "dourado", "corta", "as", "nuvens", "descendo", "cada", "vez", "mais", "rápido."],
    ),
    (
        "Os joelhos do Zeca tremem e o suor escorre na testa.",
        ["Os", "joelhos", "do", "Zeca", "tremem", "e", "o", "suor", "escorre", "na", "testa."],
    ),
    (
        "Falta só um metro! Ele fecha os olhos esperando o pior!",
        ["Falta", "só", "um", "metro!", "Ele", "fecha", "os", "olhos", "esperando", "o", "pior!"],
    ),
    (
        "Só que o ar segura a queda feito um freio invisível!",
        ["Só", "que", "o", "ar", "segura", "a", "queda", "feito", "um", "freio", "invisível!"],
    ),
    (
        "Leve e achatada, a moeda gira no vento e trava perto de quarenta e cinco quilômetros por hora.",
        [
            "Leve", "e", "achatada,", "a", "moeda", "gira", "no", "vento", "e", "trava", "perto", "de",
            ("45", 3),
            ("km/h.", 3),
        ],
    ),
    (
        "Ela não fura nada: dá só um peteleco leve na cabeça!",
        ["Ela", "não", "fura", "nada:", "dá", "só", "um", "peteleco", "leve", "na", "cabeça!"],
    ),
    (
        "O Zeca ri aliviado, olha pra cima e, lá do topo...",
        ["O", "Zeca", "ri", "aliviado,", "olha", "pra", "cima", "e,", "lá", "do", "topo..."],
    ),
]


def load_env_key(var_name: str = "ELEVENLABS_API_KEY") -> str | None:
    """Le chave da variavel de ambiente ou do arquivo .env local (raiz do repo / pasta atual / episodio)."""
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
    """
    Converte o alinhamento por caractere retornado pelo endpoint
    /v1/text-to-speech/{voice_id}/with-timestamps da ElevenLabs
    em blocos por palavra no formato [{"word": str, "t0": float, "t1": float}].
    """
    if not alignment:
        return []
    chars = alignment.get("characters") or []
    starts = alignment.get("character_start_times_seconds") or []
    ends = alignment.get("character_end_times_seconds") or []
    n = min(len(chars), len(starts), len(ends))

    punct = ".,!?:;\"'()[]{}"
    bounds = []
    cur_chars = []
    cur_t0 = None
    cur_t1 = None

    def flush():
        nonlocal cur_chars
        if not cur_chars:
            return
        # Trim pontuacao externa usando os tempos apenas dos caracteres reais da palavra (evita silencio de "...")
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


def try_list_elevenlabs_voices(api_key: str) -> list[dict] | None:
    """Tenta listar vozes em GET /v1/voices; retorna None silenciosamente em 401/403 (chave restrita a TTS)."""
    req = urllib.request.Request(
        "https://api.elevenlabs.io/v1/voices",
        headers={"xi-api-key": api_key, "Accept": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("voices") or []
    except urllib.error.HTTPError as e:
        if e.code in (401, 403):
            print(f"GET /v1/voices retornou HTTP {e.code} (escopo restrito a TTS); usando lista padrao de vozes masculinas.")
            return None
        raise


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
    """
    Chama POST /v1/text-to-speech/{voice_id}/with-timestamps, salva o MP3 decodificado
    e retorna (word_bounds, meta). Se o modelo rejeitar `style` (HTTP 400/422), refaz
    automaticamente sem `style` sem falhar.
    """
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
        # F1 (10): Uma moeda / despenca / do arranha-ceu / direto na / cabeca do Zeca!
        2, 1, 2, 2, 3,
        # F2 (13): La no alto / do predio, / ela escapa / da mao / de um turista / distraido.
        3, 2, 2, 2, 3, 1,
        # F3 (9): O Zeca / trava na / calcada / lembrando da / lenda famosa.
        2, 2, 1, 2, 2,
        # F4 (9): Na mente / dele, / aquela moeda / pequena / vira uma / bala.
        2, 1, 2, 1, 2, 1,
        # F5 (12): Ele imagina / o carro / amassado, / a calcada / rachada / e o bone / voando!
        2, 2, 1, 2, 1, 3, 1,
        # F6 (11): O brilho / dourado / corta as / nuvens / descendo / cada vez / mais rapido.
        2, 1, 2, 1, 1, 2, 2,
        # F7 (11): Os joelhos / do Zeca / tremem / e o suor / escorre / na testa.
        2, 2, 1, 3, 1, 2,
        # F8 (11): Falta so / um metro! / Ele fecha / os olhos / esperando / o pior!
        2, 2, 2, 2, 1, 2,
        # F9 (11): So que / o ar / segura a / queda / feito um / freio / invisivel!
        2, 2, 2, 1, 2, 1, 1,
        # F10 (14): Leve e / achatada, / a moeda / gira no / vento / e trava / perto de / 45 km/h.
        2, 1, 2, 2, 1, 2, 2, 2,
        # F11 (11): Ela nao / fura nada: / da so / um peteleco / leve na / cabeca!
        2, 2, 2, 2, 2, 1,
        # F12 (11): O Zeca / ri aliviado, / olha pra / cima e, / la do topo...
        2, 2, 2, 2, 3,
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


def synth_music_and_ambience(dur: float, n_samples: int, t_virada: float, t_peteleco: float) -> np.ndarray:
    """
    Trilha cinematografica comica-suspense 100% deterministica (marimba/pizzicato + baixo + pad)
    adaptada dinamicamente a duracao exata `dur` (multiplo de 4 compassos para loop harmonico),
    somada a vento urbano de altitude para manter piso continuo > -38 dB do quadro 0 ao ultimo.
    """
    t = np.arange(n_samples, dtype=np.float64) / SR
    out = np.zeros(n_samples, dtype=np.float64)

    prog_tensa = [
        [293.66, 349.23, 440.00, 146.83],  # Dm
        [233.08, 293.66, 349.23, 116.54],  # Bb
        [261.63, 329.63, 392.00, 130.81],  # C
        [220.00, 277.18, 329.63, 110.00],  # A
    ]
    prog_leve = [
        [261.63, 329.63, 392.00, 130.81],  # C
        [293.66, 349.23, 440.00, 146.83],  # Dm
        [174.61, 220.00, 261.63, 87.31],   # F
        [196.00, 246.94, 293.66, 98.00],   # G
    ]

    # Escolhe numero de compassos multiplo de 4 mais proximo de ~1.8s/compasso
    n_bars = max(16, int(round(dur / 1.8 / 4.0)) * 4)
    bar_dur = dur / n_bars
    t_climax_start = max(12.0, t_virada - 10.5)

    for bi in range(n_bars):
        t0 = bi * bar_dur
        t1 = min(dur, (bi + 1) * bar_dur)
        mask = (t >= t0) & (t < t1)
        lt = t[mask] - t0
        use_leve = t0 >= (t_virada - 0.3)
        freqs = (prog_leve if use_leve else prog_tensa)[bi % 4]
        env = np.minimum(1.0, lt / 0.05) * np.minimum(1.0, (t1 - t0 - lt) / 0.08)
        pad = np.zeros_like(lt)
        for f in freqs[:3]:
            pad += 0.26 * np.sin(2 * math.pi * f * lt) + 0.05 * np.sin(2 * math.pi * f * 2 * lt)
        beat_t = lt % (bar_dur / 4.0)
        bass_gain = 0.32 if (t0 >= t_climax_start and not use_leve) else 0.25
        bass = 0.54 * np.sin(2 * math.pi * freqs[3] * lt) * np.exp(-beat_t * 6.2)
        out[mask] += (pad * 0.22 + bass * bass_gain) * env

    motif_tenso = [
        587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 440.00, 523.25,
        587.33, 698.46, 880.00, 698.46, 659.25, 587.33, 523.25, 440.00,
    ]
    motif_leve = [
        523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00,
        440.00, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33,
    ]
    step = bar_dur / 8.0
    n_notes = int(dur / step)
    for i in range(n_notes):
        nt0 = i * step
        s0 = int(nt0 * SR)
        nlen = min(int(0.28 * SR), n_samples - s0)
        if nlen <= 0:
            break
        lt = np.arange(nlen, dtype=np.float64) / SR
        use_leve = nt0 >= (t_virada - 0.2)
        seq = motif_leve if use_leve else motif_tenso
        freq = seq[i % len(seq)]
        energy = 1.28 if (t_climax_start <= nt0 < t_virada) else (1.08 if nt0 >= t_peteleco else 1.0)
        env = np.exp(-lt * 11.2) * (1.0 - np.exp(-lt * 250.0))
        note = (np.sin(2 * math.pi * freq * lt) + 0.22 * np.sin(2 * math.pi * freq * 3 * lt)) * env
        out[s0: s0 + nlen] += note * 0.13 * energy

    rng = np.random.default_rng(20261209)
    noise = rng.standard_normal(n_samples)
    k1 = np.ones(44) / 44.0
    wind = np.convolve(np.convolve(noise, k1, mode="same"), k1, mode="same")
    wind_shape = (
        0.72
        + 0.40 * np.exp(-((t - dur * 0.12) / 3.2) ** 2)
        + 0.55 * np.exp(-((t - (t_virada - 4.5)) / 5.2) ** 2)
    )
    out += wind * wind_shape * 0.15

    riser_mask = (t >= t_climax_start) & (t < t_virada)
    if np.any(riser_mask):
        rt = (t[riser_mask] - t_climax_start) / max(0.5, t_virada - t_climax_start)
        f_r = 72.0 + 95.0 * (rt ** 1.4)
        out[riser_mask] += np.sin(2 * math.pi * np.cumsum(f_r) / SR) * (0.04 + 0.11 * rt)

    return out


def add_sfx_whoosh(buf: np.ndarray, t_start: float, dur: float, gain: float, pitch_up: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    rng = np.random.default_rng(int(t_start * 1000) + 37)
    raw = rng.standard_normal(nlen)
    k = np.ones(16) / 16.0
    filt = np.convolve(raw, k, mode="same")
    f_sweep = (220.0 + 780.0 * (lt / dur)) if pitch_up else (960.0 - 660.0 * (lt / dur))
    tone = np.sin(2 * math.pi * np.cumsum(f_sweep) / SR) * 0.35
    env = np.sin(math.pi * lt / dur) ** 1.25
    buf[s0: s0 + nlen] += (filt * 1.35 + tone) * env * gain


def add_sfx_whistle_fall(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_sw = 1380.0 - 940.0 * (lt / dur) ** 0.85
    sig = (np.sin(2 * math.pi * np.cumsum(f_sw) / SR) * 0.65 + np.sin(2 * math.pi * np.cumsum(f_sw * 2.0) / SR) * 0.15)
    env = np.sin(math.pi * lt / dur) ** 0.9
    buf[s0: s0 + nlen] += sig * env * gain


def add_sfx_coin_ping(buf: np.ndarray, t_start: float, gain: float, base_freq: float = 2150.0) -> None:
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


def add_sfx_impact_thud(buf: np.ndarray, t_start: float, gain: float, metal: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.30 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_drop = 155.0 * np.exp(-lt * 10.0) + 42.0
    thud = np.sin(2 * math.pi * np.cumsum(f_drop) / SR) * np.exp(-lt * 11.0)
    extra = np.sin(2 * math.pi * 640.0 * lt) * 0.35 * np.exp(-lt * 18.0) if metal else 0.0
    rng = np.random.default_rng(int(t_start * 1000) + 91)
    crackle = rng.standard_normal(nlen) * np.exp(-lt * 26.0) * 0.35
    buf[s0: s0 + nlen] += (thud * 0.85 + extra + crackle) * gain


def add_sfx_peteleco(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.22 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_pop = 420.0 + 620.0 * np.exp(-lt * 45.0)
    pop = np.sin(2 * math.pi * np.cumsum(f_pop) / SR) * np.exp(-lt * 22.0)
    buf[s0: s0 + nlen] += pop * gain
    add_sfx_coin_ping(buf, t_start + 0.16, gain * 0.62, 2480.0)


def add_sfx_slowmo_brake(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_dn = 520.0 * (0.22 ** (lt / dur))
    sig = np.sin(2 * math.pi * np.cumsum(f_dn) / SR) * np.exp(-lt * 2.5)
    buf[s0: s0 + nlen] += sig * gain


def generate_voice_samples(api_key: str, args: argparse.Namespace) -> None:
    """
    Gera amostras curtas usando SOMENTE as 2 primeiras frases do gancho em audio/amostras_voz/
    sem sobrescrever mix_final.wav nem timestamps.json.
    """
    AMOSTRAS_DIR.mkdir(parents=True, exist_ok=True)
    try_list_elevenlabs_voices(api_key)

    texto_gancho = f"{FRASES[0][0]} {FRASES[1][0]}"
    expected_words = len(FRASES[0][1]) + len(FRASES[1][1])
    print(f"Texto das amostras ({len(texto_gancho)} caracteres, {expected_words} palavras):")
    print(f"  \"{texto_gancho}\"")

    results = []
    for fname, nome, vid, model_id in CANDIDATOS_VOZ:
        out_mp3 = AMOSTRAS_DIR / fname
        try:
            bounds, meta = synth_sentence_elevenlabs(
                texto=texto_gancho,
                api_key=api_key,
                voice_id=vid,
                model_id=model_id,
                out_mp3=out_mp3,
                stability=args.stability,
                similarity=args.similarity,
                style=args.style,
                speed=args.speed,
                language_code=args.language_code,
            )
            dur = bounds[-1]["t1"] if bounds else 0.0
            print(
                f"  [OK] {fname:32s} | {nome:8s} ({vid}) | {model_id:22s} "
                f"| {len(bounds):2d} palavras alinhadas | {dur:.2f}s | {out_mp3.stat().st_size // 1024} KiB | chars={meta['characters_billed']}"
            )
            results.append((fname, nome, vid, model_id, len(bounds), dur))
        except Exception as e:
            print(f"  [AVISO] {nome} ({vid}, {model_id}) falhou: {e}")
            if nome == "Adam":
                fb_fname, fb_nome, fb_vid, fb_model = FALLBACK_CANDIDATO
                fb_mp3 = AMOSTRAS_DIR / fb_fname
                bounds, meta = synth_sentence_elevenlabs(
                    texto=texto_gancho,
                    api_key=api_key,
                    voice_id=fb_vid,
                    model_id=fb_model,
                    out_mp3=fb_mp3,
                    stability=args.stability,
                    similarity=args.similarity,
                    style=args.style,
                    speed=args.speed,
                    language_code=args.language_code,
                )
                dur = bounds[-1]["t1"] if bounds else 0.0
                print(
                    f"  [OK-FALLBACK] {fb_fname:23s} | {fb_nome:8s} ({fb_vid}) | {fb_model:22s} "
                    f"| {len(bounds):2d} palavras alinhadas | {dur:.2f}s | {fb_mp3.stat().st_size // 1024} KiB | chars={meta['characters_billed']}"
                )
                results.append((fb_fname, fb_nome, fb_vid, fb_model, len(bounds), dur))

    print(f"\nTotal de amostras geradas em {AMOSTRAS_DIR}: {len(results)}")


def main() -> None:
    ap = argparse.ArgumentParser(description="Gera narracao (ElevenLabs TTS padrao ou fallback Edge TTS) + mix_final.wav do EP01 Zeca 3D.")
    ap.add_argument("--provider", choices=["auto", "elevenlabs", "edge"], default=os.environ.get("TTS_PROVIDER", DEFAULT_PROVIDER))
    ap.add_argument("--voice-id", default=os.environ.get("ELEVENLABS_VOICE_ID", DEFAULT_EL_VOICE_ID))
    ap.add_argument("--model", default=os.environ.get("ELEVENLABS_MODEL_ID", DEFAULT_EL_MODEL))
    ap.add_argument("--language-code", default=os.environ.get("ELEVENLABS_LANGUAGE_CODE", DEFAULT_EL_LANG))
    ap.add_argument("--stability", type=float, default=DEFAULT_STABILITY)
    ap.add_argument("--similarity", type=float, default=DEFAULT_SIMILARITY)
    ap.add_argument("--style", type=float, default=DEFAULT_STYLE)
    ap.add_argument("--speed", type=float, default=DEFAULT_SPEED)
    ap.add_argument("--rate", default="", help="Taxa de fala do Edge TTS em modo fallback (ex.: +6%)")
    ap.add_argument("--amostras", action="store_true", help="Gera apenas amostras curtas das 2 primeiras frases em audio/amostras_voz/")
    args = ap.parse_args()

    api_key = load_env_key("ELEVENLABS_API_KEY")

    if args.amostras:
        if not api_key:
            raise SystemExit("ERRO: ELEVENLABS_API_KEY ausente (.env ou variavel de ambiente) para gerar amostras.")
        generate_voice_samples(api_key, args)
        return

    roteiro = json.loads(ROTEIRO_PATH.read_text(encoding="utf-8"))
    provider = args.provider
    if provider == "auto":
        provider = "elevenlabs" if api_key else "edge"
    if provider == "elevenlabs" and not api_key:
        print("AVISO: ELEVENLABS_API_KEY nao encontrada; aplicando fallback automatico para Edge TTS.")
        provider = "edge"

    el_voice_id = args.voice_id or roteiro.get("elevenlabs_voice_id") or DEFAULT_EL_VOICE_ID
    el_model_id = args.model or roteiro.get("elevenlabs_model_id") or DEFAULT_EL_MODEL
    el_lang = args.language_code or roteiro.get("language_code") or DEFAULT_EL_LANG
    edge_voz = roteiro.get("voz_fallback_edge", roteiro.get("voz", "pt-BR-AntonioNeural"))
    edge_rate = args.rate or roteiro.get("rate_tts", "+6%")

    print(
        f"Provedor TTS ativo: {provider}"
        + (
            f" (voice_id={el_voice_id}, model={el_model_id}, lang={el_lang}, "
            f"stability={args.stability}, similarity={args.similarity}, style={args.style}, speed={args.speed})"
            if provider == "elevenlabs"
            else f" (voz={edge_voz}, rate={edge_rate})"
        )
    )

    chunks_audio = []
    all_words = []
    cursor = 0.04
    # Pausa curta e energetica entre frases (ritmo agil de Short!)
    inter_pause = 0.14 if provider == "elevenlabs" else 0.21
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

        expanded_expected = sum(spec[1] if isinstance(spec, tuple) else 1 for spec in token_specs)
        if len(bounds) != expanded_expected:
            merged_bounds = []
            bi = 0
            for spec in token_specs:
                if isinstance(spec, tuple):
                    _, cnt = spec
                    merged_bounds.extend(bounds[bi: bi + cnt])
                    bi += cnt
                elif "-" in spec and bi + 1 < len(bounds) and (bounds[bi]["word"] + "-" + bounds[bi + 1]["word"]).lower() == spec.strip(".,!?:").lower():
                    merged_bounds.append({
                        "word": spec,
                        "t0": bounds[bi]["t0"],
                        "t1": bounds[bi + 1]["t1"],
                    })
                    bi += 2
                else:
                    if bi < len(bounds):
                        merged_bounds.append(bounds[bi])
                    bi += 1
            bounds = merged_bounds

        assert len(bounds) == expanded_expected, (
            f"Frase {si}: bounds={len(bounds)} ({[b['word'] for b in bounds]}) != expected={expanded_expected}"
        )

        bi = 0
        for spec in token_specs:
            if isinstance(spec, tuple):
                tok_text, cnt = spec
                grp = bounds[bi: bi + cnt]
                bi += cnt
                wt0 = max(0.0, grp[0]["t0"] - t_start) + cursor
                wt1 = min(cursor + seg_dur, max(wt0 + 0.08, (grp[-1]["t1"] - t_start) + cursor))
            else:
                b = bounds[bi]
                bi += 1
                tok_text = spec
                wt0 = max(0.0, b["t0"] - t_start) + cursor
                wt1 = min(cursor + seg_dur, max(wt0 + 0.05, (b["t1"] - t_start) + cursor))
            all_words.append({"text": tok_text, "t0": round(wt0, 4), "t1": round(wt1, 4)})

        chunks_audio.append((cursor, trimmed))
        cursor += seg_dur + (inter_pause if si < len(FRASES) - 1 else 0.0)

    total_speech_end = max(cursor, all_words[-1]["t1"])
    # Recalibracao dinamica exata para fechar colado no fim da fala (~0.14s de respiro pro loop, zero segundo morto, zero atempo!)
    total_frames = int(math.ceil((total_speech_end + 0.14) * FPS))
    dur = round(total_frames / FPS, 4)
    n_samples = int(round(SR * dur))
    print(f"Duracao natural das {len(FRASES)} frases ({provider}): {total_speech_end:.3f}s -> duracao calibrada: {dur:.3f}s ({total_frames} quadros @ {FPS}fps)")

    voice_raw_full = np.zeros(int(max(dur, total_speech_end + 0.4) * SR), dtype=np.float64)
    for c_start, seg_arr in chunks_audio:
        s0 = int(c_start * SR)
        voice_raw_full[s0: s0 + len(seg_arr)] += seg_arr
    voice_concat_wav = AUDIO_DIR / "voz_concat.wav"
    save_wav_mono(voice_concat_wav, voice_raw_full[: int(total_speech_end * SR) + int(0.08 * SR)])

    voice_final_wav = AUDIO_DIR / "voz_final.wav"
    if provider == "elevenlabs":
        # EQ de presenca e brilho suave para voz ElevenLabs soar ainda mais viva e animada no Short!
        voice_eq = "highpass=f=85,equalizer=f=180:t=q:w=1.2:g=1.2,equalizer=f=2800:t=q:w=1.4:g=2.2,treble=g=1.6:f=6500"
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
    # Leve ganho de presenca na voz ElevenLabs (-15.6 dB vs cama -26.2 dB) para maximo entusiasmo!
    voice_target_db = -15.6 if provider == "elevenlabs" else -16.2
    voice_track *= (10 ** (voice_target_db / 20.0)) / v_rms

    captions = build_caption_blocks(all_words, dur)

    def fw_exact(word: str, occ: int = 0) -> dict:
        hits = [w for w in all_words if w["text"].strip(".,!?:").lower() == word.lower()]
        if len(hits) <= occ:
            raise KeyError(f"{word}[{occ}]")
        return hits[occ]

    f_direto = int(round(fw_exact("direto")["t0"] * FPS))
    f_topo1 = int(round(fw_exact("lá", 0)["t0"] * FPS))
    f_escapa = int(round(fw_exact("escapa")["t0"] * FPS))
    f_trava1 = int(round(fw_exact("trava", 0)["t0"] * FPS))
    f_mente = int(round(fw_exact("mente")["t0"] * FPS))
    f_carro = int(round(fw_exact("carro")["t0"] * FPS))
    f_rachada = int(round(fw_exact("calçada", 1)["t0"] * FPS))
    f_bone = int(round(fw_exact("boné")["t0"] * FPS))
    f_brilho = int(round(fw_exact("brilho")["t0"] * FPS))
    f_perto = int(round(fw_exact("descendo")["t0"] * FPS))
    f_joelhos = int(round(fw_exact("joelhos")["t0"] * FPS))
    f_falta = int(round(fw_exact("falta")["t0"] * FPS))
    f_fecha = int(round(fw_exact("fecha")["t0"] * FPS))
    f_soque = int(round(fw_exact("só", 1)["t0"] * FPS))
    f_leve = int(round(fw_exact("leve", 0)["t0"] * FPS))
    f_45 = int(round(fw_exact("45")["t0"] * FPS))
    f_fura = int(round(fw_exact("ela", 1)["t0"] * FPS))
    f_peteleco = int(round(fw_exact("peteleco")["t0"] * FPS))
    f_ri = int(round(fw_exact("ri")["t0"] * FPS))
    f_olha = int(round(fw_exact("olha")["t0"] * FPS))

    # Garante margem minima segura para fusao_5q caso "ri aliviado" seja muito rapido
    if f_olha - f_ri < 12:
        f_olha = min(total_frames - 30, f_ri + 14)

    shots = [
        {"id": "S01_gancho_zeca_calcada",    "f0": 0,              "f1": f_direto,       "transicao": "abertura"},
        {"id": "S02_contra_plongee_predio",  "f0": f_direto,       "f1": f_topo1 - 8,    "transicao": "corte_seco_freio"},
        {"id": "S03_chicote_subindo_8q",     "f0": f_topo1 - 8,    "f1": f_topo1,        "transicao": "chicote_vertical_8q"},
        {"id": "S04_topo_mirante_turista",   "f0": f_topo1,        "f1": f_escapa,       "transicao": "apos_chicote"},
        {"id": "S05_detalhe_moeda_parapeito","f0": f_escapa,       "f1": f_trava1 - 8,   "transicao": "corte_seco_freio"},
        {"id": "S06_chicote_descendo_8q",    "f0": f_trava1 - 8,   "f1": f_trava1,       "transicao": "chicote_vertical_8q"},
        {"id": "S07_zeca_trava_calcada",     "f0": f_trava1,       "f1": f_mente,        "transicao": "apos_chicote"},
        {"id": "S08_moeda_bala_aerea",       "f0": f_mente,        "f1": f_carro,        "transicao": "corte_seco"},
        {"id": "S09_imaginacao_carro",       "f0": f_carro,        "f1": f_rachada,      "transicao": "corte_seco"},
        {"id": "S10_imaginacao_calcada",     "f0": f_rachada,      "f1": f_bone,         "transicao": "corte_seco"},
        {"id": "S11_imaginacao_bone_voa",    "f0": f_bone,         "f1": f_brilho - 8,   "transicao": "corte_seco"},
        {"id": "S12_chicote_nuvens_8q",      "f0": f_brilho - 8,   "f1": f_brilho,       "transicao": "chicote_lateral_8q"},
        {"id": "S13_brilho_nas_nuvens",      "f0": f_brilho,       "f1": f_perto,        "transicao": "apos_chicote"},
        {"id": "S14_aberto_avenida_3cam",    "f0": f_perto,        "f1": f_joelhos,      "transicao": "corte_seco"},
        {"id": "S15_joelhos_tremendo",       "f0": f_joelhos,      "f1": f_falta,        "transicao": "corte_seco"},
        {"id": "S16_pov_queda_topo_zeca",    "f0": f_falta,        "f1": f_fecha,        "transicao": "corte_seco_freio"},
        {"id": "S17_close_zeca_speedlines",  "f0": f_fecha,        "f1": f_soque - 5,    "transicao": "zoom_seco_6q"},
        {"id": "S18_fusao_virada_5q",        "f0": f_soque - 5,    "f1": f_soque,        "transicao": "fusao_5q"},
        {"id": "S19_heroi_moeda_dof_orbit",  "f0": f_soque,        "f1": f_leve,         "transicao": "apos_fusao"},
        {"id": "S20_heroi_moeda_perfil_ar",  "f0": f_leve,         "f1": f_fura - 8,     "transicao": "corte_seco"},
        {"id": "S21_chicote_peteleco_8q",    "f0": f_fura - 8,     "f1": f_fura,         "transicao": "chicote_vertical_8q"},
        {"id": "S22_peteleco_na_cabeca",     "f0": f_fura,         "f1": f_ri,           "transicao": "apos_chicote"},
        {"id": "S23_zeca_ri_aliviado",       "f0": f_ri,           "f1": f_olha - 5,     "transicao": "corte_seco"},
        {"id": "S24_fusao_loop_5q",          "f0": f_olha - 5,     "f1": f_olha,         "transicao": "fusao_5q"},
        {"id": "S25_loop_invisivel_f0",      "f0": f_olha,         "f1": total_frames,   "transicao": "apos_fusao"},
    ]
    for s in shots:
        assert s["f1"] > s["f0"], f"Plano invalido: {s}"

    bed = synth_music_and_ambience(dur, n_samples, f_soque / FPS, f_peteleco / FPS)
    b_rms = math.sqrt(float(np.mean(bed ** 2)) + 1e-12)
    bed *= (10 ** (-26.2 / 20.0)) / b_rms

    sfx = np.zeros(n_samples, dtype=np.float64)
    add_sfx_whistle_fall(sfx, 0.15, 0.85, 0.16)
    add_sfx_coin_ping(sfx, f_direto / FPS, 0.22, 2300.0)
    add_sfx_whoosh(sfx, (f_topo1 - 8) / FPS, 0.27, 0.26, True)
    add_sfx_coin_ping(sfx, f_escapa / FPS + 0.08, 0.26, 2100.0)
    add_sfx_whoosh(sfx, (f_trava1 - 8) / FPS, 0.27, 0.26, False)
    add_sfx_whistle_fall(sfx, f_mente / FPS + 0.10, 0.70, 0.18)
    add_sfx_impact_thud(sfx, f_carro / FPS + 0.18, 0.32, metal=True)
    add_sfx_impact_thud(sfx, f_rachada / FPS + 0.16, 0.30, metal=False)
    add_sfx_whoosh(sfx, f_bone / FPS + 0.06, 0.30, 0.25, True)
    add_sfx_whoosh(sfx, (f_brilho - 8) / FPS, 0.27, 0.26, True)
    add_sfx_whistle_fall(sfx, f_falta / FPS, 0.90, 0.22)
    add_sfx_whoosh(sfx, f_fecha / FPS, 0.24, 0.30, True)
    add_sfx_slowmo_brake(sfx, (f_soque - 5) / FPS, 0.55, 0.26)
    add_sfx_coin_ping(sfx, f_45 / FPS, 0.20, 2600.0)
    add_sfx_whoosh(sfx, (f_fura - 8) / FPS, 0.27, 0.26, False)
    add_sfx_peteleco(sfx, f_peteleco / FPS, 0.34)
    add_sfx_coin_ping(sfx, max(0.0, dur - 0.50), 0.18, 2350.0)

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

    # Atualiza roteiro.json com duracao/quadros exatos e configuracao de voz oficial
    roteiro["duracao_exata_s"] = dur
    roteiro["total_quadros"] = total_frames
    roteiro["provider_tts"] = provider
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
            "f_direto": f_direto,
            "f_topo1": f_topo1,
            "f_escapa": f_escapa,
            "f_trava1": f_trava1,
            "f_mente": f_mente,
            "f_carro": f_carro,
            "f_rachada": f_rachada,
            "f_bone": f_bone,
            "f_brilho": f_brilho,
            "f_perto": f_perto,
            "f_joelhos": f_joelhos,
            "f_falta": f_falta,
            "f_fecha": f_fecha,
            "f_soque": f_soque,
            "f_leve": f_leve,
            "f_45": f_45,
            "f_fura": f_fura,
            "f_peteleco": f_peteleco,
            "f_ri": f_ri,
            "f_olha": f_olha,
        },
        "audio_metricas": {
            "provider": provider,
            "voice_id": el_voice_id if provider == "elevenlabs" else edge_voz,
            "model_id": el_model_id if provider == "elevenlabs" else "edge-tts",
            "language_code": el_lang if provider == "elevenlabs" else "pt-BR",
            "style_aceito": style_accepted,
            "rms_db": round(final_rms_db, 2),
            "pico_db": round(final_peak_db, 2),
            "piso_min_250ms_db": round(min_win_db, 2),
            "duracao_fala_s": round(all_words[-1]["t1"], 3),
            "atempo_aplicado": 1.0,
        },
    }
    (BASE / "timestamps.json").write_text(
        json.dumps(ts_data, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(f"Mix salvo: {mix_wav} ({dur:.3f}s exatos, {total_frames} quadros)")
    print(f"Audio RMS: {final_rms_db:.2f} dB | Pico: {final_peak_db:.2f} dB | Piso min (250ms): {min_win_db:.2f} dB")
    print(f"Fala: {all_words[0]['t0']:.3f}s -> {all_words[-1]['t1']:.3f}s | {len(captions)} blocos de legenda | style_aceito={style_accepted}")
    print(f"Planos (quadros 0..{total_frames-1}):")
    for s in shots:
        print(f"  {s['id']:28s} f={s['f0']:4d}..{s['f1']:4d} ({s['f1']-s['f0']:3d}q, {(s['f1']-s['f0'])/30.0:.2f}s) [{s['transicao']}]")


if __name__ == "__main__":
    main()
