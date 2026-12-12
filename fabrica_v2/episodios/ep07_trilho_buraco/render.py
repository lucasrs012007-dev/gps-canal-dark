#!/usr/bin/env python3
"""Render EP07 demo 12s: preflight/preview/shard/merge/final via Playwright + Chromium.
Deterministico: cada quadro e drawFrame(frame) puro. Audio so entra no merge.
Ex.: python3 render.py --mode preflight
     python3 render.py --mode preview --largura 540 --altura 960
     python3 render.py --mode shard --shard-index 0 --shard-total 6
     python3 render.py --mode merge --audio audio/mix_demo12.wav
"""
import argparse, functools, http.server, os, subprocess, sys, threading
from pathlib import Path

AQUI = Path(__file__).resolve().parent
TOTAL, FPS = 360, 30  # demo 12s; episodio completo = 1800

def servidor(raiz):
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(raiz))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, srv.server_address[1]

def pagina(pw, porta, query="frame=0", caminho="player.html"):
    exe = os.environ.get("CHROMIUM_PATH") or None  # padrao: chromium do playwright
    browser = pw.chromium.launch(executable_path=exe, args=["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 540, "height": 960})
    erros = []
    page.on("pageerror", lambda e: erros.append(str(e)))
    page.on("console", lambda m: erros.append(m.text) if m.type == "error" else None)
    page.goto(f"http://127.0.0.1:{porta}/{caminho}?{query}")
    page.wait_for_function("window.__ready===true", timeout=30000)
    return browser, page, erros

def capturar(page, frames, largura, altura, destino, qualidade):
    destino.mkdir(parents=True, exist_ok=True)
    page.set_viewport_size({"width": largura, "height": altura})
    for f in frames:
        page.evaluate(f"window.__renderFrame({f},{largura},{altura})")
        page.screenshot(path=str(destino / f"frame_{f:04d}.jpg"),
                        type="jpeg", quality=qualidade,
                        clip={"x": 0, "y": 0, "width": largura, "height": altura})

def folha(frames_dir, saida, passo=30):
    from PIL import Image
    arquivos = [frames_dir / f"frame_{f:04d}.jpg" for f in range(0, TOTAL, passo)]
    arquivos = [a for a in arquivos if a.exists()]
    if not arquivos:
        return None
    tw, th, cols = 216, 384, 6
    rows = (len(arquivos) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * th), "white")
    for i, a in enumerate(arquivos):
        im = Image.open(a).convert("RGB"); im.thumbnail((tw, th))
        sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
    saida.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(saida)
    return saida

def merge(out_dir, audio, saida, fps=FPS):
    frames = sorted(out_dir.rglob("frame_*.jpg"))
    # dedupe por numero do quadro, mantendo o primeiro
    vistos, unicos = set(), []
    for f in frames:
        if f.name not in vistos:
            vistos.add(f.name); unicos.append(f)
    if not unicos:
        sys.exit("ERRO merge: nenhum frame_*.jpg em " + str(out_dir))
    lista = out_dir / "concat.txt"
    lista.write_text("".join(f"file '{f.resolve()}'\nduration {1/fps:.6f}\n" for f in unicos)
                     + f"file '{unicos[-1].resolve()}'\n", encoding="utf-8")
    cmd = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lista)]
    if audio and Path(audio).exists():
        cmd += ["-i", str(audio), "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-shortest"]
    cmd += ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-r", str(fps), str(saida)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ERRO ffmpeg merge:\n" + r.stderr[-1500:])
    print(f"merge: {len(unicos)} quadros -> {saida}")

def codificar_chunk(frames_dir, inicio, qtd, out, shard_index):
    """Codifica os JPGs do shard em out/chunks/chunk_XX.mp4 (contrato do Turbo)."""
    chunk = out / "chunks" / f"chunk_{shard_index:02d}.mp4"
    chunk.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-v", "error", "-y", "-framerate", str(FPS),
           "-start_number", str(inicio), "-i", str(frames_dir / "frame_%04d.jpg"),
           "-frames:v", str(qtd), "-c:v", "libx264", "-preset", "medium",
           "-crf", "18", "-pix_fmt", "yuv420p", "-r", str(FPS),
           "-video_track_timescale", "15360", "-g", str(FPS), "-an", str(chunk)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0 or not chunk.exists():
        sys.exit("ERRO ffmpeg chunk:\n" + r.stderr[-1500:])
    print(f"[OK SHARD {shard_index:02d}] {qtd} quadros -> {chunk}")
    return chunk

