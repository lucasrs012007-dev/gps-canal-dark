#!/usr/bin/env python3
"""
Gera a narracao em 4 frases via Edge TTS (sem pausas longas, conforme Secao 11),
extrai os timestamps exatos de cada palavra (WordBoundary alinhado ao audio real +
conferencia de duracao) e gera mix_final.wav de exatamente 10.000s (48 kHz mono):
- cama musical + ambiente externo continuo (nunca cai abaixo de -38 dB)
- SFX sincronizados as acoes do boneco e trocas de plano com movimento
- calibracao de volume conforme Secao 11 (RMS ~ -17 dB, pico <= -2.5 dB)
"""
import asyncio
import json
import math
import pathlib
import subprocess
import wave

import edge_tts
import numpy as np

BASE = pathlib.Path(__file__).resolve().parent
ROTEIRO_PATH = BASE / "roteiro.json"
AUDIO_DIR = BASE / "audio"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)

SR = 48000
DUR = 10.0
FPS = 30
TOTAL_FRAMES = 300
N_SAMPLES = int(SR * DUR)

FRASES = [
    ("Ele pendurou uma ponte minúscula sobre a avenida.", [
        "Ele", "pendurou", "uma", "ponte", "minúscula", "sobre", "a", "avenida."
    ]),
    ("Sabe por quê?", [
        "Sabe", "por", "quê?"
    ]),
    ("Em Lôngviu, em 1963, esquilos morriam atropelados na rua.", [
        "Em", "Longview,", "em 1963,", "esquilos", "morriam", "atropelados", "na", "rua."
    ]),
    ("A miniponte de alumínio salvou os bichos.", [
        "A", "miniponte", "de", "alumínio", "salvou", "os", "bichos."
    ]),
]


def run_ffmpeg(args: list[str]) -> None:
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


async def synth_sentence(texto: str, voz: str, rate: str, out_mp3: pathlib.Path) -> list[dict]:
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


def build_caption_blocks(words: list[dict]) -> list[dict]:
    """
    Blocos de 1 a 3 palavras (Secao 8), cadencia rapida (4 a 22 quadros),
    troca seca no tempo da fala, texto normal com pontuacao (sem caixa alta).
    """
    spec = [
        (2, None),          # Ele pendurou
        (2, None),          # uma ponte
        (1, None),          # minúscula
        (2, None),          # sobre a
        (1, None),          # avenida.
        (1, None),          # Sabe
        (2, None),          # por quê?
        (1, None),          # Em
        (1, None),          # Longview,
        (1, "split_1963"),  # em / 1963,
        (1, None),          # esquilos
        (1, None),          # morriam
        (1, None),          # atropelados
        (2, None),          # na rua.
        (2, None),          # A miniponte
        (2, None),          # de alumínio
        (1, None),          # salvou
        (2, None),          # os bichos.
    ]
    blocks = []
    idx = 0
    for count, mode in spec:
        chunk = words[idx: idx + count]
        idx += count
        if mode == "split_1963":
            w = chunk[0]
            t_mid = w["t0"] + 0.24
            blocks.append({"text": "em", "t0": round(w["t0"], 4), "t1": round(t_mid, 4)})
            blocks.append({"text": "1963,", "t0": round(t_mid, 4), "t1": round(w["t1"], 4)})
        else:
            txt = " ".join(w["text"] for w in chunk)
            blocks.append({"text": txt, "t0": round(chunk[0]["t0"], 4), "t1": round(chunk[-1]["t1"], 4)})

    assert idx == len(words), f"Sobrou token: {idx} vs {len(words)}"

    blocks[0]["t0"] = 0.0
    for i in range(len(blocks) - 1):
        blocks[i]["t1"] = blocks[i + 1]["t0"]
    blocks[-1]["t1"] = DUR
    for b in blocks:
        b["f0"] = int(round(b["t0"] * FPS))
        b["f1"] = int(round(b["t1"] * FPS))
    return blocks


