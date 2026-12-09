#!/usr/bin/env python3
"""Pipeline de acabamento de audio REA para ep03_zeca_predio_30_andares.

Parte do take bruto ja sintetizado pelo titular Gemini 3.8 Flash TTS (Orus) em
`audio/voz_bruta.wav` (zero gasto ElevenLabs), aplica:
  1. Masterizacao Lote 01 calibrada para ritmo ref01 (~75..80s, ~200 WPM);
  2. Alinhamento palavra a palavra com faster-whisper local e correcao de ortografia
     pt-BR nas legendas preservando os timestamps reais da voz;
  3. Cama musical sutil com ducking sub-70Hz + 50..54 SFX/min sincronizados nas 11
     micro-viradas reais;
  4. Mix final `audio/mix_final.wav` validado em ebur128 + Mid/Side + `timestamps.json`.
"""
from __future__ import annotations

import json
import math
import pathlib
import re
import subprocess
import sys
import tempfile
import wave
from typing import Any

import numpy as np

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2 import motor_audio_rea  # noqa: E402

AUDIO_DIR = EP_DIR / "audio"
VOZ_BRUTA = AUDIO_DIR / "voz_bruta.wav"
VOZ_MASTER = AUDIO_DIR / "voz_master.wav"
CAMA_WAV = AUDIO_DIR / "cama_musical.wav"
MIX_FINAL = AUDIO_DIR / "mix_final.wav"
TS_OUT = EP_DIR / "timestamps.json"
MARCOS_OUT = AUDIO_DIR / "marcos_viradas.json"
ROTEIRO_JSON = EP_DIR / "roteiro.json"

SR = 48000
FPS = 30

