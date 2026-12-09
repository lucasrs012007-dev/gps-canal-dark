#!/usr/bin/env python3
"""Auditoria objetiva do episodio ep03_zeca_predio_30_andares (delega ao auditor_visual_rea.py)."""
from __future__ import annotations

import pathlib
import sys

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from fabrica_v2 import auditor_visual_rea  # noqa: E402


def main(argv: list[str] | None = None) -> int:
    raw = list(sys.argv[1:] if argv is None else argv)
    if "--episodio-dir" not in raw:
        raw = ["--episodio-dir", str(EP_DIR)] + raw
    if "--verificar-aprovacao" not in raw and "--frames-dir" not in raw:
        frames_dir = EP_DIR / "out" / "frames_preview"
        raw = ["--frames-dir", str(frames_dir), "--audio", str(EP_DIR / "audio" / "mix_final.wav"), "--mostrar-zona-legenda"] + raw
    return auditor_visual_rea.main(raw)


if __name__ == "__main__":
    raise SystemExit(main())
