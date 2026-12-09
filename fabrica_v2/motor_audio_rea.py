#!/usr/bin/env python3
"""
Motor de audio REA (Lote 01) para producao de Shorts 2D-em-3D.

Funcionalidades principais (biblioteca importavel + CLI):
1. Carregamento seguro de .env em memoria (sem sobrescrever variaveis ja
   definidas e sem nunca imprimir, logar ou persistir chaves de API).
2. Leitura dinamica dos prompts e presets calibrados em
   refs/dados/rea_audio_lote01.json (com fallback interno identico).
3. Titular gratuito/eficiente: Gemini 3.8 Flash TTS (gemini-3.8-flash-tts ou
   gemini-3.8-flash-lite-tts via --lite) com speaker padrao Orus em 1 unica
   chamada continua por episodio e validacao estrita de tags inline.
4. Fallback automatico estruturado: ElevenLabs Yuri (WSBwiRQRmi2mEG7BfKwS,
   eleven_flash_v2_5, pt), protegido por trava contra gasto acidental.
5. Alinhamento palavra a palavra local via faster-whisper (decodificando via
   FFmpeg para PCM float32 16 kHz mono em NumPy para evitar erro do PyAV).
6. Cadeia FFmpeg de masterizacao Lote 01 (EQ vocal, silenceremove, compressao
   firme, room tone continuo, loudnorm em 2 passadas reais, dual-mono centrado)
   e mixagem com cama musical (ducking sidechain) e eventos SFX.
7. Auditoria acustica real via FFmpeg ebur128 + NumPy (LUFS, LRA, True Peak,
   Mid/Side S-M dB, correlacao L/R, silencio digital zero e piso min 250 ms).
"""

from __future__ import annotations

import argparse
import base64
import json
import math
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import wave
from typing import Any

import numpy as np

# ---------------------------------------------------------------------------
# Constantes oficiais do Motor Audio REA (Lote 01)
# ---------------------------------------------------------------------------

REPO_ROOT = pathlib.Path(__file__).resolve().parent.parent
REA_CONFIG_PATH = REPO_ROOT / "refs" / "dados" / "rea_audio_lote01.json"

SR_MASTER = 48000
SR_WHISPER = 16000
FPS_DEFAULT = 30

GEMINI_MODEL_DEFAULT = "gemini-3.8-flash-tts"
GEMINI_MODEL_LITE = "gemini-3.8-flash-lite-tts"
GEMINI_SPEAKER_DEFAULT = "Orus"
GEMINI_SPEAKERS_SUPORTADOS = ("Orus", "Charon", "Alnilam", "Fenrir")
GEMINI_LANGUAGE_CODE = "pt-BR"

ELEVENLABS_MODEL_ID = "eleven_flash_v2_5"
ELEVENLABS_VOICE_ID_YURI = "WSBwiRQRmi2mEG7BfKwS"
ELEVENLABS_VOICE_NAME_YURI = "Yuri - Deep, Imposing and Confident"
ELEVENLABS_LANGUAGE_CODE = "pt"
ELEVENLABS_OUTPUT_FORMAT = "mp3_44100_128"

ELEVENLABS_YURI_PRESETS: dict[str, dict[str, Any]] = {
    "ref01": {
        "stability": 0.50,
        "similarity_boost": 0.80,
        "style": 0.12,
        "speed": 1.12,
        "use_speaker_boost": True,
    },
    "ref02": {
        "stability": 0.58,
        "similarity_boost": 0.82,
        "style": 0.08,
        "speed": 0.96,
        "use_speaker_boost": True,
    },
}

TAGS_INLINE_PERMITIDAS = ("<short pause>", "<breath>")

FALLBACK_STYLE_PROMPTS: dict[str, str] = {
    "ref01": (
        "Brazilian Portuguese (pt-BR) native male narrator, neutral urban "
        "Southeastern accent. Dry, firm, grounded lower-middle vocal register "
        "(steady chest voice, never shrill or high-pitched). Brisk conversational "
        "storytelling pace around 195 to 205 words per minute, crisp diction, "
        "punchy hook in the first 3 seconds. Keep internal pauses very tight "
        "(under 180 ms), direct and matter-of-fact delivery with subtle dry "
        "irony, zero melodrama, zero commercial announcer hype, no theatrical "
        "singing intonation."
    ),
    "ref02": (
        "Brazilian Portuguese (pt-BR) native male narrator, neutral urban "
        "accent. Deep, steady, calm chest voice with low pitch variance and dry "
        "suspense authority. Measured storytelling pace around 160 words per "
        "minute, crisp consonants, clean deliberate pauses only at major plot "
        "turns, zero melodrama, zero shouting."
    ),
}

META_LOTE01 = {
    "lufs_min": -14.7,
    "lufs_max": -14.2,
    "lra_max": 3.2,
    "tp_max": -1.0,
    "side_minus_mid_max_db": -42.0,
    "silencio_zero_max_pct": 0.5,
    "sfx_alvo_min_por_min": 47.0,
    "sfx_alvo_max_por_min": 55.0,
}

TEXTO_SMOKE_PADRAO = (
    "E se voce descobrisse que cada segundo parado no sinal custa dez anos "
    "da sua vida? <short pause> Ninguem pisca ate a luz ficar verde."
)

_WHISPER_MODEL_CACHE: dict[tuple[str, str, str], Any] = {}


# ---------------------------------------------------------------------------
# 1. Carregamento seguro de .env e configuracao REA
# ---------------------------------------------------------------------------

def carregar_env_em_memoria(repo_root: pathlib.Path | str | None = None) -> dict[str, bool]:
    """
    Carrega variaveis de <repo_root>/.env em os.environ sem sobrescrever
    variaveis ja definidas no ambiente e sem nunca imprimir ou retornar valores.
    """
    raiz = pathlib.Path(repo_root) if repo_root is not None else REPO_ROOT
    env_path = raiz / ".env"
    encontrado = env_path.is_file()

    if encontrado:
        for raw_line in env_path.read_text(encoding="utf-8").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#"):
                continue
            if line.startswith("export "):
                line = line[len("export "):].strip()
            if "=" not in line:
                continue
            chave, valor = line.split("=", 1)
            chave = chave.strip()
            valor = valor.strip()
            if len(valor) >= 2 and (
                (valor[0] == '"' and valor[-1] == '"')
                or (valor[0] == "'" and valor[-1] == "'")
            ):
                valor = valor[1:-1]
            if not chave:
                continue
            if not (os.environ.get(chave) or "").strip() and valor:
                os.environ[chave] = valor

    return {
        "env_file_encontrado": encontrado,
        "GEMINI_API_KEY": bool((os.environ.get("GEMINI_API_KEY") or "").strip()),
        "ELEVENLABS_API_KEY": bool((os.environ.get("ELEVENLABS_API_KEY") or "").strip()),
    }


