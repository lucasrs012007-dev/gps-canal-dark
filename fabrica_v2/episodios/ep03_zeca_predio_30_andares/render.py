#!/usr/bin/env python3
"""Wrapper deterministico de render para ep03_zeca_predio_30_andares.

Garante sincronizacao sob demanda dos assets CC0 (via fabrica_v2/assets_cc0.py) e
delega a execucao para o motor oficial fabrica_v2/engine/render.py (preflight,
preview 540x960, final 1080x1920, shard e merge).
"""
from __future__ import annotations

import json
import pathlib
import sys

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2 import assets_cc0  # noqa: E402
from fabrica_v2.engine import render as engine_render  # noqa: E402


def _garantir_cc0() -> None:
    manifest = EP_DIR / "assets_cc0" / "manifest_assets.json"
    cfg_path = EP_DIR / "episodio.json"
    if manifest.is_file() or not cfg_path.is_file():
        return
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    cc0 = cfg.get("cc0") or {}
    if not (cc0.get("hdris") or cc0.get("pbrs") or cc0.get("glbs")):
        return
    assets_cc0.prepare_episode_assets(
        EP_DIR,
        hdris=cc0.get("hdris"),
        pbrs=cc0.get("pbrs"),
        glbs=cc0.get("glbs"),
        resolucao=str(cc0.get("resolucao") or "1k"),
        offline_ok=True,
    )


def main(argv: list[str] | None = None) -> int:
    _garantir_cc0()
    raw = list(sys.argv[1:] if argv is None else argv)
    if "--ep" not in raw:
        raw = ["--ep", str(EP_DIR)] + raw
    if "--engine" not in raw:
        raw = ["--engine", "3d"] + raw
    return engine_render.main(raw)


if __name__ == "__main__":
    raise SystemExit(main())
