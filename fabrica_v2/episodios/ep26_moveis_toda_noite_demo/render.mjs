#!/usr/bin/env node
// Demo/stills locais do EP26 (render final 1080 = Turbo/Actions, nunca este script).
//   node render.mjs --stills   -> qa/stills/*.png (14 frames-chave 540x960) + qa/folha_contato.png (7x2)
//                                 + qa/stills_safe/*.png (mesmos quadros com guia da área limpa) + qa/folha_safe_area.jpg
//   node render.mjs --prova    -> varre os 450 quadros (__probe) e grava qa/prova_metricas.json com o checklist v3 P1–P5:
//                                 P1 sala única/sofá sem reset nos cortes/180°, P2 easeOutCubic já andando + refs fixas,
//                                 P3 eyeline da Bia + riso amortecido, P4 match cut 03:00 mesmo eixo + micro-tranco, P5 garras sem clipping → tranco → freeze;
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
const STILLS = [[0.0, 'p0_frame0_sofa_ja_andando'], [0.5, 'p0_meio_segundo'], [1.2, 'p0_tranco_peso'], [1.6, 'p1_reacao_olha_sofa'],
  [3.4, 'p2_manha_sofa_onde_parou'], [4.6, 'p2_punch_cafe'], [5.8, 'p3_bia_cetica_eyeline'], [7.3, 'p4_riso_amortecido'],
  [9.1, 'p5_noite_celular'], [11.45, 'p6_2358_abajur_aceso'], [11.55, 'p7_0300_match_cut'], [12.0, 'p7_micro_tranco'], [13.1, 'p7_garras_tranco'], [14.8, 'p8_freeze_chocado']];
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
    const meta = await page.evaluate(() => window.__meta()); const T = meta.T;
    const Q = [];
    for (let f = 0; f < TOTAL; f++) Q.push(await page.evaluate(([f, W, H]) => window.__probe(f, W, H), [f, W, H]));
    const r3 = v => Math.round(v * 1000) / 1000, tq = f => r3(f / FPS), fr = s => Math.round(s * FPS);
    const planos = []; for (const q of Q) { const u = planos[planos.length - 1]; if (!u || u.plano !== q.plano) planos.push({ plano: q.plano, ini_f: q.f, ini_s: tq(q.f), fim_s: tq(q.f + 1), quadros: 1 }); else { u.fim_s = tq(q.f + 1); u.quadros++; } }
    const dS = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) + Math.abs(a.ry - b.ry) + Math.abs(a.rz - b.rz) + Math.abs(a.sq - b.sq);
    const dist = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    // P1 — sala única + worldState: em cada corte, o salto do sofá ≤ o movimento normal de 1 quadro ao redor (sem reset)
    const cortes = planos.slice(1).map(p => {
      const f = p.ini_f, salto = dS(Q[f].sofa, Q[f - 1].sofa), viz = Math.max(dS(Q[f - 1].sofa, Q[f - 2].sofa), dS(Q[f + 1].sofa, Q[f].sofa));
      return { corte_s: tq(f), de: Q[f - 1].plano, para: Q[f].plano, salto_sofa: r3(salto), mov_normal_vizinho: r3(viz), sofa_antes: [r3(Q[f - 1].sofa.x), r3(Q[f - 1].sofa.z), r3(Q[f - 1].sofa.ry)], sofa_depois: [r3(Q[f].sofa.x), r3(Q[f].sofa.z), r3(Q[f].sofa.ry)], ok: salto <= viz * 1.5 + 1e-3 };
    });
    const ladoErrado = Q.filter(q => !(q.cam.p[2] > q.sofa.z + 2 && q.cam.fwd[2] < 0)).map(q => q.f);
    const P1 = { roomGroup_unico: Q.every(q => q.room.todosNoRoom), sala_espelhada: Q.some(q => q.room.espelhado), cortes,
      regra_180: { cameras_do_lado_plus_z_olhando_minus_z: ladoErrado.length === 0, quadros_fora: ladoErrado.slice(0, 10) } };
    P1.ok = P1.roomGroup_unico && !P1.sala_espelhada && cortes.every(c => c.ok) && ladoErrado.length === 0;
    // P2 — peso/atrito: em movimento no frame 0 e 1, velocidade só cai (easeOutCubic), para em 1.0s, refs fixas na tela
    const vels = Q.slice(0, fr(1.0) + 1).map(q => q.vel), dentro = r => r[2] && r[0] > 0 && r[0] < 1 && r[1] > 0 && r[1] < 1;
    const P2 = { frame0: { vel_rel: r3(Q[0].vel), x: r3(Q[0].sofa.x) }, frame1: { vel_rel: r3(Q[1].vel), x: r3(Q[1].sofa.x) },
      desloc_frame0_1_px: Math.round((Q[0].sofaTela[0] - Q[1].sofaTela[0]) * W), desloc_0_a_0p5s_px: Math.round((Q[0].sofaTela[0] - Q[15].sofaTela[0]) * W),
      vel_monotonica_decrescente: vels.every((v, i) => i === 0 || v <= vels[i - 1] + 1e-9), parado_em_s: tq(Q.findIndex(q => q.vel === 0)),
      refs_fixas_frame0: { tapete: dentro(Q[0].refs.tapete), rodape: dentro(Q[0].refs.rodape), sombra_contato: dentro(Q[0].refs.sombra) },
      refs_imoveis_tela_P0: Q.filter(q => q.plano === 'P0' && q.t < 1.0).every(q => dist(q.refs.tapete.slice(0, 2), Q[0].refs.tapete.slice(0, 2)) < 1e-6) };
    P2.ok = Q[0].vel > .5 && Q[1].vel > .5 && P2.desloc_frame0_1_px > 0 && P2.vel_monotonica_decrescente && Object.values(P2.refs_fixas_frame0).every(Boolean) && P2.refs_imoveis_tela_P0;
    // P3 — cética: Bia no roomGroup, face calculada == direção do Zeca em TODO quadro; riso ~2s com envelope suave
    const biaQ = Q.filter(q => q.pers.bia), riso = Q.filter(q => q.pers.bia && q.pers.bia.expr === 'laugh');
    const amp = riso.map(q => q.riso), dAmp = Math.max(...amp.map((a, i) => i ? Math.abs(a - amp[i - 1]) : 0));
    const P3 = { quadros_bia: biaQ.length, eyeline_erros: biaQ.filter(q => q.pers.bia.face !== Math.sign(q.pers.bia.alvo.x - q.pers.bia.x) || q.pers.bia.alvo.nome !== 'zeca').length,
      zeca_eyeline_erros: Q.filter(q => q.pers.zeca && q.pers.zeca.face !== Math.sign(q.pers.zeca.alvo.x - q.pers.zeca.x)).length,
      riso: { ini_s: tq(riso[0].f), fim_s: tq(riso[riso.length - 1].f + 1), dur_s: r3(riso.length / FPS), amp_primeiro: r3(amp[0]), amp_max: r3(Math.max(...amp)), amp_ultimo: r3(amp[amp.length - 1]), maior_salto_amp_por_quadro: r3(dAmp) } };
    P3.ok = P3.eyeline_erros === 0 && P3.zeca_eyeline_erros === 0 && P3.riso.dur_s >= 1.8 && P3.riso.dur_s <= 2.2 && P3.riso.amp_primeiro < .2 && P3.riso.amp_ultimo < .1 && P3.riso.amp_max > .95 && dAmp <= .15;
    // P4 — match cut 03:00: último quadro do P6 e primeiro do P7 com a MESMA câmera; abajur apagado; micro-tranco 11.5–12.5
    const fP7 = planos.find(p => p.plano === 'P7').ini_f, a = Q[fP7 - 1], b = Q[fP7];
    const j1 = Q.filter(q => q.t >= T.nv && q.t < 12.5), x115 = Q[fr(11.5)].sofa, x125 = Q[fr(12.5) - 1].sofa, mov = j1.filter((q, i) => i && dS(q.sofa, j1[i - 1].sofa) > 1e-4);
    const P4 = { corte_s: tq(fP7), cam_P6_fim: a.cam, cam_P7_ini: b.cam, dif_posicao: r3(dist(a.cam.p, b.cam.p)), dif_alvo: r3(dist(a.cam.alvo, b.cam.alvo)), dif_fov: r3(Math.abs(a.cam.fov - b.cam.fov)),
      relogio: [a.relogio, b.relogio], luz: [a.luz, b.luz], abajur_P7: Q.filter(q => q.plano === 'P7' || q.plano === 'P8').every(q => q.abajur.emissive === 0 && q.abajur.luz === 0),
      abajur_P6_aceso: a.abajur.emissive > 0 && a.abajur.luz > 0, sofa_parado_no_P6: Q.filter(q => q.plano === 'P6').every((q, i, L) => !i || dS(q.sofa, L[i - 1].sofa) < 1e-9),
      micro_tranco: { primeiro_mov_s: mov.length ? tq(mov[0].f) : null, ultimo_mov_s: mov.length ? tq(mov[mov.length - 1].f) : null, desloc_x_11p5_a_12p5: r3(x125.x - x115.x) } };
    P4.ok = P4.dif_posicao < 1e-3 && P4.dif_alvo < 1e-3 && P4.dif_fov < 1e-3 && b.luz === 'lua' && P4.abajur_P7 && P4.abajur_P6_aceso && P4.sofa_parado_no_P6 && mov.length > 0 && mov[0].t >= 11.5 && mov[mov.length - 1].t < 12.5 && Math.abs(P4.micro_tranco.desloc_x_11p5_a_12p5) >= .05;
    // P5 — garras: só 12.5+, base nunca abaixo do tapete, à frente do contorno do estofado, CONTATO antes do tranco; freeze chocado
    const pq = Q.filter(q => q.pata), contato = Q.find(q => q.pata && q.pata.k >= .999), apertou = Q.find(q => q.pata && q.pata.ap >= .999);
    const tranco = Q.find(q => q.t >= 12.5 && q.sofa.z > Q[fr(12.5)].sofa.z + 1e-3), fz = Q.filter(q => q.freeze);
    const igual = (p, q) => JSON.stringify([p.sofa, p.cam, p.pers]) === JSON.stringify([q.sofa, q.cam, q.pers]);
    const P5 = { garras: { ini_s: tq(pq[0].f), fim_s: tq(pq[pq.length - 1].f + 1), menor_base_y: r3(Math.min(...pq.map(q => q.pata.baseY))), tapete_y: .02,
        folga_frente_contorno_estofado: r3(pq[0].pata.folgaFaceContorno), pes_sofa_menor_y_15s: r3(Math.min(...Q.map(q => q.pesY))) },
      causa_efeito: { contato_s: tq(contato.f), aperto_total_s: tq(apertou.f), tranco_sofa_s: tranco ? tq(tranco.f) : null },
      criatura_inteira: Q.some(q => q.criatura),
      freeze: { ini_s: fz.length ? tq(fz[0].f) : null, quadros: fz.length, todos_iguais: fz.every(q => igual(q, fz[0])), zeca: fz.length && fz[0].pers.zeca ? { expr: fz[0].pers.zeca.expr, olha_para: fz[0].pers.zeca.alvo.nome, face_ok: fz[0].pers.zeca.face === Math.sign(fz[0].pers.zeca.alvo.x - fz[0].pers.zeca.x) } : null } };
    P5.ok = pq[0].t >= 12.5 && P5.garras.menor_base_y >= .02 && P5.garras.folga_frente_contorno_estofado > 0 && P5.garras.pes_sofa_menor_y_15s >= .02 && contato.f < apertou.f && tranco && apertou.f <= tranco.f
      && !P5.criatura_inteira && fz.length > 5 && P5.freeze.todos_iguais && P5.freeze.zeca && P5.freeze.zeca.expr === 'shock' && P5.freeze.zeca.olha_para === 'sofa' && P5.freeze.zeca.face_ok;
    const M = { gerado_em: new Date().toISOString(), resolucao: [W, H], fps: FPS, total_quadros: Q.length, P1, P2, P3, P4, P5,
      planos: planos.map(({ ini_f, ...p }) => ({ ...p, dur_s: r3(p.fim_s - p.ini_s) })) };
    fs.writeFileSync(path.join(AQUI, 'qa', 'prova_metricas.json'), JSON.stringify(M, null, 1));
    console.log('PLANOS:', M.planos.map(p => `${p.plano} ${p.ini_s}-${p.fim_s}`).join(' | '));
    for (const k of ['P1', 'P2', 'P3', 'P4', 'P5']) console.log(k, M[k].ok ? 'PASSOU' : 'FALHOU', JSON.stringify(M[k]).slice(0, 900));
    // folha de prova (mudo): frames-chave anotados P1–P5
    const c0 = Q[0].sofaCaixa, marca0 = [{ x: c0[0], y0: c0[1] - .03, y1: c0[3] + .02, txt: 'frame 0' }, { x: c0[2], y0: c0[1] - .03, y1: c0[3] + .02, txt: 'frame 0' }];
    const sx = q => `sofá x${r3(q.sofa.x)} z${r3(q.sofa.z)} ry${r3(q.sofa.ry)}`;
    const MOM = [
      [0, 'a_P2_frame0', `P2 0.00s FRAME 0 já andando (vel ${r3(Q[0].vel)})\ntapete/rodapé/sombra fixos`, marca0],
      [1, 'b_P2_frame1', `P2 0.03s frame 1: andou ${P2.desloc_frame0_1_px}px\neaseOutCubic, freia até 1.0s`, marca0],
      [15, 'c_P2_0p5s', `P2 0.50s: ${P2.desloc_0_a_0p5s_px}px desde o frame 0\ntracejado = posição no frame 0`, marca0],
      [fr(T.manha) - 1, 'd_P1_antes_corte', `P1 ${tq(fr(T.manha) - 1)}s fim P1 (sofá fora de quadro)\n${sx(Q[fr(T.manha) - 1])}`, []],
      [fr(T.manha) + 2, 'e_P1_depois_corte', `P1 manhã: sofá ONDE PAROU (sem reset)\n${sx(Q[fr(T.manha) + 2])}`, []],
      [fr(5.9), 'f_P3_eyeline', `P3 5.90s Bia (mesma sala) olha pro Zeca\nface=${Q[fr(5.9)].pers.bia.face} alvo=zeca · cética`, []],
      [fr(7.3), 'g_P3_riso_pico', `P3 7.30s riso amp ${r3(Q[fr(7.3)].riso)} (2 Hz, envelope)\nriso ${P3.riso.ini_s}–${P3.riso.fim_s}s`, []],
      [fr(8.1), 'h_P3_riso_assenta', `P3 8.10s riso amortecendo amp ${r3(Q[fr(8.1)].riso)}\nsem tremida seca`, []],
      [fP7 - 1, 'i_P4_23h58', `P4 ${tq(fP7 - 1)}s 23:58 abajur ACESO\ncâmera CAMK · ${sx(a)}`, []],
      [fP7, 'j_P4_03h00_matchcut', `P4 ${tq(fP7)}s MATCH CUT 03:00 mesmo eixo\nΔcam ${P4.dif_posicao} · só luar · ${sx(b)}`, []],
      [fr(11.95), 'k_P4_micro_tranco', `P4 11.95s micro-tranco\n${sx(Q[fr(11.95)])}`, []],
      [fr(12.8), 'l_P5_contato', `P5 ${tq(fr(12.8))}s garras EM CONTATO (base y≥tapete)\nsem clipping · aperto ${r3(Q[fr(12.8)].pata.ap)}`, []],
      [fr(13.1), 'm_P5_tranco', `P5 13.10s TRANCO causado pelo aperto\n${sx(Q[fr(13.1)])}`, []],
      [fr(13.8), 'n_P5_garras_seguram', `P5 13.80s garras seguram o sofá\nsem criatura inteira`, []],
      [TOTAL - 1, 'o_P5_freeze', `P5 ${tq(TOTAL - 1)}s FREEZE (desde ${P5.freeze.ini_s}s)\nZeca chocado olhando pro sofá`, []],
    ];
    const dm = path.join(AQUI, 'qa', 'momentos'); limpar(dm); const listaM = [];
    for (const [f, nome, lab, marcas] of MOM) {
      const d = await page.evaluate(([f, W, H, lab, marcas]) => { window.__renderFrame(f, W, H); return window.__captureQA({ label: lab, marcas, type: 'image/jpeg', q: .9 }); }, [f, W, H, lab, marcas]);
      const arq = path.join(dm, `${nome}.jpg`); salvar(d, arq); listaM.push(arq); console.log('momento', path.relative(AQUI, arq));
    }
    folha(listaM, 5, path.join(AQUI, 'qa', 'prova_momentos.jpg'), ['-q:v', '3']);
    const dg = path.join(AQUI, 'out', 'gancho'); limpar(dg); const listaG = [];
    for (const t of [0, .25, .5, .75, 1.0, 1.25]) {
      const f = Math.round(t * FPS);
      const d = await page.evaluate(([f, W, H, lab, marcas]) => { window.__renderFrame(f, W, H); return window.__captureQA({ label: lab, marcas }); }, [f, W, H, `t=${t.toFixed(2)}s`, marca0]);
      const arq = path.join(dg, `g_${f}.png`); salvar(d, arq); listaG.push(arq);
    }
    folha(listaG, 6, path.join(AQUI, 'qa', 'gancho_movimento.png'));
    await browser.close();
    const reprovado = ['P1', 'P2', 'P3', 'P4', 'P5'].filter(k => !M[k].ok);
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