def _ler_json_rea(rea_json_path: pathlib.Path | str | None = None) -> dict[str, Any] | None:
    caminho = pathlib.Path(rea_json_path) if rea_json_path is not None else REA_CONFIG_PATH
    if not caminho.is_file():
        return None
    try:
        return json.loads(caminho.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None


def carregar_prompt_style_rea(
    estilo: str = "ref01",
    rea_json_path: pathlib.Path | str | None = None,
) -> str:
    """
    Carrega dinamicamente speech_metadata_style_ref01_pronto_colar (ou ref02)
    direto de refs/dados/rea_audio_lote01.json, com fallback interno identico
    caso o JSON nao esteja acessivel no caminho padrao.
    """
    estilo_norm = estilo.strip().lower()
    if estilo_norm not in FALLBACK_STYLE_PROMPTS:
        raise ValueError(
            f"Estilo REA invalido: {estilo!r}. Use 'ref01' ou 'ref02'."
        )

    chave_prompt = f"speech_metadata_style_{estilo_norm}_pronto_colar"
    dados = _ler_json_rea(rea_json_path)
    if isinstance(dados, dict):
        direcao = (
            dados.get("recomendacoes_voz", {})
            .get("blueprint_gemini_flash_tts", {})
            .get("direcao_pronta_para_copiar", {})
        )
        prompt = direcao.get(chave_prompt)
        if isinstance(prompt, str) and prompt.strip():
            return prompt.strip()

    return FALLBACK_STYLE_PROMPTS[estilo_norm]


def carregar_config_yuri_rea(
    estilo: str = "ref01",
    rea_json_path: pathlib.Path | str | None = None,
) -> dict[str, Any]:
    """
    Carrega parametros oficiais da voz fallback Yuri (rank 1) de
    refs/dados/rea_audio_lote01.json com fallback interno identico.
    """
    estilo_norm = estilo.strip().lower()
    if estilo_norm not in ELEVENLABS_YURI_PRESETS:
        raise ValueError(
            f"Estilo REA invalido: {estilo!r}. Use 'ref01' ou 'ref02'."
        )

    preset_key = (
        "preset_ref01_rapido_seco"
        if estilo_norm == "ref01"
        else "preset_ref02_grave_cadenciado"
    )
    settings = dict(ELEVENLABS_YURI_PRESETS[estilo_norm])
    voice_id = ELEVENLABS_VOICE_ID_YURI
    voice_name = ELEVENLABS_VOICE_NAME_YURI
    model_id = ELEVENLABS_MODEL_ID
    language_code = ELEVENLABS_LANGUAGE_CODE

    dados = _ler_json_rea(rea_json_path)
    if isinstance(dados, dict):
        candidatas = dados.get("recomendacoes_voz", {}).get("top3_elevenlabs_candidatas", [])
        if isinstance(candidatas, list) and candidatas:
            top1 = candidatas[0]
            if isinstance(top1, dict):
                voice_id = str(top1.get("voice_id") or voice_id)
                voice_name = str(top1.get("nome") or voice_name)
                sug = top1.get("parametros_sugeridos", {}).get(preset_key, {})
                if isinstance(sug, dict) and sug:
                    model_id = str(sug.get("model_id") or model_id)
                    language_code = str(sug.get("language_code") or language_code)
                    for campo in (
                        "stability",
                        "similarity_boost",
                        "style",
                        "speed",
                        "use_speaker_boost",
                    ):
                        if campo in sug:
                            settings[campo] = sug[campo]

    return {
        "voice_id": voice_id,
        "voice_name": voice_name,
        "model_id": model_id,
        "language_code": language_code,
        "voice_settings": settings,
    }


def validar_e_sanitizar_tags_gemini(
    texto: str,
    estrito: bool = False,
) -> tuple[str, dict[str, Any]]:
    """
    Valida tags inline para Gemini 3.8 Flash TTS.
    Permite apenas <short pause> e <breath>.
    Bloqueia ou remove tags proibidas (<shout>, <scream>, <laugh>, etc.) que
    abrem o LRA e elevam F0 acima da faixa dos campeoes do Lote 01.
    """
    if not isinstance(texto, str) or not texto.strip():
        raise ValueError("Texto vazio informado para sintese TTS.")

    permitidas_set = {t.lower() for t in TAGS_INLINE_PERMITIDAS}
    usadas: list[str] = []
    bloqueadas: list[str] = []

    def _substituir(match: re.Match[str]) -> str:
        raw_tag = match.group(0)
        norm_tag = re.sub(r"\s+", " ", raw_tag.strip().lower())
        if norm_tag in permitidas_set:
            usadas.append(norm_tag)
            return norm_tag
        bloqueadas.append(raw_tag)
        return " "

    texto_limpo = re.sub(r"<[^<>]+>", _substituir, texto)

    if estrito and bloqueadas:
        raise ValueError(
            "Tags inline proibidas detectadas para Gemini TTS (inflacionam LRA/F0): "
            + ", ".join(bloqueadas)
        )

    # Evita tags <short pause> duplicadas em sequencia
    texto_limpo = re.sub(
        r"(?:<short pause>\s*){2,}",
        "<short pause> ",
        texto_limpo,
    )
    texto_limpo = re.sub(r"[ \t]+", " ", texto_limpo)
    texto_limpo = re.sub(r"\s+([,.;:!?])", r"\1", texto_limpo).strip()

    auditoria = {
        "tags_permitidas_usadas": usadas,
        "qtd_short_pause": usadas.count("<short pause>"),
        "qtd_breath": usadas.count("<breath>"),
        "tags_bloqueadas_removidas": bloqueadas,
        "qtd_bloqueadas": len(bloqueadas),
    }
    return texto_limpo, auditoria


def remover_tags_inline(texto: str) -> tuple[str, list[str]]:
    """
    Remove todas as tags inline (<short pause>, <breath> ou quaisquer <...>)
    antes de enviar o roteiro ao fallback ElevenLabs.
    """
    encontradas = re.findall(r"<[^<>]+>", texto)
    limpo = re.sub(r"<[^<>]+>", " ", texto)
    limpo = re.sub(r"[ \t]+", " ", limpo)
    limpo = re.sub(r"\s+([,.;:!?])", r"\1", limpo).strip()
    return limpo, encontradas


# ---------------------------------------------------------------------------
# Utilitarios FFmpeg / FFprobe
# ---------------------------------------------------------------------------

def _run_cmd(cmd: list[str], capture_output: bool = True) -> subprocess.CompletedProcess[bytes]:
    proc = subprocess.run(
        cmd,
        stdout=subprocess.PIPE if capture_output else None,
        stderr=subprocess.PIPE if capture_output else None,
        check=False,
    )
    if proc.returncode != 0:
        err_msg = ""
        if proc.stderr:
            err_msg = proc.stderr.decode("utf-8", errors="replace")[-1200:]
        raise RuntimeError(
            f"Falha ao executar comando ({proc.returncode}): {' '.join(cmd[:6])} ... {err_msg}"
        )
    return proc


def ffprobe_info(audio_path: pathlib.Path | str) -> dict[str, Any]:
    """Consulta metadados basicos do arquivo de audio via ffprobe."""
    caminho = str(audio_path)
    proc = _run_cmd(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "stream=codec_name,sample_rate,channels,duration:format=duration",
            "-of",
            "json",
            caminho,
        ]
    )
    info = json.loads(proc.stdout.decode("utf-8", errors="replace"))
    streams = info.get("streams") or []
    stream0 = streams[0] if streams else {}
    fmt = info.get("format") or {}
    dur_raw = fmt.get("duration") or stream0.get("duration") or 0.0
    return {
        "codec": str(stream0.get("codec_name") or ""),
        "sample_rate_hz": int(stream0.get("sample_rate") or 0),
        "canais": int(stream0.get("channels") or 0),
        "duracao_ffprobe_s": round(float(dur_raw), 4),
    }


def decodificar_pcm_float32(
    audio_path: pathlib.Path | str,
    sample_rate: int = SR_WHISPER,
    channels: int = 1,
) -> np.ndarray:
    """
    Decodifica qualquer arquivo de audio via FFmpeg direto para array NumPy
    float32 sem depender do PyAV.
    """
    proc = _run_cmd(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-i",
            str(audio_path),
            "-vn",
            "-ac",
            str(channels),
            "-ar",
            str(sample_rate),
            "-f",
            "f32le",
            "-acodec",
            "pcm_f32le",
            "pipe:1",
        ]
    )
    arr = np.frombuffer(proc.stdout, dtype=np.float32).copy()
    if channels > 1:
        n_frames = len(arr) // channels
        arr = arr[: n_frames * channels].reshape(n_frames, channels)
    return arr


def _salvar_audio_bruto_para_wav48k(
    raw_bytes: bytes,
    mime_type: str,
    wav_out: pathlib.Path,
) -> None:
    """
    Converte payload de audio retornado por APIs TTS (PCM L16 cru, WAV, MP3 ou OGG)
    em WAV RIFF 48 kHz 16-bit PCM valido.
    """
    wav_out.parent.mkdir(parents=True, exist_ok=True)
    mime_low = (mime_type or "").lower()
    eh_wav_riff = raw_bytes[:4] == b"RIFF"
    eh_ogg = raw_bytes[:4] == b"OggS"
    eh_mp3 = raw_bytes[:3] == b"ID3" or (
        len(raw_bytes) >= 2 and raw_bytes[0] == 0xFF and (raw_bytes[1] & 0xE0) == 0xE0
    )
    eh_pcm_cru = (
        not eh_wav_riff
        and not eh_ogg
        and not eh_mp3
        and ("l16" in mime_low or "pcm" in mime_low or not mime_low)
    )

    with tempfile.TemporaryDirectory(prefix="rea_dec_") as tmp_dir:
        tmp_path = pathlib.Path(tmp_dir)
        if eh_pcm_cru:
            m_rate = re.search(r"rate=(\d+)", mime_low)
            rate = int(m_rate.group(1)) if m_rate else 24000
            m_ch = re.search(r"channels=(\d+)", mime_low)
            channels = int(m_ch.group(1)) if m_ch else 1

            pcm_data = raw_bytes
            if len(pcm_data) % 2 != 0:
                pcm_data = pcm_data[:-1]

            tmp_in = tmp_path / "bruto_pcm.wav"
            with wave.open(str(tmp_in), "wb") as wf:
                wf.setnchannels(channels)
                wf.setsampwidth(2)
                wf.setframerate(rate)
                wf.writeframes(pcm_data)
        else:
            ext = ".bin"
            if eh_wav_riff or "wav" in mime_low:
                ext = ".wav"
            elif eh_ogg or "ogg" in mime_low:
                ext = ".ogg"
            elif eh_mp3 or "mpeg" in mime_low or "mp3" in mime_low:
                ext = ".mp3"
            tmp_in = tmp_path / f"bruto{ext}"
            tmp_in.write_bytes(raw_bytes)

        _run_cmd(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(tmp_in),
                "-ar",
                str(SR_MASTER),
                "-c:a",
                "pcm_s16le",
                str(wav_out),
            ]
        )


# ---------------------------------------------------------------------------
# 2. Titular: Gemini 3.8 Flash TTS
# ---------------------------------------------------------------------------

