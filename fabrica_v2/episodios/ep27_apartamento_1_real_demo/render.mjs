#!/usr/bin/env node
// EP27 DEMO "Porta 03:14" — stills, prova dos beats/continuidade/sincronia, quadros e MP4 (SFX do sfx_map.json; voz NÃO gerada, só manifesto).
//   node render.mjs --stills                          -> qa/stills/*.jpg (beats do molde) + qa/folha_contato.jpg + qa/folha_safe_area.jpg + qa/sfx_cues.json
//   node render.mjs --prova                           -> varre os 600 quadros (__demoProbe) → qa/prova_demo.json (checklist do molde, 180°, contato, cortes)
//   node render.mjs --frames [ini fim] [W H] [dest]   -> frame_%04d.jpg (padrão 0..599, 1080x1920, out/frames_1080)
//   node render.mjs --final                           -> out/ep27_porta_0314_demo_1080x1920.mp4 (+ 540x960) com audio/sfx_mix.wav + gate ffprobe/movimento → qa/gate_ffprobe.json
// Playwright + Chromium pré-instalados, servidor estático local (raiz fabrica_v2/). Falha se houver erro de console.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const EP = path.relative(RAIZ, AQUI).split(path.sep).join('/');
const EPI = JSON.parse(fs.readFileSync(path.join(AQUI, 'episodio.json'), 'utf8'));
const FPS = EPI.fps, TOTAL = EPI.total_frames, NOME = 'ep27_porta_0314_demo';
const STILLS = [
  [0.03, 'A1_trovao_raio_fachada'], [0.6, 'A1_fachada_chuva'], [1.2, 'A2_caixa_registradora_placa_R$1'], [1.85, 'A2_placa'],
  [2.5, 'B_POV_cetico_segura_contrato'], [3.9, 'B_risada_debochada'], [4.5, 'C_contrato_R$1'], [5.2, 'C_regra_0314'], [6.0, 'C_sting_porta'],
  [6.7, 'D_assina_sem_ler'], [7.3, 'D_rabisco'], [7.8, 'D_plim_li_e_aceito'], [8.4, 'E1_relogio_0313'], [8.7, 'E1_clique_0314'],
  [9.05, 'E2_porta_esquerda'], [9.12, 'E2_batida_1'], [9.62, 'E2_macaneta_gira'], [9.9, 'E2_fresta_olhos'], [9.983, 'E2_ultimo_quadro'],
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
    const sfx = await page.evaluate(() => window.__SFXMAP), planos = await page.evaluate(() => window.__PLANOS);
    fs.writeFileSync(path.join(AQUI, 'qa', 'sfx_cues.json'), JSON.stringify({ nota: 'cópia do sfx_map.json lido pela cena (fonte única de tempo); sem onomatopeia na tela', cues: sfx.cues, planos }, null, 1));
    await browser.close();
    folha(lista, 6, path.join(AQUI, 'qa', 'folha_contato.jpg')); folha(listaS, 6, path.join(AQUI, 'qa', 'folha_safe_area.jpg'));
    console.log('folha qa/folha_contato.jpg'); checaErros(erros);
  } else if (args[0] === '--prova') {
    const { browser, page, erros } = await abrir(porta, 270, 480); const Q = [], SALTO = 8.2;
    for (let f = 0; f < TOTAL; f++) Q.push(await page.evaluate(f => window.__demoProbe(f, 270, 480), f));
    const planos = await page.evaluate(() => window.__PLANOS); await browser.close();
    const SM = JSON.parse(fs.readFileSync(path.join(AQUI, 'sfx_map.json'), 'utf8')).cues, VM = JSON.parse(fs.readFileSync(path.join(AQUI, 'audio', 'voice_manifest.json'), 'utf8'));
    const ev = id => SM.find(c => c.id === id), fq = t => Math.round(t * FPS), q = t => Q[Math.min(TOTAL - 1, Math.max(0, fq(t)))];
    const em = (a, b) => Q.filter(x => x.t >= a - 1e-6 && x.t < b - 1e-6), dentro = p => p && p[0] >= 0 && p[0] <= 270 && p[1] >= 0 && p[1] <= 480;
    const contatos = Q.filter(x => x.contato).map(x => x.contato.sobreposicao), durPlanos = planos.map(p => r3(p[2] - p[1]));
    const palavrasVM = new Set(VM.segments.flatMap(s => s.palavras.map(p => p.palavra.toUpperCase().replace(/[.,!?:]+$/, ''))));
    const comLeg = Q.filter(x => x.leg), legTxt = [...new Set(comLeg.map(x => x.leg.txt))];
    // zero onomatopeia: o bloco da demo (renderFrame em diante) não pode ter nenhum texto de onomatopeia desenhado
    const src = fs.readFileSync(path.join(AQUI, 'scene_demo.js'), 'utf8'), bloco = src.slice(src.indexOf('// ================= DEMO EP27'));
    const ONO = /['"`](KA-?CHING|PLIM|DUN+|PFF+|TIC|TAC|DONG|VUMP|TOC|BAM|POW|CRE+C|NHE+C|SKRR+|CLIC|SHH+)[!.]*['"`]/i;
    const amg = Q.filter(x => x.amigo), E2 = em(9.0, 10), inc = arr => arr.every((v, k) => k === 0 || v >= arr[k - 1] - 1e-9);
    const corte = t => q(t - 1 / FPS).plano !== q(t).plano;
    const fovPunch = (id, jan = .3) => { const c = ev(id), f0 = q(c.t - 1 / FPS).fov; return em(c.t, c.t + jan).some(x => x.fov < f0 - .5); };
    const S = {
      chuva_loop: em(0, 10).length === TOTAL, trovao: q(ev('trovao').t).flash > 0,
      caixa_registradora: q(ev('caixa_registradora').t - 1 / FPS).plano === 'A2' && fovPunch('caixa_registradora'),
      risada_debochada: q(ev('risada_debochada').t - 1 / FPS).riso === 0 && em(ev('risada_debochada').t, ev('risada_debochada').t + .25).some(x => x.riso > .5),
      sting_porta: fovPunch('sting_porta'),
      caneta_rabisco: q(ev('caneta_rabisco').t - 1 / FPS).ass === 0 && q(ev('caneta_rabisco').t + 2 / FPS).ass > 0 && q(ev('caneta_rabisco').ate).ass >= .999,
      plim_celular: !q(ev('plim_celular').t - 1 / FPS).check && q(ev('plim_celular').t).check && fovPunch('plim_celular'),
      clique_0314: q(ev('clique_0314').t - 1 / FPS).relogio === '03:13' && q(ev('clique_0314').t).relogio === '03:14',
      luz_pisca: em(ev('luz_pisca').t, ev('luz_pisca').t + .25).some(x => x.luz_abajur < q(ev('luz_pisca').t - 1 / FPS).luz_abajur * .9),
      batida_porta_1: q(ev('batida_porta_1').t - 1 / FPS).porta.ang === 0 && em(ev('batida_porta_1').t, ev('batida_porta_1').t + .1).some(x => Math.abs(x.porta.ang) > .005) && q(ev('batida_porta_1').t).amigo.alvo === 'porta' && q(ev('batida_porta_1').t - 1 / FPS).amigo.alvo === 'relogio',
      batida_porta_2: em(ev('batida_porta_2').t, ev('batida_porta_2').t + .1).some(x => Math.abs(x.porta.ang) > .005),
      batida_porta_3: em(ev('batida_porta_3').t, ev('batida_porta_3').t + .1).some(x => Math.abs(x.porta.ang) > .005),
      macaneta_gira: q(ev('macaneta_gira').t - 1 / FPS).porta.mac === 0 && em(ev('macaneta_gira').t, ev('macaneta_gira').ate).some(x => Math.abs(x.porta.mac) > .1) && q(ev('macaneta_gira').t).amigo.expr === 'shock',
      rangido_porta: !q(ev('rangido_porta').t - 1 / FPS).porta.olhos && q(ev('rangido_porta').t - 1 / FPS).porta.ang < .05 && Q[TOTAL - 1].porta.ang > .15 && Q[TOTAL - 1].porta.olhos,
      corte_seco: Q.length === TOTAL && Math.abs(TOTAL / FPS - ev('corte_seco').t) < 1e-9,
    };
    for (const c of SM.filter(c => c.id.startsWith('whoosh_corte'))) S[c.id] = corte(c.t);
    const C = {
      legenda_1_palavra_sem_caixa: { nota: 'toda legenda na tela = 1 palavra, sem caixa/fundo, palavra do manifesto de voz', palavras_vistas: legTxt, ok: comLeg.length > 0 && comLeg.every(x => x.leg.n === 1 && x.leg.fundo === false && !/\s/.test(x.leg.txt) && palavrasVM.has(x.leg.txt)) },
      legenda_no_tempo_da_voz: { nota: 'cada palavra entra no quadro do inicio_s do manifesto (±1 quadro)', ok: comLeg.every(x => x.t >= x.leg.inicio - 1 / FPS - 1e-6) && VM.segments.flatMap(s => s.palavras).every(p => { const x = q(p.inicio_s + 1 / FPS); return x.leg && x.leg.inicio === p.inicio_s; }) },
      zero_onomatopeia: { nota: 'nenhum texto de onomatopeia no bloco da demo; só a palavra falada aparece', ok: !ONO.test(bloco) && legTxt.every(w => palavrasVM.has(w)) },
      porta_0314_lado_certo: { nota: 'porta na parede ESQUERDA (x=-11,4) e sempre à esquerda do cético na tela em E2; olhar vira pra esquerda na batida', ok: E2.every(x => x.porta.tela[0] < x.amigo.tela[0] && x.porta.tela[0] > 0 && x.porta.tela[2] && x.amigo.tela[0] < .9) && em(ev('batida_porta_1').t, 10).every(x => x.amigo.alvo === 'porta') },
      relogio_0314: { nota: 'relógio da parede: 03:13 antes do clique, 03:14 no clique (8,60 s), nunca volta', ok: S.clique_0314 && inc(em(SALTO, 10).map(x => x.relogio_s)) && inc(em(0, SALTO).map(x => x.relogio_s)) },
      continuidade: { nota: 'cético no MESMO lugar de B a E2; cláusula acesa fica; assinatura e check nunca resetam; porta só abre', ok: amg.length === em(2.1, 10).length && amg.every(x => x.amigo.x === amg[0].amigo.x && x.amigo.z === amg[0].amigo.z && x.amigo.pose === 'segura') && em(6.4, 10).every(x => x.clausula >= .999) && inc(em(6.4, 10).map(x => x.ass)) && inc(em(6.4, 10).map(x => x.check ? 1 : 0)) && inc(em(ev('rangido_porta').t, 10).map(x => x.porta.ang)) },
      sfx_sincronizado: { nota: 'cada efeito do sfx_map.json bate com o evento visual no próprio quadro', cues: S, ok: Object.values(S).every(Boolean) && SM.every(c => c.id in S) },
      numero_diegetico: { nota: 'R$ 1,00 na placa (A2) e no contrato (C)', ok: em(1.0, 2.1).every(x => dentro(x.preco)) && em(4.2, 5.0).every(x => dentro(x.preco)) },
      pov_cetico: { nota: 'o cético segura o contrato (mão sobre a borda do papel), cético→risada→medo', ok: amg.every(x => x.contato && x.contato.sobreposicao > 0) && amg.some(x => x.amigo.expr === 'skeptic') && amg.some(x => x.amigo.expr === 'laugh') },
      sem_maldicao: { nota: 'sem maldição/CTA (entra depois)', ok: !legTxt.some(w => /^(PAI|SEGUE|CURTE|COMENTA)$/.test(w)) },
      regra_180: { nota: 'toda câmera em +z olhando −z', ok: Q.every(x => x.cam_dir_z < 0) },
      cortes_2a3s: { nota: 'nenhum plano > 3 s', duracoes: durPlanos, ok: durPlanos.every(d => d <= 3) },
      contato_mao_papel: { nota: 'sobreposição mão×borda do papel sempre > 0', min: r3(Math.min(...contatos)), ok: Math.min(...contatos) > 0 },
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
    // áudio = audio/sfx_mix.wav (python3 mix_sfx.py, mesmos tempos do sfx_map.json); voz NÃO gerada (só o manifesto)
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(src, 'frame_%04d.jpg'), '-i', path.join(AQUI, 'audio', 'sfx_mix.wav'),
      '-map', '0:v:0', '-map', '1:a:0', '-frames:v', String(TOTAL), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '192k', '-t', String(TOTAL / FPS), '-movflags', '+faststart', mp4]);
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
