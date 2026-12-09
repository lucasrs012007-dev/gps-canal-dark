#!/usr/bin/env python3
"""Orquestrador unico ponta a ponta da Fabrica V2 REA (regra SEM DEMO DESCARTAVEL).

Amarra em um unico comando CLI (e modulo importavel) todas as etapas oficiais:
  1. assets     -> fabrica_v2/assets_cc0.py (download CC0 1K sob demanda + CREDITOS.md)
  2. audio      -> fabrica_v2/motor_audio_rea.py (Gemini 3.8 Flash TTS Orus titular,
                   fallback ElevenLabs Yuri somente com --allow-paid-fallback,
                   faster-whisper timestamps.json e masterizacao -14.2..-14.7 LUFS)
  3. preview    -> fabrica_v2/engine/render.py (preflight 100% + previa 540x960 via player.html)
  4. auditoria  -> fabrica_v2/auditor_visual_rea.py (folha_comparativa_ref01.jpg +
                   6 checks tecnicos + CHECKLIST_CRITICO.md)
  5. gate_turbo -> verificar_aprovacao_turbo (exit 0 libera comando Turbo 1080p,
                   exit 2 bloqueia ate aprovacao 4/4 [x] do Agente Critico Visual)

Seguranca e isolamento:
  - Nunca imprime chaves do .env.
  - Nunca gasta creditos ElevenLabs sem --allow-paid-fallback (bloqueado em --dry-run).
  - Nunca dispara automaticamente o workflow GitHub Actions Turbo (apenas emite o comando).
  - Suporta `python3 fabrica_v2/pipeline_rea.py --dry-run` com ou sem `--episodio-dir`.

Exemplos de uso:
  python3 fabrica_v2/pipeline_rea.py --dry-run
  python3 fabrica_v2/pipeline_rea.py --episodio-dir /tmp/ep_teste --dry-run
  python3 fabrica_v2/pipeline_rea.py --episodio-dir <ep> --etapas assets,audio,preview,auditoria,gate_turbo
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path
from typing import Any, Sequence

FABRICA_DIR = Path(__file__).resolve().parent
REPO_ROOT = FABRICA_DIR.parent
ENGINE_DIR = FABRICA_DIR / "engine"

if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
if str(FABRICA_DIR) not in sys.path:
    sys.path.insert(0, str(FABRICA_DIR))
if str(ENGINE_DIR) not in sys.path:
    sys.path.insert(0, str(ENGINE_DIR))

from fabrica_v2 import assets_cc0  # noqa: E402
from fabrica_v2 import auditor_visual_rea  # noqa: E402
from fabrica_v2 import motor_audio_rea  # noqa: E402
from fabrica_v2.engine import render as engine_render  # noqa: E402

ALL_STAGES: tuple[str, ...] = ("assets", "audio", "preview", "auditoria", "gate_turbo")
TURBO_WORKFLOW_FILE = "render_zeca_3d_turbo.yml"
SAMPLE_DRY_RUN_TEXT = (
    "E se um superima de dez Tesla puxasse tudo na sua rua? "
    "<short pause> Veja o dado real em segundos."
)


def _utc_now_iso() -> str:
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def _parse_stages(raw: str | Sequence[str] | None) -> list[str]:
    if not raw:
        return list(ALL_STAGES)
    if isinstance(raw, str):
        items = [x.strip().lower() for x in raw.split(",") if x.strip()]
    else:
        items = [str(x).strip().lower() for x in raw if str(x).strip()]
    invalid = [x for x in items if x not in ALL_STAGES]
    if invalid:
        raise ValueError(f"Etapa(s) invalida(s): {', '.join(invalid)}. Aceitas: {', '.join(ALL_STAGES)}")
    return items


def _read_json_if_exists(path: Path) -> dict[str, Any]:
    if not path.is_file():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def _extract_episode_text(ep_dir: Path, texto_cli: str | None = None) -> str:
    if texto_cli and texto_cli.strip():
        return texto_cli.strip()

    roteiro_json = ep_dir / "roteiro.json"
    if roteiro_json.is_file():
        data = _read_json_if_exists(roteiro_json)
        if isinstance(data.get("texto"), str) and data["texto"].strip():
            return data["texto"].strip()
        if isinstance(data.get("fala"), str) and data["fala"].strip():
            return data["fala"].strip()
        if isinstance(data.get("narracao"), str) and data["narracao"].strip():
            return data["narracao"].strip()
        segs = data.get("segmentos") or data.get("blocos")
        if isinstance(segs, list):
            parts = [str(s.get("fala") or s.get("texto") or "").strip() for s in segs if isinstance(s, dict)]
            joined = " ".join(p for p in parts if p).strip()
            if joined:
                return joined

    roteiro_txt = ep_dir / "roteiro.txt"
    if roteiro_txt.is_file():
        txt = roteiro_txt.read_text(encoding="utf-8").strip()
        if txt:
            return txt

    ep_cfg = _read_json_if_exists(ep_dir / "episodio.json")
    for k in ("texto", "fala", "roteiro", "narracao"):
        if isinstance(ep_cfg.get(k), str) and ep_cfg[k].strip():
            return ep_cfg[k].strip()

    ts_data = _read_json_if_exists(ep_dir / "timestamps.json")
    if isinstance(ts_data.get("texto"), str) and ts_data["texto"].strip():
        return ts_data["texto"].strip()

    return SAMPLE_DRY_RUN_TEXT


def _extract_cc0_specs(
    ep_cfg: dict[str, Any],
    hdris_cli: list[str] | None = None,
    pbrs_cli: list[str] | None = None,
    glbs_cli: list[str] | None = None,
) -> tuple[list[str], list[str], list[str], str]:
    cc0 = ep_cfg.get("cc0") if isinstance(ep_cfg.get("cc0"), dict) else {}

    def _to_list(val: Any) -> list[str]:
        if not val:
            return []
        if isinstance(val, str):
            return [x.strip() for x in val.split(",") if x.strip()]
        if isinstance(val, list):
            return [str(x).strip() for x in val if str(x).strip()]
        return []

    hdris = list(dict.fromkeys(_to_list(cc0.get("hdris") or cc0.get("hdri")) + _to_list(hdris_cli)))
    pbrs = list(dict.fromkeys(_to_list(cc0.get("pbrs") or cc0.get("pbr")) + _to_list(pbrs_cli)))
    glbs = list(dict.fromkeys(_to_list(cc0.get("glbs") or cc0.get("glb")) + _to_list(glbs_cli)))
    res = str(cc0.get("resolucao") or "1k")
    return hdris, pbrs, glbs, res


def _build_turbo_command(ep_dir: Path) -> str:
    try:
        rel = ep_dir.resolve().relative_to(REPO_ROOT.resolve()).as_posix()
    except ValueError:
        rel = str(ep_dir.resolve())
    return f"gh workflow run {TURBO_WORKFLOW_FILE} -f episodio_dir={rel}"


def validar_fabrica_dry_run(
    *,
    provider: str = "auto",
    speaker: str = motor_audio_rea.GEMINI_SPEAKER_DEFAULT,
    estilo: str = "ref01",
    lite: bool = False,
) -> dict[str, Any]:
    """Valida contrato completo da Fabrica V2 sem exigir diretorio de episodio e sem gastar API."""
    required_files = [
        FABRICA_DIR / "assets_cc0.py",
        FABRICA_DIR / "catalogo_cc0.json",
        FABRICA_DIR / "threejs_helpers_cc0.js",
        FABRICA_DIR / "motor_audio_rea.py",
        FABRICA_DIR / "auditor_visual_rea.py",
        FABRICA_DIR / "pipeline_rea.py",
        ENGINE_DIR / "player.html",
        ENGINE_DIR / "engine_3d.js",
        ENGINE_DIR / "rea_overlay.js",
        ENGINE_DIR / "render.py",
        ENGINE_DIR / "vendor3d" / "three.module.min.js",
        ENGINE_DIR / "vendor3d" / "RoomEnvironment.js",
        ENGINE_DIR / "vendor3d" / "RGBELoader.js",
        ENGINE_DIR / "vendor3d" / "GLTFLoader.js",
        ENGINE_DIR / "fonts" / "Poppins-Bold.ttf",
        ENGINE_DIR / "fonts" / "Poppins-ExtraBold.ttf",
        REPO_ROOT / "refs" / "dados" / "rea_audio_lote01.json",
        auditor_visual_rea.DEFAULT_REFS_DIR,
    ]
    missing = [str(p.relative_to(REPO_ROOT)) for p in required_files if not p.exists()]
    catalog = assets_cc0.load_catalog()
    ref01_frames = auditor_visual_rea.listar_imagens_ordenadas(auditor_visual_rea.DEFAULT_REFS_DIR)

    # Dry-run real do payload TTS (Gemini titular + fallback Yuri bloqueado sem --allow-paid-fallback)
    tts_dry = motor_audio_rea.sintetizar_narracao(
        SAMPLE_DRY_RUN_TEXT,
        wav_out=None,
        provider=provider,
        speaker=speaker,
        estilo=estilo,
        lite=lite,
        dry_run=True,
        allow_paid_fallback=False,
    )

    gem = tts_dry.get("titular_gemini") or (tts_dry if tts_dry.get("provider") == "gemini" else {})
    elv = tts_dry.get("fallback_elevenlabs_yuri") or (tts_dry if tts_dry.get("provider") == "elevenlabs" else {})

    ok = (
        len(missing) == 0
        and len(ref01_frames) >= 8
        and bool(tts_dry.get("dry_run"))
        and len(catalog.get("hdris", [])) > 0
        and len(catalog.get("texturas_pbr", [])) > 0
    )

    return {
        "modo": "factory_dry_run",
        "gerado_em_utc": _utc_now_iso(),
        "ok": ok,
        "arquivos_faltantes": missing,
        "catalogo_cc0": {
            "hdris": len(catalog.get("hdris", [])),
            "texturas_pbr": len(catalog.get("texturas_pbr", [])),
            "modelos_glb": len(catalog.get("modelos_glb", [])),
        },
        "ref01_quadros_chave": len(ref01_frames),
        "audio_tts_dry_run": {
            "provider_solicitado": provider,
            "modelo_gemini": gem.get("model"),
            "speaker_gemini": gem.get("speaker"),
            "gemini_api_key_presente": bool(gem.get("gemini_api_key_presente")),
            "fallback_elevenlabs_voice_id": elv.get("voice_id"),
            "gasto_creditos": int(tts_dry.get("creditos_gastos", 0)),
        },
        "etapas_disponiveis": list(ALL_STAGES),
        "gate_turbo_padrao": "BLOQUEADO (exige 0 FAIL tecnico + 4/4 [x] em CHECKLIST_CRITICO.md)",
        "comando_turbo_exemplo": f"gh workflow run {TURBO_WORKFLOW_FILE} -f episodio_dir=<episodio_dir>",
    }


def executar_pipeline_rea(
    episodio_dir: str | Path,
    *,
    etapas: Sequence[str] | str | None = None,
    dry_run: bool = False,
    executar_preview_em_dry_run: bool = False,
    audio_existente: str | Path | None = None,
    texto_override: str | None = None,
    hdris: list[str] | None = None,
    pbrs: list[str] | None = None,
    glbs: list[str] | None = None,
    offline_ok: bool = True,
    provider: str = "auto",
    speaker: str = motor_audio_rea.GEMINI_SPEAKER_DEFAULT,
    estilo: str = "ref01",
    lite: bool = False,
    allow_paid_fallback: bool = False,
    cama_wav: str | Path | None = None,
    sfx_json: str | Path | None = None,
    preview_w: int = 540,
    preview_h: int = 960,
    preview_step: int = 3,
    workers: int = 1,
    pares_folha: int = 8,
    refs_dir: str | Path | None = None,
    out_dir: str | Path | None = None,
    whisper_model: str = "small",
) -> tuple[int, dict[str, Any]]:
    """Executa as etapas do pipeline REA em um diretorio de episodio.

    Retorna `(exit_code, relatorio)`:
      - `0`: pipeline OK (e Turbo liberado, ou dry-run concluido sem erros)
      - `2`: checks tecnicos/pipeline OK, mas gate Turbo bloqueado aguardando Agente Critico Visual
      - `1`: erro tecnico ou operacional em alguma etapa
    """
    ep_path = Path(episodio_dir).expanduser().resolve()
    if not ep_path.is_dir():
        raise FileNotFoundError(f"Diretorio do episodio nao encontrado: {ep_path}")

    stages = _parse_stages(etapas)
    out_path = Path(out_dir).expanduser().resolve() if out_dir else (ep_path / "out")
    out_path.mkdir(parents=True, exist_ok=True)
    refs_path = Path(refs_dir).expanduser().resolve() if refs_dir else auditor_visual_rea.DEFAULT_REFS_DIR

    ep_cfg = _read_json_if_exists(ep_path / "episodio.json")
    relatorio: dict[str, Any] = {
        "schema_version": "1.0",
        "gerado_em_utc": _utc_now_iso(),
        "episodio_dir": str(ep_path),
        "out_dir": str(out_path),
        "dry_run": bool(dry_run),
        "etapas_solicitadas": stages,
        "etapas": {},
        "comando_turbo": _build_turbo_command(ep_path),
        "gate_turbo_liberado": False,
        "ok": True,
    }

    audio_resolvido: Path | None = None
    if audio_existente:
        audio_resolvido = Path(audio_existente).expanduser().resolve()
    else:
        for cand in (ep_path / "audio" / "mix_final.wav", ep_path / "mix_final.wav", ep_path / "audio" / "voz_master.wav"):
            if cand.is_file():
                audio_resolvido = cand
                break

    frames_dir = out_path / "frames_preview"
    exit_code = 0

    # ------------------------------------------------------------------ 1. ASSETS CC0
    if "assets" in stages:
        req_hdris, req_pbrs, req_glbs, req_res = _extract_cc0_specs(ep_cfg, hdris, pbrs, glbs)
        if not (req_hdris or req_pbrs or req_glbs):
            relatorio["etapas"]["assets"] = {
                "status": "SKIP",
                "resumo": "Nenhum asset CC0 declarado em episodio.json ou flags CLI.",
                "creditos_md": str(ep_path / "CREDITOS.md"),
                "creditos_existe": (ep_path / "CREDITOS.md").is_file(),
            }
        elif dry_run:
            catalog = assets_cc0.load_catalog()
            nao_catalogados: list[str] = []
            for tipo, lista in (("hdri", req_hdris), ("pbr", req_pbrs), ("glb", req_glbs)):
                for item in lista:
                    if not item.startswith("http") and assets_cc0.find_catalog_entry(catalog, tipo, item) is None:
                        nao_catalogados.append(f"{tipo}:{item}")
            relatorio["etapas"]["assets"] = {
                "status": "DRY_RUN_OK",
                "hdris": req_hdris,
                "pbrs": req_pbrs,
                "glbs": req_glbs,
                "resolucao": req_res,
                "nao_catalogados_polyhaven_slugs": nao_catalogados,
                "manifest_existe": (ep_path / "assets_cc0" / "manifest_assets.json").is_file(),
                "creditos_existe": (ep_path / "CREDITOS.md").is_file(),
            }
        else:
            res_cc0 = assets_cc0.prepare_episode_assets(
                ep_path,
                hdris=req_hdris or None,
                pbrs=req_pbrs or None,
                glbs=req_glbs or None,
                resolucao=req_res,
                offline_ok=offline_ok,
            )
            relatorio["etapas"]["assets"] = {
                "status": "PASS",
                "manifest_path": res_cc0["manifest_path"],
                "credits_path": res_cc0["credits_path"],
                "estatisticas": res_cc0["estatisticas"],
            }

    # ------------------------------------------------------------------ 2. AUDIO REA
    if "audio" in stages:
        texto = _extract_episode_text(ep_path, texto_override)
        if dry_run:
            tts_dry = motor_audio_rea.sintetizar_narracao(
                texto,
                wav_out=None,
                provider=provider,
                speaker=speaker,
                estilo=estilo,
                lite=lite,
                dry_run=True,
                allow_paid_fallback=False,
            )
            gem = tts_dry.get("titular_gemini") or (tts_dry if tts_dry.get("provider") == "gemini" else {})
            elv = tts_dry.get("fallback_elevenlabs_yuri") or (tts_dry if tts_dry.get("provider") == "elevenlabs" else {})
            medicao_local = None
            if audio_resolvido and audio_resolvido.is_file():
                medicao_local = motor_audio_rea.medir_audio_rea(audio_resolvido)
            relatorio["etapas"]["audio"] = {
                "status": "DRY_RUN_OK",
                "gasto_creditos": int(tts_dry.get("creditos_gastos", 0)),
                "provider": provider,
                "modelo_gemini": gem.get("model"),
                "speaker_gemini": gem.get("speaker"),
                "gemini_api_key_presente": bool(gem.get("gemini_api_key_presente")),
                "fallback_yuri_voice_id": elv.get("voice_id"),
                "audio_existente": str(audio_resolvido) if audio_resolvido else None,
                "medicao_audio_existente": medicao_local,
                "timestamps_existe": (ep_path / "timestamps.json").is_file(),
            }
        else:
            audio_dir = ep_path / "audio"
            audio_dir.mkdir(parents=True, exist_ok=True)
            ts_path = ep_path / "timestamps.json"

            if audio_resolvido and audio_resolvido.is_file():
                med = motor_audio_rea.medir_audio_rea(audio_resolvido)
                if not ts_path.is_file():
                    motor_audio_rea.gerar_timestamps_whisper(
                        audio_resolvido,
                        json_out=ts_path,
                        model_size=whisper_model,
                        fps=int(ep_cfg.get("fps") or 30),
                    )
                status_audio = "PASS" if med["passou_meta_lote01"] else "FAIL"
                relatorio["etapas"]["audio"] = {
                    "status": status_audio,
                    "origem": "audio_existente",
                    "arquivo": str(audio_resolvido),
                    "timestamps_json": str(ts_path),
                    "metricas": med,
                }
                if status_audio == "FAIL":
                    relatorio["ok"] = False
                    exit_code = 1
            else:
                wav_bruto = audio_dir / "voz_bruta.wav"
                voz_master = audio_dir / "voz_master.wav"
                res_tts = motor_audio_rea.sintetizar_narracao(
                    texto,
                    wav_out=wav_bruto,
                    provider=provider,
                    speaker=speaker,
                    estilo=estilo,
                    lite=lite,
                    dry_run=False,
                    allow_paid_fallback=allow_paid_fallback,
                )
                res_master = motor_audio_rea.masterizar_voz_lote01(wav_bruto, voz_master)
                res_ts = motor_audio_rea.gerar_timestamps_whisper(
                    voz_master,
                    json_out=ts_path,
                    model_size=whisper_model,
                    fps=int(ep_cfg.get("fps") or 30),
                )
                sfx_ev = json.loads(Path(sfx_json).read_text(encoding="utf-8")) if sfx_json else None
                if cama_wav or sfx_ev:
                    mix_final = audio_dir / "mix_final.wav"
                    res_mix = motor_audio_rea.mixar_cama_e_sfx(
                        voz_master,
                        mix_final,
                        cama_wav=cama_wav,
                        sfx_eventos=sfx_ev,
                    )
                    audio_resolvido = mix_final
                    passou = bool(res_mix["metricas"]["passou_meta_lote01"])
                else:
                    audio_resolvido = voz_master
                    res_mix = None
                    passou = bool(res_master["metricas"]["passou_meta_lote01"])

                relatorio["etapas"]["audio"] = {
                    "status": "PASS" if passou else "FAIL",
                    "tts": res_tts,
                    "arquivo": str(audio_resolvido),
                    "timestamps_json": str(ts_path),
                    "palavras_totais": res_ts["palavras_totais"],
                    "blocos_qtd": len(res_ts["blocos"]),
                    "metricas": (res_mix or res_master)["metricas"],
                }
                if not passou:
                    relatorio["ok"] = False
                    exit_code = 1

    # ------------------------------------------------------------------ 3. PREVIEW 540x960
    if "preview" in stages and exit_code == 0:
        if dry_run and not executar_preview_em_dry_run:
            ts_ok = (ep_path / "timestamps.json").is_file()
            cfg_ok = (ep_path / "episodio.json").is_file()
            relatorio["etapas"]["preview"] = {
                "status": "DRY_RUN_OK" if ts_ok else "WARN",
                "modo_3d_detectado": engine_render.detectar_modo_3d(ep_path, "auto", ""),
                "timestamps_json_existe": ts_ok,
                "episodio_json_existe": cfg_ok,
                "player_html": str(ENGINE_DIR / "player.html"),
                "resolucao_alvo": f"{preview_w}x{preview_h}",
                "frames_dir_previsto": str(frames_dir),
            }
        else:
            pre = engine_render.run_3d_preflight(ep_path)
            if not pre["ok"]:
                relatorio["etapas"]["preview"] = {"status": "FAIL", "preflight": pre}
                relatorio["ok"] = False
                exit_code = 1
            else:
                prev = engine_render.render_3d_preview(
                    ep_dir=ep_path,
                    out_dir=out_path,
                    frames_dir=frames_dir,
                    w=preview_w,
                    h=preview_h,
                    preview_step=preview_step,
                    workers=workers,
                )
                relatorio["etapas"]["preview"] = {
                    "status": "PASS" if prev["ok"] else "FAIL",
                    "preflight_frames": pre["frames_verificados"],
                    "preflight_erros": len(pre["erros"]),
                    "frames_dir": prev["frames_dir"],
                    "frames_renderizados": prev["frames_renderizados"],
                    "resolucao": prev["resolucao"],
                    "resumo_cues": prev["resumo_cues"],
                    "preview_meta_json": prev["preview_meta_json"],
                    "erros": prev["erros"],
                }
                if not prev["ok"]:
                    relatorio["ok"] = False
                    exit_code = 1

    # ------------------------------------------------------------------ 4. AUDITORIA VISUAL REA
    if "auditoria" in stages and exit_code == 0:
        imgs = auditor_visual_rea.listar_imagens_ordenadas(frames_dir)
        if dry_run and not imgs:
            ref_imgs = auditor_visual_rea.listar_imagens_ordenadas(refs_path)
            relatorio["etapas"]["auditoria"] = {
                "status": "DRY_RUN_OK",
                "resumo": "Sem quadros renderizados ainda (use --executar-preview para rodar headless no dry-run).",
                "refs_dir": str(refs_path),
                "refs_quadros": len(ref_imgs),
            }
        else:
            folha_info = None
            if imgs and auditor_visual_rea.listar_imagens_ordenadas(refs_path):
                folha_info = auditor_visual_rea.gerar_folha_comparativa_ref01(
                    frames_source=imgs,
                    out_target=out_path / "folha_comparativa_ref01.jpg",
                    refs_dir=refs_path,
                    pares=pares_folha,
                    mostrar_zona_legenda=True,
                )
            aud_rel = auditor_visual_rea.executar_auditoria_tecnica(
                frames_dir=frames_dir,
                audio_path=audio_resolvido,
                episodio_dir=ep_path,
                out_dir=out_path,
                refs_dir=refs_path,
                folha_info=folha_info,
            )
            checklist_md = auditor_visual_rea.gerar_checklist_critico_md(
                relatorio=aud_rel,
                out_dir=out_path,
                folha_path=folha_info["arquivo"] if folha_info else None,
                refs_dir=refs_path,
                episodio_dir=ep_path,
            )
            cnt = aud_rel["resumo_contagem"]
            relatorio["etapas"]["auditoria"] = {
                "status": aud_rel["status_tecnico"],
                "contagem": cnt,
                "folha_comparativa": folha_info["arquivo"] if folha_info else None,
                "auditoria_json": str(out_path / "auditoria_visual_rea.json"),
                "checklist_critico_md": str(checklist_md),
                "checks": [
                    {"id": c["id"], "status": c["status"], "resumo": c["resumo"]}
                    for c in aud_rel["checks"]
                ],
            }
            if cnt["fail"] > 0:
                relatorio["ok"] = False
                exit_code = 1

    # ------------------------------------------------------------------ 5. GATE PRE-TURBO 1080P
    if "gate_turbo" in stages and exit_code == 0:
        aud_json = out_path / "auditoria_visual_rea.json"
        chk_md = out_path / "CHECKLIST_CRITICO.md"
        if aud_json.is_file() and chk_md.is_file():
            aprovado, detalhe = auditor_visual_rea.verificar_aprovacao_turbo(out_dir=out_path)
            relatorio["gate_turbo_liberado"] = bool(aprovado)
            relatorio["etapas"]["gate_turbo"] = {
                "status": "LIBERADO" if aprovado else "BLOQUEADO",
                "aprovado_turbo_1080p": bool(aprovado),
                "motivos_bloqueio": detalhe["motivos_bloqueio"],
                "checklist_marcados": detalhe["checklist"]["marcados"],
                "checklist_total": detalhe["checklist"]["total_itens"],
                "comando_turbo": relatorio["comando_turbo"],
                "comando_verificar_gate": (
                    f"python3 fabrica_v2/auditor_visual_rea.py --out-dir \"{out_path}\" --verificar-aprovacao"
                ),
            }
            if not aprovado and not dry_run:
                exit_code = 2
        else:
            relatorio["gate_turbo_liberado"] = False
            relatorio["etapas"]["gate_turbo"] = {
                "status": "BLOQUEADO_DRY_RUN" if dry_run else "BLOQUEADO",
                "aprovado_turbo_1080p": False,
                "motivos_bloqueio": ["Auditoria tecnica e CHECKLIST_CRITICO.md ainda nao gerados."],
                "comando_turbo": relatorio["comando_turbo"],
            }
            if not dry_run:
                exit_code = 2

    rel_path = out_path / "pipeline_rea_relatorio.json"
    rel_path.write_text(json.dumps(relatorio, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    relatorio["relatorio_json"] = str(rel_path)
    return exit_code, relatorio


def build_arg_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(
        description=(
            "Orquestrador unico Fabrica V2 REA: assets CC0 -> audio Orus/Yuri -> "
            "preview 540x960 -> auditor_visual_rea -> gate Turbo 1080p."
        )
    )
    ap.add_argument("--episodio-dir", type=Path, default=None, help="Diretorio do episodio completo.")
    ap.add_argument(
        "--etapas",
        type=str,
        default=",".join(ALL_STAGES),
        help="Lista separada por virgula de etapas (assets,audio,preview,auditoria,gate_turbo).",
    )
    ap.add_argument("--dry-run", action="store_true", help="Valida contratos, imports, payload TTS e gates sem gastar API.")
    ap.add_argument(
        "--executar-preview",
        action="store_true",
        help="Quando combinado com --dry-run e --episodio-dir, roda preflight + preview 540x960 + auditoria local.",
    )
    ap.add_argument("--audio-existente", type=Path, default=None, help="WAV local ja pronto para evitar chamada TTS.")
    ap.add_argument("--texto", type=str, default=None, help="Texto inline de narracao (opcional).")
    ap.add_argument("--hdri", nargs="+", action="extend", default=None, help="HDRI(s) CC0 opcionais.")
    ap.add_argument("--pbr", nargs="+", action="extend", default=None, help="Textura(s) PBR CC0 opcionais.")
    ap.add_argument("--glb", nargs="+", action="extend", default=None, help="Modelo(s) GLB/GLTF CC0 opcionais.")
    ap.add_argument("--offline-ok", action="store_true", default=True, help="Permite fallback offline limpo nos assets CC0.")
    ap.add_argument("--provider", choices=("auto", "gemini", "elevenlabs"), default="auto", help="Provedor TTS (padrao: auto).")
    ap.add_argument("--speaker", choices=motor_audio_rea.GEMINI_SPEAKERS_SUPORTADOS, default=motor_audio_rea.GEMINI_SPEAKER_DEFAULT)
    ap.add_argument("--estilo", choices=("ref01", "ref02"), default="ref01")
    ap.add_argument("--lite", action="store_true", help="Usa gemini-3.8-flash-lite-tts.")
    ap.add_argument("--allow-paid-fallback", action="store_true", help="Autoriza fallback pago ElevenLabs Yuri.")
    ap.add_argument("--cama-wav", type=Path, default=None, help="Cama musical opcional.")
    ap.add_argument("--sfx-json", type=Path, default=None, help="Lista JSON de SFX opcional.")
    ap.add_argument("--preview-step", type=int, default=3, help="Passo de quadros no preview 540x960.")
    ap.add_argument("--workers", type=int, default=1, help="Workers Playwright no preview 540x960.")
    ap.add_argument("--pares-folha", type=int, default=8, help="Pares na folha_comparativa_ref01.jpg.")
    ap.add_argument("--refs-dir", type=Path, default=auditor_visual_rea.DEFAULT_REFS_DIR)
    ap.add_argument("--out-dir", type=Path, default=None)
    ap.add_argument("--whisper-model", type=str, default="small")
    ap.add_argument("--json", action="store_true", help="Imprime relatorio completo em JSON.")
    return ap


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    if args.episodio_dir is None:
        if args.dry_run:
            res = validar_fabrica_dry_run(
                provider=args.provider,
                speaker=args.speaker,
                estilo=args.estilo,
                lite=args.lite,
            )
            if args.json:
                print(json.dumps(res, ensure_ascii=False, indent=2))
            else:
                st = "PASS" if res["ok"] else "FAIL"
                cat = res["catalogo_cc0"]
                tts = res["audio_tts_dry_run"]
                print(
                    f"[{st} PIPELINE REA DRY-RUN] Fabrica V2 pronta | "
                    f"catalogo_cc0={cat['hdris']} HDRI/{cat['texturas_pbr']} PBR/{cat['modelos_glb']} GLB | "
                    f"ref01={res['ref01_quadros_chave']} quadros | "
                    f"TTS={tts['modelo_gemini']}/{tts['speaker_gemini']} (fallback Yuri={tts['fallback_elevenlabs_voice_id']}, gasto=0) | "
                    f"gate={res['gate_turbo_padrao']}"
                )
                if res["arquivos_faltantes"]:
                    print("  Arquivos faltantes:", ", ".join(res["arquivos_faltantes"]))
            return 0 if res["ok"] else 1
        parser.error("Informe --episodio-dir (ou use --dry-run para validar o contrato da Fabrica V2).")

    try:
        code, rel = executar_pipeline_rea(
            args.episodio_dir,
            etapas=args.etapas,
            dry_run=args.dry_run,
            executar_preview_em_dry_run=args.executar_preview,
            audio_existente=args.audio_existente,
            texto_override=args.texto,
            hdris=args.hdri,
            pbrs=args.pbr,
            glbs=args.glb,
            offline_ok=args.offline_ok,
            provider=args.provider,
            speaker=args.speaker,
            estilo=args.estilo,
            lite=args.lite,
            allow_paid_fallback=args.allow_paid_fallback and (not args.dry_run),
            cama_wav=args.cama_wav,
            sfx_json=args.sfx_json,
            preview_step=args.preview_step,
            workers=args.workers,
            pares_folha=args.pares_folha,
            refs_dir=args.refs_dir,
            out_dir=args.out_dir,
            whisper_model=args.whisper_model,
        )
    except Exception as exc:
        sys.stderr.write(f"[ERRO pipeline_rea] {type(exc).__name__}: {exc}\n")
        return 1

    if args.json:
        print(json.dumps(rel, ensure_ascii=False, indent=2))
    else:
        print(f"[PIPELINE REA] episodio={rel['episodio_dir']} | dry_run={rel['dry_run']} | exit={code}")
        for etapa, info in rel["etapas"].items():
            print(f"  - {etapa}: {info.get('status')}")
        if rel["gate_turbo_liberado"]:
            print(f"[TURBO LIBERADO] Execute manualmente:\n  {rel['comando_turbo']}")
        else:
            print(f"[TURBO BLOQUEADO] Aguardando aprovacao do Agente Critico Visual antes de:\n  {rel['comando_turbo']}")
        print(f"  relatorio: {rel['relatorio_json']}")
    return code


if __name__ == "__main__":
    raise SystemExit(main())