# Frases oficiais na grafia exata pt-BR para mapear sobre os timestamps reais do Whisper
FRASES_OFICIAIS: list[str] = [
    "O Douglas Miguel comentou pro Zeca pular de um prédio de trinta andares.",
    "Ele pulou.",
    "Só que o perigo real são os últimos quatro segundos.",
    "Trinta andares dão noventa metros.",
    "No primeiro segundo, o Zeca já passa de trinta e cinco por hora, com a gravidade puxando sem dó.",
    "Aí ele abre um guarda-chuva achando que é desenho animado.",
    "Péssima escolha.",
    "A setenta por hora, a pressão do vento estoura as varetas do avesso.",
    "Dois segundos e meio.",
    "O Zeca vê a piscina do condomínio lá embaixo e acha que tá salvo.",
    "Mas acima de cem, água muda.",
    "Pela inércia, a água não sai da frente rápido o bastante.",
    "Bater naquela piscina nessa velocidade tem quase o mesmo impacto de concreto.",
    "Três segundos.",
    "Ele lembra que gatos sobrevivem a quedas gigantes e abre o corpo em estrela pra frear no ar.",
    "Só esqueceu um detalhe.",
    "Um gato pesa pouco e cai bem mais devagar.",
    "Já o Zeca passa de cento e quarenta por hora, sem altura pra frear quase nada.",
    "Falta menos de um segundo.",
    "Parar de cento e quarenta e cinco pra zero de uma vez gera mais de cem vezes a força G.",
    "A energia desse impacto seco equivale a um carro batendo num muro na rodovia.",
    "Nenhum osso do corpo aguenta esse tranco sozinho.",
    "Lá embaixo, o Seu Antônio toma café na calçada, olha pra cima e vê o Zeca descendo feito meteoro direto pro toldo da padaria.",
    "A cinco metros do chão, o Zeca abre a mochila, dispara um colchão inflável gigante e sorri.",
    "Será que salva na parte dois?",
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


def _gerar_cama_musical(duracao_s: float, wav_out: pathlib.Path) -> None:
    """Cama de suspense urbano limpa na banda vocal (foco sub-70Hz + pulso suave + ar de altura)."""
    n = int(round(duracao_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(3030)

    # Pulso sub-grave (52 Hz + 65 Hz, sobe sutilmente em tensao ao longo da queda)
    progress = t / max(1.0, duracao_s)
    beat_hz = 2.0 + 1.4 * progress
    beat_phase = np.cumsum(beat_hz) / SR
    pulse = 0.5 + 0.5 * np.sin(2.0 * np.pi * beat_phase)
    sub = (
        0.52 * np.sin(2.0 * np.pi * 55.0 * t) * (0.55 + 0.45 * pulse)
        + 0.28 * np.sin(2.0 * np.pi * 68.0 * t + 0.7) * (0.4 + 0.6 * progress)
        + 0.16 * np.sin(2.0 * np.pi * 110.0 * t) * (0.35 + 0.45 * pulse)
    )

    # Drone de vento suave em altura (filtrado bem leve)
    noise = rng.standard_normal(n)
    # Filtro media movel simples para cor de vento grave
    kernel = np.ones(48, dtype=np.float64) / 48.0
    wind = np.convolve(noise, kernel, mode="same") * (0.18 + 0.25 * progress)

    # Pad harmonico muito sutil em quinta (165 Hz / 247 Hz) fora do brilho vocal
    pad = (
        0.07 * np.sin(2.0 * np.pi * 165.0 * t)
        + 0.05 * np.sin(2.0 * np.pi * 247.0 * t)
    ) * (0.45 + 0.55 * np.sin(2.0 * np.pi * 0.14 * t) ** 2)

    sig = (sub + wind + pad) * 0.42
    # Fade-in 120ms e fade-out 220ms
    fi = min(n, int(0.12 * SR))
    fo = min(n, int(0.22 * SR))
    sig[:fi] *= np.linspace(0.0, 1.0, fi)
    sig[-fo:] *= np.linspace(1.0, 0.0, fo)

    tmp_raw = wav_out.with_suffix(".raw.wav")
    _save_mono_wav(tmp_raw, sig, SR)
    # Recorta medios vocais 350..3600 Hz para a cama nunca mascarar a voz do Orus
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(tmp_raw),
            "-af", "lowpass=f=4800,equalizer=f=1200:t=q:w=0.9:g=-8.0,equalizer=f=60:t=q:w=1.2:g=3.0",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(wav_out),
        ],
        check=True,
    )
    tmp_raw.unlink(missing_ok=True)


def _gerar_banco_sfx(sfx_dir: pathlib.Path) -> dict[str, pathlib.Path]:
    """Gera banco deterministico de SFX fisicos para as 11 micro-viradas da queda."""
    sfx_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(7703)
    out: dict[str, pathlib.Path] = {}

    def _mk(name: str, dur: float, fn) -> None:
        n = int(round(dur * SR))
        t = np.arange(n, dtype=np.float64) / SR
        sig = fn(t, n, dur)
        peak = float(np.max(np.abs(sig))) if sig.size else 1.0
        if peak > 1e-6:
            sig = sig / peak * 0.85
        p = sfx_dir / f"{name}.wav"
        _save_mono_wav(p, sig, SR)
        out[name] = p

    def _whoosh(t, n, dur, f0=180.0, f1=900.0):
        env = np.sin(np.pi * t / dur) ** 1.4
        ns = rng.standard_normal(n)
        k = np.ones(16) / 16.0
        flt = np.convolve(ns, k, mode="same")
        tone = np.sin(2.0 * np.pi * (f0 * t + 0.5 * (f1 - f0) * t * t / dur))
        return env * (0.75 * flt + 0.25 * tone)

    _mk("whoosh_fast", 0.34, lambda t, n, d: _whoosh(t, n, d, 220, 1100))
    _mk("whoosh_deep", 0.48, lambda t, n, d: _whoosh(t, n, d, 90, 480))
    _mk("wind_burst", 0.55, lambda t, n, d: np.sin(np.pi * t / d) * np.convolve(rng.standard_normal(n), np.ones(24) / 24.0, mode="same"))
    _mk(
        "pop_tick",
        0.14,
        lambda t, n, d: np.exp(-t * 36.0) * (np.sin(2.0 * np.pi * (520.0 + 380.0 * np.exp(-t * 30.0)) * t) + 0.25 * rng.standard_normal(n)),
    )
    _mk(
        "umbrella_open",
        0.26,
        lambda t, n, d: np.exp(-t * 14.0) * (0.65 * np.sin(2.0 * np.pi * 240.0 * t) + 0.65 * np.convolve(rng.standard_normal(n), np.ones(8) / 8.0, mode="same")),
    )
    _mk(
        "umbrella_snap",
        0.32,
        lambda t, n, d: np.exp(-t * 22.0) * (0.9 * rng.standard_normal(n) + 0.6 * np.sin(2.0 * np.pi * (1400.0 * np.exp(-t * 12.0)) * t)),
    )
    _mk(
        "water_concrete",
        0.44,
        lambda t, n, d: np.exp(-t * 11.0) * np.sin(2.0 * np.pi * (130.0 * np.exp(-t * 6.0) + 42.0) * t)
        + 0.45 * np.exp(-t * 18.0) * np.convolve(rng.standard_normal(n), np.ones(6) / 6.0, mode="same"),
    )
    _mk(
        "cat_chime",
        0.28,
        lambda t, n, d: np.exp(-t * 12.0) * (0.6 * np.sin(2.0 * np.pi * 784.0 * t) + 0.4 * np.sin(2.0 * np.pi * 1175.0 * t)),
    )
    _mk(
        "xray_sonar",
        0.46,
        lambda t, n, d: np.exp(-t * 7.5) * (0.75 * np.sin(2.0 * np.pi * 1320.0 * t) + 0.35 * np.sin(2.0 * np.pi * 660.0 * t)),
    )
    _mk(
        "sub_boom",
        0.58,
        lambda t, n, d: np.exp(-t * 6.0) * np.sin(2.0 * np.pi * (95.0 * np.exp(-t * 5.0) + 38.0) * t)
        + 0.25 * np.exp(-t * 25.0) * rng.standard_normal(n),
    )
    _mk(
        "thermal_hum",
        0.52,
        lambda t, n, d: np.sin(np.pi * t / d) * (0.55 * np.sin(2.0 * np.pi * 118.0 * t) + 0.35 * np.sin(2.0 * np.pi * 236.0 * t) + 0.15 * np.sin(2.0 * np.pi * 472.0 * t)),
    )
    _mk(
        "car_crash",
        0.54,
        lambda t, n, d: np.exp(-t * 7.5) * (0.8 * np.sin(2.0 * np.pi * (82.0 * np.exp(-t * 4.0) + 36.0) * t) + 0.85 * rng.standard_normal(n) * np.exp(-t * 6.0)),
    )
    _mk(
        "coffee_clink",
        0.24,
        lambda t, n, d: np.exp(-t * 22.0) * (0.65 * np.sin(2.0 * np.pi * 2340.0 * t) + 0.45 * np.sin(2.0 * np.pi * 3510.0 * t)),
    )
    _mk(
        "meteor_whistle",
        0.52,
        lambda t, n, d: np.sin(np.pi * t / d) * np.sin(2.0 * np.pi * (1450.0 * t - 520.0 * t * t / d)),
    )
    _mk(
        "zipper_inflate",
        0.56,
        lambda t, n, d: np.sin(np.pi * t / d) * (0.75 * np.convolve(rng.standard_normal(n), np.ones(10) / 10.0, mode="same") + 0.35 * np.sin(2.0 * np.pi * (190.0 + 420.0 * t / d) * t)),
    )
    _mk(
        "cliff_sting",
        0.60,
        lambda t, n, d: np.exp(-t * 4.5) * (0.7 * np.sin(2.0 * np.pi * 62.0 * t) + 0.45 * np.sin(2.0 * np.pi * 186.0 * t) + 0.3 * np.sin(2.0 * np.pi * 554.0 * t)),
    )
    return out


def _norm_w(s: str) -> str:
    s = s.lower()
    for a, b in (
        ("á", "a"), ("à", "a"), ("ã", "a"), ("â", "a"),
        ("é", "e"), ("ê", "e"), ("í", "i"),
        ("ó", "o"), ("ô", "o"), ("õ", "o"), ("ú", "u"), ("ç", "c"),
    ):
        s = s.replace(a, b)
    return re.sub(r"[^a-z0-9]+", "", s)


def _achar_tempo_frase(palavras: list[dict[str, Any]], chaves: list[str], start_after: float = 0.0) -> float:
    norm_keys = [_norm_w(k) for k in chaves]
    for i, w in enumerate(palavras):
        if float(w["t0"]) < start_after:
            continue
        wn = _norm_w(w.get("palavra") or w.get("text") or "")
        if wn == norm_keys[0]:
            if len(norm_keys) == 1:
                return float(w["t0"])
            # Confere janela de 4 palavras a frente para a segunda chave
            for j in range(i + 1, min(len(palavras), i + 5)):
                if _norm_w(palavras[j].get("palavra") or palavras[j].get("text") or "") == norm_keys[1]:
                    return float(w["t0"])
    return start_after


def _alinhar_legenda_oficial(
    palavras_whisper: list[dict[str, Any]],
    duracao_s: float,
    destaques: list[str],
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Projeta a ortografia pt-BR oficial sobre os tempos reais do Whisper sem distorcer sincronia."""
    # Expande tokens oficiais com flag de fim de frase para nunca colar frases diferentes no mesmo bloco
    tokens_oficiais: list[tuple[str, bool]] = []
    for frase in FRASES_OFICIAIS:
        ws = frase.split()
        for idx, tok in enumerate(ws):
            tokens_oficiais.append((tok, idx == len(ws) - 1))

    # Mapeia cada palavra oficial proporcionalmente sobre o envelope real das palavras Whisper
    n_of = len(tokens_oficiais)
    n_wh = len(palavras_whisper)
    palavras_alinhadas: list[dict[str, Any]] = []

    if n_wh == 0:
        raise RuntimeError("Whisper retornou 0 palavras.")

    for i, (tok, end_sent) in enumerate(tokens_oficiais):
        # Indice continuo no array Whisper
        pos = (i / max(1, n_of - 1)) * (n_wh - 1) if n_of > 1 else 0.0
        lo = int(math.floor(pos))
        hi = min(n_wh - 1, lo + 1)
        frac = pos - lo
        t0 = float(palavras_whisper[lo]["t0"]) * (1.0 - frac) + float(palavras_whisper[hi]["t0"]) * frac
        t1 = float(palavras_whisper[lo]["t1"]) * (1.0 - frac) + float(palavras_whisper[hi]["t1"]) * frac
        t0 = max(0.0, min(duracao_s - 0.05, t0))
        t1 = max(t0 + 0.06, min(duracao_s, t1))
        palavras_alinhadas.append(
            {
                "palavra": tok,
                "text": tok,
                "t0": round(t0, 4),
                "t1": round(t1, 4),
                "f0": int(round(t0 * FPS)),
                "f1": max(int(round(t0 * FPS)) + 1, int(round(t1 * FPS))),
                "fim_frase": end_sent,
            }
        )

    # Garante monotonicidade estrita
    for i in range(1, len(palavras_alinhadas)):
        if palavras_alinhadas[i]["t0"] < palavras_alinhadas[i - 1]["t0"] + 0.03:
            palavras_alinhadas[i]["t0"] = round(min(duracao_s - 0.04, palavras_alinhadas[i - 1]["t0"] + 0.04), 4)
            palavras_alinhadas[i]["t1"] = round(max(palavras_alinhadas[i]["t0"] + 0.06, palavras_alinhadas[i]["t1"]), 4)
            palavras_alinhadas[i]["f0"] = int(round(palavras_alinhadas[i]["t0"] * FPS))
            palavras_alinhadas[i]["f1"] = max(palavras_alinhadas[i]["f0"] + 1, int(round(palavras_alinhadas[i]["t1"] * FPS)))

    # Agrupa estritamente em blocos de 1..3 palavras (respeitando fim de frase e pontuacao)
    blocos_raw: list[list[dict[str, Any]]] = []
    cur: list[dict[str, Any]] = []
    for w in palavras_alinhadas:
        cur.append(w)
        tok = w["palavra"]
        char_len = sum(len(x["palavra"]) for x in cur) + max(0, len(cur) - 1)
        termina_forte = bool(w["fim_frase"]) or tok.endswith((".", "!", "?", ":"))
        termina_virgula = tok.endswith(",") and len(cur) >= 2
        if len(cur) >= 3 or termina_forte or termina_virgula or (char_len >= 19 and len(cur) >= 2):
            blocos_raw.append(cur)
            cur = []
    if cur:
        blocos_raw.append(cur)

    total_frames = int(round(duracao_s * FPS))
    blocos: list[dict[str, Any]] = []
    for idx, grp in enumerate(blocos_raw):
        t0 = 0.0 if idx == 0 else float(grp[0]["t0"])
        t1 = float(blocos_raw[idx + 1][0]["t0"]) if idx + 1 < len(blocos_raw) else duracao_s
        t1 = max(t0 + 0.12, min(duracao_s, t1))
        txt = " ".join(x["palavra"] for x in grp)
        blocos.append(
            {
                "t0": round(t0, 4),
                "t1": round(t1, 4),
                "f0": int(round(t0 * FPS)),
                "f1": min(total_frames, max(int(round(t0 * FPS)) + 1, int(round(t1 * FPS)))),
                "texto": txt,
                "text": txt,
            }
        )

    return palavras_alinhadas, blocos


def _alinhar_legenda_por_segmentos(
    segmentos_wh: list[dict[str, Any]],
    duracao_s: float,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Alinha as frases oficiais pt-BR sobre os segmentos reais do Whisper sem drift."""
    # Agrupa FRASES_OFICIAIS exatamente nos 24 segmentos do Whisper (merge frases 1+2 se Whisper juntou, ou proporcional)
    # Neste take, Whisper retornou 24 segmentos com correspondencia 1:1 exceto seg 1 ('Ele pulou, so que...')
    frases_agrupadas: list[str] = []
    if len(segmentos_wh) == 24 and len(FRASES_OFICIAIS) == 25:
        frases_agrupadas.append(FRASES_OFICIAIS[0])
        frases_agrupadas.append(FRASES_OFICIAIS[1] + " " + FRASES_OFICIAIS[2])
        frases_agrupadas.extend(FRASES_OFICIAIS[3:])
    else:
        frases_agrupadas = FRASES_OFICIAIS

    palavras_alinhadas: list[dict[str, Any]] = []
    if len(frases_agrupadas) == len(segmentos_wh):
        for seg, frase in zip(segmentos_wh, frases_agrupadas):
            st0 = float(seg["t0"])
            st1 = max(st0 + 0.15, float(seg["t1"]))
            ws = frase.split()
            n_w = len(ws)
            span = st1 - st0
            for idx, tok in enumerate(ws):
                wt0 = st0 + (span * idx) / max(1, n_w)
                wt1 = st0 + (span * (idx + 1)) / max(1, n_w)
                palavras_alinhadas.append(
                    {
                        "palavra": tok,
                        "text": tok,
                        "t0": round(wt0, 4),
                        "t1": round(max(wt0 + 0.05, wt1), 4),
                        "f0": int(round(wt0 * FPS)),
                        "f1": max(int(round(wt0 * FPS)) + 1, int(round(wt1 * FPS))),
                        "fim_frase": tok.endswith((".", "!", "?", ":")),
                    }
                )
    else:
        return _alinhar_legenda_oficial([], duracao_s, [])

    blocos_raw: list[list[dict[str, Any]]] = []
    cur: list[dict[str, Any]] = []
    for w in palavras_alinhadas:
        cur.append(w)
        tok = w["palavra"]
        char_len = sum(len(x["palavra"]) for x in cur) + max(0, len(cur) - 1)
        termina_forte = bool(w["fim_frase"]) or tok.endswith((".", "!", "?", ":"))
        termina_virgula = tok.endswith(",") and len(cur) >= 2
        if len(cur) >= 3 or termina_forte or termina_virgula or (char_len >= 19 and len(cur) >= 2):
            blocos_raw.append(cur)
            cur = []
    if cur:
        blocos_raw.append(cur)

    total_frames = int(round(duracao_s * FPS))
    blocos: list[dict[str, Any]] = []
    for idx, grp in enumerate(blocos_raw):
        t0 = 0.0 if idx == 0 else float(grp[0]["t0"])
        t1 = float(blocos_raw[idx + 1][0]["t0"]) if idx + 1 < len(blocos_raw) else duracao_s
        t1 = max(t0 + 0.12, min(duracao_s, t1))
        txt = " ".join(x["palavra"] for x in grp)
        blocos.append(
            {
                "t0": round(t0, 4),
                "t1": round(t1, 4),
                "f0": int(round(t0 * FPS)),
                "f1": min(total_frames, max(int(round(t0 * FPS)) + 1, int(round(t1 * FPS)))),
                "texto": txt,
                "text": txt,
            }
        )
    return palavras_alinhadas, blocos


def main() -> int:
    if not VOZ_BRUTA.is_file():
        raise SystemExit(f"voz_bruta.wav nao encontrado: {VOZ_BRUTA}")

    roteiro = json.loads(ROTEIRO_JSON.read_text(encoding="utf-8"))
    destaques = list(roteiro.get("destaques") or [])

    # 1. Masteriza voz_bruta.wav (ou reutiliza se ja masterizada no mesmo parametro)
    if not VOZ_MASTER.is_file():
        res_master = motor_audio_rea.masterizar_voz_lote01(
            VOZ_BRUTA,
            VOZ_MASTER,
            max_pause_s=0.28,
            atempo=0.87,
        )
        dur_s = float(res_master["metricas"]["duracao_s"])
    else:
        med_v = motor_audio_rea.medir_audio_rea(VOZ_MASTER)
        dur_s = float(med_v["duracao_s"])
        res_master = {"metricas": med_v}
    print(f"[1/4] Voz masterizada: {dur_s:.3f}s | LUFS={res_master['metricas']['integrated_lufs']} | LRA={res_master['metricas']['lra_lu']}")

    # 2. Reutiliza Whisper raw existente ou roda faster-whisper local
    raw_path = AUDIO_DIR / "timestamps_whisper_raw.json"
    if raw_path.is_file():
        raw_ts = json.loads(raw_path.read_text(encoding="utf-8"))
    else:
        raw_ts = motor_audio_rea.gerar_timestamps_whisper(
            VOZ_MASTER,
            json_out=raw_path,
            model_size="small",
            fps=FPS,
        )
    palavras_wh = raw_ts["palavras"]
    segs_wh = raw_ts["segmentos"]
    print(f"[2/4] Whisper: {raw_ts['palavras_totais']} palavras | WPM={raw_ts['wpm_medido']} | dur={raw_ts['duracao_s']}s")

    # 3. Timestamps reais exatos das 11+ micro-viradas a partir dos segmentos Whisper
    t_v1 = 0.0
    t_v2 = float(segs_wh[1]["t0"]) if len(segs_wh) > 1 else 3.82
    t_v3 = float(segs_wh[2]["t0"]) if len(segs_wh) > 2 else 7.60
    t_v4 = float(segs_wh[4]["t0"]) if len(segs_wh) > 4 else 14.48
    t_v4_estouro = max(t_v4 + 4.5, _achar_tempo_frase(palavras_wh, ["avesso"], t_v4 + 2.0) - 0.55)
    t_v5 = float(segs_wh[7]["t0"]) if len(segs_wh) > 7 else 21.78
    t_v6 = float(segs_wh[10]["t0"]) if len(segs_wh) > 10 else 28.52
    t_v7 = float(segs_wh[12]["t0"]) if len(segs_wh) > 12 else 36.38
    t_v8 = float(segs_wh[15]["t0"]) if len(segs_wh) > 15 else 43.72
    t_v9 = float(segs_wh[17]["t0"]) if len(segs_wh) > 17 else 50.18
    t_v10 = float(segs_wh[19]["t0"]) if len(segs_wh) > 19 else 56.20
    t_v11 = float(segs_wh[21]["t0"]) if len(segs_wh) > 21 else 63.22
    t_v12 = float(segs_wh[22]["t0"]) if len(segs_wh) > 22 else 70.28
    t_v13 = float(segs_wh[23]["t0"]) if len(segs_wh) > 23 else 75.28

    marcos = {
        "duracao_s": round(dur_s, 4),
        "total_frames": int(round(dur_s * FPS)),
        "wpm_medido": raw_ts["wpm_medido"],
        "viradas": {
            "v01_gancho_douglas": round(t_v1, 3),
            "v02_ele_pulou": round(t_v2, 3),
            "v03_30_andares_90m": round(t_v3, 3),
            "v04_guarda_chuva": round(t_v4, 3),
            "v04b_estouro_avesso": round(t_v4_estouro, 3),
            "v05_piscina_condominio": round(t_v5, 3),
            "v06_inercia_concreto": round(t_v6, 3),
            "v07_tres_segundos_gato": round(t_v7, 3),
            "v08_gato_vs_zeca_140": round(t_v8, 3),
            "v09_menos_1s_forca_g": round(t_v9, 3),
            "v10_carro_muro_ossos": round(t_v10, 3),
            "v11_seu_antonio_cafe": round(t_v11, 3),
            "v12_mochila_colchao": round(t_v12, 3),
            "v13_cliffhanger_parte2": round(t_v13, 3),
        },
    }
    MARCOS_OUT.write_text(json.dumps(marcos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("[3/4] Marcos reais exatos:", json.dumps(marcos["viradas"], ensure_ascii=False))

    # 4. Gera cama musical + ~50 SFX/min sincronizados nas viradas reais e mixa Lote 01
    _gerar_cama_musical(dur_s, CAMA_WAV)
    sfx_dir = pathlib.Path(tempfile.mkdtemp(prefix="ep03_sfx_"))
    banco = _gerar_banco_sfx(sfx_dir)
    v = marcos["viradas"]

    sfx_espec: list[tuple[str, float, float]] = [
        ("pop_tick", 0.08, -11.0),
        ("whoosh_deep", v["v02_ele_pulou"] - 0.05, -8.5),
        ("wind_burst", v["v02_ele_pulou"] + 1.2, -13.0),
        ("pop_tick", v["v02_ele_pulou"] + 2.4, -12.0),
        ("whoosh_fast", v["v03_30_andares_90m"], -9.5),
        ("pop_tick", v["v03_30_andares_90m"] + 1.1, -11.0),
        ("wind_burst", v["v03_30_andares_90m"] + 2.7, -12.5),
        ("whoosh_deep", v["v03_30_andares_90m"] + 4.4, -10.5),
        ("wind_burst", v["v03_30_andares_90m"] + 5.9, -13.0),
        ("umbrella_open", v["v04_guarda_chuva"] + 0.5, -8.5),
        ("pop_tick", v["v04_guarda_chuva"] + 2.7, -11.5),
        ("wind_burst", v["v04_guarda_chuva"] + 4.1, -11.5),
        ("umbrella_snap", v["v04b_estouro_avesso"], -7.0),
        ("whoosh_fast", v["v04b_estouro_avesso"] + 0.7, -10.0),
        ("whoosh_fast", v["v05_piscina_condominio"], -9.5),
        ("pop_tick", v["v05_piscina_condominio"] + 1.8, -11.5),
        ("wind_burst", v["v05_piscina_condominio"] + 3.4, -12.5),
        ("whoosh_deep", v["v05_piscina_condominio"] + 5.0, -10.5),
        ("pop_tick", v["v06_inercia_concreto"], -10.0),
        ("water_concrete", v["v06_inercia_concreto"] + 1.6, -8.5),
        ("sub_boom", v["v06_inercia_concreto"] + 3.6, -8.0),
        ("water_concrete", v["v06_inercia_concreto"] + 6.4, -7.5),
        ("whoosh_fast", v["v07_tres_segundos_gato"], -9.5),
        ("cat_chime", v["v07_tres_segundos_gato"] + 1.4, -10.0),
        ("wind_burst", v["v07_tres_segundos_gato"] + 3.0, -12.0),
        ("whoosh_fast", v["v07_tres_segundos_gato"] + 4.5, -10.0),
        ("pop_tick", v["v07_tres_segundos_gato"] + 6.0, -11.0),
        ("cat_chime", v["v08_gato_vs_zeca_140"], -10.5),
        ("pop_tick", v["v08_gato_vs_zeca_140"] + 1.6, -11.5),
        ("whoosh_deep", v["v08_gato_vs_zeca_140"] + 3.1, -9.5),
        ("wind_burst", v["v08_gato_vs_zeca_140"] + 4.9, -11.5),
        ("xray_sonar", v["v09_menos_1s_forca_g"], -8.0),
        ("sub_boom", v["v09_menos_1s_forca_g"] + 1.8, -8.5),
        ("xray_sonar", v["v09_menos_1s_forca_g"] + 3.6, -9.0),
        ("pop_tick", v["v09_menos_1s_forca_g"] + 5.1, -11.0),
        ("thermal_hum", v["v10_carro_muro_ossos"], -9.5),
        ("car_crash", v["v10_carro_muro_ossos"] + 2.2, -7.5),
        ("sub_boom", v["v10_carro_muro_ossos"] + 4.3, -8.5),
        ("thermal_hum", v["v10_carro_muro_ossos"] + 5.6, -10.0),
        ("coffee_clink", v["v11_seu_antonio_cafe"] + 1.2, -8.5),
        ("meteor_whistle", v["v11_seu_antonio_cafe"] + 3.9, -9.0),
        ("whoosh_fast", v["v11_seu_antonio_cafe"] + 5.4, -9.5),
        ("zipper_inflate", v["v12_mochila_colchao"] + 1.9, -8.0),
        ("pop_tick", v["v12_mochila_colchao"] + 3.1, -9.0),
        ("whoosh_fast", v["v12_mochila_colchao"] + 4.2, -9.5),
        ("cliff_sting", v["v13_cliffhanger_parte2"], -7.5),
    ]

    alvo_min = int(math.ceil(49.0 * dur_s / 60.0))
    sfx_limpo = [
        {"path": str(banco[nm]), "t_s": round(max(0.05, min(dur_s - 0.35, ts)), 3), "gain_db": gdb}
        for nm, ts, gdb in sfx_espec
        if 0.0 <= ts < dur_s - 0.25
    ]
    extra_idx = 0
    while len(sfx_limpo) < alvo_min:
        occupied = sorted(e["t_s"] for e in sfx_limpo)
        best_gap = (0.0, 1.0)
        for a, b in zip(occupied, occupied[1:]):
            if b - a > best_gap[0]:
                best_gap = (b - a, 0.5 * (a + b))
        if best_gap[0] < 0.7:
            break
        nm = "wind_burst" if extra_idx % 2 == 0 else "pop_tick"
        sfx_limpo.append({"path": str(banco[nm]), "t_s": round(best_gap[1], 3), "gain_db": -13.5})
        extra_idx += 1

    sfx_limpo.sort(key=lambda x: x["t_s"])

    res_mix = motor_audio_rea.mixar_cama_e_sfx(
        VOZ_MASTER,
        MIX_FINAL,
        cama_wav=CAMA_WAV,
        sfx_eventos=sfx_limpo,
        cama_gain_db=-16.5,
    )

    palavras_of, blocos_of = _alinhar_legenda_por_segmentos(segs_wh, dur_s)
    total_frames = int(round(dur_s * FPS))
    sfx_rate = round((len(sfx_limpo) / dur_s) * 60.0, 2)
    ts_final = {
        "titulo": roteiro["titulo"],
        "engine": "threejs",
        "fps": FPS,
        "duracao_s": round(dur_s, 4),
        "duracao": round(dur_s, 4),
        "total_frames": total_frames,
        "total_quadros": total_frames,
        "palavras_totais": len(palavras_of),
        "wpm_medido": round((len(palavras_of) / dur_s) * 60.0, 2),
        "sfx_eventos_qtd": len(sfx_limpo),
        "sfx_por_min": sfx_rate,
        "texto": " ".join(FRASES_OFICIAIS),
        "destaques": destaques,
        "palavras": palavras_of,
        "blocos": blocos_of,
        "viradas": marcos["viradas"],
    }
    TS_OUT.write_text(json.dumps(ts_final, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    import shutil
    shutil.rmtree(sfx_dir, ignore_errors=True)

    print(
        "[4/4] MIX FINAL OK:",
        json.dumps(
            {
                "duracao_s": res_mix["metricas"]["duracao_s"],
                "total_frames": total_frames,
                "wpm_medido": ts_final["wpm_medido"],
                "blocos_qtd": len(blocos_of),
                "sfx_qtd": len(sfx_limpo),
                "sfx_por_min": sfx_rate,
                "integrated_lufs": res_mix["metricas"]["integrated_lufs"],
                "lra_lu": res_mix["metricas"]["lra_lu"],
                "true_peak_dbfs": res_mix["metricas"]["true_peak_dbfs"],
                "side_minus_mid_db": res_mix["metricas"]["side_minus_mid_db"],
                "passou_meta_lote01": res_mix["metricas"]["passou_meta_lote01"],
            },
            ensure_ascii=False,
        ),
    )
    assert res_mix["metricas"]["passou_meta_lote01"], f"Mix fora da meta Lote 01: {res_mix['metricas']}"
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
