// Fallback de render local sem Chromium: Canvas2D via @napi-rs/canvas (Node).
// Uso: node render_node.mjs --mode preflight
//      node render_node.mjs --mode frames --inicio 0 --fim 1800 --passo 6 --largura 540 --altura 960 --destino out/preview_frames
//      node render_node.mjs --mode demo   (12s: gancho 92% + cetico + virada 12% + card 1 vs 2)
import {readFileSync, mkdirSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const aqui = dirname(fileURLToPath(import.meta.url));
let canvasMod;
try { canvasMod = await import('@napi-rs/canvas'); }
catch { canvasMod = await import(process.env.NAPI_CANVAS_PATH); }
const {createCanvas} = canvasMod;
const {drawFrame} = await import(join(aqui, 'scene_ep06.js'));
const ts = JSON.parse(readFileSync(join(aqui, 'timestamps.json'), 'utf8'));
const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace('--', '')] = process.argv[i + 1];
const W = parseInt(args.largura || '540'), H = parseInt(args.altura || '960');
const mode = args.mode || 'preflight';
if (mode === 'preflight') {
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  let ok = 0; const erros = [];
  for (let f = 0; f < 1800; f++) {
    try { drawFrame(ctx, f, W, H, ts); ok++; }
    catch (e) { erros.push(f + ':' + e.message); if (erros.length > 5) break; }
  }
  console.log(`PREFLIGHT ${erros.length ? 'FAIL' : 'OK'} ${ok}/1800` + (erros.length ? ' ' + erros.join(' | ') : ' sem erros JS'));
  process.exit(erros.length ? 1 : 0);
} else if (mode === 'demo') {
  // 4 trechos de 3s a 30fps = 360 quadros / 12s (tempos do roteiro estimado)
  const trechos = [[0, 90], [390, 480], [1410, 1500], [1650, 1740]]; // gancho, cetico, virada espelho, card
  const destino = join(aqui, args.destino || 'out/demo_frames');
  mkdirSync(destino, {recursive: true});
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  let n = 0;
  for (const [ini, fim] of trechos) for (let f = ini; f < fim; f++) {
    drawFrame(ctx, f, W, H, ts);
    writeFileSync(join(destino, `demo_${String(n).padStart(4, '0')}.jpg`), await c.encode('jpeg', 90));
    n++;
  }
  // frames de validacao nomeados
  const chave = {gancho_92: 75, cetico_31: 450, virada_12_espelho: 1500, card_1_vs_2: 1710};
  for (const [nome, f] of Object.entries(chave)) {
    drawFrame(ctx, f, W, H, ts);
    writeFileSync(join(aqui, 'out', `frame_${nome}.png`), await c.encode('png'));
  }
  console.log(`demo: ${n} quadros em ${destino} (${W}x${H}) + frames de validacao em out/`);
} else {
  const inicio = parseInt(args.inicio || '0'), fim = parseInt(args.fim || '1800'),
        passo = parseInt(args.passo || '1'), destino = join(aqui, args.destino || 'out/frames');
  mkdirSync(destino, {recursive: true});
  const c = createCanvas(W, H), ctx = c.getContext('2d');
  let n = 0;
  for (let f = inicio; f < fim; f += passo) {
    drawFrame(ctx, f, W, H, ts);
    writeFileSync(join(destino, `frame_${String(f).padStart(4, '0')}.jpg`), await c.encode('jpeg', 90));
    n++;
  }
  console.log(`frames: ${n} em ${destino} (${W}x${H})`);
}