def sintetizar_gemini_tts(
    texto: str,
    wav_out: pathlib.Path | str | None = None,
    *,
    speaker: str = GEMINI_SPEAKER_DEFAULT,
    estilo: str = "ref01",
    lite: bool = False,
    style_override: str | None = None,
    estrito_tags: bool = False,
    dry_run: bool = False,
    repo_root: pathlib.Path | str | None = None,
    rea_json_path: pathlib.Path | str | None = None,
) -> dict[str, Any]:
    """
    Sintetiza a narracao completa do episodio em 1 unica chamada continua usando
    Gemini 3.8 Flash TTS (ou Gemini 3.8 Flash-Lite TTS com lite=True).
    """
    if speaker not in GEMINI_SPEAKERS_SUPORTADOS:
        raise ValueError(
            f"Speaker Gemini nao suportado: {speaker!r}. "
            f"Opcoes suportadas: {', '.join(GEMINI_SPEAKERS_SUPORTADOS)}."
        )

    env_status = carregar_env_em_memoria(repo_root)
    model_id = GEMINI_MODEL_LITE if lite else GEMINI_MODEL_DEFAULT
    style_prompt = (
        style_override.strip()
        if isinstance(style_override, str) and style_override.strip()
        else carregar_prompt_style_rea(estilo=estilo, rea_json_path=rea_json_path)
    )
    texto_sanitizado, tags_audit = validar_e_sanitizar_tags_gemini(
        texto, estrito=estrito_tags
    )

    from google import genai
    from google.genai import types

    part = types.Part(
        text=texto_sanitizado,
        speech_metadata=types.SpeechMetadata(
            speaker="Narrador",
            style=style_prompt,
        ),
    )
    contents = types.Content(role="user", parts=[part])
    config = types.GenerateContentConfig(
        response_modalities=["AUDIO"],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(voice=speaker),
            language_code=GEMINI_LANGUAGE_CODE,
        ),
    )

    palavras_estimadas = len(re.findall(r"\b\w+\b", remover_tags_inline(texto_sanitizado)[0]))
    payload_contents_dump = contents.model_dump(exclude_none=True)
    payload_config_dump = config.model_dump(exclude_none=True)

    if dry_run:
        return {
            "ok": True,
            "dry_run": True,
            "provider": "gemini",
            "model": model_id,
            "lite": bool(lite),
            "speaker": speaker,
            "estilo": estilo,
            "language_code": GEMINI_LANGUAGE_CODE,
            "gemini_api_key_presente": env_status["GEMINI_API_KEY"],
            "creditos_gastos": 0,
            "chars_texto": len(texto_sanitizado),
            "palavras_estimadas": palavras_estimadas,
            "tags_audit": tags_audit,
            "payload_contents": payload_contents_dump,
            "payload_config": payload_config_dump,
        }

    api_key = (os.environ.get("GEMINI_API_KEY") or "").strip()
    if not api_key:
        raise RuntimeError(
            "GEMINI_API_KEY ausente no .env - nao foi possivel chamar a API Gemini sem a chave"
        )
    if wav_out is None:
        raise ValueError("wav_out e obrigatorio quando dry_run=False.")

    wav_out_path = pathlib.Path(wav_out)
    client = genai.Client(
        api_key=api_key,
        http_options={"api_version": "v1beta"},
    )
    response = client.models.generate_content(
        model=model_id,
        contents=contents,
        config=config,
    )

    audio_bytes: bytes | None = None
    mime_type = ""
    candidates = getattr(response, "candidates", None) or []
    for cand in candidates:
        content_obj = getattr(cand, "content", None)
        parts_resp = getattr(content_obj, "parts", None) or []
        for p in parts_resp:
            inline = getattr(p, "inline_data", None)
            if inline is not None and getattr(inline, "data", None):
                data_val = inline.data
                if isinstance(data_val, str):
                    audio_bytes = base64.b64decode(data_val)
                else:
                    audio_bytes = bytes(data_val)
                mime_type = str(getattr(inline, "mime_type", "") or "")
                break
        if audio_bytes:
            break

    if not audio_bytes:
        raise RuntimeError(
            f"Resposta do modelo {model_id} nao retornou inline_data de audio."
        )

    _salvar_audio_bruto_para_wav48k(audio_bytes, mime_type, wav_out_path)
    info = ffprobe_info(wav_out_path)

    return {
        "ok": True,
        "dry_run": False,
        "provider": "gemini",
        "model": model_id,
        "lite": bool(lite),
        "speaker": speaker,
        "estilo": estilo,
        "language_code": GEMINI_LANGUAGE_CODE,
        "mime_type_retornado": mime_type or "audio/L16;codec=pcm;rate=24000",
        "bytes_brutos": len(audio_bytes),
        "wav_path": str(wav_out_path),
        "duracao_s": info["duracao_ffprobe_s"],
        "sample_rate_hz": info["sample_rate_hz"],
        "canais": info["canais"],
        "palavras_estimadas": palavras_estimadas,
        "tags_audit": tags_audit,
        "creditos_elevenlabs_gastos": 0,
    }


# ---------------------------------------------------------------------------
# 3. Fallback automatico: ElevenLabs Yuri
# ---------------------------------------------------------------------------

