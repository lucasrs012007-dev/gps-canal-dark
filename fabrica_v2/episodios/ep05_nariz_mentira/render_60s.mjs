// Driver de render do EP05 completo (60s): captura 1800 quadros deterministicos
// via Chromium headless (puppeteer) e valida cada quadro (preflight).
// Uso: node render_60s.mjs [inicio] [fim]     (quadros em ../out/frames60/)
//      STILLS=1 node render_60s.mjs          (1 still por segundo em ../out/stills60/)
import puppeteer from '../tools/node_modules/puppeteer/lib/puppeteer/puppeteer.js';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = dirname(fileURLToPath(import.meta.url));
const FPS = 30;
const TOTAL = 1800;
const stills = process.env.STILLS === '1';
const saida = join(aqui, '..', 'out', stills ? 'stills60' : 'frames60');
mkdirSync(saida, { recursive: true });

const inicio = Number(process.argv[2] ?? 0);
const fim = Number(process.argv[3] ?? TOTAL);

const browser = await puppeteer.launch({
  headless: 'shell',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'],
});
const page = await browser.newPage();
await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 1 });
const erros = [];
page.on('pageerror', (e) => erros.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
await page.goto('file://' + join(aqui, 'player.html'), { waitUntil: 'load' });
await page.waitForFunction('window.__pronto === true', { timeout: 30000 });
await page.evaluate(() => document.fonts.ready);

let capturados = 0;
if (stills) {
  for (let s = 0; s < 60; s++) {
    await page.evaluate((tt) => window.renderFrame(tt), s + 0.5);
    await page.screenshot({ path: join(saida, 'still_' + String(s).padStart(2, '0') + '.jpg'), type: 'jpeg', quality: 90 });
    capturados++;
  }
} else {
  for (let f = inicio; f < fim; f++) {
    const t = f / FPS;
    await page.evaluate((tt) => window.renderFrame(tt), t);
    const nome = 'frame_' + String(f).padStart(4, '0') + '.jpg';
    await page.screenshot({ path: join(saida, nome), type: 'jpeg', quality: 92 });
    capturados++;
    if (f % 120 === 0) console.log('quadro', f, '/', TOTAL);
  }
}
await browser.close();
if (!stills) {
  writeFileSync(join(aqui, '..', 'out', 'preflight_render_60s.json'), JSON.stringify({
    quadros_capturados: capturados, inicio, fim, fps: FPS, total_esperado: TOTAL, erros_console: erros,
  }, null, 2));
}
console.log('capturados', capturados, 'erros', erros.length);
if (erros.length) { console.error(erros.slice(0, 5)); process.exit(1); }
