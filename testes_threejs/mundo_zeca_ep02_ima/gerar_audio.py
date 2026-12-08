#!/usr/bin/env python3
"""
Gera a narracao oficial do Mundo do Zeca Ep 2 ("Poderes do Superima 10 Tesla", 30 fps)
usando a voz brasileira nativa Nikolas - Animation - Narrative (qFUlzR6oDn8rdvk5O5jr) via
ElevenLabs /v1/text-to-speech/{voice_id}/with-timestamps (eleven_flash_v2_5, language_code="pt",
stability=0.30, similarity_boost=0.80, style=0.35, speed=1.08, use_speaker_boost=True).

Correcao obrigatoria anti-corte-seco aplicada na raiz:
  1. Room tone continuo e sutil (~-40 dB) sob toda a faixa (zero silencio digital zerado).
  2. Fades suaves de 55ms (entrada) e 70ms (saida) nas bordas de cada bloco de fala.
  3. Pausas entre frases estritamente <= 220ms e fade-out final suave de 200ms pronto para o loop.
  4. Contagem exata de amostras: n_samples = total_frames * 1600 (48000 Hz / 30 fps).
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

# Voz oficial obrigatoria: Nikolas - Animation - Narrative (PROIBIDO usar Liam)
DEFAULT_PROVIDER = "elevenlabs"
DEFAULT_EL_VOICE_NAME = "Nikolas - Animation - Narrative"
DEFAULT_EL_VOICE_ID = "qFUlzR6oDn8rdvk5O5jr"
DEFAULT_EL_MODEL = "eleven_flash_v2_5"
DEFAULT_EL_LANG = "pt"
DEFAULT_STABILITY = 0.30
DEFAULT_SIMILARITY = 0.80
DEFAULT_STYLE = 0.35
DEFAULT_SPEED = 1.08

# Parametros anti-corte-seco (fades suaves + pausas <= 220ms + room tone ~-40 dB + fade-out 200ms)
SPEECH_FADE_IN_S = 0.055    # 55ms (dentro de 50-80ms)
SPEECH_FADE_OUT_S = 0.070   # 70ms (dentro de 50-80ms)
MAX_INTER_PAUSE_S = 0.175   # 175ms entre frases (estritamente <= 220ms)
TAIL_FADEOUT_S = 0.200      # 200ms fade-out final suave para loop continuo (dentro de 180-220ms)
ROOM_TONE_DB = -40.0        # Room tone discreto e continuo (~-40 dB)

# Roteiro fechado (71 palavras em 6 frases)
FRASES = [
    (
        "E se você ganhasse o poder de um superímã de dez Tesla?",
        ["E", "se", "você", "ganhasse", "o", "poder", "de", "um", "superímã", "de", "dez", "Tesla?"],
    ),
    (
        "A frigideira da vizinha voa pela janela, os talheres saem atrás e até o carro da rua começa a deslizar na sua direção.",
        [
            "A", "frigideira", "da", "vizinha", "voa", "pela", "janela,", "os", "talheres", "saem", "atrás",
            "e", "até", "o", "carro", "da", "rua", "começa", "a", "deslizar", "na", "sua", "direção.",
        ],
    ),
    (
        "O porteiro nem pisca.",
        ["O", "porteiro", "nem", "pisca."],
    ),
    (
        "E você ainda para no ar a moeda que caiu lá do mirante: aura no máximo.",
        ["E", "você", "ainda", "para", "no", "ar", "a", "moeda", "que", "caiu", "lá", "do", "mirante:", "aura", "no", "máximo."],
    ),
    (
        "Só tem um problema: ele não sabe desligar.",
        ["Só", "tem", "um", "problema:", "ele", "não", "sabe", "desligar."],
    ),
    (
        "Comenta o que ele faz com esse poder!",
        ["Comenta", "o", "que", "ele", "faz", "com", "esse", "poder!"],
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


def trim_bounds_with_fade_margin(sig: np.ndarray, thresh: float = 0.008) -> tuple[float, float]:
    """Preserva margem de 55ms na entrada e 70ms na saida para fades suaves sem cortar silabas."""
    win = int(SR * 0.01)
    rms = np.sqrt(np.convolve(sig * sig, np.ones(win) / win, mode="same"))
    idx = np.where(rms > thresh)[0]
    if len(idx) == 0:
        return 0.0, len(sig) / SR
    t0 = max(0.0, idx[0] / SR - SPEECH_FADE_IN_S)
    t1 = min(len(sig) / SR, idx[-1] / SR + SPEECH_FADE_OUT_S)
    return t0, t1


def apply_cosine_edge_fades(seg: np.ndarray, fade_in_s: float, fade_out_s: float) -> np.ndarray:
    """Aplica fades cossenoides suaves (50ms-80ms) nas bordas do bloco de fala (elimina cliques/cortes secos)."""
    out = seg.copy()
    n = len(out)
    fi = min(int(fade_in_s * SR), n // 3)
    fo = min(int(fade_out_s * SR), n // 3)
    if fi > 1:
        ramp_in = 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, fi)))
        out[:fi] *= ramp_in
    if fo > 1:
        ramp_out = 0.5 * (1.0 + np.cos(np.linspace(0.0, math.pi, fo)))
        out[-fo:] *= ramp_out
    return out


def build_caption_blocks(words: list[dict], dur: float) -> list[dict]:
    """Blocos de 1 a 3 palavras, texto normal com pontuacao (sem caixa alta), inicio no f0."""
    sizes = [
        # F0 (12): E se / voce ganhasse / o poder / de um / superima / de dez Tesla?
        2, 2, 2, 2, 1, 3,
        # F1 (23): A frigideira / da vizinha / voa pela / janela, / os talheres / saem atras / e ate / o carro / da rua / comeca a / deslizar / na sua / direcao.
        2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 2, 1,
        # F2 (4): O porteiro / nem pisca.
        2, 2,
        # F3 (16): E voce / ainda para / no ar / a moeda / que caiu / la do / mirante: / aura no / maximo.
        2, 2, 2, 2, 2, 2, 1, 2, 1,
        # F4 (8): So tem / um problema: / ele nao / sabe desligar.
        2, 2, 2, 2,
        # F5 (8): Comenta / o que / ele faz / com esse / poder!
        1, 2, 2, 2, 1,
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


def synth_room_tone(n_samples: int) -> np.ndarray:
    """Room tone urbano diurno continuo e suave calibrado em ~-40 dB (zero silencio digital zerado)."""
    rng = np.random.default_rng(20261221)
    raw = rng.standard_normal(n_samples)
    # Suavizacao tripla cria textura quente de ar ambiente de bairro (pink/brown suave)
    k1 = np.ones(64) / 64.0
    k2 = np.ones(32) / 32.0
    rt = np.convolve(np.convolve(raw, k1, mode="same"), k2, mode="same")
    t = np.arange(n_samples, dtype=np.float64) / SR
    # Micro-modulacao organica bem discreta (sem parecer silencio artificial)
    rt *= (0.92 + 0.08 * np.sin(2.0 * math.pi * 0.25 * t))
    rms = math.sqrt(float(np.mean(rt ** 2)) + 1e-12)
    return rt * ((10 ** (ROOM_TONE_DB / 20.0)) / rms)


def synth_music_and_ambience(dur: float, n_samples: int, t_aura: float, t_problema: float) -> np.ndarray:
    """
    Trilha energetica comica-acao 100% deterministica (marimba/pizzicato + baixo pulsante + pad)
    adaptada ao arco: caos -> aura -> panico/loop, sem cortes abruptos.
    """
    t = np.arange(n_samples, dtype=np.float64) / SR
    out = np.zeros(n_samples, dtype=np.float64)

    prog_caos = [
        [293.66, 349.23, 440.00, 146.83],  # Dm
        [233.08, 293.66, 349.23, 116.54],  # Bb
        [261.63, 329.63, 392.00, 130.81],  # C
        [220.00, 277.18, 329.63, 110.00],  # A
    ]
    prog_aura = [
        [261.63, 329.63, 392.00, 130.81],  # C
        [293.66, 349.23, 440.00, 146.83],  # Dm
        [174.61, 220.00, 261.63, 87.31],   # F
        [196.00, 246.94, 293.66, 98.00],   # G
    ]

    n_bars = max(12, int(round(dur / 1.65 / 4.0)) * 4)
    bar_dur = dur / n_bars

    for bi in range(n_bars):
        t0 = bi * bar_dur
        t1 = min(dur, (bi + 1) * bar_dur)
        mask = (t >= t0) & (t < t1)
        lt = t[mask] - t0
        in_aura = (t_aura - 0.2) <= t0 < (t_problema - 0.1)
        freqs = (prog_aura if in_aura else prog_caos)[bi % 4]
        env = np.minimum(1.0, lt / 0.04) * np.minimum(1.0, (t1 - t0 - lt) / 0.06)
        pad = np.zeros_like(lt)
        for f in freqs[:3]:
            pad += 0.25 * np.sin(2 * math.pi * f * lt) + 0.05 * np.sin(2 * math.pi * f * 2 * lt)
        beat_t = lt % (bar_dur / 4.0)
        bass_gain = 0.36 if t0 >= t_problema else 0.28
        bass = 0.56 * np.sin(2 * math.pi * freqs[3] * lt) * np.exp(-beat_t * 6.0)
        out[mask] += (pad * 0.22 + bass * bass_gain) * env

    motif_caos = [
        587.33, 659.25, 698.46, 659.25, 587.33, 523.25, 440.00, 523.25,
        587.33, 698.46, 880.00, 698.46, 659.25, 587.33, 523.25, 440.00,
    ]
    motif_aura = [
        523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00,
        440.00, 523.25, 659.25, 783.99, 659.25, 587.33, 523.25, 587.33,
    ]
    step = bar_dur / 8.0
    n_notes = int(dur / step)
    for i in range(n_notes):
        nt0 = i * step
        s0 = int(nt0 * SR)
        nlen = min(int(0.24 * SR), n_samples - s0)
        if nlen <= 0:
            break
        lt = np.arange(nlen, dtype=np.float64) / SR
        in_aura = (t_aura - 0.1) <= nt0 < (t_problema - 0.1)
        seq = motif_aura if in_aura else motif_caos
        freq = seq[i % len(seq)]
        energy = 1.24 if nt0 >= t_problema else (1.12 if in_aura else 1.04)
        env = np.exp(-lt * 11.2) * (1.0 - np.exp(-lt * 240.0))
        note = (np.sin(2 * math.pi * freq * lt) + 0.22 * np.sin(2 * math.pi * freq * 3 * lt)) * env
        out[s0: s0 + nlen] += note * 0.13 * energy

    return out


def add_sfx_whoosh(buf: np.ndarray, t_start: float, dur: float, gain: float, pitch_up: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    rng = np.random.default_rng(int(t_start * 1000) + 53)
    raw = rng.standard_normal(nlen)
    filt = np.convolve(raw, np.ones(16) / 16.0, mode="same")
    f_sweep = (220.0 + 780.0 * (lt / dur)) if pitch_up else (960.0 - 660.0 * (lt / dur))
    tone = np.sin(2 * math.pi * np.cumsum(f_sweep) / SR) * 0.34
    env = np.sin(math.pi * lt / dur) ** 1.25
    buf[s0: s0 + nlen] += (filt * 1.25 + tone) * env * gain


def add_sfx_magnet_zap(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    env = np.sin(math.pi * lt / dur) ** 0.85
    hum = np.sin(2 * math.pi * 118.0 * lt) * 0.55 + np.sin(2 * math.pi * 236.0 * lt) * 0.30
    buzz = np.sin(2 * math.pi * (880.0 + 320.0 * np.sin(2 * math.pi * 18.0 * lt)) * lt) * 0.15
    buf[s0: s0 + nlen] += (hum + buzz) * env * gain


def add_sfx_metal_clatter(buf: np.ndarray, t_start: float, gain: float, base_f: float = 680.0) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.36 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    sig = (
        np.sin(2 * math.pi * base_f * lt) * 0.44
        + np.sin(2 * math.pi * (base_f * 1.62) * lt) * 0.34
        + np.sin(2 * math.pi * (base_f * 2.47) * lt) * 0.22
    ) * np.exp(-lt * 9.5)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_tire_skid(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    env = np.sin(math.pi * lt / dur) ** 0.9
    f_skid = 980.0 + 180.0 * np.sin(2 * math.pi * 14.0 * lt) - 240.0 * (lt / dur)
    sig = np.sin(2 * math.pi * np.cumsum(f_skid) / SR) * 0.50 + np.sin(2 * math.pi * 145.0 * lt) * 0.35
    buf[s0: s0 + nlen] += sig * env * gain


def add_sfx_coin_aura(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.45 * SR), len(buf) - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_drop = 160.0 * np.exp(-lt * 8.5) + 46.0
    sub = np.sin(2 * math.pi * np.cumsum(f_drop) / SR) * np.exp(-lt * 6.5)
    ping = (
        np.sin(2 * math.pi * 2240.0 * lt) * 0.45
        + np.sin(2 * math.pi * 3360.0 * lt) * 0.28
    ) * np.exp(-lt * 11.5)
    buf[s0: s0 + nlen] += (sub * 0.72 + ping * 0.55) * gain


def main() -> None:
    ap = argparse.ArgumentParser(description="Gera narracao Nikolas (ElevenLabs) + mix_final.wav do Mundo do Zeca Ep 2.")
    ap.add_argument("--provider", choices=["auto", "elevenlabs", "edge"], default=os.environ.get("TTS_PROVIDER", DEFAULT_PROVIDER))
    ap.add_argument("--voice-id", default=os.environ.get("ELEVENLABS_VOICE_ID", DEFAULT_EL_VOICE_ID))
    ap.add_argument("--model", default=os.environ.get("ELEVENLABS_MODEL_ID", DEFAULT_EL_MODEL))
    ap.add_argument("--language-code", default=os.environ.get("ELEVENLABS_LANGUAGE_CODE", DEFAULT_EL_LANG))
    ap.add_argument("--stability", type=float, default=DEFAULT_STABILITY)
    ap.add_argument("--similarity", type=float, default=DEFAULT_SIMILARITY)
    ap.add_argument("--style", type=float, default=DEFAULT_STYLE)
    ap.add_argument("--speed", type=float, default=DEFAULT_SPEED)
    ap.add_argument("--rate", default="")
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

    # Bloqueio explicito contra uso acidental do Liam
    assert el_voice_id != "TX3LPaxmHKxFdv7VOQHJ", "ERRO: voz Liam proibida; use Nikolas (qFUlzR6oDn8rdvk5O5jr)."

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
    style_accepted = False

    # Como cada bloco ja preserva margem suave de 55ms/70ms, um espacamento extra de 0.045s
    # mantem o intervalo real entre palavras faladas em ~140-185ms (sempre <= 220ms e sem corte seco!)
    inter_gap_extra = 0.045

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
        t_start, t_end = trim_bounds_with_fade_margin(sig)
        trimmed = apply_cosine_edge_fades(
            sig[int(t_start * SR): int(t_end * SR)],
            fade_in_s=SPEECH_FADE_IN_S,
            fade_out_s=SPEECH_FADE_OUT_S,
        )
        seg_dur = len(trimmed) / SR

        assert len(bounds) == len(token_specs), (
            f"Frase {si}: bounds={len(bounds)} ({[b['word'] for b in bounds]}) != expected={len(token_specs)}"
        )

        # Garante que a pausa falada entre a ultima palavra da frase anterior e a primeira desta seja <= 220ms
        first_word_local = max(0.0, bounds[0]["t0"] - t_start)
        if si > 0 and all_words:
            prev_end = all_words[-1]["t1"]
            projected_gap = (cursor + first_word_local) - prev_end
            if projected_gap > MAX_INTER_PAUSE_S:
                cursor = max(0.0, prev_end + MAX_INTER_PAUSE_S - first_word_local)

        cur_sent = []
        for b, tok_text in zip(bounds, token_specs):
            wt0 = max(0.0, b["t0"] - t_start) + cursor
            wt1 = min(cursor + seg_dur, max(wt0 + 0.05, (b["t1"] - t_start) + cursor))
            entry = {"text": tok_text, "t0": round(wt0, 4), "t1": round(wt1, 4)}
            all_words.append(entry)
            cur_sent.append(entry)
        sent_words.append(cur_sent)

        chunks_audio.append((cursor, trimmed))
        cursor += seg_dur + (inter_gap_extra if si < len(FRASES) - 1 else 0.0)

    # Verifica max pausa entre frases
    inter_gaps_ms = []
    for i in range(len(sent_words) - 1):
        g_ms = (sent_words[i + 1][0]["t0"] - sent_words[i][-1]["t1"]) * 1000.0
        inter_gaps_ms.append(round(g_ms, 1))
    max_gap_ms = max(inter_gaps_ms) if inter_gaps_ms else 0.0
    assert max_gap_ms <= 220.0, f"Pausa entre frases acima de 220ms: {inter_gaps_ms}"

    total_speech_end = max(cursor, all_words[-1]["t1"])
    # Respiro final exato de ~200ms para fade-out suave e loop continuo
    total_frames = int(math.ceil((total_speech_end + TAIL_FADEOUT_S) * FPS))
    dur = round(total_frames / FPS, 4)
    n_samples = total_frames * (SR // FPS)  # Exatamente total_frames * 1600 amostras!
    print(
        f"Duracao natural das {len(FRASES)} frases ({provider}): {total_speech_end:.3f}s -> "
        f"calibrada: {dur:.3f}s ({total_frames} quadros @ {FPS}fps, max_pausa={max_gap_ms:.1f}ms)"
    )

    voice_raw_full = np.zeros(max(n_samples, int((total_speech_end + 0.5) * SR)), dtype=np.float64)
    for c_start, seg_arr in chunks_audio:
        s0 = int(c_start * SR)
        voice_raw_full[s0: s0 + len(seg_arr)] += seg_arr
    voice_concat_wav = AUDIO_DIR / "voz_concat.wav"
    save_wav_mono(voice_concat_wav, voice_raw_full[:n_samples])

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
    f_superima = int(round(fw_in_sent(0, "superímã")["t0"] * FPS))
    f_frigideira = int(round(fw_sent(1, 0)["t0"] * FPS))
    f_talheres = int(round(fw_in_sent(1, "talheres")["t0"] * FPS))
    f_carro = int(round(fw_in_sent(1, "carro")["t0"] * FPS))
    f_deslizar = int(round(fw_in_sent(1, "deslizar")["t0"] * FPS))
    f_porteiro = int(round(fw_sent(2, 0)["t0"] * FPS))
    f_paranoar = int(round(fw_sent(3, 0)["t0"] * FPS))
    f_moeda = int(round(fw_in_sent(3, "moeda")["t0"] * FPS))
    f_aura = int(round(fw_in_sent(3, "aura")["t0"] * FPS))
    f_problema = int(round(fw_sent(4, 0)["t0"] * FPS))
    f_desligar = int(round(fw_in_sent(4, "ele")["t0"] * FPS))
    f_comenta = int(round(fw_sent(5, 0)["t0"] * FPS))
    f_poder = int(round(fw_in_sent(5, "com")["t0"] * FPS))

    # Garante margem minima segura para transicoes rapidas (6q chicote / 5q fusao)
    if f_frigideira - f_superima < 14:
        f_superima = max(18, f_frigideira - 16)
    if f_poder - f_comenta < 20:
        f_poder = min(total_frames - 24, f_comenta + 22)

    shots = [
        {"id": "S01_gancho_f0_frigideira",     "f0": 0,               "f1": f_superima,       "transicao": "abertura"},
        {"id": "S02_detalhe_frigideira_arcos", "f0": f_superima,      "f1": f_frigideira - 6, "transicao": "corte_seco_freio"},
        {"id": "S03_chicote_subindo_marta_6q", "f0": f_frigideira - 6,"f1": f_frigideira,     "transicao": "chicote_vertical_6q"},
        {"id": "S04_dona_marta_janela",        "f0": f_frigideira,    "f1": f_talheres,       "transicao": "apos_chicote"},
        {"id": "S05_talheres_voando_dof",      "f0": f_talheres,      "f1": f_carro,          "transicao": "corte_seco"},
        {"id": "S06_portao_entortando_carro",  "f0": f_carro,         "f1": f_deslizar,       "transicao": "corte_seco_freio"},
        {"id": "S07_aberto_zeca_rindo_caos",   "f0": f_deslizar,      "f1": f_porteiro - 6,   "transicao": "corte_seco"},
        {"id": "S08_chicote_portaria_6q",      "f0": f_porteiro - 6,  "f1": f_porteiro,       "transicao": "chicote_lateral_6q"},
        {"id": "S09_seu_antonio_lixeira",      "f0": f_porteiro,      "f1": f_paranoar,       "transicao": "apos_chicote"},
        {"id": "S10_mirante_turista_moeda",    "f0": f_paranoar,      "f1": f_moeda,          "transicao": "corte_seco"},
        {"id": "S11_close_aura_speedlines",    "f0": f_moeda,         "f1": f_aura,           "transicao": "zoom_seco_6q"},
        {"id": "S12_detalhe_moeda_flutuando",  "f0": f_aura,          "f1": f_problema - 5,   "transicao": "corte_seco_freio"},
        {"id": "S13_fusao_virada_5q",          "f0": f_problema - 5,  "f1": f_problema,       "transicao": "fusao_5q"},
        {"id": "S14_aberto_tudo_vem_junto",    "f0": f_problema,      "f1": f_desligar,       "transicao": "apos_fusao"},
        {"id": "S15_quarta_parede_panico",     "f0": f_desligar,      "f1": f_comenta,        "transicao": "corte_seco_freio"},
        {"id": "S16_cta_zeca_correndo",        "f0": f_comenta,       "f1": f_poder - 5,      "transicao": "corte_seco"},
        {"id": "S17_fusao_loop_5q",            "f0": f_poder - 5,     "f1": f_poder,          "transicao": "fusao_5q"},
        {"id": "S18_loop_invisivel_f0",        "f0": f_poder,         "f1": total_frames,     "transicao": "apos_fusao"},
    ]
    for s in shots:
        assert s["f1"] > s["f0"], f"Plano invalido: {s}"

    bed = synth_music_and_ambience(dur, n_samples, f_moeda / FPS, f_problema / FPS)
    b_rms = math.sqrt(float(np.mean(bed ** 2)) + 1e-12)
    bed *= (10 ** (-26.2 / 20.0)) / b_rms

    sfx = np.zeros(n_samples, dtype=np.float64)
    add_sfx_magnet_zap(sfx, 0.04, 0.75, 0.17)
    add_sfx_metal_clatter(sfx, f_superima / FPS, 0.24, 580.0)
    add_sfx_whoosh(sfx, (f_frigideira - 6) / FPS, 0.22, 0.24, True)
    add_sfx_metal_clatter(sfx, f_talheres / FPS + 0.04, 0.24, 920.0)
    add_sfx_metal_clatter(sfx, f_talheres / FPS + 0.22, 0.20, 1180.0)
    add_sfx_tire_skid(sfx, f_carro / FPS + 0.08, 0.90, 0.20)
    add_sfx_whoosh(sfx, (f_porteiro - 6) / FPS, 0.22, 0.24, False)
    add_sfx_whoosh(sfx, f_porteiro / FPS + 0.25, 0.34, 0.22, True)
    add_sfx_whoosh(sfx, f_moeda / FPS, 0.22, 0.26, True)
    add_sfx_coin_aura(sfx, f_moeda / FPS + 0.14, 0.28)
    add_sfx_magnet_zap(sfx, f_problema / FPS, 0.90, 0.20)
    add_sfx_tire_skid(sfx, f_problema / FPS + 0.12, 0.70, 0.18)
    add_sfx_metal_clatter(sfx, f_desligar / FPS + 0.08, 0.22, 640.0)
    add_sfx_whoosh(sfx, max(0.0, dur - 0.55), 0.30, 0.18, True)

    # Soma voz + trilha + SFX e aplica fade-in de 25ms + fade-out suave de 200ms sobre a parte musical/SFX
    core_mix = voice_track + bed + sfx
    cur_rms = math.sqrt(float(np.mean(core_mix ** 2)) + 1e-12)
    core_mix *= (10 ** (-17.2 / 20.0)) / cur_rms

    # Fade-in sutil (25ms) e fade-out suave (200ms) para zero clique e loop continuo!
    fi_n = int(0.025 * SR)
    fo_n = int(TAIL_FADEOUT_S * SR)
    core_mix[:fi_n] *= 0.5 * (1.0 - np.cos(np.linspace(0.0, math.pi, fi_n)))
    core_mix[-fo_n:] *= 0.5 * (1.0 + np.cos(np.linspace(0.0, math.pi, fo_n)))

    # Room tone continuo (~-40 dB) por baixo de 100% da faixa: zero silencio digital zerado!
    room_tone = synth_room_tone(n_samples)
    mix = core_mix + room_tone

    peak_limit = 10 ** (-2.5 / 20.0)
    if float(np.max(np.abs(mix))) > peak_limit:
        mix = np.tanh(mix / peak_limit) * peak_limit

    win = int(SR * 0.25)
    min_win_db = 0.0
    for i in range(0, n_samples - win, win // 2):
        r = math.sqrt(float(np.mean(mix[i: i + win] ** 2)) + 1e-12)
        min_win_db = min(min_win_db, 20.0 * math.log10(r))
    tail_win = mix[-int(0.08 * SR):]
    tail_rms_db = 20.0 * math.log10(math.sqrt(float(np.mean(tail_win ** 2)) + 1e-12))
    zero_samples_pct = float(np.mean(np.abs(mix) < 1e-6)) * 100.0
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
            "f_superima": f_superima,
            "f_frigideira": f_frigideira,
            "f_talheres": f_talheres,
            "f_carro": f_carro,
            "f_deslizar": f_deslizar,
            "f_porteiro": f_porteiro,
            "f_paranoar": f_paranoar,
            "f_moeda": f_moeda,
            "f_aura": f_aura,
            "f_problema": f_problema,
            "f_desligar": f_desligar,
            "f_comenta": f_comenta,
            "f_poder": f_poder,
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
            "room_tone_db": ROOM_TONE_DB,
            "tail_80ms_db": round(tail_rms_db, 2),
            "fade_borda_fala_ms": [int(SPEECH_FADE_IN_S * 1000), int(SPEECH_FADE_OUT_S * 1000)],
            "fade_out_final_ms": int(TAIL_FADEOUT_S * 1000),
            "pausas_entre_frases_ms": inter_gaps_ms,
            "max_pausa_ms": max_gap_ms,
            "silencio_digital_zero_pct": round(zero_samples_pct, 4),
            "duracao_fala_s": round(all_words[-1]["t1"], 3),
            "amostras_exatas": n_samples,
            "atempo_aplicado": 1.0,
        },
    }
    (BASE / "timestamps.json").write_text(
        json.dumps(ts_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )

    print(f"Mix salvo: {mix_wav} ({dur:.3f}s exatos, {total_frames} quadros, {n_samples} amostras)")
    print(
        f"Audio RMS: {final_rms_db:.2f} dB | Pico: {final_peak_db:.2f} dB | "
        f"PisoMin250ms: {min_win_db:.2f} dB | Tail80ms: {tail_rms_db:.2f} dB | ZeroDigital: {zero_samples_pct:.3f}%"
    )
    print(f"Pausas entre frases (ms): {inter_gaps_ms} (max={max_gap_ms:.1f}ms <= 220ms)")
    print(f"Fala: {all_words[0]['t0']:.3f}s -> {all_words[-1]['t1']:.3f}s | {len(captions)} blocos | style_aceito={style_accepted}")
    print(f"Planos (quadros 0..{total_frames-1}):")
    for s in shots:
        print(f"  {s['id']:30s} f={s['f0']:4d}..{s['f1']:4d} ({s['f1']-s['f0']:3d}q, {(s['f1']-s['f0'])/30.0:.2f}s) [{s['transicao']}]")


if __name__ == "__main__":
    main()