def sintetizar_elevenlabs_yuri(
    texto: str,
    wav_out: pathlib.Path | str | None = None,
    *,
    estilo: str = "ref01",
    dry_run: bool = False,
    allow_paid: bool = False,
    repo_root: pathlib.Path | str | None = None,
    rea_json_path: pathlib.Path | str | None = None,
) -> dict[str, Any]:
    """
    Fallback oficial ElevenLabs usando a voz brasileira grave Yuri
    (WSBwiRQRmi2mEG7BfKwS, eleven_flash_v2_5, pt).
    Por seguranca, bloqueia chamadas pagas reais a menos que allow_paid=True
    (ou dry_run=True para validacao estrutural com 0 creditos).
    """
    if not isinstance(texto, str) or not texto.strip():
        raise ValueError("Texto vazio informado para sintese ElevenLabs.")

    env_status = carregar_env_em_memoria(repo_root)
    cfg = carregar_config_yuri_rea(estilo=estilo, rea_json_path=rea_json_path)
    texto_limpo, tags_removidas = remover_tags_inline(texto)

    endpoint = (
        f"https://api.elevenlabs.io/v1/text-to-speech/{cfg['voice_id']}"
        f"?output_format={ELEVENLABS_OUTPUT_FORMAT}"
    )
    body_payload = {
        "text": texto_limpo,
        "model_id": cfg["model_id"],
        "language_code": cfg["language_code"],
        "voice_settings": cfg["voice_settings"],
    }

    if dry_run:
        return {
            "ok": True,
            "dry_run": True,
            "provider": "elevenlabs",
            "voice_name": cfg["voice_name"],
            "voice_id": cfg["voice_id"],
            "model_id": cfg["model_id"],
            "language_code": cfg["language_code"],
            "estilo": estilo,
            "endpoint": endpoint,
            "output_format": ELEVENLABS_OUTPUT_FORMAT,
            "voice_settings": cfg["voice_settings"],
            "texto_limpo": texto_limpo,
            "tags_removidas": tags_removidas,
            "chars_estimados": len(texto_limpo),
            "creditos_estimados_flash_1x": round(len(texto_limpo) * 0.5, 1),
            "creditos_gastos": 0,
            "elevenlabs_api_key_presente": env_status["ELEVENLABS_API_KEY"],
            "payload_json": body_payload,
        }

    if not allow_paid:
        raise PermissionError(
            "Fallback pago ElevenLabs (Yuri) bloqueado para evitar gasto acidental. "
            "Use allow_paid=True ou --allow-paid-fallback apenas quando autorizar "
            "consumo de creditos."
        )

    api_key = (os.environ.get("ELEVENLABS_API_KEY") or "").strip()
    if not api_key:
        raise RuntimeError(
            "ELEVENLABS_API_KEY ausente no .env - nao foi possivel chamar a API ElevenLabs."
        )
    if wav_out is None:
        raise ValueError("wav_out e obrigatorio quando dry_run=False.")

    wav_out_path = pathlib.Path(wav_out)
    req = urllib.request.Request(
        endpoint,
        data=json.dumps(body_payload, ensure_ascii=False).encode("utf-8"),
        method="POST",
        headers={
            "xi-api-key": api_key,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            raw_bytes = resp.read()
            content_type = resp.headers.get("Content-Type", "audio/mpeg")
    except urllib.error.HTTPError as exc:
        detalhe = exc.read().decode("utf-8", errors="replace")[:400]
        raise RuntimeError(
            f"Erro HTTP {exc.code} na ElevenLabs TTS (Yuri): {detalhe}"
        ) from None

    _salvar_audio_bruto_para_wav48k(raw_bytes, content_type, wav_out_path)
    info = ffprobe_info(wav_out_path)

    return {
        "ok": True,
        "dry_run": False,
        "provider": "elevenlabs",
        "voice_name": cfg["voice_name"],
        "voice_id": cfg["voice_id"],
        "model_id": cfg["model_id"],
        "language_code": cfg["language_code"],
        "estilo": estilo,
        "wav_path": str(wav_out_path),
        "bytes_brutos": len(raw_bytes),
        "duracao_s": info["duracao_ffprobe_s"],
        "sample_rate_hz": info["sample_rate_hz"],
        "canais": info["canais"],
        "chars_enviados": len(texto_limpo),
        "tags_removidas": tags_removidas,
    }


def sintetizar_narracao(
    texto: str,
    wav_out: pathlib.Path | str | None = None,
    *,
    provider: str = "auto",
    speaker: str = GEMINI_SPEAKER_DEFAULT,
    estilo: str = "ref01",
    lite: bool = False,
    dry_run: bool = False,
    allow_paid_fallback: bool = False,
    repo_root: pathlib.Path | str | None = None,
    rea_json_path: pathlib.Path | str | None = None,
) -> dict[str, Any]:
    """
    Orquestra a sintese respeitando a hierarquia oficial:
    - gemini: somente Gemini 3.8 Flash TTS (ou Lite).
    - elevenlabs: somente fallback Yuri.
    - auto: tenta Gemini primeiro; em falha, aciona ElevenLabs Yuri somente se
      allow_paid_fallback=True (ou em dry_run, valida ambos sem gastar nada).
    """
    prov = provider.strip().lower()
    if prov not in ("auto", "gemini", "elevenlabs"):
        raise ValueError(f"Provider invalido: {provider!r}. Use auto, gemini ou elevenlabs.")

    if prov == "gemini":
        return sintetizar_gemini_tts(
            texto,
            wav_out,
            speaker=speaker,
            estilo=estilo,
            lite=lite,
            dry_run=dry_run,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )

    if prov == "elevenlabs":
        return sintetizar_elevenlabs_yuri(
            texto,
            wav_out,
            estilo=estilo,
            dry_run=dry_run,
            allow_paid=allow_paid_fallback,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )

    # prov == "auto"
    if dry_run:
        res_gemini = sintetizar_gemini_tts(
            texto,
            wav_out=None,
            speaker=speaker,
            estilo=estilo,
            lite=lite,
            dry_run=True,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )
        res_yuri = sintetizar_elevenlabs_yuri(
            texto,
            wav_out=None,
            estilo=estilo,
            dry_run=True,
            allow_paid=False,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )
        return {
            "ok": True,
            "dry_run": True,
            "provider": "auto",
            "creditos_gastos": 0,
            "titular_gemini": res_gemini,
            "fallback_elevenlabs_yuri": res_yuri,
        }

    try:
        return sintetizar_gemini_tts(
            texto,
            wav_out,
            speaker=speaker,
            estilo=estilo,
            lite=lite,
            dry_run=False,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )
    except Exception as exc_gemini:
        if not allow_paid_fallback:
            raise RuntimeError(
                f"Falha no titular Gemini TTS ({exc_gemini}). "
                "Fallback pago ElevenLabs (Yuri) nao foi disparado porque "
                "allow_paid_fallback=False."
            ) from exc_gemini
        res_fb = sintetizar_elevenlabs_yuri(
            texto,
            wav_out,
            estilo=estilo,
            dry_run=False,
            allow_paid=True,
            repo_root=repo_root,
            rea_json_path=rea_json_path,
        )
        res_fb["fallback_ativado"] = True
        res_fb["motivo_fallback"] = str(exc_gemini)
        return res_fb


# ---------------------------------------------------------------------------
# 4. Alinhamento palavra a palavra (faster-whisper sem PyAV)
# ---------------------------------------------------------------------------

def _obter_whisper_model(
    model_size: str = "small",
    device: str = "cpu",
    compute_type: str = "int8",
) -> Any:
    chave = (model_size, device, compute_type)
    if chave not in _WHISPER_MODEL_CACHE:
        from faster_whisper import WhisperModel

        _WHISPER_MODEL_CACHE[chave] = WhisperModel(
            model_size,
            device=device,
            compute_type=compute_type,
        )
    return _WHISPER_MODEL_CACHE[chave]


def _agrupar_palavras_em_blocos(
    palavras: list[dict[str, Any]],
    duracao_s: float,
    fps: int = FPS_DEFAULT,
    max_palavras: int = 3,
    max_chars: int = 18,
) -> list[dict[str, Any]]:
    """
    Agrupa palavras em blocos de 1 a 3 palavras para legenda na zona morta,
    garantindo que o bloco 0 comece em t0=0.0 (f0=0) e sem lacunas entre blocos.
    """
    if not palavras:
        return []

    total_frames = max(1, int(round(duracao_s * fps)))
    grupos: list[list[dict[str, Any]]] = []
    atual: list[dict[str, Any]] = []

    for item in palavras:
        w = item["palavra"]
        texto_teste = " ".join([x["palavra"] for x in atual] + [w])
        if atual and (len(atual) >= max_palavras or len(texto_teste) > max_chars):
            grupos.append(atual)
            atual = []
        atual.append(item)
        if re.search(r"[.!?:;]$", w):
            grupos.append(atual)
            atual = []

    if atual:
        grupos.append(atual)

    blocos: list[dict[str, Any]] = []
    for idx, grp in enumerate(grupos):
        t0 = 0.0 if idx == 0 else float(grp[0]["t0"])
        if idx + 1 < len(grupos):
            prox_t0 = float(grupos[idx + 1][0]["t0"])
            t1 = max(float(grp[-1]["t1"]), prox_t0)
            t1 = min(duracao_s, prox_t0 if prox_t0 > t0 else t1)
        else:
            t1 = duracao_s
        if t1 <= t0:
            t1 = min(duracao_s, t0 + 0.05)

        f0 = 0 if idx == 0 else int(round(t0 * fps))
        f1 = total_frames if idx + 1 == len(grupos) else max(f0 + 1, int(round(t1 * fps)))
        texto_bloco = " ".join(x["palavra"] for x in grp)
        blocos.append(
            {
                "t0": round(t0, 4),
                "t1": round(t1, 4),
                "f0": f0,
                "f1": f1,
                "texto": texto_bloco,
                "text": texto_bloco,
            }
        )

    # Garante continuidade exata de quadros entre blocos consecutivos
    for idx in range(len(blocos) - 1):
        prox_f0 = blocos[idx + 1]["f0"]
        if prox_f0 <= blocos[idx]["f0"]:
            prox_f0 = min(total_frames, blocos[idx]["f0"] + 1)
            blocos[idx + 1]["f0"] = prox_f0
            blocos[idx + 1]["t0"] = round(prox_f0 / fps, 4)
        blocos[idx]["f1"] = prox_f0
        blocos[idx]["t1"] = blocos[idx + 1]["t0"]

    if blocos:
        blocos[0]["t0"] = 0.0
        blocos[0]["f0"] = 0
        blocos[-1]["t1"] = round(duracao_s, 4)
        blocos[-1]["f1"] = total_frames

    return blocos


def gerar_timestamps_whisper(
    audio_path: pathlib.Path | str,
    json_out: pathlib.Path | str | None = None,
    *,
    model_size: str = "small",
    fps: int = FPS_DEFAULT,
    language: str = "pt",
) -> dict[str, Any]:
    """
    Gera alinhamento palavra a palavra via faster-whisper decodificando o audio
    por FFmpeg para PCM float32 16 kHz mono em NumPy (evita bug do PyAV).
    """
    caminho = pathlib.Path(audio_path)
    if not caminho.is_file():
        raise FileNotFoundError(f"Arquivo de audio nao encontrado: {caminho}")

    audio_np = decodificar_pcm_float32(caminho, sample_rate=SR_WHISPER, channels=1)
    duracao_s = len(audio_np) / float(SR_WHISPER)
    if duracao_s <= 0.0:
        raise RuntimeError(f"Audio decodificado vazio: {caminho}")

    total_frames = max(1, int(round(duracao_s * fps)))
    model = _obter_whisper_model(
        model_size=model_size,
        device="cpu",
        compute_type="int8",
    )
    seg_iter, info_w = model.transcribe(
        audio_np,
        language=language,
        word_timestamps=True,
        vad_filter=False,
    )

    palavras: list[dict[str, Any]] = []
    segmentos: list[dict[str, Any]] = []

    for seg in seg_iter:
        seg_t0 = max(0.0, min(duracao_s, float(seg.start)))
        seg_t1 = max(seg_t0, min(duracao_s, float(seg.end)))
        seg_texto = (seg.text or "").strip()
        seg_palavras = 0

        for w in (seg.words or []):
            token = (w.word or "").strip()
            if not token:
                continue
            wt0 = max(0.0, min(duracao_s, float(w.start)))
            wt1 = max(wt0 + 0.02, min(duracao_s, float(w.end)))
            wf0 = int(round(wt0 * fps))
            wf1 = max(wf0 + 1, int(round(wt1 * fps)))
            prob = float(getattr(w, "probability", 0.0) or 0.0)
            palavras.append(
                {
                    "palavra": token,
                    "text": token,
                    "t0": round(wt0, 4),
                    "t1": round(wt1, 4),
                    "f0": wf0,
                    "f1": min(total_frames, wf1),
                    "prob": round(prob, 4),
                }
            )
            seg_palavras += 1

        segmentos.append(
            {
                "id": int(seg.id),
                "t0": round(seg_t0, 4),
                "t1": round(seg_t1, 4),
                "f0": int(round(seg_t0 * fps)),
                "f1": min(total_frames, max(1, int(round(seg_t1 * fps)))),
                "texto": seg_texto,
                "palavras_qtd": seg_palavras,
            }
        )

    palavras_totais = len(palavras)
    wpm_medido = round((palavras_totais / duracao_s) * 60.0, 2) if duracao_s > 0 else 0.0
    blocos = _agrupar_palavras_em_blocos(palavras, duracao_s=duracao_s, fps=fps)
    texto_completo = " ".join(s["texto"] for s in segmentos if s["texto"]).strip()

    resultado: dict[str, Any] = {
        "duracao_s": round(duracao_s, 4),
        "duracao": round(duracao_s, 4),
        "fps": int(fps),
        "total_frames": total_frames,
        "total_quadros": total_frames,
        "idioma_detectado": str(getattr(info_w, "language", language)),
        "palavras_totais": palavras_totais,
        "wpm_medido": wpm_medido,
        "palavras_por_seg": round(palavras_totais / duracao_s, 3),
        "texto": texto_completo,
        "palavras": palavras,
        "blocos": blocos,
        "segmentos": segmentos,
    }

    if json_out is not None:
        out_path = pathlib.Path(json_out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(
            json.dumps(resultado, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )

    return resultado


# ---------------------------------------------------------------------------
# 5. Medicao acustica REA e Masterizacao FFmpeg Lote 01
# ---------------------------------------------------------------------------

def _medir_ebur128(wav_path: pathlib.Path | str) -> dict[str, float]:
    """Executa FFmpeg ebur128=peak=true e extrai LUFS, LRA e True Peak reais."""
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(wav_path),
            "-af",
            "ebur128=peak=true",
            "-f",
            "null",
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace")[-800:]
        raise RuntimeError(f"Falha ao rodar ebur128 em {wav_path}: {err}")

    stderr_txt = proc.stderr.decode("utf-8", errors="replace")
    summary_idx = stderr_txt.rfind("Summary:")
    bloco = stderr_txt[summary_idx:] if summary_idx != -1 else stderr_txt

    m_i = re.search(r"Integrated loudness:\s*\n\s*I:\s*([+-]?\d+(?:\.\d+)?)\s*LUFS", bloco)
    m_lra = re.search(r"Loudness range:\s*\n\s*LRA:\s*([+-]?\d+(?:\.\d+)?)\s*LU", bloco)
    m_tp = re.search(r"True peak:\s*\n\s*Peak:\s*([+-]?\d+(?:\.\d+)?)\s*dBFS", bloco)

    if not (m_i and m_lra and m_tp):
        raise RuntimeError(f"Nao foi possivel extrair Summary ebur128 de {wav_path}:\n{bloco}")

    return {
        "integrated_lufs": round(float(m_i.group(1)), 2),
        "lra_lu": round(float(m_lra.group(1)), 2),
        "true_peak_dbfs": round(float(m_tp.group(1)), 2),
    }


def _rms_db(x: np.ndarray, floor_db: float = -120.0) -> float:
    if x.size == 0:
        return floor_db
    val = float(np.sqrt(np.mean(np.square(x, dtype=np.float64))))
    if val <= 1e-12:
        return floor_db
    return max(floor_db, 20.0 * math.log10(val))


def medir_audio_rea(wav_path: pathlib.Path | str) -> dict[str, Any]:
    """
    Mede objetivamente um arquivo de audio com FFmpeg ebur128=peak=true + NumPy
    (Mid/Side S-M dB, correlacao L/R, duracao exata, % silencio digital zero
    |x| < 1e-4, piso minimo 250 ms) e valida todas as metas do Lote 01.
    """
    caminho = pathlib.Path(wav_path)
    if not caminho.is_file():
        raise FileNotFoundError(f"Arquivo de audio nao encontrado para medicao: {caminho}")

    info = ffprobe_info(caminho)
    ebur = _medir_ebur128(caminho)

    pcm_st = decodificar_pcm_float32(caminho, sample_rate=SR_MASTER, channels=2)
    n_samples = int(pcm_st.shape[0])
    duracao_s = n_samples / float(SR_MASTER)

    left = pcm_st[:, 0].astype(np.float64)
    right = pcm_st[:, 1].astype(np.float64)
    mid = 0.5 * (left + right)
    side = 0.5 * (left - right)

    mid_rms_db = _rms_db(mid, floor_db=-120.0)
    side_rms_db = _rms_db(side, floor_db=-160.0)
    side_minus_mid_db = max(-120.0, side_rms_db - mid_rms_db)

    denom = float(np.linalg.norm(left) * np.linalg.norm(right))
    if denom > 1e-12:
        corr_lr = float(np.dot(left, right) / denom)
    else:
        corr_lr = 1.0

    silencio_zero_pct = float(np.mean(np.abs(mid) < 1e-4) * 100.0) if n_samples > 0 else 100.0

    # Janelas deslizantes de 250 ms (hop 50 ms) para piso minimo e p05
    win = int(round(0.250 * SR_MASTER))
    hop = int(round(0.050 * SR_MASTER))
    if n_samples >= win:
        rms_vals = []
        for start in range(0, n_samples - win + 1, hop):
            rms_vals.append(_rms_db(mid[start : start + win], floor_db=-120.0))
        piso_min_250ms_db = float(np.min(rms_vals))
        piso_p05_250ms_db = float(np.percentile(rms_vals, 5))
    else:
        piso_min_250ms_db = mid_rms_db
        piso_p05_250ms_db = mid_rms_db

    tail_len = min(n_samples, int(round(0.200 * SR_MASTER)))
    tail_200ms_db = _rms_db(mid[-tail_len:], floor_db=-120.0) if tail_len > 0 else -120.0

    checks = {
        "lufs_na_faixa": META_LOTE01["lufs_min"] <= ebur["integrated_lufs"] <= META_LOTE01["lufs_max"],
        "lra_ok": ebur["lra_lu"] <= META_LOTE01["lra_max"],
        "true_peak_ok": ebur["true_peak_dbfs"] <= META_LOTE01["tp_max"],
        "dual_mono_ok": side_minus_mid_db <= META_LOTE01["side_minus_mid_max_db"],
        "zero_silencio_ok": silencio_zero_pct < META_LOTE01["silencio_zero_max_pct"],
        "sample_rate_48k_ok": info["sample_rate_hz"] == SR_MASTER,
        "canais_stereo_dual_mono_ok": info["canais"] == 2,
    }
    passou = (
        checks["lufs_na_faixa"]
        and checks["lra_ok"]
        and checks["true_peak_ok"]
        and checks["dual_mono_ok"]
        and checks["zero_silencio_ok"]
    )

    return {
        "arquivo": str(caminho),
        "sample_rate_hz": info["sample_rate_hz"],
        "canais": info["canais"],
        "duracao_s": round(duracao_s, 4),
        "integrated_lufs": ebur["integrated_lufs"],
        "lra_lu": ebur["lra_lu"],
        "true_peak_dbfs": ebur["true_peak_dbfs"],
        "mid_rms_db": round(mid_rms_db, 2),
        "side_rms_db": round(side_rms_db, 2),
        "side_minus_mid_db": round(side_minus_mid_db, 2),
        "correlacao_estereo_lr": round(corr_lr, 6),
        "silencio_digital_zero_pct": round(silencio_zero_pct, 4),
        "piso_min_250ms_db": round(piso_min_250ms_db, 2),
        "piso_p05_250ms_db": round(piso_p05_250ms_db, 2),
        "tail_200ms_db": round(tail_200ms_db, 2),
        "checks": checks,
        "passou_meta_lote01": passou,
    }


def _medir_loudnorm_pass1(
    wav_in: pathlib.Path,
    target_lufs: float,
    target_lra: float,
    target_tp: float,
) -> dict[str, Any]:
    """Executa a Passada 1 do loudnorm e parseia o JSON de medicao do FFmpeg."""
    af = f"loudnorm=I={target_lufs:.2f}:LRA={target_lra:.2f}:TP={target_tp:.2f}:print_format=json"
    proc = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-nostats",
            "-i",
            str(wav_in),
            "-af",
            af,
            "-f",
            "null",
            "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        check=False,
    )
    if proc.returncode != 0:
        err = proc.stderr.decode("utf-8", errors="replace")[-800:]
        raise RuntimeError(f"Falha na Passada 1 do loudnorm: {err}")

    stderr_txt = proc.stderr.decode("utf-8", errors="replace")
    matches = re.findall(r"\{[^{}]*\"input_i\"[^{}]*\}", stderr_txt, flags=re.DOTALL)
    if not matches:
        raise RuntimeError(f"JSON da Passada 1 do loudnorm nao encontrado:\n{stderr_txt[-600:]}")
    return json.loads(matches[-1])


def _aplicar_loudnorm_2pass_convergente(
    wav_in: pathlib.Path,
    wav_out: pathlib.Path,
    target_lufs: float = -14.2,
    target_lra: float = 3.0,
    target_tp: float = -1.4,
) -> dict[str, Any]:
    """
    Aplica loudnorm real em 2 passadas (Passada 1 JSON + Passada 2 linear=true)
    mantendo saida 48 kHz dual-mono centrado. Se em clipes curtos (< 6 s) o
    linear=true divergir de [-14.7, -14.2] LUFS ou LRA > 3.2 LU, realiza ajuste
    iterativo limpo (compressor + recalibracao) ate convergir na meta Lote 01.
    """
    wav_out.parent.mkdir(parents=True, exist_ok=True)
    # Alvo efetivo seguro dentro de [-14.7, -14.2] (evita derrapar para -14.1)
    alvo_seguro = min(max(target_lufs, META_LOTE01["lufs_min"] + 0.10), META_LOTE01["lufs_max"] - 0.15)
    tp_seguro = min(target_tp, -1.2)

    historico_passadas: list[dict[str, Any]] = []

    with tempfile.TemporaryDirectory(prefix="rea_ln_") as tmp_dir:
        tmp = pathlib.Path(tmp_dir)
        cur_in = tmp / "in_work.wav"
        shutil.copy2(wav_in, cur_in)

        for iteracao in range(1, 5):
            alvo_iter = target_lufs if iteracao == 1 else alvo_seguro
            p1 = _medir_loudnorm_pass1(cur_in, alvo_iter, target_lra, tp_seguro)

            try:
                in_i = float(p1["input_i"])
                in_tp = float(p1["input_tp"])
                in_lra = float(p1["input_lra"])
                in_thresh = float(p1["input_thresh"])
                offset = float(p1["target_offset"])
                finito = all(
                    math.isfinite(v) for v in (in_i, in_tp, in_lra, in_thresh, offset)
                )
            except (KeyError, TypeError, ValueError):
                finito = False

            if finito:
                af_p2 = (
                    f"loudnorm=I={alvo_iter:.2f}:LRA={target_lra:.2f}:TP={tp_seguro:.2f}"
                    f":measured_I={in_i:.2f}:measured_LRA={in_lra:.2f}"
                    f":measured_TP={in_tp:.2f}:measured_thresh={in_thresh:.2f}"
                    f":offset={offset:.2f}:linear=true:print_format=summary,"
                    f"aresample={SR_MASTER},"
                    f"pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1"
                )
            else:
                af_p2 = (
                    f"loudnorm=I={alvo_iter:.2f}:LRA={target_lra:.2f}:TP={tp_seguro:.2f},"
                    f"aresample={SR_MASTER},"
                    f"pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1"
                )

            _run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(cur_in),
                    "-af",
                    af_p2,
                    "-ar",
                    str(SR_MASTER),
                    "-ac",
                    "2",
                    "-c:a",
                    "pcm_s16le",
                    str(wav_out),
                ]
            )

            ebur = _medir_ebur128(wav_out)
            historico_passadas.append(
                {
                    "iteracao": iteracao,
                    "pass1_json": p1,
                    "pos_pass2_ebur128": ebur,
                }
            )

            lufs_ok = META_LOTE01["lufs_min"] <= ebur["integrated_lufs"] <= META_LOTE01["lufs_max"]
            lra_ok = ebur["lra_lu"] <= META_LOTE01["lra_max"]
            tp_ok = ebur["true_peak_dbfs"] <= META_LOTE01["tp_max"]

            if lufs_ok and lra_ok and tp_ok:
                break

            # Se LRA ainda passou de 3.2 LU, comprime suavemente antes da proxima passada
            prox_in = tmp / f"iter_{iteracao}.wav"
            if not lra_ok:
                ratio = min(6.0, 3.5 + 0.8 * iteracao)
                af_fix = (
                    f"acompressor=threshold=-22dB:ratio={ratio:.1f}:attack=5:release=65:makeup=2.0,"
                    f"alimiter=limit={tp_seguro:.2f}dB:level=false:attack=2:release=40,"
                    f"pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1"
                )
                _run_cmd(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(wav_out),
                        "-af",
                        af_fix,
                        "-ar",
                        str(SR_MASTER),
                        "-ac",
                        "2",
                        "-c:a",
                        "pcm_s16le",
                        str(prox_in),
                    ]
                )
                cur_in = prox_in
            else:
                # LRA ja esta dentro da meta; ajuste fino linear + limiter garante LUFS exato
                delta_db = alvo_seguro - ebur["integrated_lufs"]
                af_trim = (
                    f"volume={delta_db:.3f}dB,"
                    f"alimiter=limit={tp_seguro:.2f}dB:level=false:attack=2:release=40,"
                    f"pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1"
                )
                _run_cmd(
                    [
                        "ffmpeg",
                        "-y",
                        "-v",
                        "error",
                        "-i",
                        str(wav_out),
                        "-af",
                        af_trim,
                        "-ar",
                        str(SR_MASTER),
                        "-ac",
                        "2",
                        "-c:a",
                        "pcm_s16le",
                        str(prox_in),
                    ]
                )
                shutil.copy2(prox_in, wav_out)
                ebur_trim = _medir_ebur128(wav_out)
                historico_passadas.append(
                    {
                        "iteracao": f"{iteracao}_trim",
                        "delta_db": round(delta_db, 3),
                        "pos_trim_ebur128": ebur_trim,
                    }
                )
                if (
                    META_LOTE01["lufs_min"] <= ebur_trim["integrated_lufs"] <= META_LOTE01["lufs_max"]
                    and ebur_trim["lra_lu"] <= META_LOTE01["lra_max"]
                    and ebur_trim["true_peak_dbfs"] <= META_LOTE01["tp_max"]
                ):
                    break
                cur_in = prox_in

    return {
        "target_lufs": target_lufs,
        "target_lra": target_lra,
        "target_tp": target_tp,
        "passadas": historico_passadas,
    }


