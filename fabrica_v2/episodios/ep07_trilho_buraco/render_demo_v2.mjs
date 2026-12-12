// Demo 12s EP07 + stills de validacao + preflight 360 (puppeteer local, padrao EP06 remake)
// Uso: node render_demo.mjs   (serve a arvore fabrica_v2 via symlinks em /tmp)
import puppeteer from '/home/hatch/workspace/ep05_nariz_mentira_v2/tools/node_modules/puppeteer/lib/puppeteer/puppeteer.js';
import { mkdirSync, symlinkSync, existsSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';

const EP = '/home/hatch/workspace/ep07_trilho_buraco';
const OUT = join(EP, 'out');
mkdirSync(join(OUT, 'demo_frames_v2'), { recursive: true });
mkdirSync(join(OUT, 'stills_v2'), { recursive: true });

// arvore identica ao repo: fabrica_v2/episodios/ep07_trilho_buraco + fabrica_v2/engine
const STAGE = '/tmp/ep07_stage_v2/fabrica_v2';
rmSync('/tmp/ep07_stage_v2', { recursive: true, force: true });
mkdirSync(join(STAGE, 'episodios'), { recursive: true });
symlinkSync(EP, join(STAGE, 'episodios', 'ep07_trilho_buraco'));
symlinkSync('/home/hatch/workspace/ep06_remake/stage/fabrica_v2/engine', join(STAGE, 'engine'));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
const srv = createServer(async (req, res) => {
  try {
    const path = normalize(join('/tmp/ep07_stage_v2', decodeURIComponent(new URL(req.url, 'http://x').pathname)));
    const data = await readFile(path);
    res.writeHead(200, { 'content-type': MIME[extname(path)] || 'application/octet-stream' });
    res.end(data);
  } catch { res.writeHead(404); res.end('nf'); }
});
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const porta = srv.address().port;
const base = `http://127.0.0.1:${porta}/fabrica_v2/episodios/ep07_trilho_buraco/player_v2.html`;

const browser = await puppeteer.launch({
  headless: 'shell', protocolTimeout: 600000,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const page = await browser.newPage();
await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
const erros = [];
page.on('pageerror', e => erros.push(String(e)));
page.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
await page.goto(base, { waitUntil: 'load' });
await page.waitForFunction('window.__ready === true', { timeout: 30000 });
await page.evaluate(() => document.fonts.ready);

// preflight 360 (demo inteira)
let preOk = 0; const preErr = [];
for (let ini = 0; ini < (process.argv.includes('--sem-preflight') ? 0 : 360); ini += 120) {
  const r = await page.evaluate((a) => {
    let ok = 0; const err = [];
    for (let f = a; f < Math.min(360, a + 120); f++) {
      try { window.__renderFrame(f, 270, 480); ok++; }
      catch (e) { err.push(f + ':' + e.message); }
    }
    return { ok, err };
  }, ini);
  preOk += r.ok; preErr.push(...r.err);
}
console.log('PREFLIGHT', preOk + '/360', preErr.join(' | '));

// stills chave primeiro (validacao visual rapida)
for (const t of [0.0, 1.0, 2.8, 3.6, 5.0, 7.0, 9.0, 10.6, 11.6]) {
  await page.evaluate(tt => window.__renderFrame(Math.round(tt * 30), 540, 960), t);
  await page.screenshot({ path: join(OUT, 'stills_v2', 't' + String(t).replace('.', '_') + '.jpg'), type: 'jpeg', quality: 92 });
}
console.log('stills ok, erros', erros.length, erros.slice(0, 5));
if (process.argv.includes('--so-stills')) { await browser.close(); srv.close(); process.exit(erros.length ? 1 : 0); }

// demo 12s: 360 frames 540x960
for (let f = 0; f < 360; f++) {
  await page.evaluate(ff => window.__renderFrame(ff, 540, 960), f);
  await page.screenshot({ path: join(OUT, 'demo_frames_v2', 'frame_' + String(f).padStart(4, '0') + '.jpg'), type: 'jpeg', quality: 90 });
  if (f % 90 === 0) console.log('frame', f);
}
console.log('demo frames ok, erros', erros.length, erros.slice(0, 5));
await browser.close();
srv.close();
if (erros.length || (!process.argv.includes('--sem-preflight') && preOk !== 360)) process.exit(1);
