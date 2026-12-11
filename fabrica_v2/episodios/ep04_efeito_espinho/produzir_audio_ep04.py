#!/usr/bin/env python3
"""Pipeline oficial de audio 100% gratuito (Gemini 3.8 Flash TTS Orus, ZERO ElevenLabs)
para o episodio completo de 60s de ep04_efeito_espinho.

Etapas:
  1. Sintetiza narracao completa em 2a pessoa com gemini-3.8-flash-tts (speaker Orus, estilo ref01),
     sempre usando GEMINI_API_KEY do ambiente/header x-goog-api-key (zero fallback pago).
  2. EQ vocal + limpeza controlada de pausas + atempo suave para cravar 60.00s (1800 quadros)
     com fades suaves de entrada/saida (zero corte seco).
  3. Alinhamento real palavra por palavra via faster-whisper local (motor_audio_rea.gerar_timestamps_whisper),
     casando com difflib contra os blocos oficiais de 1..3 palavras + extraindo marcos exatos das 8 cenas.
  4. Gera cama urbana ritmica + SFX fisicos sincronizados aos marcos reais da narracao (avenida,
     brilho do espinho, batidas, freios de corrida, parafusadeira noturna, multidao + cafe,
     placar mecanico 0 -> 1 -> 2 -> 30, freio suave no amarelo e fecho comico).
  5. Mixa voz + cama/SFX com ducking leve e masterizacao 2-pass convergente Lote 01
     (-14.2..-14.7 LUFS, LRA <= 3.2 LU, TP <= -1.2 dBTP) -> audio/mix_final.wav + timestamps.json.
"""
from __future__ import annotations

import argparse
import difflib
import json
import pathlib
import re
import subprocess
import sys
import unicodedata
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
DUR_ALVO_S = 60.0
TOTAL_FRAMES = int(round(DUR_ALVO_S * FPS))

AUDIO_DIR = EP_DIR / "audio"
ROTEIRO_PATH = EP_DIR / "roteiro.json"
TS_PATH = EP_DIR / "timestamps.json"

# Blocos oficiais de 1 a 3 palavras cobrindo 100% do roteiro fechado de 60s (preserva acentuacao exata)
BLOCOS_OFICIAIS: list[str] = [
    # Ato 1 (00-05s)
    "E se todo",
    "volante de carro",
    "tivesse um",
    "espinho de aço",
    "apontado pro",
    "seu peito?",
    "Os acidentes",
    "iam despencar.",
    # Ato 2 (05-12s)
    "Imagina a cidade",
    "com os piores",
    "motoristas do Brasil.",
    "O chefe",
    "de trânsito",
    "já tinha tentado",
    "de tudo:",
    "obrigou todo mundo",
    "a usar cinto...",
    "e as batidas",
    "continuaram iguais.",
    # Ato 3 (12-18s)
    "Aí ele colocou",
    "freio de corrida",
    "em todos os táxis",
    "da cidade.",
    "Resultado?",
    "Continuaram batendo",
    "do mesmo jeito.",
    # Ato 4 (18-26s)
    "Até que",
    "numa madrugada",
    "ele saiu",
    "de carro em carro",
    "e parafusou",
    "um espeto gigante",
    "de aço",
    "no meio de",
    "cada volante,",
    "apontando direto",
    "pro peito",
    "de quem dirige.",
    # Ato 5 (26-33s)
    "No dia seguinte",
    "tinha uma multidão",
    "na porta",
    "da prefeitura",
    "gritando que",
    "ele ficou maluco.",
    "Ele só tomou",
    "um gole de café",
    "e disse:",
    "me dá um mês.",
    # Ato 6 (33-40s)
    "Em cima do prédio",
    "tinha um placar",
    "marcando os dias",
    "sem acidente.",
    "Fazia 20 anos",
    "que só mostrava",
    "zero.",
    "De repente virou",
    "um...",
    "dois...",
    "trinta.",
    # Ato 7 (40-49s)
    "Isso tem nome:",
    "Compensação de Risco.",
    "Quanto mais seguro",
    "o carro parece,",
    "pior você dirige.",
    "O cinto fez",
    "você acelerar mais,",
    "e o freio bom",
    "fez todo mundo",
    "frear em cima",
    "da hora.",
    # Ato 8 (49-60s)
    "Mas com uma lança",
    "apontada pro",
    "seu peito?",
    "Ninguém cola",
    "na traseira,",
    "todo mundo freia",
    "no amarelo",
    "como se fosse",
    "vermelho,",
    "e o cara",
    "que dirige mexendo",
    "no celular",
    "há 10 anos",
    "agora anda",
    "com as duas mãos",
    "travadas no volante...",
    "e o banco",
    "todo pra trás.",
    "Comenta 1",
    "se você dirigiria",
    "assim",
    "ou 2",
    "se iria de ônibus.",
]