def masterizar_voz_lote01(
    wav_in: pathlib.Path | str,
    wav_out: pathlib.Path | str,
    target_lufs: float = -14.2,
    target_lra: float = 3.0,
    target_tp: float = -1.4,
    max_pause_s: float = 0.18,
    room_tone_db: float = -40.0,
    atempo: float = 1.0,
) -> dict[str, Any]:
    """
    Aplica a cadeia oficial Lote 01 de voz solo:
    - Pre-tratamento: highpass 70 Hz, EQ suave (+1.8 dB em 125 Hz, -1.2 dB em
      320 Hz, -1.5 dB em 5500 Hz), silenceremove (max_pause_s), compressor firme
      (LRA <= 3.2 LU), atempo seguro (0.85..1.14), dual-mono centrado.
    - Injecao de room tone continuo (~ -40 dB passa-banda 60..4000 Hz) + fade-in
      15 ms / fade-out 180 ms na voz para garantir zero silencio digital seco.
    - Loudnorm real em 2 passadas com verificacao convergente.
    """
    in_path = pathlib.Path(wav_in)
    out_path = pathlib.Path(wav_out)
    if not in_path.is_file():
        raise FileNotFoundError(f"Arquivo de voz de entrada nao encontrado: {in_path}")
    out_path.parent.mkdir(parents=True, exist_ok=True)

    atempo_clamped = max(0.85, min(1.14, float(atempo)))
    max_pause_clamped = max(0.08, min(0.65, float(max_pause_s)))

    filtros_pre = [
        f"aresample={SR_MASTER}",
        "aformat=sample_fmts=fltp:channel_layouts=mono",
        "highpass=f=70",
        "equalizer=f=125:t=q:w=1.1:g=1.8",
        "equalizer=f=320:t=q:w=1.2:g=-1.2",
        "equalizer=f=5500:t=q:w=1.4:g=-1.5",
        f"silenceremove=stop_periods=-1:stop_duration={max_pause_clamped:.3f}:stop_threshold=-36dB:window=0.02",
        "acompressor=threshold=-20dB:ratio=3.5:attack=6:release=80:makeup=2.5",
    ]
    if abs(atempo_clamped - 1.0) > 1e-4:
        filtros_pre.append(f"atempo={atempo_clamped:.4f}")

    with tempfile.TemporaryDirectory(prefix="rea_master_") as tmp_dir:
        tmp = pathlib.Path(tmp_dir)
        voz_pre = tmp / "voz_pre.wav"
        voz_com_room = tmp / "voz_room.wav"

        _run_cmd(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(in_path),
                "-af",
                ",".join(filtros_pre),
                "-ar",
                str(SR_MASTER),
                "-ac",
                "1",
                "-c:a",
                "pcm_s16le",
                str(voz_pre),
            ]
        )

        # Se silenceremove reduziu demais (audio muito curto/baixo), reprocessa sem silenceremove
        info_pre = ffprobe_info(voz_pre)
        dur_pre = info_pre["duracao_ffprobe_s"]
        if dur_pre < 0.35:
            filtros_sem_sr = [f for f in filtros_pre if not f.startswith("silenceremove=")]
            _run_cmd(
                [
                    "ffmpeg",
                    "-y",
                    "-v",
                    "error",
                    "-i",
                    str(in_path),
                    "-af",
                    ",".join(filtros_sem_sr),
                    "-ar",
                    str(SR_MASTER),
                    "-ac",
                    "1",
                    "-c:a",
                    "pcm_s16le",
                    str(voz_pre),
                ]
            )
            info_pre = ffprobe_info(voz_pre)
            dur_pre = info_pre["duracao_ffprobe_s"]

        fade_in_s = min(0.015, dur_pre * 0.1)
        fade_out_s = min(0.180, dur_pre * 0.25)
        fade_out_st = max(0.0, dur_pre - fade_out_s)

        # Room tone rosa filtrado 60..4000 Hz calibrado para ficar proximo de room_tone_db
        # (anoisesrc pink a=1.0 apos banda 60..4000 Hz tem RMS ~ -11 dBFS; compensa +11 dB)
        ganho_room_db = float(room_tone_db) + 11.0
        room_fade_edge = min(0.008, dur_pre * 0.05)
        room_fade_out_st = max(0.0, dur_pre - room_fade_edge)

        filter_complex = (
            f"[0:a]afade=t=in:st=0:d={fade_in_s:.4f},"
            f"afade=t=out:st={fade_out_st:.4f}:d={fade_out_s:.4f}[v_fade];"
            f"anoisesrc=d={dur_pre:.4f}:c=pink:r={SR_MASTER}:a=1.0:seed=42,"
            f"highpass=f=60,lowpass=f=4000,volume={ganho_room_db:.2f}dB,"
            f"afade=t=in:st=0:d={room_fade_edge:.4f},"
            f"afade=t=out:st={room_fade_out_st:.4f}:d={room_fade_edge:.4f}[rt];"
            f"[v_fade][rt]amix=inputs=2:duration=first:normalize=0,"
            f"pan=stereo|c0=c0|c1=c0[out]"
        )

        _run_cmd(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                "-i",
                str(voz_pre),
                "-filter_complex",
                filter_complex,
                "-map",
                "[out]",
                "-ar",
                str(SR_MASTER),
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(voz_com_room),
            ]
        )

        ln_relatorio = _aplicar_loudnorm_2pass_convergente(
            voz_com_room,
            out_path,
            target_lufs=target_lufs,
            target_lra=target_lra,
            target_tp=target_tp,
        )

    metricas = medir_audio_rea(out_path)
    return {
        "ok": metricas["passou_meta_lote01"],
        "wav_in": str(in_path),
        "wav_out": str(out_path),
        "atempo_aplicado": round(atempo_clamped, 4),
        "max_pause_s": round(max_pause_clamped, 3),
        "room_tone_db": float(room_tone_db),
        "loudnorm": ln_relatorio,
        "metricas": metricas,
    }


