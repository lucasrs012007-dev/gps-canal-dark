#!/usr/bin/env node
// Demo/stills locais do EP26 (render final 1080 = Turbo/Actions, nunca este script).
//   node render.mjs --stills   -> qa/stills/*.png (14 frames-chave 540x960) + qa/folha_contato.png (7x2)
//                                 + qa/stills_safe/*.png (mesmos quadros com guia da área limpa) + qa/folha_safe_area.jpg
//   node render.mjs --prova    -> varre os 450 quadros (__probe) e grava qa/prova_metricas.json:
//                                 sofá já andando no frame 0, deslocamento 0→0.5s, corte da reação, duração do riso,
//                                 pista parcial (dedos) sem criatura, lista de planos, cabeça/corpo dentro da área limpa;
//                                 + qa/momentos/*.jpg (frames-chave anotados) + qa/prova_momentos.jpg + qa/gancho_movimento.png
//   node render.mjs --frames [ini fim] [W H] [destino] [--mp4]
//                              -> frame_%04d.jpg (padrão 0..449, 540x960, out/frames); --mp4 fecha out/demo_ep26_WxH.mp4
//                                 (sem áudio, só pra ver movimento) e confere com ffprobe (duração, fps, resolução, quadros)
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
const STILLS = [[0.0, 'p0_frame0_sofa_ja_andando'], [0.5, 'p0_meio_segundo_sofa_andando'], [1.2, 'p0_tranco'], [1.6, 'p1_corte_reacao'],
  [3.4, 'p2_manha_bagunca'], [4.6, 'p2_punch_cafe'], [5.8, 'p3_bia_cetica'], [6.45, 'p3_explode_riso'], [7.4, 'p4_riso_cetico'],
  [9.1, 'p5_noite_celular'], [10.6, 'p6_insert_rec'], [12.2, 'p7_visao_noturna'], [13.7, 'p7_pista_parcial_zoom'], [14.6, 'p7_pista_some']];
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
const limpar = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }; // só pastas geradas por este script
function folha(arquivos, colunas, saida, extra = []) { // folha de contato com ffmpeg (lista explícita, ordem garantida)
  const n = arquivos.length, linhas = Math.ceil(n / colunas);
  const ins = arquivos.flatMap(a => ['-i', a]);
  const fc = arquivos.map((_, i) => `[${i}:v]scale=270:480[s${i}]`).join(';') + ';' + arquivos.map((_, i) => `[s${i}]`).join('') +
    `concat=n=${n}:v=1:a=0,tile=${colunas}x${linhas}:padding=6:color=white[o]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', ...extra, saida]);
  console.log('folha', path.relative(AQUI, saida));
}
const args = process.argv.slice(2);
const srv = await servidor(); const porta = srv.address().port;
let falhou = false;
try {
  if (args[0] === '--stills') {
    const W = 540, H = 960, dest = path.join(AQUI, 'qa', 'stills'), destS = path.join(AQUI, 'qa', 'stills_safe'); limpar(dest); limpar(destS);
    const { browser, page, erros } = await abrir(porta, W, H);
    const lista = [], listaS = [];
    for (const [i, [t, nome]] of STILLS.entries()) {
      const f = Math.round(t * FPS), base = `${String(i).padStart(2, '0')}_t${t.toFixed(2)}s_${nome}`;
      const [d, ds] = await page.evaluate(([f, W, H, lab]) => { window.__renderFrame(f, W, H); return [window.__capturePng(), window.__captureQA({ safe: true, label: lab })]; },
        [f, W, H, `${(f / FPS).toFixed(2)}s  ${nome}`]);
      const arq = path.join(dest, base + '.png'), arqS = path.join(destS, base + '.png'); salvar(d, arq); salvar(ds, arqS);
      lista.push(arq); listaS.push(arqS); console.log('still', path.relative(AQUI, arq));
    }
    await browser.close();
    folha(lista, 7, path.join(AQUI, 'qa', 'folha_contato.png'));
    folha(listaS, 7, path.join(AQUI, 'qa', 'folha_safe_area.jpg'), ['-q:v', '3']);
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
  } else if (args[0] === '--prova') {
    const W = 540, H = 960;
    const { browser, page, erros } = await abrir(porta, W, H);
    const meta = await page.evaluate(() => window.__meta()); const S = meta.SAFE;
    // 1) varredura dos 450 quadros
    const Q = [];
    for (let f = 0; f < TOTAL; f++) Q.push(await page.evaluate(([f, W, H]) => window.__probe(f, W, H), [f, W, H]));
    const r3 = v => Math.round(v * 1000) / 1000, tq = f => r3(f / FPS);
    const planos = []; for (const q of Q) { const u = planos[planos.length - 1]; if (!u || u.plano !== q.plano) planos.push({ plano: q.plano, ini_s: tq(q.f), fim_s: tq(q.f + 1), quadros: 1 }); else { u.fim_s = tq(q.f + 1); u.quadros++; } }
    planos.forEach(p => p.dur_s = r3(p.fim_s - p.ini_s));
    const q0 = Q[0], q05 = Q[15];
    const riso = Q.filter(q => q.pers.bia && q.pers.bia.expr === 'laugh'), pata = Q.filter(q => q.pata);
    const P1 = Q.find(q => q.plano === 'P1');
    const area = {}; // por plano e personagem: pior caso dentro da área limpa
    for (const q of Q) for (const [nome, p] of Object.entries(q.pers)) {
      const k = `${q.plano}/${nome}`, a = area[k] || (area[k] = { quadros: 0, cabeca_fora_safe: 0, corpo_cortado_lados_tela: 0, corpo_fora_safe_lados: 0, pior: { cabeca: [1, 1, 0, 0], corpo: [1, 1, 0, 0] } });
      a.quadros++;
      const [hx0, hy0, hx1, hy1] = p.cabeca, [bx0, by0, bx1, by1] = p.corpo;
      if (hx0 < S.l || hx1 > S.r || hy0 < S.t || hy1 > S.b) a.cabeca_fora_safe++;
      if (bx0 < 0 || bx1 > 1) a.corpo_cortado_lados_tela++;
      if (bx0 < S.l || bx1 > S.r) a.corpo_fora_safe_lados++;
      a.pior.cabeca = [Math.min(a.pior.cabeca[0], hx0), Math.min(a.pior.cabeca[1], hy0), Math.max(a.pior.cabeca[2], hx1), Math.max(a.pior.cabeca[3], hy1)].map(r3);
      a.pior.corpo = [Math.min(a.pior.corpo[0], bx0), Math.min(a.pior.corpo[1], by0), Math.max(a.pior.corpo[2], bx1), Math.max(a.pior.corpo[3], by1)].map(r3);
    }
    const M = {
      gerado_em: new Date().toISOString(), resolucao: [W, H], fps: FPS, total_quadros: Q.length, safe_area: S,
      ajuste1_sofa_andando_no_frame0: {
        frame0: { t: 0, plano: q0.plano, velocidade_rel: r3(q0.vel), sofa_x_mundo: r3(q0.sofa[0]) },
        frame15_0p5s: { t: .5, velocidade_rel: r3(q05.vel), sofa_x_mundo: r3(q05.sofa[0]) },
        deslocamento_0_a_0p5s: { mundo: r3(q0.sofa[0] - q05.sofa[0]), px_540: Math.round((q0.sofaTela[0] - q05.sofaTela[0]) * W), largura_sofa_px_frame0: Math.round((q0.sofaCaixa[2] - q0.sofaCaixa[0]) * W) },
        quadros_0a15_em_movimento: Q.slice(0, 16).filter(q => q.vel > .5).length + '/16',
        camera: 'travada no P0 (tripé), refs fixas: anéis do tapete, rodapé, janela/cortinas, abajur + sombra, poeira parada no mundo',
        ok: q0.vel > .5 && q05.vel > .5 && (q0.sofa[0] - q05.sofa[0]) > 1,
      },
      ajuste2_corte_reacao: { primeiro_quadro_P1: P1 && P1.f, t_s: P1 && tq(P1.f), limite_s: 2.5, ok: !!P1 && P1.f / FPS <= 2.5 },
      ajuste3_riso_cetico: riso.length ? { ini_s: tq(riso[0].f), fim_s: tq(riso[riso.length - 1].f + 1), dur_s: r3(riso.length / FPS), contiguo: riso[riso.length - 1].f - riso[0].f + 1 === riso.length, faixa_pedida_s: [1.5, 2.5], ok: riso.length / FPS >= 1.5 && riso.length / FPS <= 2.5 } : { ok: false },
      ajuste4_sem_revelacao: {
        criatura_inteira_em_algum_quadro: Q.some(q => q.criatura), olhos_acendendo: false,
        pista_parcial_dedos: pata.length ? { ini_s: tq(pata[0].f), fim_s: tq(pata[pata.length - 1].f + 1), dur_s: r3(pata.length / FPS) } : null,
        nota: 'código da criatura removido da cena v2; só existe o sprite dos dedos (pata) colado na frente do sofá',
        ok: !Q.some(q => q.criatura) && pata.length > 0,
      },
      ajuste5_area_limpa: area,
      planos,
    };
    fs.writeFileSync(path.join(AQUI, 'qa', 'prova_metricas.json'), JSON.stringify(M, null, 1));
    console.log('PLANOS:', planos.map(p => `${p.plano} ${p.ini_s}-${p.fim_s} (${p.dur_s}s)`).join(' | '));
    for (const k of Object.keys(M).filter(k => k.startsWith('ajuste'))) console.log(k, JSON.stringify(M[k]));
    // 2) frames-chave anotados (marcas tracejadas = onde o sofá estava no frame 0: prova de movimento contra refs fixas)
    const c0 = q0.sofaCaixa, marca0 = [{ x: c0[0], y0: c0[1] - .03, y1: c0[3] + .02, txt: 'frame 0' }, { x: c0[2], y0: c0[1] - .03, y1: c0[3] + .02, txt: 'frame 0' }];
    const px05 = M.ajuste1_sofa_andando_no_frame0.deslocamento_0_a_0p5s.px_540, rs = M.ajuste3_riso_cetico;
    const MOM = [
      [0, 'm1_0s_sofa_ja_andando', `0.00s FRAME 0: sofá JÁ deslizando\nvel ${r3(q0.vel)} · câmera travada · refs fixas`, marca0],
      [15, 'm2_0.5s_sofa_andou', `0.50s: sofá andou ${px05}px desde o frame 0\ntracejado = posição no frame 0`, marca0],
      [P1.f + 3, 'm3_reacao_corte', `corte pra reação em ${tq(P1.f)}s (limite 2.5s)\nquadro ${tq(P1.f + 3)}s: Zeca na porta, !?`, []],
      [riso[0].f, 'm4_riso_comeca', `${rs.ini_s}s riso cético COMEÇA\n(cética de braços cruzados até aqui)`, []],
      [Math.round(7.3 * FPS), 'm5_riso_close', `7.30s riso cético (close, punch-in)\nduração total ${rs.dur_s}s`, []],
      [riso[riso.length - 1].f, 'm6_riso_ultimo_quadro', `${tq(riso[riso.length - 1].f)}s último quadro do riso`, []],
      [riso[riso.length - 1].f + 1, 'm7_riso_acabou', `${tq(riso[riso.length - 1].f + 1)}s corte: riso acabou\n(${rs.ini_s}–${rs.fim_s}s = ${rs.dur_s}s)`, []],
      [Math.round(13.7 * FPS), 'm8_pista_parcial', '13.70s PISTA PARCIAL: só dedos\nsem criatura, sem olhos', []],
      [Math.round(14.5 * FPS), 'm9_pista_some', '14.50s dedos somem → !?\n(nada revelado)', []],
    ];
    const dm = path.join(AQUI, 'qa', 'momentos'); limpar(dm); const listaM = [];
    for (const [f, nome, lab, marcas] of MOM) {
      const d = await page.evaluate(([f, W, H, lab, marcas]) => { window.__renderFrame(f, W, H); return window.__captureQA({ label: lab, marcas, type: 'image/jpeg', q: .9 }); }, [f, W, H, lab, marcas]);
      const arq = path.join(dm, `${nome}.jpg`); salvar(d, arq); listaM.push(arq); console.log('momento', path.relative(AQUI, arq));
    }
    folha(listaM, 5, path.join(AQUI, 'qa', 'prova_momentos.jpg'), ['-q:v', '3']);
    // 3) tira do gancho (0 → 1.25s a cada 0.25s) com a posição do frame 0 marcada
    const dg = path.join(AQUI, 'out', 'gancho'); limpar(dg); const listaG = [];
    for (const t of [0, .25, .5, .75, 1.0, 1.25]) {
      const f = Math.round(t * FPS);
      const d = await page.evaluate(([f, W, H, lab, marcas]) => { window.__renderFrame(f, W, H); return window.__captureQA({ label: lab, marcas }); }, [f, W, H, `t=${t.toFixed(2)}s`, marca0]);
      const arq = path.join(dg, `g_${f}.png`); salvar(d, arq); listaG.push(arq);
    }
    folha(listaG, 6, path.join(AQUI, 'qa', 'gancho_movimento.png'));
    await browser.close();
    const reprovado = Object.keys(M).filter(k => k.startsWith('ajuste') && M[k].ok === false);
    if (reprovado.length) { falhou = true; console.error('REPROVADO:', reprovado.join(', ')); }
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
        '-frames:v', String(fim - ini + 1), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-movflags', '+faststart', mp4]);
      console.log('mp4', mp4);
      const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries',
        'stream=width,height,r_frame_rate,nb_read_frames,codec_name,pix_fmt:format=duration', '-of', 'json', mp4]).toString());
      const s = pr.streams[0]; console.log(`ffprobe: ${s.codec_name} ${s.width}x${s.height} ${s.pix_fmt} ${s.r_frame_rate}fps ${s.nb_read_frames} quadros ${(+pr.format.duration).toFixed(3)}s`);
    }
  } else {
    console.log('uso: node render.mjs --stills | --prova | --frames [ini fim] [W H] [destino] [--mp4]'); falhou = true;
  }
} finally { srv.close(); }
process.exit(falhou ? 1 : 0);
