#!/usr/bin/env python3
"""Template padrao de episodio da Fabrica v2 (padrao Ricks Clips 60s).

Copie esta pasta para fabrica_v2/episodios/<epNN_slug>/ e ajuste:
  - player.html + cena JS do episodio (obrigatorio p/ Turbo)
  - timestamps.json (blocos_legenda, fps, total_frames, legenda_config)
  - audio/mix_final.wav (narracao + cama, loudnorm ~-14 LUFS)
  - EPISODIO_NOME abaixo (ou deixe None: usa o nome da pasta)

Modos (compativeis com .github/workflows/render_zeca_3d_turbo.yml):
  --mode shard --shard-index N --shard-total 6 --workers 3
      Renderiza a fatia de quadros em 1080x1920, queima legendas fixas
      (branca bold, contorno preto, baseline de timestamps.json,
      padrao 16,5% da base) e gera out/chunks/chunk_0N.mp4 sem audio.
  --mode merge --shard-total 6
      Concatena os chunks (total_frames exato), muxa audio/mix_final.wav
      (AAC 192k 48kHz), gera out/<episodio>_1080x1920.mp4 e
      out/folha_contato_1fps_1080.png.
  --mode preflight|preview|final : delega p/ fabrica_v2/engine/render.py.

Origem: adaptado do render.py validado do EP04 (ep04_efeito_espinho),
sem os quadros-chave/titulo especificos daquele episodio.
"""
from __future__ import annotations
import argparse, json, pathlib, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

EP_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = EP_DIR.parents[2]
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))
from fabrica_v2.engine import render as engine_render  # noqa: E402

EPISODIO_NOME = None  # ex.: "ep05_slug"; None = nome da pasta

FONT_CANDIDATES = [
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-ExtraBold.ttf"),
    str(REPO_ROOT / "fabrica_v2" / "engine" / "fonts" / "Poppins-Bold.ttf"),
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]

def _load_font(size):
    for p in FONT_CANDIDATES:
        if pathlib.Path(p).is_file():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

def _carregar_legenda(ts_path):
    data = json.loads(ts_path.read_text(encoding="utf-8"))
    blocos = data.get("blocos_legenda") or data.get("blocos") or []
    cfg = data.get("legenda_config") or {}
    return blocos, float(cfg.get("y_baseline_ratio", 0.848)), float(data.get("fps", 30.0)), int(data.get("total_frames", 1800))

def _texto_ativo(blocos, t):
    for i, b in enumerate(blocos):
        t0, t1 = float(b.get("t0", 0.0)), float(b.get("t1", 0.0))
        if (t0 <= t < t1) or (i == len(blocos) - 1 and t0 <= t <= t1 + 0.05):
            return str(b.get("texto", "")).strip()
    return ""

def aplicar_legendas_fixas(frames_dir, frame_indices, ts_path):
    blocos, y_ratio, fps, _ = _carregar_legenda(ts_path)
    if not blocos:
        return 0
    cache = {}
    def font(sz):
        cache.setdefault(sz, _load_font(sz)); return cache[sz]
    aplicados = 0
    for fidx in frame_indices:
        fp = frames_dir / f"f_{fidx:04d}.jpg"
        if not fp.is_file():
            continue
        texto = _texto_ativo(blocos, fidx / fps)
        if not texto:
            continue
        im = Image.open(fp).convert("RGBA"); w, h = im.size
        scale = w / 540.0
        stroke = max(4, int(round(6.5 * scale)))
        sz = max(24, int(round(36 * scale)))
        probe = ImageDraw.Draw(im)
        while sz > int(round(24 * scale)):
            bb = probe.textbbox((0, 0), texto, font=font(sz), stroke_width=stroke)
            if bb[2] - bb[0] <= int(w * 0.86):
                break
            sz -= 2
        overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        d = ImageDraw.Draw(overlay)
        x, y = w // 2, int(round(h * y_ratio))
        d.text((x, y + max(2, int(round(3.5 * scale)))), texto, font=font(sz),
               fill=(0, 0, 0, 165), stroke_width=stroke + 1, stroke_fill=(0, 0, 0, 165), anchor="ms")
        d.text((x, y), texto, font=font(sz), fill=(255, 255, 255, 255),
               stroke_width=stroke, stroke_fill=(6, 5, 1, 255), anchor="ms")
        Image.alpha_composite(im, overlay).convert("RGB").save(fp, format="JPEG", quality=94, subsampling=0)
        aplicados += 1
    return aplicados

def _exigir_scene_module():
    """Falha alto se o episodio nao declarar scene_module (licao EP05 11/12/2026).

    Sem scene_module exportando buildScene(ctx) no episodio.json, o player
    da engine renderiza a cena padrao generica silenciosamente. Episodio
    com cena standalone precisa de render.py proprio, nao deste template.
    """
    cfg_path = EP_DIR / "episodio.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.is_file() else {}
    if not cfg.get("scene_module"):
        raise SystemExit(
            "episodio.json sem scene_module: o player da engine renderizaria a "
            "cena padrao generica. Declare scene_module (buildScene) ou use um "
            "render.py proprio do episodio (cena standalone). Ver template README."
        )