def mixar_cama_e_sfx(
    voz_wav: pathlib.Path | str,
    wav_out: pathlib.Path | str,
    cama_wav: pathlib.Path | str | None = None,
    sfx_eventos: list[dict[str, Any]] | None = None,
    *,
    cama_gain_db: float = -14.0,
    target_lufs: float = -14.2,
    target_lra: float = 3.0,
    target_tp: float = -1.4,
    sidechain_threshold: float = 0.03,
    sidechain_ratio: float = 4.0,
    sidechain_attack_ms: float = 15.0,
    sidechain_release_ms: float = 140.0,
) -> dict[str, Any]:
    """
    Mixa voz masterizada com cama musical em mono + ducking sidechain sub-70Hz
    e camada de eventos SFX posicionados no tempo, finalizando com loudnorm
    real em 2 passadas em -14.2 LUFS / LRA <= 3.2 LU / TP <= -1.4 dBTP / dual-mono.
    """
    voz_path = pathlib.Path(voz_wav)
    out_path = pathlib.Path(wav_out)
    if not voz_path.is_file():
        raise FileNotFoundError(f"Arquivo de voz nao encontrado: {voz_path}")
    out_path.parent.mkdir(parents=True, exist_ok=True)

    info_voz = ffprobe_info(voz_path)
    dur_s = info_voz["duracao_ffprobe_s"]
    if dur_s <= 0.0:
        raise RuntimeError(f"Duracao invalida para voz_wav: {voz_path}")

    cmd_inputs: list[str] = ["-i", str(voz_path)]
    filter_parts: list[str] = []
    stems_mix: list[str] = []

    tem_cama = cama_wav is not None and pathlib.Path(cama_wav).is_file()
    if cama_wav is not None and not tem_cama:
        raise FileNotFoundError(f"Arquivo de cama musical nao encontrado: {cama_wav}")

    if tem_cama:
        filter_parts.append(
            f"[0:a]aresample={SR_MASTER},aformat=sample_fmts=fltp:channel_layouts=mono,"
            f"asplit=2[v_mix][v_sc]"
        )
        stems_mix.append("[v_mix]")

        idx_cama = 1
        cmd_inputs.extend(["-stream_loop", "-1", "-i", str(cama_wav)])
        cama_fade_out_s = min(0.180, dur_s * 0.2)
        cama_fade_out_st = max(0.0, dur_s - cama_fade_out_s)
        filter_parts.append(
            f"[{idx_cama}:a]aresample={SR_MASTER},"
            f"aformat=sample_fmts=fltp:channel_layouts=mono,"
            f"atrim=0:{dur_s:.4f},asetpts=PTS-STARTPTS,"
            f"volume={cama_gain_db:.2f}dB,"
            f"afade=t=in:st=0:d=0.020,"
            f"afade=t=out:st={cama_fade_out_st:.4f}:d={cama_fade_out_s:.4f}[bed]"
        )
        filter_parts.append(
            f"[bed][v_sc]sidechaincompress="
            f"threshold={sidechain_threshold:.4f}:ratio={sidechain_ratio:.2f}"
            f":attack={sidechain_attack_ms:.1f}:release={sidechain_release_ms:.1f}[bed_duck]"
        )
        stems_mix.append("[bed_duck]")
        next_idx = 2
    else:
        filter_parts.append(
            f"[0:a]aresample={SR_MASTER},aformat=sample_fmts=fltp:channel_layouts=mono[v_mix]"
        )
        stems_mix.append("[v_mix]")
        next_idx = 1

    sfx_validos: list[dict[str, Any]] = []
    for ev in (sfx_eventos or []):
        sfx_p = pathlib.Path(ev["path"])
        if not sfx_p.is_file():
            raise FileNotFoundError(f"Arquivo SFX nao encontrado: {sfx_p}")
        t_s = max(0.0, float(ev.get("t_s", 0.0)))
        gain_db = float(ev.get("gain_db", -6.0))
        if t_s >= dur_s:
            continue
        sfx_validos.append({"path": str(sfx_p), "t_s": round(t_s, 4), "gain_db": round(gain_db, 2)})

        cmd_inputs.extend(["-i", str(sfx_p)])
        delay_ms = int(round(t_s * 1000.0))
        lbl = f"sfx_{next_idx}"
        filter_parts.append(
            f"[{next_idx}:a]aresample={SR_MASTER},"
            f"aformat=sample_fmts=fltp:channel_layouts=mono,"
            f"volume={gain_db:.2f}dB,"
            f"adelay={delay_ms}:all=1,"
            f"apad=whole_dur={dur_s:.4f},"
            f"atrim=0:{dur_s:.4f},asetpts=PTS-STARTPTS[{lbl}]"
        )
        stems_mix.append(f"[{lbl}]")
        next_idx += 1

    if len(stems_mix) == 1:
        filter_parts.append(f"{stems_mix[0]}pan=stereo|c0=c0|c1=c0[pre_master]")
    else:
        filter_parts.append(
            f"{''.join(stems_mix)}amix=inputs={len(stems_mix)}:duration=first:normalize=0,"
            f"atrim=0:{dur_s:.4f},asetpts=PTS-STARTPTS,"
            f"pan=stereo|c0=c0|c1=c0[pre_master]"
        )

    sfx_qtd = len(sfx_validos)
    sfx_por_min = round((sfx_qtd / dur_s) * 60.0, 2) if dur_s > 0 else 0.0
    if sfx_qtd == 0:
        sfx_status = "sem_sfx"
    elif sfx_por_min < META_LOTE01["sfx_alvo_min_por_min"]:
        sfx_status = "abaixo_alvo_47_55"
    elif sfx_por_min > META_LOTE01["sfx_alvo_max_por_min"]:
        sfx_status = "acima_alvo_47_55"
    else:
        sfx_status = "dentro_alvo_47_55"

    with tempfile.TemporaryDirectory(prefix="rea_mix_") as tmp_dir:
        pre_master = pathlib.Path(tmp_dir) / "pre_master.wav"
        _run_cmd(
            [
                "ffmpeg",
                "-y",
                "-v",
                "error",
                *cmd_inputs,
                "-filter_complex",
                ";".join(filter_parts),
                "-map",
                "[pre_master]",
                "-ar",
                str(SR_MASTER),
                "-ac",
                "2",
                "-c:a",
                "pcm_s16le",
                str(pre_master),
            ]
        )

        ln_relatorio = _aplicar_loudnorm_2pass_convergente(
            pre_master,
            out_path,
            target_lufs=target_lufs,
            target_lra=target_lra,
            target_tp=target_tp,
        )

    metricas = medir_audio_rea(out_path)
    return {
        "ok": metricas["passou_meta_lote01"],
        "wav_out": str(out_path),
        "duracao_s": metricas["duracao_s"],
        "ducking_aplicado": tem_cama,
        "cama_wav": str(cama_wav) if tem_cama else None,
        "cama_gain_db": cama_gain_db if tem_cama else None,
        "sfx_relatorio": {
            "eventos_aplicados": sfx_qtd,
            "eventos_por_min": sfx_por_min,
            "alvo_lote01_por_min": [
                META_LOTE01["sfx_alvo_min_por_min"],
                META_LOTE01["sfx_alvo_max_por_min"],
            ],
            "status": sfx_status,
            "eventos": sfx_validos,
        },
        "loudnorm": ln_relatorio,
        "metricas": metricas,
    }


