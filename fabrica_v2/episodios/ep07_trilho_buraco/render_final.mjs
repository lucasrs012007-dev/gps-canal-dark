// EP07 completo 60s: preflight 1800 + stills + frames 1080x1920 (puppeteer, chunks paralelos)
// Uso: node render_final.mjs --preflight | --stills | --frames [ini fim] [largura altura] [destino]
import puppeteer from '/home/hatch/workspace/ep05_nariz_mentira_v2/tools/node_modules/puppeteer/lib/puppeteer/puppeteer.js';
import { mkdirSync, symlinkSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const EP = '/home/hatch/workspace/ep07_trilho_buraco';
const OUT = join(EP, 'out');
const STAGE = '/tmp/ep07_stage_final/fabrica_v2';
rmSync('/tmp/ep07_stage_final', { recursive: true, force: true });
mkdirSync(join(STAGE, 'episodios'), { recursive: true });
symlinkSync(EP, join(STAGE, 'episodios', 'ep07_trilho_buraco'));
symlinkSync('/home/hatch/workspace/ep06_remake/stage/fabrica_v2/engine', join(STAGE, 'engine'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const srv = createServer(async (req, res) => {
  try {
    const path = normalize(join('/tmp/ep07_stage_final', decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const data = await readFile(path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}/fabrica_v2/episodios/ep07_trilho_buraco/player.html?fast=1`;
const browser = await puppeteer.launch({
  headless: 'shell', protocolTimeout: 900000,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const erros = [];
async function novaPagina(w, h) {
  const page = await browser.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 1 });
  page.on('pageerror', e => erros.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
  await page.goto(base, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction('window.__ready === true', { timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const mode = process.argv[2] || '--stills';
if (mode === '--preflight') {
  const page = await novaPagina(540, 960);
  let ok = 0; const err = [];
  for (let ini = 0; ini < 1800; ini += 150) {
    const r = await page.evaluate((a) => {
      let ok = 0; const err = [];
      for (let f = a; f < Math.min(1800, a + 150); f++) {
        try { window.__renderFrame(f, 270, 480); ok++; } catch (e) { err.push(f + ':' + e.message); }
      }
      return { ok, err };
    }, ini);
    ok += r.ok; err.push(...r.err);
    console.log('preflight', ok + '/1800');
  }
  console.log('PREFLIGHT', ok + '/1800', err.join(' | '), 'erros pagina', erros.slice(0, 5));
  await browser.close(); srv.close();
  process.exit(ok === 1800 && !erros.length ? 0 : 1);
} else if (mode === '--stills') {
  mkdirSync(join(OUT, 'stills_final'), { recursive: true });
  const page = await novaPagina(540, 960);
  for (const t of [0.5, 1.0, 3.0, 5.5, 8.5, 11.0, 13.5, 15.8, 18.2, 20.8, 23.2, 25.8, 28.0, 30.5, 34.2, 36.8, 39.0, 41.2, 43.8, 46.5, 49.2, 51.8, 54.2, 56.8, 59.0]) {
    await page.evaluate(tt => window.__renderFrame(Math.round(tt * 30), 540, 960), t);
    await page.screenshot({ path: join(OUT, 'stills_final', 't' + String(t).replace('.', '_') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  console.log('stills ok, erros', erros.length, erros.slice(0, 5));
  await browser.close(); srv.close();
  process.exit(erros.length ? 1 : 0);
} else if (mode === '--frames') {
  const ini = parseInt(process.argv[3] || '0'), fim = parseInt(process.argv[4] || '1800');
  const W = parseInt(process.argv[5] || '1080'), H = parseInt(process.argv[6] || '1920');
  const destino = process.argv[7] || join(OUT, 'frames_final');
  mkdirSync(destino, { recursive: true });
  const passo = parseInt(process.argv[8] || '1');
  const NW = 2, total = Math.ceil((fim - ini) / passo), por = Math.ceil(total / NW);
  const workers = [];
  for (let i = 0; i < NW; i++) {
    const a = ini + i * por * passo, b = Math.min(fim, a + por * passo);
    if (a >= b) continue;
    workers.push((async () => {
      const page = await novaPagina(W, H);
      for (let f = a; f < b; f += passo) {
        const data = await page.evaluate((ff, w, h) => { window.__renderFrame(ff, w, h); return window.__captureJpeg(0.92); }, f, W, H);
        const { writeFileSync } = await import('node:fs');
        writeFileSync(join(destino, 'frame_' + String(f).padStart(4, '0') + '.jpg'), Buffer.from(data.split(',')[1], 'base64'));
        if (f % 150 === 0) console.log('worker', i, 'frame', f);
      }
      await page.close();
      console.log('worker', i, 'done', a, b);
    })());
  }
  await Promise.all(workers);
  console.log('frames ok', ini, fim, W + 'x' + H, 'erros', erros.length, erros.slice(0, 5));
  await browser.close(); srv.close();
  process.exit(erros.length ? 1 : 0);
}
