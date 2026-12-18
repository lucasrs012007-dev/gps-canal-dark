#!/usr/bin/env node
// Demo/stills locais do EP26 (render final 1080 = Turbo/Actions, nunca este script).
//   node render.mjs --stills                         -> qa/stills/*.png (frames-chave 540x960) + folha_contato.png
//   node render.mjs --frames [ini fim] [W H] [destino] -> frame_%04d.jpg (padrão 0..449, 540x960, out/frames)
//   node render.mjs --frames 0 449 540 960 out/frames --mp4  -> + out/demo_ep26_540x960.mp4 (sem áudio, só pra ver movimento)
// Usa Playwright + Chromium pré-instalados e um servidor estático local (raiz fabrica_v2/). Falha se houver erro de console.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..'); // fabrica_v2/
const EP = path.relative(RAIZ, AQUI).split(path.sep).join('/');
const EPI = JSON.parse(fs.readFileSync(path.join(AQUI, 'episodio.json'), 'utf8'));
const FPS = EPI.fps, TOTAL = EPI.total_frames;
// frames-chave: gancho, cada virada de plano, riso cético, revelação
const STILLS = [[0.4, 'p0_gancho_acao'], [1.5, 'p0_punch_choque'], [2.8, 'p1_manha_bagunca'], [3.9, 'p1_punch_cafe'],
  [5.0, 'p2_aponta_3x4'], [6.0, 'p2_bia_comeca_rir'], [7.6, 'p3_riso_cetico_KKK'], [9.3, 'p4_noite_celular'],
  [10.5, 'p5_insert_rec'], [11.7, 'p5_visao_noturna_sofa_mexe'], [12.9, 'p6_revelacao_sobe'], [14.2, 'p6_revelacao_punch']];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.ttf': 'font/ttf', '.png': 'image/png' };
function servidor() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const f = path.join(RAIZ, decodeURIComponent(req.url.split('?')[0]));
      if (!f.startsWith(RAIZ) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { rsp.writeHead(404); return rsp.end(); }
      rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(rsp);
    }).listen(0, '127.0.0.1', () => res(srv));
  });
}
async function abrir(porta, w, h) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const erros = [];
  page.on('pageerror', e => erros.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') erros.push('console: ' + m.text()); });
  await page.goto(`http://127.0.0.1:${porta}/${EP}/player.html`);
  await page.waitForFunction('window.__ready===true', null, { timeout: 60000 });
  return { browser, page, erros };
}
const salvar = (dataUrl, f) => fs.writeFileSync(f, Buffer.from(dataUrl.split(',', 2)[1], 'base64'));
const args = process.argv.slice(2);
const srv = await servidor(); const porta = srv.address().port;
let falhou = false;
try {
  if (args[0] === '--stills') {
    const W = 540, H = 960, dest = path.join(AQUI, 'qa', 'stills'); fs.mkdirSync(dest, { recursive: true });
    const { browser, page, erros } = await abrir(porta, W, H);
    for (const [i, [t, nome]] of STILLS.entries()) {
      const f = Math.round(t * FPS);
      const d = await page.evaluate(([f, W, H]) => { window.__renderFrame(f, W, H); return window.__capturePng(); }, [f, W, H]);
      const arq = path.join(dest, `${String(i).padStart(2, '0')}_t${t.toFixed(1)}s_${nome}.png`); salvar(d, arq); console.log('still', arq);
    }
    await browser.close();
    try { // folha de contato 6x2
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-pattern_type', 'glob', '-i', path.join(dest, '[0-9][0-9]_*.png'), '-vf', 'scale=270:480,tile=6x2:padding=6:color=white', '-frames:v', '1', path.join(AQUI, 'qa', 'folha_contato.png')]);
      console.log('folha', path.join(AQUI, 'qa', 'folha_contato.png'));
    } catch (e) { console.log('aviso: ffmpeg indisponível, sem folha de contato'); }
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
  } else if (args[0] === '--frames') {
    const nums = args.slice(1).filter(a => /^\d+$/.test(a)).map(Number);
    const ini = nums[0] ?? 0, fim = nums[1] ?? TOTAL - 1, W = nums[2] ?? 540, H = nums[3] ?? 960;
    const destArg = args.slice(1).find(a => !/^\d+$/.test(a) && !a.startsWith('--'));
    const dest = path.resolve(AQUI, destArg || 'out/frames'); fs.mkdirSync(dest, { recursive: true });
    const { browser, page, erros } = await abrir(porta, W, H);
    for (let f = ini; f <= fim; f++) {
      const d = await page.evaluate(([f, W, H]) => { window.__renderFrame(f, W, H); return window.__captureJpeg(.92); }, [f, W, H]);
      salvar(d, path.join(dest, `frame_${String(f).padStart(4, '0')}.jpg`));
      if (f % 30 === 0) console.log(`frame ${f}/${fim}`);
    }
    await browser.close();
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
    if (args.includes('--mp4')) {
      const mp4 = path.resolve(AQUI, 'out', `demo_ep26_${W}x${H}.mp4`); fs.mkdirSync(path.dirname(mp4), { recursive: true });
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-start_number', String(ini), '-i', path.join(dest, 'frame_%04d.jpg'),
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', mp4]);
      console.log('mp4', mp4);
    }
  } else {
    console.log('uso: node render.mjs --stills | --frames [ini fim] [W H] [destino] [--mp4]'); falhou = true;
  }
} finally { srv.close(); }
process.exit(falhou ? 1 : 0);
