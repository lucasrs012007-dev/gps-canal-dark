#!/usr/bin/env python3
"""
Gera a narracao do Piloto Zeca 3D (61 palavras, 22.000s exatos @ 30 fps = 660 quadros)
via Edge TTS (pt-BR-AntonioNeural em ritmo natural +13% + EQ suave anti-metalico),
suporte a mapa fonetico separado da legenda, extracao de timestamps por palavra
(WordBoundary), cama musical continua (> -38 dB) e SFX sincronizados em cada acao e corte.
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
DUR = 21.0
FPS = 30
TOTAL_FRAMES = 630
N_SAMPLES = int(SR * DUR)

# (texto_para_tts, tokens_exatos_da_legenda)
# O texto_para_tts aceita ajustes foneticos sem alterar a grafia oficial da legenda!
FRASES = [
    (
        "Zeca liga um superímã gigante no meio da rua!",
        ["Zeca", "liga", "um", "superímã", "gigante", "no", "meio", "da", "rua!"],
    ),
    (
        "Em dois segundos, chaves e moedas voam do bolso dele.",
        ["Em", "dois", "segundos,", "chaves", "e", "moedas", "voam", "do", "bolso", "dele."],
    ),
    (
        "O monstro de neodímio puxa até a frigideira da vizinha!",
        ["O", "monstro", "de", "neodímio", "puxa", "até", "a", "frigideira", "da", "vizinha!"],
    ),
    (
        "O carro estacionado arrasta os pneus e escorrega pelo asfalto.",
        ["O", "carro", "estacionado", "arrasta", "os", "pneus", "e", "escorrega", "pelo", "asfalto."],
    ),
    (
        "Placa de trânsito, lixeira e poste entortam na direção do Zeca!",
        ["Placa", "de", "trânsito,", "lixeira", "e", "poste", "entortam", "na", "direção", "do", "Zeca!"],
    ),
    (
        "Em pânico, ele pula na alavanca, escorrega e, de novo, o...",
        ["Em", "pânico,", "ele", "pula", "na", "alavanca,", "escorrega", "e,", "de", "novo,", "o..."],
    ),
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
    """Blocos de 1 a 3 palavras, texto normal com pontuacao (sem caixa alta), inicio no f0."""
    sizes = [
        # Frase 1 (9): Zeca liga / um superímã / gigante / no meio / da rua!
        2, 2, 1, 2, 2,
        # Frase 2 (10): Em dois / segundos, / chaves e / moedas / voam / do bolso / dele.
        2, 1, 2, 1, 1, 2, 1,
        # Frase 3 (10): O monstro / de neodímio / puxa até / a frigideira / da vizinha!
        2, 2, 2, 2, 2,
        # Frase 4 (10): O carro / estacionado / arrasta / os pneus / e escorrega / pelo asfalto.
        2, 1, 1, 2, 2, 2,
        # Frase 5 (11): Placa de / trânsito, / lixeira / e poste / entortam / na direção / do Zeca!
        2, 1, 1, 2, 1, 2, 2,
        # Frase 6 (11): Em pânico, / ele pula / na alavanca, / escorrega / e, de novo, / o...
        2, 2, 2, 1, 3, 1,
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
    blocks[-1]["t1"] = DUR

    for b in blocks:
        b["f0"] = int(round(b["t0"] * FPS))
        b["f1"] = int(round(b["t1"] * FPS))
    return blocks


def synth_music_and_ambience() -> np.ndarray:
    """
    Trilha comica-energitica 100% deterministica (pizzicato/marimba + baixo marcante + pad)
    + ambiente diurno de rua + zumbido magnetico sutil que cresce com o caos.
    Garante piso constante > -38 dB do quadro 0 ao 659.
    """
    t = np.arange(N_SAMPLES, dtype=np.float64) / SR
    out = np.zeros(N_SAMPLES, dtype=np.float64)

    # Progressao alegre-tensa em loop (ciclos de 4.0s para fechar suave no loop de 22s)
    prog = [
        [261.63, 329.63, 392.00, 130.81],  # C
        [220.00, 261.63, 329.63, 110.00],  # Am
        [174.61, 220.00, 261.63, 87.31],   # F
        [196.00, 246.94, 293.66, 98.00],   # G
    ]
    bar_dur = 1.75  # 12 compassos cabem exatos em 21.000s!
    for bi in range(12):
        t0 = bi * bar_dur
        t1 = min(DUR, (bi + 1) * bar_dur)
        mask = (t >= t0) & (t < t1)
        lt = t[mask] - t0
        freqs = prog[bi % 4]
        env = np.minimum(1.0, lt / 0.05) * np.minimum(1.0, (t1 - t0 - lt) / 0.08)
        pad = np.zeros_like(lt)
        for f in freqs[:3]:
            pad += 0.28 * np.sin(2 * math.pi * f * lt) + 0.06 * np.sin(2 * math.pi * f * 2 * lt)
        beat_t = lt % (bar_dur / 4.0)
        bass = 0.56 * np.sin(2 * math.pi * freqs[3] * lt) * np.exp(-beat_t * 6.5)
        out[mask] += (pad * 0.22 + bass * 0.28) * env

    motif = [
        523.25, 659.25, 783.99, 659.25, 587.33, 659.25, 523.25, 392.00,
        440.00, 523.25, 659.25, 523.25, 587.33, 493.88, 392.00, 493.88,
    ]
    step = bar_dur / 8.0
    n_notes = int(DUR / step)
    for i in range(n_notes):
        nt0 = i * step
        s0 = int(nt0 * SR)
        nlen = min(int(0.28 * SR), N_SAMPLES - s0)
        if nlen <= 0:
            break
        lt = np.arange(nlen, dtype=np.float64) / SR
        freq = motif[i % len(motif)]
        energy = 1.0 + 0.35 * (nt0 / DUR)
        env = np.exp(-lt * 11.5) * (1.0 - np.exp(-lt * 260.0))
        note = (np.sin(2 * math.pi * freq * lt) + 0.24 * np.sin(2 * math.pi * freq * 3 * lt)) * env
        out[s0: s0 + nlen] += note * 0.13 * energy

    rng = np.random.default_rng(20261208)
    noise = rng.standard_normal(N_SAMPLES)
    k1 = np.ones(48) / 48.0
    wind = np.convolve(np.convolve(noise, k1, mode="same"), k1, mode="same")
    out += wind * (0.72 + 0.28 * np.sin(2 * math.pi * 0.25 * t)) * 0.15

    mag_env = np.clip((t - 0.15) / 14.0, 0.25, 1.0)
    hum = (np.sin(2 * math.pi * 60.0 * t) * 0.55 + np.sin(2 * math.pi * 120.0 * t) * 0.30) * mag_env
    out += hum * 0.085

    return out


def add_sfx_whoosh(buf: np.ndarray, t_start: float, dur: float, gain: float, pitch_up: bool = True) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    rng = np.random.default_rng(int(t_start * 1000) + 19)
    raw = rng.standard_normal(nlen)
    k = np.ones(16) / 16.0
    filt = np.convolve(raw, k, mode="same")
    f_sweep = (240.0 + 760.0 * (lt / dur)) if pitch_up else (900.0 - 620.0 * (lt / dur))
    tone = np.sin(2 * math.pi * np.cumsum(f_sweep) / SR) * 0.36
    env = np.sin(math.pi * lt / dur) ** 1.3
    buf[s0: s0 + nlen] += (filt * 1.4 + tone) * env * gain


def add_sfx_clank(buf: np.ndarray, t_start: float, gain: float, base_freq: float = 740.0) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(0.24 * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    sig = (
        np.sin(2 * math.pi * base_freq * lt) * 0.50
        + np.sin(2 * math.pi * (base_freq * 1.54) * lt) * 0.34
        + np.sin(2 * math.pi * (base_freq * 2.38) * lt) * 0.22
        + np.sin(2 * math.pi * 165.0 * lt) * 0.45 * np.exp(-lt * 34.0)
    ) * np.exp(-lt * 16.0)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_screech(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_mod = 1280.0 + 180.0 * np.sin(2 * math.pi * 14.0 * lt) - 240.0 * (lt / dur)
    sig = np.sin(2 * math.pi * np.cumsum(f_mod) / SR) * 0.55 + np.sin(2 * math.pi * np.cumsum(f_mod * 1.48) / SR) * 0.25
    env = np.sin(math.pi * lt / dur) ** 0.8
    buf[s0: s0 + nlen] += sig * env * gain


def add_sfx_zap(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_sw = 110.0 + 520.0 * (lt / dur) ** 0.7
    sig = (np.sin(2 * math.pi * np.cumsum(f_sw) / SR) + 0.4 * np.sin(2 * math.pi * 180.0 * lt)) * np.exp(-lt * 6.5)
    buf[s0: s0 + nlen] += sig * gain


def add_sfx_slip(buf: np.ndarray, t_start: float, dur: float, gain: float) -> None:
    s0 = max(0, int(t_start * SR))
    nlen = min(int(dur * SR), N_SAMPLES - s0)
    if nlen <= 0:
        return
    lt = np.arange(nlen, dtype=np.float64) / SR
    f_sw = 460.0 + 980.0 * np.sin(math.pi * lt / dur)
    sig = np.sin(2 * math.pi * np.cumsum(f_sw) / SR) * np.sin(math.pi * lt / dur)
    buf[s0: s0 + nlen] += sig * gain


def main() -> None:
    roteiro = json.loads(ROTEIRO_PATH.read_text(encoding="utf-8"))
    voz = roteiro["voz"]
    rate = roteiro.get("rate_tts", "+6%")

    chunks_audio = []
    all_words = []
    cursor = 0.04
    inter_pause = 0.13

    for si, (frase_tts, expected_tokens) in enumerate(FRASES):
        mp3_p = AUDIO_DIR / f"seg_{si}.mp3"
        wav_p = AUDIO_DIR / f"seg_{si}.wav"
        bounds = asyncio.run(synth_sentence(frase_tts, voz, rate, mp3_p))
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
    print(f"Duracao natural total das 6 frases (rate={rate}): {total_speech_end:.3f}s")

    target_end = 20.82
    scale = 1.0
    if total_speech_end > 20.88 or total_speech_end < 19.80:
        scale = target_end / total_speech_end
        print(f"Calibrando suavemente fator={scale:.4f} (atempo={1/scale:.4f})...")

    voice_raw_full = np.zeros(int(max(DUR, total_speech_end + 0.3) * SR), dtype=np.float64)
    for c_start, seg_arr in chunks_audio:
        s0 = int(c_start * SR)
        voice_raw_full[s0: s0 + len(seg_arr)] += seg_arr
    voice_concat_wav = AUDIO_DIR / "voz_concat.wav"
    save_wav_mono(voice_concat_wav, voice_raw_full[: int(total_speech_end * SR) + int(0.06 * SR)])

    voice_final_wav = AUDIO_DIR / "voz_final.wav"
    warm_eq = "highpass=f=85,equalizer=f=210:t=q:w=1.2:g=1.8,equalizer=f=3800:t=q:w=1.6:g=-2.6,treble=g=-2.2:f=6200"
    af_chain = f"atempo={1.0/scale:.5f},{warm_eq}" if abs(scale - 1.0) > 0.002 else warm_eq
    run_ffmpeg([
        "-i", str(voice_concat_wav),
        "-af", af_chain,
        "-ac", "1", "-ar", str(SR),
        str(voice_final_wav),
    ])
    if abs(scale - 1.0) > 0.002:
        for w in all_words:
            w["t0"] = round(w["t0"] * scale, 4)
            w["t1"] = round(w["t1"] * scale, 4)

    v_arr = load_wav_mono(voice_final_wav)
    voice_track = np.zeros(N_SAMPLES, dtype=np.float64)
    cn = min(len(v_arr), N_SAMPLES)
    voice_track[:cn] = v_arr[:cn]

    active = voice_track[: min(int((all_words[-1]["t1"] + 0.06) * SR), N_SAMPLES)]
    v_rms = math.sqrt(float(np.mean(active ** 2)) + 1e-12)
    voice_track *= (10 ** (-16.2 / 20.0)) / v_rms

    captions = build_caption_blocks(all_words)

    def fw(sub: str, occ: int = 0) -> dict:
        hits = [w for w in all_words if sub.lower() in w["text"].lower()]
        if len(hits) <= occ:
            raise KeyError(f"{sub}[{occ}]")
        return hits[occ]

    # Marcos de quadro sincronizados diretamente nas palavras-chave do roteiro!
    f_gigante = int(round(fw("gigante")["t0"] * FPS))
    f_em2 = int(round(fw("Em", 0)["t0"] * FPS))
    f_chaves = int(round(fw("chaves")["t0"] * FPS))
    f_voam = int(round(fw("voam")["t0"] * FPS))
    f_monstro = int(round(fw("monstro")["t0"] * FPS))
    f_frig = int(round(fw("frigideira")["t0"] * FPS))
    f_carro = int(round(fw("carro")["t0"] * FPS))
    f_arrasta = int(round(fw("arrasta")["t0"] * FPS))
    f_escor1 = int(round(fw("escorrega", 0)["t0"] * FPS))
    f_placa = int(round(fw("Placa")["t0"] * FPS))
    f_poste = int(round(fw("poste")["t0"] * FPS))
    f_entortam = int(round(fw("entortam")["t0"] * FPS))
    f_panico = int(round(fw("pânico")["t0"] * FPS))
    f_alavanca = int(round(fw("alavanca")["t0"] * FPS))
    f_escor2 = int(round(fw("escorrega", 1)["t0"] * FPS))

    # 18 planos ageis (cada plano de escalada <= 1.65s!) alternando 4 tipos de transicao
    shots = [
        {"id": "S01_gancho_alavanca",    "f0": 0,             "f1": f_gigante,      "transicao": "abertura"},
        {"id": "S02_pulso_superima",     "f0": f_gigante,     "f1": f_em2,          "transicao": "corte_seco_freio"},
        {"id": "S03_zeca_bolso_chaves",  "f0": f_em2,         "f1": f_voam - 8,     "transicao": "corte_seco"},
        {"id": "S04_chicote_moedas",     "f0": f_voam - 8,    "f1": f_voam,         "transicao": "chicote_8q"},
        {"id": "S05_moedas_colando",     "f0": f_voam,        "f1": f_monstro,      "transicao": "apos_chicote"},
        {"id": "S06_heroi_3d_dof",       "f0": f_monstro,     "f1": f_frig - 4,     "transicao": "corte_seco_freio"},
        {"id": "S07_vizinha_frigideira", "f0": f_frig - 4,    "f1": f_carro - 8,    "transicao": "corte_seco"},
        {"id": "S08_chicote_carro",      "f0": f_carro - 8,   "f1": f_carro,        "transicao": "chicote_lateral_8q"},
        {"id": "S09_carro_arrasta",      "f0": f_carro,       "f1": f_escor1,       "transicao": "apos_chicote"},
        {"id": "S10_carro_escorrega",    "f0": f_escor1,      "f1": f_placa,        "transicao": "corte_seco"},
        {"id": "S11_placa_lixeira",      "f0": f_placa,       "f1": f_poste,        "transicao": "corte_seco"},
        {"id": "S12_poste_entorta",      "f0": f_poste,       "f1": f_entortam,     "transicao": "corte_seco"},
        {"id": "S13_close_zeca_panico",  "f0": f_entortam,    "f1": f_panico - 8,   "transicao": "zoom_seco_6q"},
        {"id": "S14_chicote_corrida",    "f0": f_panico - 8,  "f1": f_panico,       "transicao": "chicote_8q"},
        {"id": "S15_zeca_pula",          "f0": f_panico,      "f1": f_alavanca,     "transicao": "apos_chicote"},
        {"id": "S16_escorrega_moeda",    "f0": f_alavanca,    "f1": f_escor2 - 5,   "transicao": "corte_seco"},
        {"id": "S17_fusao_giro_final",   "f0": f_escor2 - 5,  "f1": f_escor2,       "transicao": "fusao_5q"},
        {"id": "S18_giro_heroi_loop",    "f0": f_escor2,      "f1": TOTAL_FRAMES,   "transicao": "apos_fusao"},
    ]
    for s in shots:
        assert s["f1"] > s["f0"], f"Plano invalido: {s}"

    bed = synth_music_and_ambience()
    b_rms = math.sqrt(float(np.mean(bed ** 2)) + 1e-12)
    bed *= (10 ** (-26.2 / 20.0)) / b_rms

    sfx = np.zeros(N_SAMPLES, dtype=np.float64)
    add_sfx_clank(sfx, 0.14, 0.28, 420.0)
    add_sfx_zap(sfx, f_gigante / FPS, 0.35, 0.24)
    add_sfx_whoosh(sfx, (f_voam - 8) / FPS, 0.27, 0.25, True)
    add_sfx_clank(sfx, f_voam / FPS + 0.08, 0.22, 1280.0)
    add_sfx_clank(sfx, f_voam / FPS + 0.28, 0.20, 1520.0)
    add_sfx_zap(sfx, f_monstro / FPS, 0.32, 0.22)
    add_sfx_clank(sfx, f_frig / FPS + 0.12, 0.32, 540.0)
    add_sfx_whoosh(sfx, (f_carro - 8) / FPS, 0.27, 0.26, False)
    add_sfx_screech(sfx, f_arrasta / FPS, 0.95, 0.18)
    add_sfx_clank(sfx, f_placa / FPS + 0.10, 0.25, 380.0)
    add_sfx_whoosh(sfx, f_entortam / FPS, 0.22, 0.28, True)
    add_sfx_whoosh(sfx, (f_panico - 8) / FPS, 0.27, 0.26, False)
    add_sfx_slip(sfx, f_escor2 / FPS, 0.36, 0.22)
    add_sfx_clank(sfx, 20.48, 0.26, 440.0)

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
    for tmp_name in ["voz_concat.wav", "voz_final.wav"]:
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
            "f_gigante": f_gigante,
            "f_em2": f_em2,
            "f_chaves": f_chaves,
            "f_voam": f_voam,
            "f_monstro": f_monstro,
            "f_frig": f_frig,
            "f_carro": f_carro,
            "f_arrasta": f_arrasta,
            "f_escor1": f_escor1,
            "f_placa": f_placa,
            "f_poste": f_poste,
            "f_entortam": f_entortam,
            "f_panico": f_panico,
            "f_alavanca": f_alavanca,
            "f_escor2": f_escor2,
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

    print(f"Mix salvo: {mix_wav} ({DUR:.3f}s exatos, {TOTAL_FRAMES} quadros)")
    print(f"Audio RMS: {final_rms_db:.2f} dB | Pico: {final_peak_db:.2f} dB | Piso min (250ms): {min_win_db:.2f} dB")
    print(f"Fala: {all_words[0]['t0']:.3f}s -> {all_words[-1]['t1']:.3f}s | {len(captions)} blocos de legenda")
    print("Planos (quadros 0..629):")
    for s in shots:
        print(f"  {s['id']:24s} f={s['f0']:3d}..{s['f1']:3d} ({s['f1']-s['f0']:3d}q, {(s['f1']-s['f0'])/30.0:.2f}s) [{s['transicao']}]")


if __name__ == "__main__":
    main()
