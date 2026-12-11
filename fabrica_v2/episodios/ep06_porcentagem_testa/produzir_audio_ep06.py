#!/usr/bin/env python3
"""Audio final do EP06: narracao Orus (Gemini TTS) + alinhamento + mix.

Rodar onde GEMINI_API_KEY existir (ex.: Antigravity). A chave e lida apenas
do ambiente e nunca impressa, salva ou logada. Sem a chave, o script para
com erro claro - NAO usa voz paga/ElevenLabs (proibido no molde EP04/EP06).

Fluxo:
  1. Le roteiro.json (8 atos, texto completo) ao lado deste script.
  2. Gera a narracao com gemini-3.8-flash-tts, speaker Orus (Free Tier).
  3. Alinha palavra por palavra com faster-whisper -> timestamps.json
     (substitui o estimado; conferir marcos_cena contra os pops da timeline).
  4. Mixa narracao + cama_sonora_60s.wav (ducking leve) e normaliza
     para -14,4 LUFS -> mix_final.wav.

Requisitos no ambiente de execucao: pip install google-genai faster-whisper
e ffmpeg no PATH. Uso: python3 produzir_audio_ep06.py [--cama caminho.wav]
"""
import argparse
import base64
import json
import os
import pathlib
import subprocess
import sys
import wave

AQUI = pathlib.Path(__file__).resolve().parent
MODELO = "gemini-3.8-flash-tts"
SPEAKER = "Orus"
LUFS_ALVO = -14.4
# Direcao de interpretacao (estilo ref01 do roteiro): narracao energetica,
# comica, ritmo ~200ppm, pausas curtas nas contagens (Dez. Vinte. Trinta...).
DIRECAO = (
    "Narre em portugues brasileiro, voz masculina energetica e comica, "
    "ritmo rapido de video curto (cerca de 214 palavras por minuto, sem "
    "embolar a diccao), enfase nos numeros da testa, pausa curta e grave "
    "antes de 'doze por cento' na virada, e enfase no CTA final."
)


def gerar_narracao(texto: str, destino: pathlib.Path) -> None:
    if not os.environ.get("GEMINI_API_KEY"):
        sys.exit("GEMINI_API_KEY ausente neste ambiente: narracao Orus nao "
                 "pode ser gerada aqui. Rode onde a chave existir.")
    try:
        from google import genai
        from google.genai import types
    except ImportError:
        sys.exit("Instale o SDK: pip install google-genai")

    # Estrutura EXATA do motor_audio_rea.py (EP04, 200 OK): sem
    # http_options v1beta a API v1 rejeita speechConfig (400
    # INVALID_ARGUMENT, run #1 do EP06).
    part = types.Part(
        text=texto,
        speech_metadata=types.SpeechMetadata(
            speaker="Narrador",
            style=DIRECAO,
        ),
    )
    contents = types.Content(role="user", parts=[part])
    config = types.GenerateContentConfig(
        response_modalities=["AUDIO"],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(voice=SPEAKER),
            language_code="pt-BR",
        ),
    )
    client = genai.Client(
        api_key=os.environ["GEMINI_API_KEY"],
        http_options={"api_version": "v1beta"},
    )
    resposta = client.models.generate_content(
        model=MODELO,
        contents=contents,
        config=config,
    )
    parte = resposta.candidates[0].content.parts[0]
    dados = parte.inline_data.data
    if isinstance(dados, str):
        dados = base64.b64decode(dados)
    # Gemini TTS devolve PCM 16-bit mono 24 kHz
    with wave.open(str(destino), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(24000)
        w.writeframes(dados)
    print(f"narracao gerada: {destino} ({len(dados)} bytes PCM)")


def duracao_s(caminho: pathlib.Path) -> float:
    saida = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(caminho)], text=True)
    return float(saida.strip())


def ajustar_tempo(narracao: pathlib.Path) -> pathlib.Path:
    """Atempo padrao EP04: fecha a narracao em ~59,9s sem cortar o CTA."""
    dur = duracao_s(narracao)
    print(f"narracao bruta: {dur:.3f}s")
    alvo = 59.9
    fator = dur / alvo
    fator = max(0.92, min(1.18, fator))
    if abs(fator - 1.0) < 0.005:
        return narracao
    ajustada = narracao.with_name("narracao_orus_ajustada.wav")
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(narracao),
         "-filter:a", f"atempo={fator:.4f}", "-c:a", "pcm_s16le",
         str(ajustada)], check=True)
    print(f"atempo {fator:.4f} -> {duracao_s(ajustada):.3f}s")
    return ajustada