def merge_chunks(out, audio, saida, shard_total):
    """Merge do Turbo: concatena chunk_XX.mp4 (copy) + muxa o audio."""
    chunks = [out / "chunks" / f"chunk_{i:02d}.mp4" for i in range(shard_total)]
    faltando = [str(c) for c in chunks if not c.exists()]
    if faltando:
        sys.exit("ERRO merge: chunks ausentes: " + ", ".join(faltando))
    lista = out / "chunks" / "chunks.txt"
    lista.write_text("".join(f"file '{c.resolve()}'\n" for c in chunks), encoding="utf-8")
    exact = int(round((TOTAL / FPS) * 48000))
    cmd = ["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", str(lista)]
    if audio and Path(audio).exists():
        cmd += ["-i", str(audio), "-map", "0:v:0", "-map", "1:a:0",
                "-af", f"aresample=48000,apad,atrim=start_sample=0:end_sample={exact}",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000"]
    cmd += ["-c:v", "copy", "-movflags", "+faststart", str(saida)]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit("ERRO ffmpeg merge chunks:\n" + r.stderr[-1500:])
    folha_mp4 = out / "folha_contato_1fps_1080.png"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(saida),
                    "-vf", "fps=1,scale=270:480,tile=10x6", "-frames:v", "1",
                    str(folha_mp4)], check=False)
    print(f"[OK MERGE] {saida} + {folha_mp4}")


def _playwright_ok():
    try:
        import playwright  # noqa
    except ImportError:
        return False
    # Chromium do sistema pode estar bloqueado; so confia se houver browser do playwright
    cache = Path.home() / ".cache" / "ms-playwright"
    return cache.exists() and any(
        f.is_file() and os.access(f, os.X_OK) and f.name in ("chrome", "headless_shell")
        for f in cache.rglob("*"))

