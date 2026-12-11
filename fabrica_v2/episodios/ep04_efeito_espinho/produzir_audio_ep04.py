#!/usr/bin/env python3
"""Pipeline de audio 100% gratuito (Gemini 3.8 Flash TTS Orus, ZERO ElevenLabs)
para a demo de validacao de 12s de ep04_efeito_espinho.

Modos:
  1. Padrao (com GEMINI_API_KEY no ambiente ou .env):
     Sintetiza narracao continua com gemini-3.8-flash-tts (speaker Orus, estilo ref01),
     alinha palavras com faster-whisper local, ajusta tempo para 12.00s exatos,
     mixa com cama leve urbana + SFX fisicos (carros, brilho do espinho, batidas, cinto)
     e masteriza em -14.2 LUFS / LRA <= 3.2 LU dual-mono -> audio/mix_final.wav + timestamps.json.
  2. --dry-run:
     Valida o payload exato do Gemini 3.8 Flash TTS (Orus) sem gastar API nem rede.
  3. --sfx-bed-only:
     Gera a trilha deterministica de cama urbana + SFX de 12.00s em audio/sfx_bed_demo.wav
     para validacao visual imediata quando GEMINI_API_KEY ainda nao foi fornecida.
"""
from __future__ import annotations

import argparse
import json
import pathlib
import subprocess
import sys
import wave
from typing import Any

import numpy as np

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2 import motor_audio_rea  # noqa: E402

SR = 48000
FPS = 30
DUR_ALVO_S = 12.0
TOTAL_FRAMES = int(round(DUR_ALVO_S * FPS))

AUDIO_DIR = EP_DIR / "audio"
ROTEIRO_PATH = EP_DIR / "roteiro.json"
TS_PATH = EP_DIR / "timestamps.json"

BLOCOS_OFICIAIS: list[str] = [
    "E se todo",
    "volante de carro",
    "tivesse um",
    "espinho de aço",
    "apontado pro",
    "seu peito?",
    "Os acidentes",
    "iam despencar.",
    "Imagina a cidade",
    "com os piores",
    "motoristas do Brasil.",
    "O chefe",
    "de trânsito",
    "já tinha tentado",
    "de tudo.",
    "Obrigou todo mundo",
    "a usar cinto...",
    "e as batidas",
    "continuaram",
    "iguais.",
]


def _save_mono_wav(path: pathlib.Path, samples: np.ndarray, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(samples, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def gerar_cama_e_sfx_12s(out_wav: pathlib.Path) -> pathlib.Path:
    """Gera cama urbana diurna limpa + SFX sincronizados para os 12s da demo."""
    n = TOTAL_FRAMES * (SR // FPS)
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(40412)

    # Cama leve ritmica de comedia urbana (sub pulso limpo + ar urbano filtrado, sem mascarar voz)
    bpm = 122.0
    beat_phase = (t * bpm / 60.0) % 1.0
    kick = np.exp(-beat_phase * 26.0) * np.sin(2.0 * np.pi * (92.0 * np.exp(-beat_phase * 8.0) + 46.0) * t)
    bass_notes = [110.0, 110.0, 130.81, 146.83, 110.0, 164.81, 146.83, 130.81]
    note_idx = (np.floor(t * bpm / 60.0).astype(int)) % len(bass_notes)
    freq_arr = np.array([bass_notes[i] for i in note_idx], dtype=np.float64)
    phase_acc = np.cumsum(2.0 * np.pi * freq_arr / SR)
    pluck = np.exp(-((t * bpm / 60.0) % 0.5) * 14.0) * np.sin(phase_acc)

    # Ambiente de rua bem sutil (ruido filtrado suave)
    raw_noise = rng.standard_normal(n)
    street_air = np.convolve(raw_noise, np.ones(40) / 40.0, mode="same") * 0.045

    sig = 0.14 * kick + 0.09 * pluck + street_air

    def add_event(t_start: float, dur: float, fn) -> None:
        i0 = int(round(t_start * SR))
        ln = int(round(dur * SR))
        if i0 >= n or ln <= 0:
            return
        i1 = min(n, i0 + ln)
        tt = np.arange(i1 - i0, dtype=np.float64) / SR
        sig[i0:i1] += fn(tt, i1 - i0, dur)

    # 0.25s: carros cortando rapido na avenida (whoosh duplo)
    add_event(
        0.20, 0.55,
        lambda tt, ln, d: 0.28 * np.sin(np.pi * tt / d) * np.convolve(rng.standard_normal(ln), np.ones(18) / 18.0, mode="same"),
    )
    # 1.80s: corte seco + brilho metalico do espinho no volante
    add_event(
        1.82, 0.42,
        lambda tt, ln, d: 0.26 * np.exp(-tt * 9.0) * (np.sin(2.0 * np.pi * 1760.0 * tt) + 0.5 * np.sin(2.0 * np.pi * 2637.0 * tt)),
    )
    # 4.00s: corte para cidade + buzina curta ao longe
    add_event(
        4.35, 0.24,
        lambda tt, ln, d: 0.16 * np.sin(np.pi * tt / d) * (np.sin(2.0 * np.pi * 415.0 * tt) + 0.7 * np.sin(2.0 * np.pi * 523.0 * tt)),
    )
    # 6.55s: freada + batida de carros atras do chefe de transito
    add_event(
        6.30, 0.36,
        lambda tt, ln, d: 0.18 * np.sin(np.pi * tt / d) * np.sin(2.0 * np.pi * (1450.0 - 420.0 * tt) * tt),
    )
    add_event(
        6.65, 0.48,
        lambda tt, ln, d: 0.45 * np.exp(-tt * 10.0) * (
            np.sin(2.0 * np.pi * (120.0 * np.exp(-tt * 6.0) + 38.0) * tt)
            + 0.75 * np.convolve(rng.standard_normal(ln), np.ones(6) / 6.0, mode="same")
        ),
    )
    # 9.05s: clique metalico seco do cinto travando
    add_event(
        9.05, 0.14,
        lambda tt, ln, d: 0.36 * np.exp(-tt * 42.0) * (np.sin(2.0 * np.pi * 1950.0 * tt) + 0.6 * rng.standard_normal(ln)),
    )
    # 9.40s: aceleracao do motor
    add_event(
        9.40, 0.85,
        lambda tt, ln, d: 0.18 * np.sin(np.pi * tt / d) * np.sin(2.0 * np.pi * (85.0 * tt + 65.0 * tt * tt)),
    )
    # 10.15s: segunda batida de carros no fundo
    add_event(
        10.15, 0.50,
        lambda tt, ln, d: 0.42 * np.exp(-tt * 9.5) * (
            np.sin(2.0 * np.pi * (115.0 * np.exp(-tt * 5.0) + 40.0) * tt)
            + 0.70 * np.convolve(rng.standard_normal(ln), np.ones(6) / 6.0, mode="same")
        ),
    )

    # Fade-in 80ms e fade-out 180ms
    fi = min(n, int(0.08 * SR))
    fo = min(n, int(0.18 * SR))
    sig[:fi] *= np.linspace(0.0, 1.0, fi)
    sig[-fo:] *= np.linspace(1.0, 0.0, fo)

    raw_tmp = out_wav.with_suffix(".raw.wav")
    _save_mono_wav(raw_tmp, sig, SR)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_tmp),
            "-af", "highpass=f=45,lowpass=f=6500,equalizer=f=1200:t=q:w=0.9:g=-5.0,pan=stereo|c0=c0|c1=c0",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out_wav),
        ],
        check=True,
    )
    raw_tmp.unlink(missing_ok=True)
    return out_wav


