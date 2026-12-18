#!/usr/bin/env node
// EP27 DEMO "Apartamento 1 Real" — stills, prova dos beats do molde, quadros e MP4 (sem voz; trilha muda até entrar a voz/SFX).
//   node render.mjs --stills                          -> qa/stills/*.jpg (beats do molde) + qa/folha_contato.jpg + qa/folha_safe_area.jpg + qa/sfx_cues.json
//   node render.mjs --prova                           -> varre os 600 quadros (__demoProbe) → qa/prova_demo.json (checklist do molde, 180°, contato, cortes)
//   node render.mjs --frames [ini fim] [W H] [dest]   -> frame_%04d.jpg (padrão 0..599, 1080x1920, out/frames_1080)
//   node render.mjs --final                           -> out/ep27_apartamento_1_real_demo_1080x1920.mp4 (+ 540x960) + gate ffprobe/movimento → qa/gate_ffprobe.json
// Playwright + Chromium pré-instalados, servidor estático local (raiz fabrica_v2/). Falha se houver erro de console.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const EP = path.relative(RAIZ, AQUI).split(path.sep).join('/');
const EPI = JSON.parse(fs.readFileSync(path.join(AQUI, 'episodio.json'), 'utf8'));
const FPS = EPI.fps, TOTAL = EPI.total_frames, NOME = 'ep27_apartamento_1_real_demo';
const STILLS = [
  [0.05, 'A1_gancho_raio_fachada'], [0.6, 'A1_fachada_chuva'], [1.2, 'A2_numero_diegetico_placa_R$1_KA-CHING'], [1.9, 'A2_placa'],
  [2.6, 'B_POV_cetico_segura_contrato'], [3.7, 'B_paradoxo_PFF'], [4.5, 'C_POV_contrato_R$1'], [5.5, 'C_regra_clausula_7'], [6.0, 'C_DUN_espelho'],
  [6.9, 'D_assina_sem_ler'], [7.4, 'D_rabisco'], [7.8, 'D_analogia_celular_PLIM_li_e_aceito'], [8.4, 'E1_relogio_2h59_TIC'], [8.7, 'E1_3h00_DONG'],
  [9.15, 'E2_olha_o_espelho'], [9.4, 'E2_vira_reflexo_nao_vira'], [9.7, 'E2_reflexo_sorri_VUMP'], [9.98, 'E2_ultimo_quadro'],
];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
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
const limpar = d => { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); };
function folha(arquivos, colunas, saida) {
  const n = arquivos.length, linhas = Math.ceil(n / colunas), ins = arquivos.flatMap(a => ['-i', a]);
  const fc = arquivos.map((_, i) => `[${i}:v]scale=216:384[s${i}]`).join(';') + ';' + arquivos.map((_, i) => `[s${i}]`).join('') + `concat=n=${n}:v=1:a=0,tile=${colunas}x${linhas}:padding=4:color=white[o]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', '-q:v', '3', saida]);
}
const r3 = v => Math.round(v * 1000) / 1000;
const args = process.argv.slice(2), nums = args.slice(1).filter(a => /^\d+$/.test(a)).map(Number);
const srv = await servidor(); const porta = srv.address().port;
let falhou = false;
const checaErros = erros => { if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); } else console.log('erros de console: 0'); };
try {
  if (args[0] === '--stills') {
    const W = 540, H = 960, dest = path.join(AQUI, 'qa', 'stills'), destS = path.join(AQUI, 'qa', 'stills_safe'); limpar(dest); limpar(destS);
    const { browser, page, erros } = await abrir(porta, W, H); const lista = [], listaS = [];
    for (const [i, [t, nome]] of STILLS.entries()) {
      const f = Math.min(TOTAL - 1, Math.round(t * FPS)), base = `${String(i).padStart(2, '0')}_t${(f / FPS).toFixed(2)}s_${nome}`;
      const [d, ds] = await page.evaluate(([f, W, H, lab]) => { window.__renderFrame(f, W, H); return [window.__captureJpeg(.9), window.__captureQA({ safe: true, label: lab, type: 'image/jpeg', q: .85 })]; }, [f, W, H, `${(f / FPS).toFixed(2)}s  ${nome}`]);
      const a = path.join(dest, base + '.jpg'), b = path.join(destS, base + '.jpg'); salvar(d, a); salvar(ds, b); lista.push(a); listaS.push(b);
    }
    const sfx = await page.evaluate(() => window.__SFX), planos = await page.evaluate(() => window.__PLANOS);
    fs.writeFileSync(path.join(AQUI, 'qa', 'sfx_cues.json'), JSON.stringify({ nota: 'SFX escancarado entra DEPOIS (regra fixa): pontos marcados aqui e como onomatopeia na tela', cues: sfx, planos }, null, 1));
    await browser.close();
    folha(lista, 6, path.join(AQUI, 'qa', 'folha_contato.jpg')); folha(listaS, 6, path.join(AQUI, 'qa', 'folha_safe_area.jpg'));
    console.log('folha qa/folha_contato.jpg'); checaErros(erros);
  } else if (args[0] === '--prova') {
    const { browser, page, erros } = await abrir(porta, 270, 480); const Q = [];
    for (let f = 0; f < TOTAL; f++) Q.push(await page.evaluate(f => window.__demoProbe(f, 270, 480), f));
    const planos = await page.evaluate(() => window.__PLANOS); await browser.close();
    const em = (a, b) => Q.filter(q => q.t >= a && q.t < b), dentro = p => p && p[0] >= 0 && p[0] <= 270 && p[1] >= 0 && p[1] <= 480;
    const comLeg = (q, w) => q.leg && q.leg.toLowerCase().includes(w);
    const contatos = Q.filter(q => q.contato).map(q => q.contato.sobreposicao);
    const durPlanos = planos.map(p => r3(p[2] - p[1]));
    const C = {
      paradoxo_gancho: { nota: '"Esse apê custa 1 real" na fachada sob chuva/raio + "Ninguém passa da primeira noite"', ok: em(0, 2.1).every(q => q.fachada) && Q.some(q => q.t < 2.1 && comLeg(q, 'real')) && Q.some(q => q.seg === 'S02' && comLeg(q, 'noite')) },
      numero_diegetico: { nota: 'R$ 1,00 na placa da janela (A2) e no contrato (B/C) dentro do quadro', ok: em(1.0, 2.1).every(q => dentro(q.preco)) && em(4.2, 5.0).every(q => dentro(q.preco)) },
      pov_cetico: { nota: 'o cético segura o contrato (mão sobre a borda do papel); C = o que ele vê', ok: em(2.1, 8.2).every(q => q.amigo && q.amigo.pose === 'segura' && q.contato && q.contato.sobreposicao > 0) },
      regra: { nota: 'cláusula 7 acende (às 3h, não olhe o espelho) na legenda da regra', ok: em(5.4, 6.4).every(q => q.clausula > .9 && dentro(q.clausulaTela)) && Q.some(q => comLeg(q, 'espelho')) },
      analogia_celular: { nota: 'assina sem ler + "Li e aceito" marcado no PLIM, legenda "termo de celular"', ok: em(7.7, 8.2).every(q => q.check) && em(6.4, 7.7).every(q => !q.check) && Q.some(q => comLeg(q, 'celular')) },
      relogio_3h: { nota: 'relógio da parede vira 03:00:00 na badalada (8,60 s)', ok: Q.filter(q => q.plano === 'E1').some(q => q.relogio < 10800) && Q.filter(q => q.plano === 'E1').some(q => q.relogio >= 10800) },
      pista_espelho: { nota: 'ele olha o espelho, vira (face −1) e o reflexo NÃO vira; no VUMP o reflexo olha a câmera', ok: em(9.0, 9.3).every(q => q.amigo.face === 1) && em(9.3, 10).every(q => q.amigo.face === -1 && q.reflexo && !q.reflexo.virou_junto) && em(9.45, 10).every(q => q.reflexo.olha === 'camera') },
      sem_maldicao: { nota: 'demo de validação: sem maldição/CTA (entra na versão completa)', ok: !Q.some(q => q.leg && /pai|segue|curte/i.test(q.leg)) },
      regra_180: { nota: 'toda câmera em +z olhando −z', ok: Q.every(q => q.cam_dir_z < 0) },
      cortes_2a3s: { nota: 'nenhum plano > 3 s', duracoes: durPlanos, ok: durPlanos.every(d => d <= 3) },
      contato_mao_papel: { nota: 'sobreposição mão×borda do papel (m) sempre > 0', min: r3(Math.min(...contatos)), ok: Math.min(...contatos) > 0 },
    };
    const ok = Object.values(C).every(c => c.ok) && !erros.length;
    fs.writeFileSync(path.join(AQUI, 'qa', 'prova_demo.json'), JSON.stringify({ quadros: Q.length, fps: FPS, erros_console: erros.length, checklist: C, ok }, null, 1));
    for (const [k, c] of Object.entries(C)) console.log(`${c.ok ? 'OK    ' : 'FALHOU'} ${k} — ${c.nota}`);
    checaErros(erros); if (!ok) { falhou = true; console.error('REPROVADO'); }
  } else if (args[0] === '--frames') {
    const ini = nums[0] ?? 0, fim = nums[1] ?? TOTAL - 1, W = nums[2] ?? 1080, H = nums[3] ?? 1920;
    const destArg = args.slice(1).find(a => !/^\d+$/.test(a) && !a.startsWith('--'));
    const dest = path.resolve(AQUI, destArg || 'out/frames_1080'); fs.mkdirSync(dest, { recursive: true });
    const { browser, page, erros } = await abrir(porta, W, H); const t0 = Date.now();
    for (let f = ini; f <= fim; f++) {
      salvar(await page.evaluate(([f, W, H]) => { window.__renderFrame(f, W, H); return window.__captureJpeg(.94); }, [f, W, H]), path.join(dest, `frame_${String(f).padStart(4, '0')}.jpg`));
      if (f % 50 === 0) console.log(`frame ${f}/${fim} ${((Date.now() - t0) / 1000 / (f - ini + 1)).toFixed(2)}s/q`);
    }
    await browser.close(); checaErros(erros);
  } else if (args[0] === '--final') {
    const src = path.join(AQUI, 'out', 'frames_1080'), mp4 = path.join(AQUI, 'out', `${NOME}_1080x1920.mp4`), leve = path.join(AQUI, 'out', `${NOME}_540x960.mp4`);
    // trilha MUDA (silêncio AAC) só pra compatibilidade das plataformas: voz e SFX entram depois
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(src, 'frame_%04d.jpg'), '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo',
      '-map', '0:v:0', '-map', '1:a:0', '-frames:v', String(TOTAL), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '128k', '-t', String(TOTAL / FPS), '-movflags', '+faststart', mp4]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', mp4, '-vf', 'scale=540:960:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-c:a', 'copy', '-movflags', '+faststart', leve]);
    const pr = f => { const j = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=codec_type,width,height,avg_frame_rate,nb_read_frames,duration', '-of', 'json', f]).toString()).streams;
      const v = j.find(s => s.codec_type === 'video'), a = j.find(s => s.codec_type === 'audio');
      return { w: v.width, h: v.height, avg_frame_rate: v.avg_frame_rate, quadros: +v.nb_read_frames, video_s: +v.duration, audio_s: +a.duration, dif_s: r3(Math.abs(v.duration - a.duration)), bytes: fs.statSync(f).size }; };
    // movimento real entre quadros consecutivos (cinza 135x240): nenhum par idêntico
    const raw = execFileSync('ffmpeg', ['-v', 'error', '-i', mp4, '-vf', 'scale=135:240,format=gray', '-f', 'rawvideo', '-'], { maxBuffer: 1 << 30 }), n = 135 * 240, nq = raw.length / n, mad = [];
    for (let i = 1; i < nq; i++) { let s = 0; for (let k = 0; k < n; k++) s += Math.abs(raw[i * n + k] - raw[(i - 1) * n + k]); mad.push(s / n); }
    const G = { '1080': pr(mp4), '540': pr(leve), movimento: { pares: mad.length, identicos: mad.filter(m => m === 0).length, quase_parados_lt_0_05: mad.filter(m => m < .05).length, mad_min: r3(Math.min(...mad)), mad_med: r3(mad.reduce((a, b) => a + b, 0) / mad.length) } };
    G.ok = ['1080', '540'].every(r => G[r].avg_frame_rate === `${FPS}/1` && G[r].quadros === TOTAL && Math.abs(G[r].video_s - TOTAL / FPS) < .02 && G[r].dif_s < .05) && G.movimento.identicos === 0;
    fs.writeFileSync(path.join(AQUI, 'qa', 'gate_ffprobe.json'), JSON.stringify(G, null, 1)); console.log(JSON.stringify(G));
    if (!G.ok) { falhou = true; console.error('GATE REPROVADO'); }
  } else { console.log('uso: node render.mjs --stills | --prova | --frames [ini fim] [W H] [dest] | --final'); falhou = true; }
} finally { srv.close(); }
process.exit(falhou ? 1 : 0);