def gerar_blocos_legenda(palavras: list, texto_roteiro: str = "") -> list:
    """Blocos curtos de legenda no formato do EP04 (texto/t0/t1).

    Agrupa 2-4 palavras alinhadas, quebrando em pontuacao final,
    pausa longa ou bloco cheio. t1 contiguo ao proximo bloco.
    """
    blocos, atual = [], []
    for i, p in enumerate(palavras):
        atual.append(p)
        texto = " ".join(x["palavra"] for x in atual)
        prox = palavras[i + 1] if i + 1 < len(palavras) else None
        pausa = (prox["inicio_s"] - p["fim_s"]) if prox else 0
        if (len(atual) >= 4 or len(texto) >= 24
                or p["palavra"].rstrip().endswith((".", "?", "!"))
                or pausa > 0.35 or prox is None):
            blocos.append({"texto": texto, "t0": atual[0]["inicio_s"],
                           "t1": atual[-1]["fim_s"]})
            atual = []
    for i in range(len(blocos) - 1):
        blocos[i]["t1"] = blocos[i + 1]["t0"]
    if blocos:
        blocos[-1]["t1"] = 60.0
        # Whisper pode perder as ultimas palavras; completa pelo roteiro
        faltam = texto_roteiro.split()[len(palavras):]
        if faltam:
            blocos[-1]["texto"] += " " + " ".join(faltam)
    return blocos


def alinhar(narracao: pathlib.Path, roteiro: dict, destino: pathlib.Path) -> dict:
    try:
        from faster_whisper import WhisperModel
    except ImportError:
        sys.exit("Instale o alinhador: pip install faster-whisper")
    modelo = WhisperModel("small", device="cpu", compute_type="int8")
    segmentos, _ = modelo.transcribe(
        str(narracao), language="pt", word_timestamps=True
    )
    palavras = [
        {"palavra": w.word.strip(), "inicio_s": round(w.start, 3),
         "fim_s": round(w.end, 3)}
        for seg in segmentos for w in (seg.words or [])
    ]
    # Agrupa as palavras alinhadas nos 8 atos pela contagem do roteiro
    atos, cursor = [], 0
    for ato in roteiro["atos"]:
        n = len(ato["fala"].split())
        bloco = palavras[cursor:cursor + n]
        cursor += n
        atos.append({
            "ato": ato["ato"], "nome": ato["nome"], "marco": ato["marco"],
            "alvo_s": ato["alvo_s"], "placar_pct": ato["placar_pct"],
            "fala": ato["fala"],
            "inicio_real_s": bloco[0]["inicio_s"] if bloco else None,
            "fim_real_s": bloco[-1]["fim_s"] if bloco else None,
            "palavras": bloco,
        })
    saida = {
        "episodio_id": "ep06_porcentagem_testa", "duracao_alvo_s": 60,
        "fps": 30, "total_frames": 1800,
        "fonte": "alinhamento faster-whisper da narracao Orus "
                 "(gemini-3.8-flash-tts)",
        "legenda_config": {
            "linha_unica": True, "dist_base_pct": 16.5,
            "y_baseline_ratio": 0.848,
            "cor_texto": "#FFFFFF", "cor_contorno": "#000000",
        },
        "marcos_cena": marcos_cena(atos), "estimado": False,
        "blocos_legenda": gerar_blocos_legenda(palavras, roteiro["texto"]),
        "atos": atos,
    }
    destino.write_text(json.dumps(saida, ensure_ascii=False, indent=2))
    print(f"timestamps alinhados: {destino} ({len(palavras)} palavras)")
    return saida


def mixar(narracao: pathlib.Path, cama: pathlib.Path,
          destino: pathlib.Path) -> None:
    if not cama.exists():
        sys.exit(f"cama sonora nao encontrada: {cama}")
    # Narracao na frente; cama com ducking por sidechain; loudnorm -14,4 LUFS
    filtro = (
        "[0:a]aresample=48000,apad=whole_dur=60[voz];"
        "[1:a]aresample=48000,atrim=0:60[cama];"
        "[cama][voz]sidechaincompress=threshold=0.03:ratio=6:"
        "attack=20:release=300[cama_duck];"
        "[voz][cama_duck]amix=inputs=2:duration=first:normalize=0,"
        f"loudnorm=I={LUFS_ALVO}:TP=-1.5:LRA=11,aresample=48000,"
        "atrim=0:60,apad=whole_dur=60[out]"
    )
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(narracao), "-i", str(cama),
         "-filter_complex", filtro, "-map", "[out]",
         "-c:a", "pcm_s16le", str(destino)],
        check=True,
    )
    print(f"mix final ({LUFS_ALVO} LUFS): {destino}")