# ---------------------------------------------------------------------------
# 6. Pipeline completo e Smoke Test
# ---------------------------------------------------------------------------

def _carregar_texto_cli(args: argparse.Namespace) -> str:
    if args.texto:
        return args.texto.strip()
    if args.texto_file:
        return pathlib.Path(args.texto_file).read_text(encoding="utf-8").strip()
    if args.roteiro_json:
        dados = json.loads(pathlib.Path(args.roteiro_json).read_text(encoding="utf-8"))
        if isinstance(dados, dict):
            if isinstance(dados.get("texto"), str) and dados["texto"].strip():
                return dados["texto"].strip()
            if isinstance(dados.get("narracao"), str) and dados["narracao"].strip():
                return dados["narracao"].strip()
            falas = dados.get("falas") or dados.get("blocos")
            if isinstance(falas, list):
                partes = []
                for item in falas:
                    if isinstance(item, str):
                        partes.append(item.strip())
                    elif isinstance(item, dict) and isinstance(item.get("texto"), str):
                        partes.append(item["texto"].strip())
                if partes:
                    return " ".join(partes)
        raise ValueError(f"Nao foi possivel extrair texto de {args.roteiro_json}.")
    return TEXTO_SMOKE_PADRAO


def _gerar_cama_e_sfx_teste(out_dir: pathlib.Path, dur_s: float) -> tuple[pathlib.Path, list[dict[str, Any]]]:
    """Gera cama grave sub-70Hz + 4 SFX sinteticos curtos apenas para smoke test."""
    cama_path = out_dir / "smoke_cama_sub70hz.wav"
    sfx_path = out_dir / "smoke_sfx_hit.wav"

    # Cama continua com componente sub-70Hz (55 Hz) + pad suave (110 Hz)
    _run_cmd(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=55:sample_rate={SR_MASTER}:duration={max(dur_s + 1.0, 5.0):.2f}",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=110:sample_rate={SR_MASTER}:duration={max(dur_s + 1.0, 5.0):.2f}",
            "-filter_complex",
            "[0:a]volume=-10dB[s1];[1:a]volume=-18dB[s2];[s1][s2]amix=inputs=2:normalize=0[out]",
            "-map",
            "[out]",
            "-ar",
            str(SR_MASTER),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(cama_path),
        ]
    )

    # Transiente curto (90 ms) para validar posicionamento de SFX
    _run_cmd(
        [
            "ffmpeg",
            "-y",
            "-v",
            "error",
            "-f",
            "lavfi",
            "-i",
            f"sine=frequency=240:sample_rate={SR_MASTER}:duration=0.09",
            "-af",
            "afade=t=in:st=0:d=0.005,afade=t=out:st=0.02:d=0.07,volume=-8dB",
            "-ar",
            str(SR_MASTER),
            "-ac",
            "1",
            "-c:a",
            "pcm_s16le",
            str(sfx_path),
        ]
    )

    # 4 eventos em ~4.5s equivale a ~53 eventos/min (dentro da faixa alvo 47..55/min)
    tempos = [0.25, 1.30, 2.45, 3.55]
    sfx_eventos = [
        {"path": str(sfx_path), "t_s": t, "gain_db": -12.0}
        for t in tempos
        if t < dur_s - 0.15
    ]
    return cama_path, sfx_eventos