def synth_music_and_ambience() -> np.ndarray:
    """
    Cama musical curiosa/leve (marimba + baixo suave + pad quente) + ambiente externo
    de parque (brisa suave filtrada + passarinhos distantes), 100% deterministica.
    Garante piso constante > -38 dB em todo o video (Secao 11).
    """
    t = np.arange(N_SAMPLES, dtype=np.float64) / SR
    out = np.zeros(N_SAMPLES, dtype=np.float64)

    chords = [
        (0.0, 2.5, [261.63, 329.63, 392.00, 130.81]),  # C
        (2.5, 5.0, [196.00, 246.94, 293.66, 98.00]),   # G
        (5.0, 7.5, [220.00, 261.63, 329.63, 110.00]),  # Am
        (7.5, 10.0, [174.61, 220.00, 261.63, 87.31]),  # F
    ]
    for t0, t1, freqs in chords:
        mask = (t >= t0) & (t < t1)
        lt = t[mask] - t0
        env = np.minimum(1.0, lt / 0.08) * np.minimum(1.0, (t1 - t0 - lt) / 0.12)
        pad = np.zeros_like(lt)
        for f in freqs[:3]:
            pad += 0.30 * np.sin(2 * math.pi * f * lt) + 0.07 * np.sin(2 * math.pi * f * 2 * lt)
        bass_env = np.exp(-((lt % 0.5) * 4.2))
        bass = 0.55 * np.sin(2 * math.pi * freqs[3] * lt) * bass_env
        out[mask] += (pad * 0.24 + bass * 0.24) * env

    melody = [
        523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00,
        440.00, 523.25, 587.33, 659.25, 587.33, 493.88, 392.00, 493.88,
        523.25, 659.25, 783.99, 880.00, 783.99, 659.25, 523.25, 440.00,
        349.23, 440.00, 523.25, 659.25, 587.33, 523.25, 659.25, 783.99,
        659.25, 523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25,
    ]
    for i, freq in enumerate(melody):
        nt0 = i * 0.25
        if nt0 >= DUR:
            break
        s0 = int(nt0 * SR)
        nlen = min(int(0.32 * SR), N_SAMPLES - s0)
        lt = np.arange(nlen, dtype=np.float64) / SR
        env = np.exp(-lt * 10.5) * (1.0 - np.exp(-lt * 240.0))
        note = (np.sin(2 * math.pi * freq * lt) + 0.22 * np.sin(2 * math.pi * freq * 3 * lt)) * env
        out[s0: s0 + nlen] += note * 0.14

    rng = np.random.default_rng(19630319)
    noise = rng.standard_normal(N_SAMPLES)
    k1 = np.ones(48) / 48.0
    wind = np.convolve(np.convolve(noise, k1, mode="same"), k1, mode="same")
    out += wind * (0.75 + 0.25 * np.sin(2 * math.pi * 0.22 * t)) * 0.18

    for bt in [0.95, 4.35, 8.10]:
        s0 = int(bt * SR)
        nlen = int(0.18 * SR)
        if s0 + nlen < N_SAMPLES:
            lt = np.arange(nlen, dtype=np.float64) / SR
            f_chirp = 2400.0 + 720.0 * np.sin(2 * math.pi * 9.0 * lt)
            phase = 2 * math.pi * np.cumsum(f_chirp) / SR
            env = np.sin(math.pi * lt / 0.18) ** 2
            out[s0: s0 + nlen] += np.sin(phase) * env * 0.020

    return out