def marcos_cena(atos_saida):
    atos = [[a["inicio_real_s"], a["fim_real_s"]] for a in atos_saida]
    return {"atos": atos, **{a["marco"]: a["inicio_real_s"] for a in atos_saida}}

def timestamps_estimados(roteiro, destino):
    """Preview sem narracao: tempos proporcionais as palavras (60s)."""
    palavras = roteiro["texto"].split()
    pesos = [len(w) + 1.6 for w in palavras]
    total = sum(pesos); t = 0.0; alinhadas = []
    for w, peso in zip(palavras, pesos):
        d = 59.6 * peso / total
        alinhadas.append({"palavra": w, "inicio_s": round(t, 3), "fim_s": round(t + d, 3)})
        t += d
    atos, cursor = [], 0
    for ato in roteiro["atos"]:
        n = len(ato["fala"].split()); bloco = alinhadas[cursor:cursor + n]; cursor += n
        atos.append({"ato": ato["ato"], "nome": ato["nome"], "marco": ato["marco"],
                     "alvo_s": ato["alvo_s"], "placar_pct": ato["placar_pct"], "fala": ato["fala"],
                     "inicio_real_s": bloco[0]["inicio_s"], "fim_real_s": bloco[-1]["fim_s"],
                     "palavras": bloco})
    atos[0]["inicio_real_s"] = 0.0; atos[-1]["fim_real_s"] = 60.0
    saida = {"episodio_id": "ep06_porcentagem_testa", "duracao_alvo_s": 60, "fps": 30,
             "total_frames": 1800, "estimado": True,
             "fonte": "ESTIMADO proporcional ao roteiro (sem narracao Orus); regenerar no Actions",
             "legenda_config": {"linha_unica": True, "dist_base_pct": 16.5,
                                "y_baseline_ratio": 0.848, "cor_texto": "#FFFFFF",
                                "cor_contorno": "#000000"},
             "marcos_cena": marcos_cena(atos),
             "blocos_legenda": gerar_blocos_legenda(alinhadas, roteiro["texto"]),
             "atos": atos}
    destino.write_text(json.dumps(saida, ensure_ascii=False, indent=2))
    print(f"timestamps ESTIMADOS: {destino} ({len(alinhadas)} palavras, "
          f"{len(saida['blocos_legenda'])} blocos_legenda)")
    return saida


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--cama", default=str(AQUI / "audio" / "cama_sonora_60s.wav"))
    ap.add_argument("--saida-dir", default=str(AQUI / "audio"))
    ap.add_argument("--dry-run", action="store_true", help="valida roteiro, sem rede")
    ap.add_argument("--estimado", action="store_true",
                    help="timestamps estimados p/ preview/demo, sem narracao")
    args = ap.parse_args()
    saida = pathlib.Path(args.saida_dir)
    saida.mkdir(parents=True, exist_ok=True)
    roteiro = json.loads((AQUI / "roteiro.json").read_text(encoding="utf-8"))
    n = len(roteiro["texto"].split())
    print(f"roteiro: {n} palavras ({n} ppm em 60s), 8 atos, voz {SPEAKER}, "
          f"chave presente: {'sim' if os.environ.get('GEMINI_API_KEY') else 'nao'}")
    if args.dry_run:
        assert 210 <= n <= 220, "fora da faixa 210-220 palavras (ajuste c do Gemini)"
        assert len(roteiro["atos"]) == 8
        assert "quanto ela gosta de você de verdade" in roteiro["texto"]
        assert "quanto você gosta dela" in roteiro["texto"]
        print("dry-run OK (sem rede, sem chave impressa)"); return
    if args.estimado:
        timestamps_estimados(roteiro, AQUI / "timestamps.json"); return

    narracao = saida / "narracao_orus.wav"
    gerar_narracao(roteiro["texto"], narracao)
    narracao = ajustar_tempo(narracao)
    alinhar(narracao, roteiro, AQUI / "timestamps.json")
    mixar(narracao, pathlib.Path(args.cama), saida / "mix_final.wav")
    print(f"mix_final.wav: {duracao_s(saida / 'mix_final.wav'):.3f}s")
    print("OK. Conferir marcos contra timestamps.json "
          "antes do Turbo.")


if __name__ == "__main__":
    main()