def executar_smoke_test(
    out_dir: pathlib.Path | str,
    *,
    smoke_local_wav: pathlib.Path | str | None = None,
    speaker: str = GEMINI_SPEAKER_DEFAULT,
    estilo: str = "ref01",
    lite: bool = False,
    whisper_model: str = "small",
    fps: int = FPS_DEFAULT,
    repo_root: pathlib.Path | str | None = None,
) -> dict[str, Any]:
    """
    Executa teste de fumaca completo:
    - Sempre valida dry-run Gemini (padrao + lite) e ElevenLabs Yuri (0 creditos).
    - Se smoke_local_wav for informado, testa o pipeline offline sobre esse WAV.
    - Caso contrario, se GEMINI_API_KEY existir, faz 1 chamada real curta (~4 s)
      no speaker Orus e mede o resultado completo; se nao existir, reporta o
      status real da chave sem gastar creditos ElevenLabs.
    """
    out_path = pathlib.Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    env_status = carregar_env_em_memoria(repo_root)

    relatorio: dict[str, Any] = {
        "modo": "smoke_test",
        "out_dir": str(out_path),
        "env_status": env_status,
        "dry_run_gemini_flash": sintetizar_gemini_tts(
            TEXTO_SMOKE_PADRAO,
            speaker=speaker,
            estilo=estilo,
            lite=False,
            dry_run=True,
            repo_root=repo_root,
        ),
        "dry_run_gemini_lite": sintetizar_gemini_tts(
            TEXTO_SMOKE_PADRAO,
            speaker=speaker,
            estilo=estilo,
            lite=True,
            dry_run=True,
            repo_root=repo_root,
        ),
        "dry_run_elevenlabs_yuri": sintetizar_elevenlabs_yuri(
            TEXTO_SMOKE_PADRAO,
            estilo=estilo,
            dry_run=True,
            allow_paid=False,
            repo_root=repo_root,
        ),
    }

    wav_bruto = out_path / "voz_bruta.wav"
    if smoke_local_wav is not None:
        local_p = pathlib.Path(smoke_local_wav)
        if not local_p.is_file():
            raise FileNotFoundError(f"Arquivo --smoke-local-wav nao encontrado: {local_p}")
        shutil.copy2(local_p, wav_bruto)
        relatorio["origem_audio_smoke"] = {
            "tipo": "local_offline_wav",
            "arquivo_origem": str(local_p),
            "status_gemini_real": (
                "GEMINI_API_KEY ausente no .env - nao foi possivel chamar a API Gemini sem a chave"
                if not env_status["GEMINI_API_KEY"]
                else "ignorado_por_smoke_local_wav"
            ),
        }
    elif env_status["GEMINI_API_KEY"]:
        res_tts = sintetizar_gemini_tts(
            TEXTO_SMOKE_PADRAO,
            wav_out=wav_bruto,
            speaker=speaker,
            estilo=estilo,
            lite=lite,
            dry_run=False,
            repo_root=repo_root,
        )
        relatorio["origem_audio_smoke"] = {
            "tipo": "gemini_api_real",
            "tts_resultado": res_tts,
        }
    else:
        relatorio["origem_audio_smoke"] = {
            "tipo": "somente_dry_run",
            "status_gemini_real": (
                "GEMINI_API_KEY ausente no .env - nao foi possivel chamar a API Gemini sem a chave"
            ),
            "nota": "Passe --smoke-local-wav <path> para validar masterizacao + faster-whisper + mixagem offline.",
        }
        return relatorio

    voz_master = out_path / "voz_master_lote01.wav"
    res_master = masterizar_voz_lote01(
        wav_bruto,
        voz_master,
        target_lufs=-14.2,
        target_lra=3.0,
        target_tp=-1.4,
        max_pause_s=0.18,
        room_tone_db=-40.0,
        atempo=1.0,
    )

    timestamps_path = out_path / "timestamps.json"
    res_ts = gerar_timestamps_whisper(
        voz_master,
        json_out=timestamps_path,
        model_size=whisper_model,
        fps=fps,
    )

    cama_tmp, sfx_tmp = _gerar_cama_e_sfx_teste(out_path, res_master["metricas"]["duracao_s"])
    mix_final = out_path / "mix_final_lote01.wav"
    res_mix = mixar_cama_e_sfx(
        voz_master,
        mix_final,
        cama_wav=cama_tmp,
        sfx_eventos=sfx_tmp,
        cama_gain_db=-16.0,
    )

    relatorio["masterizacao_voz"] = res_master
    relatorio["timestamps_whisper"] = {
        "json_path": str(timestamps_path),
        "duracao_s": res_ts["duracao_s"],
        "total_frames": res_ts["total_frames"],
        "palavras_totais": res_ts["palavras_totais"],
        "wpm_medido": res_ts["wpm_medido"],
        "blocos_qtd": len(res_ts["blocos"]),
        "bloco_0": res_ts["blocos"][0] if res_ts["blocos"] else None,
        "texto": res_ts["texto"],
    }
    relatorio["mix_cama_e_sfx"] = res_mix
    relatorio["ok_geral"] = bool(
        res_master["metricas"]["passou_meta_lote01"]
        and res_mix["metricas"]["passou_meta_lote01"]
        and res_ts["palavras_totais"] > 0
        and len(res_ts["blocos"]) > 0
        and res_ts["blocos"][0]["t0"] == 0.0
    )
    return relatorio


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Motor Audio REA (Lote 01): Gemini 3.8 Flash TTS (Orus) + fallback "
            "ElevenLabs Yuri + faster-whisper + masterizacao FFmpeg 2 passadas."
        )
    )
    parser.add_argument("--texto", type=str, default=None, help="Texto inline para narracao.")
    parser.add_argument("--texto-file", type=str, default=None, help="Arquivo .txt com o roteiro.")
    parser.add_argument("--roteiro-json", type=str, default=None, help="Arquivo roteiro.json.")
    parser.add_argument(
        "--out-dir",
        type=str,
        default="/tmp/motor_audio_rea_out",
        help="Diretorio de saida para WAVs e timestamps.json.",
    )
    parser.add_argument(
        "--provider",
        choices=("auto", "gemini", "elevenlabs"),
        default="auto",
        help="Provedor TTS (padrao: auto = Gemini titular, fallback Yuri).",
    )
    parser.add_argument(
        "--lite",
        action="store_true",
        help="Usa gemini-3.8-flash-lite-tts em vez de gemini-3.8-flash-tts.",
    )
    parser.add_argument(
        "--speaker",
        choices=GEMINI_SPEAKERS_SUPORTADOS,
        default=GEMINI_SPEAKER_DEFAULT,
        help="Speaker Gemini TTS (padrao: Orus).",
    )
    parser.add_argument(
        "--estilo",
        choices=("ref01", "ref02"),
        default="ref01",
        help="Preset REA do Lote 01 (padrao: ref01).",
    )
    parser.add_argument(
        "--cama-wav",
        type=str,
        default=None,
        help="Trilha/cama musical opcional para mixar com ducking sidechain.",
    )
    parser.add_argument(
        "--cama-gain-db",
        type=float,
        default=-14.0,
        help="Ganho inicial da cama musical em dB (padrao: -14.0).",
    )
    parser.add_argument(
        "--sfx-json",
        type=str,
        default=None,
        help="Arquivo JSON com lista de eventos SFX [{path, t_s, gain_db}].",
    )
    parser.add_argument(
        "--allow-paid-fallback",
        action="store_true",
        help="Autoriza explicitamente chamada paga na ElevenLabs (desativado por padrao).",
    )
    parser.add_argument(
        "--atempo",
        type=float,
        default=1.0,
        help="Ajuste de velocidade seguro (clamp 0.85..1.14, padrao: 1.0).",
    )
    parser.add_argument(
        "--max-pause-s",
        type=float,
        default=0.18,
        help="Duracao maxima de pausa interna preservada no silenceremove (padrao: 0.18).",
    )
    parser.add_argument(
        "--fps",
        type=int,
        default=FPS_DEFAULT,
        help="FPS alvo para frames em timestamps.json (padrao: 30).",
    )
    parser.add_argument(
        "--whisper-model",
        type=str,
        default="small",
        help="Modelo faster-whisper (padrao: small).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Valida payloads reais (Gemini + Yuri) sem gastar rede, cota ou creditos.",
    )
    parser.add_argument(
        "--smoke-test",
        action="store_true",
        help="Roda teste de fumaca completo (Orus real se houver GEMINI_API_KEY, ou offline via --smoke-local-wav).",
    )
    parser.add_argument(
        "--smoke-local-wav",
        type=str,
        default=None,
        help="WAV local para validar masterizacao + faster-whisper + mixagem + medicao offline no --smoke-test.",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    if args.smoke_test:
        resultado = executar_smoke_test(
            out_dir=args.out_dir,
            smoke_local_wav=args.smoke_local_wav,
            speaker=args.speaker,
            estilo=args.estilo,
            lite=args.lite,
            whisper_model=args.whisper_model,
            fps=args.fps,
        )
        print(json.dumps(resultado, ensure_ascii=False, indent=2))
        if "ok_geral" in resultado and not resultado["ok_geral"]:
            return 1
        return 0

    texto = _carregar_texto_cli(args)

    if args.dry_run:
        resultado = sintetizar_narracao(
            texto,
            wav_out=None,
            provider=args.provider,
            speaker=args.speaker,
            estilo=args.estilo,
            lite=args.lite,
            dry_run=True,
            allow_paid_fallback=False,
        )
        print(json.dumps(resultado, ensure_ascii=False, indent=2))
        return 0

    out_dir = pathlib.Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    wav_bruto = out_dir / "voz_bruta.wav"
    voz_master = out_dir / "voz_master.wav"
    timestamps_path = out_dir / "timestamps.json"

    res_tts = sintetizar_narracao(
        texto,
        wav_out=wav_bruto,
        provider=args.provider,
        speaker=args.speaker,
        estilo=args.estilo,
        lite=args.lite,
        dry_run=False,
        allow_paid_fallback=args.allow_paid_fallback,
    )
    res_master = masterizar_voz_lote01(
        wav_bruto,
        voz_master,
        max_pause_s=args.max_pause_s,
        atempo=args.atempo,
    )
    res_ts = gerar_timestamps_whisper(
        voz_master,
        json_out=timestamps_path,
        model_size=args.whisper_model,
        fps=args.fps,
    )

    sfx_eventos = None
    if args.sfx_json:
        sfx_eventos = json.loads(pathlib.Path(args.sfx_json).read_text(encoding="utf-8"))

    res_mix = None
    if args.cama_wav or sfx_eventos:
        mix_out = out_dir / "mix_final.wav"
        res_mix = mixar_cama_e_sfx(
            voz_master,
            mix_out,
            cama_wav=args.cama_wav,
            sfx_eventos=sfx_eventos,
            cama_gain_db=args.cama_gain_db,
        )

    saida = {
        "ok": bool(
            res_master["metricas"]["passou_meta_lote01"]
            and (res_mix is None or res_mix["metricas"]["passou_meta_lote01"])
        ),
        "tts": res_tts,
        "masterizacao": res_master,
        "timestamps_json": str(timestamps_path),
        "timestamps_resumo": {
            "duracao_s": res_ts["duracao_s"],
            "total_frames": res_ts["total_frames"],
            "palavras_totais": res_ts["palavras_totais"],
            "wpm_medido": res_ts["wpm_medido"],
            "blocos_qtd": len(res_ts["blocos"]),
        },
        "mix_final": res_mix,
    }
    print(json.dumps(saida, ensure_ascii=False, indent=2))
    return 0 if saida["ok"] else 1


if __name__ == "__main__":
    sys.exit(main())