def _construir_blocos_de_palavras(palavras: list[dict[str, Any]], dur_s: float) -> list[dict[str, Any]]:
    """Mapeia os blocos oficiais de 1..3 palavras sobre os timestamps reais do Whisper."""
    if not palavras:
        ts_atual = json.loads(TS_PATH.read_text(encoding="utf-8"))
        return ts_atual.get("blocos_legenda") or ts_atual.get("blocos", [])

    contagens = [len(b.split()) for b in BLOCOS_OFICIAIS]
    total_esperado = sum(contagens)
    n_real = len(palavras)
    blocos: list[dict[str, Any]] = []
    acc = 0
    for idx, (texto, qtd) in enumerate(zip(BLOCOS_OFICIAIS, contagens)):
        i0 = min(n_real - 1, int(round(acc * n_real / max(1, total_esperado))))
        acc += qtd
        i1 = min(n_real - 1, max(i0, int(round(acc * n_real / max(1, total_esperado))) - 1))
        t0 = 0.0 if idx == 0 else float(palavras[i0].get("t0", 0.0))
        t1 = dur_s if idx == len(BLOCOS_OFICIAIS) - 1 else float(palavras[i1].get("t1", t0 + 0.35))
        if blocos and t0 < blocos[-1]["t1"]:
            t0 = blocos[-1]["t1"]
        if t1 <= t0 + 0.08:
            t1 = min(dur_s, t0 + 0.25)
        blocos.append({"texto": texto, "t0": round(t0, 3), "t1": round(t1, 3)})

    # Garante continuidade limpa sem buracos de legenda
    for i in range(len(blocos) - 1):
        blocos[i]["t1"] = blocos[i + 1]["t0"]
    blocos[-1]["t1"] = round(dur_s, 3)
    return blocos


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audio 100% gratuito Gemini 3.8 Flash TTS (Orus) para EP04 demo 12s.")
    parser.add_argument("--dry-run", action="store_true", help="Valida payload Gemini Orus sem chamar rede.")
    parser.add_argument("--sfx-bed-only", action="store_true", help="Gera apenas cama + SFX de 12s para previa visual.")
    args = parser.parse_args(argv)

    roteiro = json.loads(ROTEIRO_PATH.read_text(encoding="utf-8"))
    texto = str(roteiro["texto"])

    if args.dry_run:
        res = motor_audio_rea.sintetizar_gemini_tts(
            texto,
            speaker="Orus",
            estilo="ref01",
            dry_run=True,
            repo_root=REPO_ROOT,
        )
        print(json.dumps(res, ensure_ascii=False, indent=2))
        return 0

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    bed_wav = gerar_cama_e_sfx_12s(AUDIO_DIR / "sfx_bed_demo.wav")
    if args.sfx_bed_only:
        print(f"[EP04] Cama + SFX 12s gerados em {bed_wav}")
        return 0

    # Producao oficial: 100% Gemini 3.8 Flash TTS (Orus), ZERO ElevenLabs
    voz_bruta = AUDIO_DIR / "voz_bruta.wav"
    synth = motor_audio_rea.sintetizar_gemini_tts(
        texto,
        wav_out=voz_bruta,
        speaker="Orus",
        estilo="ref01",
        dry_run=False,
        repo_root=REPO_ROOT,
    )
    dur_raw = float(synth["duracao_s"])
    print(f"[EP04] Gemini Orus sintetizado: dur_raw={dur_raw:.3f}s")

    # Etapa 1: EQ vocal + limpeza de pausas longas (mantendo respiros naturais)
    voz_limpa = AUDIO_DIR / "voz_limpa_tmp.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(voz_bruta),
            "-af",
            "highpass=f=70,equalizer=f=125:t=q:w=1.1:g=1.8,equalizer=f=320:t=q:w=1.2:g=-1.2,"
            "equalizer=f=5500:t=q:w=1.4:g=-1.5,"
            "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-40dB:"
            "stop_periods=-1:stop_duration=0.16:stop_threshold=-36dB:window=0.02,"
            "acompressor=threshold=-20dB:ratio=3.0:attack=8:release=85:makeup=2.0,"
            "pan=mono|c0=0.5*c0+0.5*c1",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(voz_limpa),
        ],
        check=True,
    )
    dur_limpa = float(motor_audio_rea.ffprobe_info(voz_limpa)["duracao_ffprobe_s"])
    atempo = max(0.86, min(1.28, dur_limpa / 11.70))
    print(f"[EP04] Pos-silenceremove: dur_limpa={dur_limpa:.3f}s -> atempo={atempo:.4f}")

    # Etapa 2: Ajusta ritmo suave para 12.00s exatos com fades suaves (sem corte seco)
    voz_master = AUDIO_DIR / "voz_master.wav"
    dur_pos_tempo = min(DUR_ALVO_S - 0.12, dur_limpa / atempo)
    fade_out_st = max(0.2, dur_pos_tempo - 0.10)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(voz_limpa),
            "-af",
            f"atempo={atempo:.4f},afade=t=in:st=0:d=0.055,"
            f"afade=t=out:st={fade_out_st:.3f}:d=0.10,"
            f"apad=whole_dur={DUR_ALVO_S:.3f},atrim=0:{DUR_ALVO_S:.3f}",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(voz_master),
        ],
        check=True,
    )
    voz_limpa.unlink(missing_ok=True)

    # Mixa com cama+SFX via ducking sidechain leve + loudnorm Lote 01 (-14.2 LUFS, LRA 3.0) + fade final 200ms
    mix_final = AUDIO_DIR / "mix_final.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(voz_master),
            "-i", str(bed_wav),
            "-filter_complex",
            "[1:a]pan=mono|c0=0.5*c0+0.5*c1,volume=-13dB[bed];"
            "[0:a]asplit=2[v_mix][v_sc];"
            "[bed][v_sc]sidechaincompress=threshold=0.03:ratio=3.5:attack=15:release=140[bed_duck];"
            "[v_mix][bed_duck]amix=inputs=2:duration=first:normalize=0,"
            "pan=stereo|c0=c0|c1=c0,loudnorm=I=-14.2:LRA=3.0:TP=-1.4,"
            f"afade=t=in:st=0:d=0.04,afade=t=out:st={DUR_ALVO_S - 0.20:.3f}:d=0.20",
            "-t", f"{DUR_ALVO_S:.3f}",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(mix_final),
        ],
        check=True,
    )

    # Alinhamento real palavra a palavra com faster-whisper local
    alinh = motor_audio_rea.alinhar_whisper_local(voz_master, idioma="pt")
    blocos = _construir_blocos_de_palavras(alinh.get("palavras", []), DUR_ALVO_S)

    ts_payload = {
        "titulo": roteiro["titulo"],
        "episodio_id": roteiro["episodio_id"],
        "engine": "threejs",
        "modo": "3d",
        "fps": FPS,
        "duracao_s": DUR_ALVO_S,
        "total_frames": TOTAL_FRAMES,
        "tts": {
            "provider": "gemini",
            "model": "gemini-3.8-flash-tts",
            "speaker": "Orus",
            "estilo": "ref01",
            "creditos_elevenlabs": 0,
        },
        "destaques": [],
        "legenda_config": {
            "linha_unica": True,
            "dist_base_pct": 16.5,
            "y_baseline_ratio": 0.848,
            "cor_texto": "#FFFFFF",
            "cor_contorno": "#000000",
        },
        "blocos": [],
        "blocos_legenda": blocos,
    }
    TS_PATH.write_text(json.dumps(ts_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"[EP04] Audio Orus pronto: {mix_final} | blocos={len(blocos)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