def executar_shard(args, total_frames, fps, out_dir):
    _exigir_scene_module()
    if args.shard_index is None or args.shard_total is None:
        raise SystemExit("--mode shard exige --shard-index e --shard-total.")
    w, h = int(args.largura or 1080), int(args.altura or 1920)
    start, end, count = engine_render.compute_shard_slice(total_frames, args.shard_index, args.shard_total)
    indices = list(range(start, end))
    tmp = out_dir / "chunks" / f"frames_shard_{args.shard_index:02d}"
    tmp.mkdir(parents=True, exist_ok=True)
    res = engine_render.render_3d_frames(EP_DIR, indices, tmp, w=w, h=h,
                                         workers=args.workers, quality=float(args.qualidade_jpeg))
    if not res.get("ok"):
        raise SystemExit(f"Shard {args.shard_index} falhou: {res.get('erros')}")
    n = aplicar_legendas_fixas(tmp, indices, EP_DIR / "timestamps.json")
    print(f"[SHARD {args.shard_index:02d}] legendas em {n}/{count} quadros ({w}x{h})")
    chunk = out_dir / "chunks" / f"chunk_{args.shard_index:02d}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", str(fps),
                    "-start_number", str(start), "-i", str(tmp / "f_%04d.jpg"),
                    "-frames:v", str(count), "-c:v", "libx264", "-preset", "medium",
                    "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(fps),
                    "-video_track_timescale", "15360", "-g", str(fps), "-an", str(chunk)], check=True)
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"[OK SHARD {args.shard_index:02d}/{args.shard_total}] [{start}..{end-1}] -> {chunk}")
    return 0

def executar_merge(args, total_frames, fps, out_dir):
    if args.shard_total is None:
        raise SystemExit("--mode merge exige --shard-total.")
    audio = pathlib.Path(args.audio).resolve() if args.audio else EP_DIR / "audio" / "mix_final.wav"
    if not audio.is_file():
        raise SystemExit(f"audio/mix_final.wav nao encontrado: {audio}")
    chunks_dir = out_dir / "chunks"; soma = 0; lines = []
    for idx in range(args.shard_total):
        cp = chunks_dir / f"chunk_{idx:02d}.mp4"
        if not cp.is_file():
            raise SystemExit(f"Chunk ausente: {cp}")
        info = engine_render._ffprobe_media(cp)
        vs = next(s for s in info["streams"] if s["codec_type"] == "video")
        soma += int(vs["nb_frames"]); lines.append(f"file '{cp.resolve()}'")
    if soma != total_frames:
        raise SystemExit(f"Soma dos chunks ({soma}) != total_frames ({total_frames})")
    list_file = chunks_dir / "chunks.txt"
    list_file.write_text("\n".join(lines) + "\n", encoding="utf-8")
    nome = EPISODIO_NOME or EP_DIR.name
    mp4 = pathlib.Path(args.saida).resolve() if args.saida else out_dir / f"{nome}_1080x1920.mp4"
    mp4.parent.mkdir(parents=True, exist_ok=True)
    exact = int(round((total_frames / float(fps)) * 48000))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0",
                    "-i", str(list_file), "-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
                    "-c:v", "copy", "-af", f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact}",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-movflags", "+faststart", str(mp4)], check=True)
    print(f"[OK MERGE] {mp4} ({soma} quadros exatos)")
    folha = out_dir / "folha_contato_1fps_1080.png"
    dur = int(round(total_frames / float(fps)))
    cols = 10; rows = (dur + cols - 1) // cols
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp4),
                    "-vf", f"fps=1,scale=270:480,tile={cols}x{rows}",
                    "-frames:v", "1", str(folha)], check=True)
    print(f"[OK FOLHA 1FPS] {folha}")
    return 0

def main(argv=None):
    p = argparse.ArgumentParser(description="Render episodio Fabrica v2 (template)")
    p.add_argument("--mode", default="final", choices=["shard", "merge", "preflight", "preview", "final"])
    p.add_argument("--shard-index", type=int); p.add_argument("--shard-total", type=int)
    p.add_argument("--workers", type=int, default=3)
    p.add_argument("--largura", type=int); p.add_argument("--altura", type=int)
    p.add_argument("--qualidade-jpeg", type=float, default=0.92)
    p.add_argument("--audio"); p.add_argument("--saida")
    p.add_argument("--out-dir", default=str(EP_DIR / "out"))
    args, extras = p.parse_known_args(argv)
    _, _, fps_f, total = _carregar_legenda(EP_DIR / "timestamps.json")
    fps = int(round(fps_f)); out_dir = pathlib.Path(args.out_dir)
    if args.mode == "shard":
        return executar_shard(args, total, fps, out_dir)
    if args.mode == "merge":
        return executar_merge(args, total, fps, out_dir)
    # preflight/preview/final: delega p/ engine mantendo a CLI conhecida
    if hasattr(engine_render, "main"):
        return engine_render.main(["--mode", args.mode] + extras)
    raise SystemExit("engine_render.main nao disponivel; use --mode shard/merge (Turbo).")

if __name__ == "__main__":
    raise SystemExit(main())