def _via_node(args, raiz, out):
    env = dict(os.environ)
    for cand in [os.environ.get("NAPI_CANVAS_PATH"),
                 str(Path.home() / "workspace/ep05_nariz_work/node_modules/@napi-rs/canvas/index.js"),
                 str(raiz / "node_modules/@napi-rs/canvas/index.js")]:
        if cand and Path(cand).exists():
            env["NAPI_CANVAS_PATH"] = cand; break
    def node(*a):
        r = subprocess.run(["node", str(raiz / "render_node.mjs"), *a], env=env, text=True)
        if r.returncode != 0:
            sys.exit(r.returncode)
    if args.mode == "preflight":
        node("--mode", "preflight"); return
    if args.mode == "preview":
        destino = out / "preview_frames"
        node("--mode", "frames", "--inicio", "0", "--fim", str(TOTAL), "--passo", "6",
             "--largura", str(args.largura), "--altura", str(args.altura),
             "--destino", str(destino.relative_to(raiz)) if destino.is_relative_to(raiz) else str(destino))
        folha(destino, out / "folha_contato_preview.png", passo=30)
        merge(destino, args.audio or str(raiz / "audio" / "placeholder_silencio.wav"),
              Path(args.saida) if args.saida else out / "preview_540x960.mp4", fps=5)
        return
    if args.mode == "shard":
        por = (TOTAL + args.shard_total - 1) // args.shard_total
        ini = args.shard_index * por
        fim = min(TOTAL, ini + por)
        node("--mode", "frames", "--inicio", str(ini), "--fim", str(fim),
             "--passo", "1", "--largura", str(args.largura), "--altura", str(args.altura),
             "--destino", f"out/chunks/shard{args.shard_index}")
        codificar_chunk(out / "chunks" / f"shard{args.shard_index}", ini, fim - ini,
                        out, args.shard_index)
        return
    if args.mode == "final":
        node("--mode", "frames", "--inicio", "0", "--fim", str(TOTAL), "--passo", "1",
             "--largura", str(args.largura), "--altura", str(args.altura), "--destino", "out/frames")
        folha(out / "frames", out / "folha_contato_1fps_1080.png", passo=30)
        merge(out / "frames", args.audio or str(raiz / "audio" / "mix_demo12.wav"),
              Path(args.saida) if args.saida else out / "ep07_trilho_buraco_1080x1920.mp4")

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", required=True,
                    choices=["preflight", "preview", "shard", "merge", "final"])
    ap.add_argument("--ep", default=None, help="pasta do episodio (compat engine)")
    ap.add_argument("--shard-index", type=int, default=0)
    ap.add_argument("--shard-total", type=int, default=6)
    ap.add_argument("--workers", type=int, default=3, help="aceito por compat; captura sequencial")
    ap.add_argument("--largura", type=int, default=1080)
    ap.add_argument("--altura", type=int, default=1920)
    ap.add_argument("--qualidade-jpeg", type=int, default=90)
    ap.add_argument("--audio", default=None)
    ap.add_argument("--saida", default=None)
    ap.add_argument("--out-dir", default=None)
    args = ap.parse_args()
    raiz = Path(args.ep).resolve() if args.ep else AQUI
    out = Path(args.out_dir).resolve() if args.out_dir else raiz / "out"
    out.mkdir(parents=True, exist_ok=True)
    if args.mode == "merge":
        audio = args.audio or str(raiz / "audio" / "mix_demo12.wav")
        saida = Path(args.saida) if args.saida else out / "ep07_trilho_buraco_1080x1920.mp4"
        if list((out / "chunks").glob("chunk_*.mp4")):
            merge_chunks(out, audio, saida, args.shard_total)
        else:
            merge(out / "chunks" if (out / "chunks").exists() else out, audio, saida)
        return
    # Fallback local sem Chromium: Node + @napi-rs/canvas (render_node.mjs)
    if os.environ.get("EP07_RENDER_NODE") == "1" or args.mode in ("preflight", "preview", "shard", "final") and not _playwright_ok():
        return _via_node(args, raiz, out)
    from playwright.sync_api import sync_playwright
    repo = raiz.parents[2] if (raiz.parents[1] / "engine" / "vendor3d").exists() else raiz
    caminho = str((raiz / "player.html").relative_to(repo)) if repo != raiz else "player.html"
    srv, porta = servidor(repo)
    try:
        with sync_playwright() as pw:
            if args.mode == "preflight":
                browser, page, erros = pagina(pw, porta, "preflight=1", caminho)
                titulo = page.title(); browser.close()
                print(titulo, ("erros JS: " + " | ".join(erros)) if erros else "sem erros JS")
                sys.exit(0 if titulo.startswith("PREFLIGHT OK") and not erros else 1)
            browser, page, erros = pagina(pw, porta, caminho=caminho)
            if args.mode == "preview":
                destino = out / "preview_frames"
                capturar(page, range(0, TOTAL, 6), args.largura, args.altura,
                         destino, args.qualidade_jpeg)
                browser.close()
                folha(destino, out / "folha_contato_preview.png", passo=30)
                audio = args.audio or str(raiz / "audio" / "placeholder_silencio.wav")
                merge(destino, audio, Path(args.saida) if args.saida
                      else out / "preview_540x960.mp4", fps=5)
            elif args.mode in ("shard", "final"):
                if args.mode == "final":
                    frames, destino = range(TOTAL), out / "frames"
                else:
                    por = (TOTAL + args.shard_total - 1) // args.shard_total
                    ini = args.shard_index * por
                    frames = range(ini, min(TOTAL, ini + por))
                    destino = out / "chunks" / f"shard{args.shard_index}"
                capturar(page, frames, args.largura, args.altura, destino, args.qualidade_jpeg)
                browser.close()
                print(f"{args.mode}: quadros em {destino}")
                if args.mode == "shard":
                    codificar_chunk(destino, ini, len(list(frames)), out, args.shard_index)
                if args.mode == "final":
                    merge(destino, args.audio or str(raiz / "audio" / "mix_demo12.wav"),
                          Path(args.saida) if args.saida else out / "ep07_trilho_buraco_1080x1920.mp4")
                    folha(destino, out / "folha_contato_1fps_1080.png", passo=30)
            if erros:
                sys.exit("ERROS JS: " + " | ".join(erros))
    finally:
        srv.shutdown()

if __name__ == "__main__":
    main()