def _norm(token: str) -> str:
    t = unicodedata.normalize("NFKD", token.lower())
    t = "".join(ch for ch in t if not unicodedata.combining(ch))
    t = re.sub(r"[^a-z0-9]", "", t)
    # Normaliza numeros comuns transcritos por extenso pelo Whisper
    num_map = {
        "um": "1",
        "uma": "1",
        "dois": "2",
        "duas": "2",
        "dez": "10",
        "vinte": "20",
        "trinta": "30",
        "zero": "0",
    }
    return num_map.get(t, t)


def _save_mono_wav(path: pathlib.Path, samples: np.ndarray, sr: int = SR) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    clipped = np.clip(samples, -0.98, 0.98)
    pcm = (clipped * 32767.0).astype("<i2")
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def _alinhar_blocos_oficiais(
    palavras: list[dict[str, Any]],
    dur_s: float,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    """Alinha os blocos oficiais de 1..3 palavras aos timestamps reais do faster-whisper via SequenceMatcher."""
    script_words: list[tuple[int, str, str]] = []
    for bi, bloco in enumerate(BLOCOS_OFICIAIS):
        for tok in bloco.split():
            script_words.append((bi, tok, _norm(tok)))

    n_script = len(script_words)
    n_wh = len(palavras)
    if n_wh < 10:
        raise RuntimeError(f"Whisper retornou poucas palavras ({n_wh}) para o roteiro de 60s.")

    wh_norms = [_norm(str(w.get("palavra") or w.get("text") or "")) for w in palavras]
    sc_norms = [w[2] for w in script_words]

    # Mapeia cada palavra oficial -> indice de palavra Whisper com ancora monotona
    matcher = difflib.SequenceMatcher(None, sc_norms, wh_norms, autojunk=False)
    anchors: dict[int, int] = {}
    for block in matcher.get_matching_blocks():
        for k in range(block.size):
            anchors[block.a + k] = block.b + k

    # Interpola palavras nao casadas entre ancoras vizinhas
    word_times: list[tuple[float, float]] = [(0.0, 0.0)] * n_script
    anchor_keys = sorted(anchors.keys())

    def wh_t0(idx: int) -> float:
        idx_c = max(0, min(n_wh - 1, idx))
        return float(palavras[idx_c]["t0"])

    def wh_t1(idx: int) -> float:
        idx_c = max(0, min(n_wh - 1, idx))
        return float(palavras[idx_c]["t1"])

    for i in range(n_script):
        if i in anchors:
            wi = anchors[i]
            word_times[i] = (wh_t0(wi), wh_t1(wi))
        else:
            prev_k = [k for k in anchor_keys if k < i]
            next_k = [k for k in anchor_keys if k > i]
            if prev_k and next_k:
                a0, a1 = prev_k[-1], next_k[0]
                t_start = wh_t1(anchors[a0])
                t_end = max(t_start + 0.04, wh_t0(anchors[a1]))
                span = max(1, a1 - a0)
                u0 = (i - a0 - 1) / max(1, span - 1) if span > 1 else 0.0
                u1 = (i - a0) / max(1, span)
                wt0 = t_start + (t_end - t_start) * u0
                wt1 = t_start + (t_end - t_start) * u1
                word_times[i] = (wt0, max(wt0 + 0.04, wt1))
            elif next_k:
                a1 = next_k[0]
                t_end = wh_t0(anchors[a1])
                step = t_end / max(1, a1)
                word_times[i] = (i * step, max(i * step + 0.04, (i + 1) * step))
            elif prev_k:
                a0 = prev_k[-1]
                t_start = wh_t1(anchors[a0])
                rem = max(1, n_script - 1 - a0)
                step = max(0.05, (dur_s - t_start) / rem)
                wt0 = min(dur_s - 0.05, t_start + (i - a0 - 1) * step)
                word_times[i] = (wt0, min(dur_s, wt0 + step))
            else:
                step = dur_s / max(1, n_script)
                word_times[i] = (i * step, (i + 1) * step)

    # Constroi blocos continuos sem buracos de legenda
    palavras_alinhadas: list[dict[str, Any]] = []
    for idx, ((bi, tok, _), (wt0, wt1)) in enumerate(zip(script_words, word_times)):
        palavras_alinhadas.append(
            {
                "idx": idx,
                "bloco_idx": bi,
                "palavra": tok,
                "t0": round(max(0.0, min(dur_s, wt0)), 3),
                "t1": round(max(0.0, min(dur_s, wt1)), 3),
            }
        )

    blocos: list[dict[str, Any]] = []
    for bi, texto in enumerate(BLOCOS_OFICIAIS):
        ws = [p for p in palavras_alinhadas if p["bloco_idx"] == bi]
        t0 = 0.0 if bi == 0 else ws[0]["t0"]
        t1 = dur_s if bi == len(BLOCOS_OFICIAIS) - 1 else ws[-1]["t1"]
        if blocos and t0 < blocos[-1]["t1"]:
            t0 = blocos[-1]["t1"]
        if t1 < t0 + 0.12:
            t1 = min(dur_s, t0 + 0.22)
        blocos.append({"texto": texto, "t0": round(t0, 3), "t1": round(t1, 3)})

    for i in range(len(blocos) - 1):
        blocos[i]["t1"] = blocos[i + 1]["t0"]
    blocos[-1]["t1"] = round(dur_s, 3)
    return blocos, palavras_alinhadas


def _extrair_marcos_cena(blocos: list[dict[str, Any]], dur_s: float) -> dict[str, float]:
    """Extrai timestamps exatos dos cortes de cena e gags diretamente dos blocos alinhados."""
    def find_t0(prefixo: str, fallback: float) -> float:
        alvo = _norm(prefixo)
        for b in blocos:
            if _norm(b["texto"]).startswith(alvo):
                return float(b["t0"])
        return fallback

    return {
        "duracao_s": round(dur_s, 3),
        "ato1_avenida": 0.0,
        "ato1_espinho": find_t0("espinho de aço", 1.80),
        "ato2_cidade": find_t0("Imagina a cidade", 5.00),
        "ato2_chefe": find_t0("O chefe", 7.10),
        "ato2_cinto": find_t0("obrigou todo mundo", 9.00),
        "ato2_batida_fundo": find_t0("e as batidas", 10.50),
        "ato3_freio_taxis": find_t0("Aí ele colocou", 12.20),
        "ato3_batida_taxis": find_t0("Resultado?", 15.20),
        "ato4_noite_rua": find_t0("Até que", 18.00),
        "ato4_parafusadeira": find_t0("e parafusou", 20.80),
        "ato5_persiana_multidao": find_t0("No dia seguinte", 26.00),
        "ato5_chefe_cafe": find_t0("Ele só tomou", 29.50),
        "ato6_placar_zero": find_t0("Em cima do prédio", 33.00),
        "ato6_placar_um": find_t0("um...", 37.20),
        "ato6_placar_dois": find_t0("dois...", 38.10),
        "ato6_placar_trinta": find_t0("trinta.", 39.00),
        "ato7_compensacao": find_t0("Isso tem nome:", 40.20),
        "ato7_cinto_acelera": find_t0("O cinto fez", 44.50),
        "ato7_freio_cima_hora": find_t0("e o freio bom", 46.80),
        "ato8_lanca_amarelo": find_t0("Mas com uma lança", 49.20),
        "ato8_celular_maos": find_t0("e o cara", 53.60),
        "ato8_cta": find_t0("Comenta 1", 57.00),
    }


def gerar_cama_e_sfx_60s(out_wav: pathlib.Path, marcos: dict[str, float]) -> pathlib.Path:
    """Gera cama ritmica urbana leve + SFX fisicos sincronizados aos marcos reais de 60s."""
    dur_s = float(marcos.get("duracao_s", DUR_ALVO_S))
    n = int(round(dur_s * SR))
    t = np.arange(n, dtype=np.float64) / SR
    rng = np.random.default_rng(40460)

    # Cama leve ritmica estilo Ricks Clips (pulso sutil + baixo leve que nunca compete com a voz)
    bpm = 120.0
    beat_phase = (t * bpm / 60.0) % 1.0
    kick = np.exp(-beat_phase * 28.0) * np.sin(2.0 * np.pi * (88.0 * np.exp(-beat_phase * 8.0) + 46.0) * t)
    bass_notes = [110.0, 110.0, 130.81, 146.83, 110.0, 164.81, 146.83, 130.81]
    note_idx = (np.floor(t * bpm / 60.0).astype(int)) % len(bass_notes)
    freq_arr = np.array([bass_notes[i] for i in note_idx], dtype=np.float64)
    phase_acc = np.cumsum(2.0 * np.pi * freq_arr / SR)
    pluck = np.exp(-((t * bpm / 60.0) % 0.5) * 15.0) * np.sin(phase_acc)

    # Suaviza a cama durante a cena noturna (Ato 4) para contraste dramatico
    night_env = np.ones(n, dtype=np.float64)
    t_n0 = marcos["ato4_noite_rua"]
    t_n1 = marcos["ato5_persiana_multidao"]
    night_mask = (t >= t_n0) & (t < t_n1)
    night_env[night_mask] = 0.55

    raw_noise = rng.standard_normal(n)
    street_air = np.convolve(raw_noise, np.ones(44) / 44.0, mode="same") * 0.032
    sig = (0.11 * kick + 0.075 * pluck) * night_env + street_air

    def add_event(t_start: float, dur: float, fn) -> None:
        i0 = int(round(t_start * SR))
        ln = int(round(dur * SR))
        if i0 < 0 or i0 >= n or ln <= 0:
            return
        i1 = min(n, i0 + ln)
        tt = np.arange(i1 - i0, dtype=np.float64) / SR
        sig[i0:i1] += fn(tt, i1 - i0, dur)

    def add_crash(t_hit: float, gain: float = 0.42) -> None:
        add_event(
            max(0.0, t_hit - 0.32), 0.34,
            lambda tt, ln, d: 0.16 * np.sin(np.pi * tt / d) * np.sin(2.0 * np.pi * (1480.0 - 440.0 * tt) * tt),
        )
        add_event(
            t_hit, 0.48,
            lambda tt, ln, d: gain * np.exp(-tt * 9.5) * (
                np.sin(2.0 * np.pi * (118.0 * np.exp(-tt * 5.5) + 38.0) * tt)
                + 0.72 * np.convolve(rng.standard_normal(ln), np.ones(6) / 6.0, mode="same")
            ),
        )

    # Ato 1: whoosh avenida + batida leve aerea + brilho metalico do espinho
    add_event(
        0.15, 0.55,
        lambda tt, ln, d: 0.24 * np.sin(np.pi * tt / d) * np.convolve(rng.standard_normal(ln), np.ones(18) / 18.0, mode="same"),
    )
    add_crash(0.95, 0.28)
    add_event(
        marcos["ato1_espinho"], 0.44,
        lambda tt, ln, d: 0.26 * np.exp(-tt * 8.5) * (np.sin(2.0 * np.pi * 1760.0 * tt) + 0.5 * np.sin(2.0 * np.pi * 2637.0 * tt)),
    )

    # Ato 2: buzina cidade + batida atras do chefe + clique do cinto + batida pela janela
    add_event(
        marcos["ato2_cidade"] + 0.35, 0.24,
        lambda tt, ln, d: 0.15 * np.sin(np.pi * tt / d) * (np.sin(2.0 * np.pi * 415.0 * tt) + 0.7 * np.sin(2.0 * np.pi * 523.0 * tt)),
    )
    add_crash(marcos["ato2_chefe"] + 0.75, 0.38)
    add_event(
        marcos["ato2_cinto"] + 0.55, 0.14,
        lambda tt, ln, d: 0.34 * np.exp(-tt * 42.0) * (np.sin(2.0 * np.pi * 1950.0 * tt) + 0.5 * rng.standard_normal(ln)),
    )
    add_crash(marcos["ato2_batida_fundo"] + 0.25, 0.36)

    # Ato 3: freio de corrida nos taxis + batida comica
    add_event(
        marcos["ato3_freio_taxis"] + 0.60, 0.55,
        lambda tt, ln, d: 0.20 * np.sin(np.pi * tt / d) * np.sin(2.0 * np.pi * (1620.0 - 520.0 * tt) * tt),
    )
    add_crash(marcos["ato3_batida_taxis"] + 0.35, 0.42)

    # Ato 4: noite silenciosa + zumbido metalico da parafusadeira fixando o espinho
    add_event(
        marcos["ato4_parafusadeira"] + 0.15, 1.35,
        lambda tt, ln, d: 0.24 * np.sin(np.pi * tt / d) * (
            np.sin(2.0 * np.pi * (240.0 + 180.0 * np.sin(tt * 9.0)) * tt)
            + 0.45 * np.sin(2.0 * np.pi * 720.0 * tt)
            + 0.22 * rng.standard_normal(ln)
        ),
    )
    add_event(
        marcos["ato4_parafusadeira"] + 1.55, 0.32,
        lambda tt, ln, d: 0.28 * np.exp(-tt * 14.0) * np.sin(2.0 * np.pi * 2240.0 * tt),
    )

    # Ato 5: murmurio de multidao filtrada + gole/xilofone calmo do cafe
    add_event(
        marcos["ato5_persiana_multidao"] + 0.20, 2.40,
        lambda tt, ln, d: 0.14 * np.sin(np.pi * tt / d) * np.convolve(rng.standard_normal(ln), np.ones(28) / 28.0, mode="same"),
    )
    add_event(
        marcos["ato5_chefe_cafe"] + 0.35, 0.26,
        lambda tt, ln, d: 0.20 * np.exp(-tt * 12.0) * np.sin(2.0 * np.pi * 880.0 * tt),
    )

    # Ato 6: cliques mecanicos do placar virando 0 -> 1 -> 2 -> 30
    for key, pitch in [("ato6_placar_um", 520.0), ("ato6_placar_dois", 660.0), ("ato6_placar_trinta", 880.0)]:
        add_event(
            marcos[key], 0.16,
            lambda tt, ln, d, p=pitch: 0.34 * np.exp(-tt * 28.0) * (
                np.sin(2.0 * np.pi * p * tt) + 0.45 * rng.standard_normal(ln)
            ),
        )
    add_event(
        marcos["ato6_placar_trinta"] + 0.10, 0.48,
        lambda tt, ln, d: 0.22 * np.exp(-tt * 6.5) * (np.sin(2.0 * np.pi * 1046.5 * tt) + 0.6 * np.sin(2.0 * np.pi * 1318.5 * tt)),
    )

    # Ato 7: pulso informativo de psicologia + aceleracao/freada
    add_event(
        marcos["ato7_compensacao"], 0.35,
        lambda tt, ln, d: 0.22 * np.exp(-tt * 8.0) * np.sin(2.0 * np.pi * 587.3 * tt),
    )
    add_event(
        marcos["ato7_freio_cima_hora"] + 0.55, 0.35,
        lambda tt, ln, d: 0.18 * np.sin(np.pi * tt / d) * np.sin(2.0 * np.pi * (1400.0 - 450.0 * tt) * tt),
    )

    # Ato 8: brilho da lanca + freio educado no amarelo + fecho CTA
    add_event(
        marcos["ato8_lanca_amarelo"] + 0.20, 0.36,
        lambda tt, ln, d: 0.24 * np.exp(-tt * 9.0) * np.sin(2.0 * np.pi * 1960.0 * tt),
    )
    add_event(
        marcos["ato8_cta"], 0.30,
        lambda tt, ln, d: 0.20 * np.exp(-tt * 10.0) * (np.sin(2.0 * np.pi * 659.25 * tt) + 0.5 * np.sin(2.0 * np.pi * 987.77 * tt)),
    )

    # Fade-in 80ms e fade-out 220ms
    fi = min(n, int(0.08 * SR))
    fo = min(n, int(0.22 * SR))
    sig[:fi] *= np.linspace(0.0, 1.0, fi)
    sig[-fo:] *= np.linspace(1.0, 0.0, fo)

    raw_tmp = out_wav.with_suffix(".raw.wav")
    _save_mono_wav(raw_tmp, sig, SR)
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(raw_tmp),
            "-af", "highpass=f=45,lowpass=f=6800,equalizer=f=1250:t=q:w=0.9:g=-5.0,pan=stereo|c0=c0|c1=c0",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(out_wav),
        ],
        check=True,
    )
    raw_tmp.unlink(missing_ok=True)
    return out_wav


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Audio 100% gratuito Gemini 3.8 Flash TTS (Orus) para EP04 60s.")
    parser.add_argument("--dry-run", action="store_true", help="Valida payload Gemini Orus sem chamar rede.")
    parser.add_argument("--reuse-raw", action="store_true", help="Reutiliza audio/voz_bruta_60s.wav ja sintetizado.")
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
    voz_bruta = AUDIO_DIR / "voz_bruta_60s.wav"

    # 1. Sintese 100% Gemini 3.8 Flash TTS (speaker Orus, ZERO ElevenLabs)
    if args.reuse_raw and voz_bruta.is_file():
        dur_raw = float(motor_audio_rea.ffprobe_info(voz_bruta)["duracao_ffprobe_s"])
        print(f"[EP04] Reutilizando voz bruta Orus: dur_raw={dur_raw:.3f}s")
    else:
        synth = motor_audio_rea.sintetizar_gemini_tts(
            texto,
            wav_out=voz_bruta,
            speaker="Orus",
            estilo="ref01",
            dry_run=False,
            repo_root=REPO_ROOT,
        )
        dur_raw = float(synth["duracao_s"])
        print(f"[EP04] Gemini Orus 200 OK: model={synth['model']} speaker={synth['speaker']} dur_raw={dur_raw:.3f}s creditos_elevenlabs={synth['creditos_elevenlabs_gastos']}")

    # 2. EQ vocal + limpeza leve de pausas longas (preserva respiracoes naturais)
    voz_limpa = AUDIO_DIR / "voz_limpa_tmp.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(voz_bruta),
            "-af",
            "highpass=f=70,equalizer=f=125:t=q:w=1.1:g=1.8,equalizer=f=320:t=q:w=1.2:g=-1.2,"
            "equalizer=f=5500:t=q:w=1.4:g=-1.5,"
            "silenceremove=start_periods=1:start_silence=0.04:start_threshold=-40dB:"
            "stop_periods=-1:stop_duration=0.17:stop_threshold=-36dB:window=0.02,"
            "acompressor=threshold=-20dB:ratio=3.0:attack=8:release=85:makeup=2.0,"
            "pan=mono|c0=0.5*c0+0.5*c1",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(voz_limpa),
        ],
        check=True,
    )
    dur_limpa = float(motor_audio_rea.ffprobe_info(voz_limpa)["duracao_ffprobe_s"])

    # Ajusta atempo dentro de faixa natural (0.94..1.18) para fechar exatamente 60.00s
    atempo = max(0.94, min(1.18, dur_limpa / 59.55))
    dur_pos_tempo = dur_limpa / atempo
    dur_final_s = DUR_ALVO_S if dur_pos_tempo <= 59.85 else round(dur_pos_tempo + 0.25, 2)
    total_frames = int(round(dur_final_s * FPS))
    print(f"[EP04] Pos-silenceremove: dur_limpa={dur_limpa:.3f}s -> atempo={atempo:.4f} -> dur_final={dur_final_s:.2f}s ({total_frames} frames)")

    voz_master = AUDIO_DIR / "voz_master.wav"
    fade_out_st = max(0.5, min(dur_final_s - 0.14, dur_pos_tempo - 0.10))
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error", "-i", str(voz_limpa),
            "-af",
            f"atempo={atempo:.4f},afade=t=in:st=0:d=0.055,"
            f"afade=t=out:st={fade_out_st:.3f}:d=0.10,"
            f"apad=whole_dur={dur_final_s:.3f},atrim=0:{dur_final_s:.3f}",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(voz_master),
        ],
        check=True,
    )
    voz_limpa.unlink(missing_ok=True)

    # 3. Alinhamento palavra por palavra com faster-whisper local
    wh_json = AUDIO_DIR / "whisper_raw.json"
    alinh = motor_audio_rea.gerar_timestamps_whisper(
        voz_master,
        json_out=wh_json,
        model_size="small",
        fps=FPS,
        language="pt",
    )
    blocos, palavras_alinhadas = _alinhar_blocos_oficiais(alinh.get("palavras", []), dur_final_s)
    marcos = _extrair_marcos_cena(blocos, dur_final_s)
    print(f"[EP04] Whisper alinhado: palavras_whisper={alinh['palavras_totais']} blocos_oficiais={len(blocos)} wpm={alinh['wpm_medido']}")
    print(f"[EP04] Marcos extraidos: {json.dumps(marcos, ensure_ascii=False)}")

    # 4. Cama urbana + SFX sincronizados aos marcos reais da narracao
    bed_wav = gerar_cama_e_sfx_60s(AUDIO_DIR / "sfx_bed_60s.wav", marcos)

    # 5. Mix com ducking leve + fades suaves + masterizacao 2-pass convergente Lote 01 (-14.2..-14.7 LUFS, LRA <= 3.2 LU)
    mix_pre = AUDIO_DIR / "mix_pre_tmp.wav"
    subprocess.run(
        [
            "ffmpeg", "-y", "-v", "error",
            "-i", str(voz_master),
            "-i", str(bed_wav),
            "-filter_complex",
            "[1:a]pan=mono|c0=0.5*c0+0.5*c1,volume=-14.5dB[bed];"
            "[0:a]asplit=2[v_mix][v_sc];"
            "[bed][v_sc]sidechaincompress=threshold=0.028:ratio=3.8:attack=14:release=145[bed_duck];"
            "anoisesrc=d=62:c=pink:r=48000:a=0.0008,highpass=f=80,lowpass=f=2400[air];"
            "[v_mix][bed_duck]amix=inputs=2:duration=first:normalize=0,"
            "acompressor=threshold=-18dB:ratio=2.6:attack=10:release=110:makeup=1.5,"
            f"afade=t=in:st=0:d=0.035,afade=t=out:st={dur_final_s - 0.16:.3f}:d=0.14[main_m];"
            "[main_m][air]amix=inputs=2:duration=first:normalize=0,"
            "pan=stereo|c0=c0|c1=c0",
            "-t", f"{dur_final_s:.3f}",
            "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le", str(mix_pre),
        ],
        check=True,
    )

    mix_final = AUDIO_DIR / "mix_final.wav"
    motor_audio_rea._aplicar_loudnorm_2pass_convergente(
        mix_pre,
        mix_final,
        target_lufs=-14.4,
        target_lra=2.6,
        target_tp=-1.4,
    )
    mix_pre.unlink(missing_ok=True)
    med = motor_audio_rea.medir_audio_rea(mix_final)
    print(
        f"[EP04] Mix final masterizado: {mix_final} | dur={med['duracao_s']:.3f}s "
        f"| I={med['integrated_lufs']:.2f} LUFS | LRA={med['lra_lu']:.2f} LU "
        f"| TP={med['true_peak_dbfs']:.2f} dBTP | lote01_ok={med['passou_meta_lote01']}"
    )

    # 6. Salva timestamps.json + atualiza episodio.json com duracao e total_frames exatos
    ts_payload = {
        "titulo": roteiro["titulo"],
        "episodio_id": roteiro["episodio_id"],
        "engine": "threejs",
        "modo": "3d",
        "fps": FPS,
        "duracao_s": dur_final_s,
        "total_frames": total_frames,
        "tts": {
            "provider": "gemini",
            "model": "gemini-3.8-flash-tts",
            "speaker": "Orus",
            "estilo": "ref01",
            "creditos_elevenlabs": 0,
            "dur_raw_s": round(dur_raw, 3),
            "atempo": round(atempo, 4),
            "lufs": round(float(med["integrated_lufs"]), 2),
            "lra_lu": round(float(med["lra_lu"]), 2),
            "true_peak_dbtp": round(float(med["true_peak_dbfs"]), 2),
            "passou_meta_lote01": bool(med["passou_meta_lote01"]),
            "palavras_whisper": int(alinh["palavras_totais"]),
        },
        "destaques": [],
        "legenda_config": {
            "linha_unica": True,
            "dist_base_pct": 16.5,
            "y_baseline_ratio": 0.848,
            "cor_texto": "#FFFFFF",
            "cor_contorno": "#000000",
        },
        "marcos_cena": marcos,
        "blocos": [],
        "blocos_legenda": blocos,
        "palavras_alinhadas": palavras_alinhadas,
    }
    TS_PATH.write_text(json.dumps(ts_payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    ep_json_path = EP_DIR / "episodio.json"
    ep_cfg = json.loads(ep_json_path.read_text(encoding="utf-8"))
    ep_cfg["titulo"] = roteiro["titulo"]
    ep_cfg["duracao_s"] = dur_final_s
    ep_cfg["total_frames"] = total_frames
    ep_json_path.write_text(json.dumps(ep_cfg, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print(f"[EP04] timestamps.json e episodio.json sincronizados ({dur_final_s:.2f}s / {total_frames} frames)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