def add_sfx_whoosh(buf: np.ndarray, t_start: float, dur: float, gain: float, pitch_up: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    rng = np.random.default_rng(int(t_start * 1000) + 77)
    raw = rng.standard_normal(nlen)
    k = np.ones(18) / 18.0
    filt = np.convolve(raw, k, mode="same")
    f_sweep = (260.0 + 740.0 * (lt / dur)) if pitch_up else (920.0 - 620.0 * (lt / dur))
    tone = np.sin(2 * math.pi * np.cumsum(f_sweep) / SR) * 0.35
    env = np.sin(math.pi * lt / dur) ** 1.4
    buf[s0: s0 + nlen] += (filt * 1.45 + tone) * env * gain


def add_sfx_pop(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.11 * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    freq = 680.0 * np.exp(-lt * 16.0) + 140.0
    sig = np.sin(2 * math.pi * np.cumsum(freq) / SR) * np.exp(-lt * 26.0)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_clink(buf: np.ndarray, t_start: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.18 * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    sig = (
        np.sin(2 * math.pi * 880.0 * lt) * 0.55
        + np.sin(2 * math.pi * 1320.0 * lt) * 0.30
        + np.sin(2 * math.pi * 310.0 * lt) * 0.45
    ) * np.exp(-lt * 22.0)
    buf[s0: s0 + nlen] += sig * gain


def main() -> None:
    roteiro = json.loads(ROTEIRO_PATH.read_text(encoding="utf-8"))
    voz = roteiro["voz"]
    rate = roteiro.get("rate_tts", "+14%")

    chunks_audio = []
    all_words = []
    cursor = 0.06
    inter_pause = 0.11

    for si, (frase, expected_tokens) in enumerate(FRASES):
        mp3_p = AUDIO_DIR / f"seg_{si}.mp3"
        wav_p = AUDIO_DIR / f"seg_{si}.wav"
        bounds = asyncio.run(synth_sentence(frase, voz, rate, mp3_p))
        run_ffmpeg(["-i", str(mp3_p), "-ac", "1", "-ar", str(SR), str(wav_p)])
        sig = load_wav_mono(wav_p)
        t_start, t_end = trim_bounds(sig)
        trimmed = sig[int(t_start * SR): int(t_end * SR)]
        seg_dur = len(trimmed) / SR

        assert len(bounds) == len(expected_tokens), (
            f"Frase {si}: bounds={len(bounds)} ({[b['word'] for b in bounds]}) != expected={len(expected_tokens)}"
        )

        for b, tok in zip(bounds, expected_tokens):
            wt0 = max(0.0, b["t0"] - t_start) + cursor
            wt1 = max(wt0 + 0.05, (b["t1"] - t_start) + cursor)
            all_words.append({"text": tok, "t0": round(wt0, 4), "t1": round(wt1, 4)})

        chunks_audio.append((cursor, trimmed))
        cursor += seg_dur + (inter_pause if si < len(FRASES) - 1 else 0.0)

    total_speech_end = cursor
    print(f"Duracao natural total das 4 frases (rate={rate}): {total_speech_end:.3f}s")

    scale = 1.0
    if total_speech_end > 9.75:
        scale = 9.70 / total_speech_end
        print(f"Comprimindo suavemente fator={scale:.4f} (atempo={1/scale:.4f})...")

    voice_raw_full = np.zeros(int(max(DUR, total_speech_end + 0.2) * SR), dtype=np.float64)
    for c_start, seg_arr in chunks_audio:
        s0 = int(c_start * SR)
        voice_raw_full[s0: s0 + len(seg_arr)] += seg_arr
    voice_concat_wav = AUDIO_DIR / "voz_concat.wav"
    save_wav_mono(voice_concat_wav, voice_raw_full[: int(total_speech_end * SR) + int(0.05 * SR)])

    voice_final_wav = AUDIO_DIR / "voz_final.wav"
    # EQ suave anti-metalico: reduz estridencia 3.5-6 kHz, aquece corpo em 210 Hz, filtro passa-alta 85 Hz
    warm_eq = "highpass=f=85,equalizer=f=210:t=q:w=1.2:g=1.8,equalizer=f=3800:t=q:w=1.6:g=-2.6,treble=g=-2.2:f=6200"
    af_chain = f"atempo={1.0/scale:.5f},{warm_eq}" if scale < 1.0 else warm_eq
    run_ffmpeg([
        "-i", str(voice_concat_wav),
        "-af", af_chain,
        "-ac", "1", "-ar", str(SR),
        str(voice_final_wav),
    ])
    if scale < 1.0:
        for w in all_words:
            w["t0"] = round(w["t0"] * scale, 4)
            w["t1"] = round(w["t1"] * scale, 4)

    v_arr = load_wav_mono(voice_final_wav)
    voice_track = np.zeros(N_SAMPLES, dtype=np.float64)
    cn = min(len(v_arr), N_SAMPLES)
    voice_track[:cn] = v_arr[:cn]

    active = voice_track[: min(int((all_words[-1]["t1"] + 0.05) * SR), N_SAMPLES)]
    v_rms = math.sqrt(float(np.mean(active ** 2)) + 1e-12)
    voice_track *= (10 ** (-16.2 / 20.0)) / v_rms

    captions = build_caption_blocks(all_words)

    def fw(sub: str) -> dict:
        for w in all_words:
            if sub.lower() in w["text"].lower():
                return w
        raise KeyError(sub)

    f_ponte = int(round(fw("ponte")["t0"] * FPS))
    f_sabe = int(round(fw("Sabe")["t0"] * FPS))
    f_long = int(round(fw("Longview")["t0"] * FPS))
    f_1963 = int(round((fw("1963")["t0"] + 0.24) * FPS))
    f_esquilos = int(round(fw("esquilos")["t0"] * FPS))
    f_atrop = int(round(fw("atropelados")["t0"] * FPS))
    f_miniponte = int(round(fw("miniponte")["t0"] * FPS))

    # Lista de planos (0..299, 10.000s exatos @ 30fps) cumprindo Secao 5 + Secao 13:
    # - Mudanca visual a cada 0.7s a 1.5s no gancho/contexto + giro suave na explicacao final
    # - 4 tipos de troca de plano alternados: corte seco, chicote borrado (8q), zoom seco (6q + speedlines), fusao (5q)
    shots = [
        {"id": "S1_gancho_medio",     "f0": 0,           "f1": f_ponte,        "transicao": "abertura"},
        {"id": "S2_detalhe_heroi_3d", "f0": f_ponte,     "f1": f_sabe - 8,     "transicao": "corte_seco_freio"},
        {"id": "S3_chicote_vertical", "f0": f_sabe - 8,  "f1": f_sabe,         "transicao": "chicote_8q"},
        {"id": "S4_reacao_aberto",    "f0": f_sabe,      "f1": f_long,         "transicao": "apos_chicote"},
        {"id": "S5_medio_longview",   "f0": f_long,      "f1": f_1963,         "transicao": "corte_seco"},
        {"id": "S6_medio_1963",       "f0": f_1963,      "f1": f_esquilos,     "transicao": "corte_seco"},
        {"id": "S7_close_zoom_seco",  "f0": f_esquilos,  "f1": f_atrop + 6,    "transicao": "zoom_seco_6q"},
        {"id": "S8_chicote_lateral",  "f0": f_atrop + 6, "f1": f_atrop + 14,   "transicao": "chicote_lateral_8q"},
        {"id": "S9_aberto_avenida",   "f0": f_atrop + 14,"f1": f_miniponte - 5,"transicao": "apos_chicote"},
        {"id": "S10_fusao_solucao",   "f0": f_miniponte - 5, "f1": f_miniponte,"transicao": "fusao_5q"},
        {"id": "S11_giro_heroi_3d",   "f0": f_miniponte, "f1": TOTAL_FRAMES,   "transicao": "apos_fusao"},
    ]
    for s in shots:
        assert s["f1"] > s["f0"], f"Plano invalido: {s}"

    bed = synth_music_and_ambience()
    b_rms = math.sqrt(float(np.mean(bed ** 2)) + 1e-12)
    bed *= (10 ** (-26.5 / 20.0)) / b_rms

    sfx = np.zeros(N_SAMPLES, dtype=np.float64)
    add_sfx_clink(sfx, 0.24, 0.22)
    add_sfx_pop(sfx, f_ponte / FPS, 0.20)
    add_sfx_whoosh(sfx, (f_sabe - 8) / FPS, 0.27, 0.26, True)
    add_sfx_pop(sfx, f_sabe / FPS, 0.18)
    add_sfx_pop(sfx, f_1963 / FPS, 0.16)
    add_sfx_whoosh(sfx, f_esquilos / FPS, 0.22, 0.26, True)
    add_sfx_whoosh(sfx, (f_atrop + 6) / FPS, 0.27, 0.26, False)
    add_sfx_clink(sfx, f_miniponte / FPS, 0.24)

    mix = voice_track + bed + sfx
    cur_rms = math.sqrt(float(np.mean(mix ** 2)) + 1e-12)
    mix *= (10 ** (-17.0 / 20.0)) / cur_rms

    peak_limit = 10 ** (-2.5 / 20.0)
    if float(np.max(np.abs(mix))) > peak_limit:
        mix = np.tanh(mix / peak_limit) * peak_limit

    win = int(SR * 0.25)
    min_win_db = 0.0
    for i in range(0, N_SAMPLES - win, win // 2):
        r = math.sqrt(float(np.mean(mix[i: i + win] ** 2)) + 1e-12)
        min_win_db = min(min_win_db, 20.0 * math.log10(r))
    final_rms_db = 20.0 * math.log10(math.sqrt(float(np.mean(mix ** 2)) + 1e-12))
    final_peak_db = 20.0 * math.log10(float(np.max(np.abs(mix))) + 1e-12)

    mix_wav = AUDIO_DIR / "mix_final.wav"
    save_wav_mono(mix_wav, mix)

    for p in AUDIO_DIR.glob("seg_*"):
        p.unlink(missing_ok=True)
    for tmp_name in ["voz_raw.mp3", "voz_raw.wav", "voz_clean.wav", "voz_concat.wav", "voz_final.wav"]:
        (AUDIO_DIR / tmp_name).unlink(missing_ok=True)

    ts_data = {
        "duracao": DUR,
        "fps": FPS,
        "total_quadros": TOTAL_FRAMES,
        "texto": roteiro["texto"],
        "palavras": all_words,
        "legendas": captions,
        "planos": shots,
        "marcos_quadros": {
            "f_ponte": f_ponte,
            "f_sabe": f_sabe,
            "f_long": f_long,
            "f_1963": f_1963,
            "f_esquilos": f_esquilos,
            "f_atrop": f_atrop,
            "f_miniponte": f_miniponte,
        },
        "audio_metricas": {
            "rms_db": round(final_rms_db, 2),
            "pico_db": round(final_peak_db, 2),
            "piso_min_250ms_db": round(min_win_db, 2),
            "duracao_fala_s": round(all_words[-1]["t1"], 3),
        },
    }
    (BASE / "timestamps.json").write_text(
        json.dumps(ts_data, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print(f"Mix salvo: {mix_wav} (10.000s exatos)")
    print(f"Audio RMS: {final_rms_db:.2f} dB | Pico: {final_peak_db:.2f} dB | Piso min (250ms): {min_win_db:.2f} dB")
    print(f"Fala: {all_words[0]['t0']:.3f}s -> {all_words[-1]['t1']:.3f}s | {len(captions)} blocos de legenda")
    print("Planos (quadros 0..299):")
    for s in shots:
        print(f"  {s['id']:22s} f={s['f0']:3d}..{s['f1']:3d} ({s['f1']-s['f0']:2d}q, {(s['f1']-s['f0'])/30.0:.2f}s) [{s['transicao']}]")
    print("Legendas:")
    for c in captions:
        print(f"  f={c['f0']:3d}..{c['f1']:3d} ({c['f1']-c['f0']:2d}q, {c['t1']-c['t0']:.2f}s) | {c['text']}")


if __name__ == "__main__":
    main()
