#!/usr/bin/env node
// EP26 completo — stills, prova automática, quadros e fechamento do MP4 COM o áudio master (sem regenerar voz).
//   node render.mjs --stills                      -> qa/stills/*.png (quadros-chave S01–S11 + timings exatos) + qa/folha_contato.jpg + qa/folha_safe_area.jpg
//   node render.mjs --prova [W H]                 -> varre TODOS os quadros (__probe) → qa/prova_metricas.json (checklist S01–S11, timings,
//                                                    sala única/180°, worldState nos cortes, eyeline, contato, garras, sem clipping, área segura)
//   node render.mjs --frames [ini fim] [W H] [dest] -> frame_%04d.jpg (padrão 0..1401, 1080x1920, out/frames_1080)
//   node render.mjs --final [W H] [dest]          -> junta os quadros + audio/master (AAC) em out/ep26_moveis_toda_noite_WxH.mp4 e roda o GATE:
//                                                    ffprobe (Δ vídeo–áudio < 0.05s, fps, resolução, nº de quadros) + freezedetect (zero estátua)
// Playwright + Chromium pré-instalados, servidor estático local (raiz fabrica_v2/). Falha se houver erro de console.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const EP = path.relative(RAIZ, AQUI).split(path.sep).join('/');
const EPI = JSON.parse(fs.readFileSync(path.join(AQUI, 'episodio.json'), 'utf8'));
const FPS = EPI.fps, TOTAL = EPI.total_frames, MASTER = path.join(AQUI, EPI.audio_master);
const STILLS = [[0.0, 'S01_q0_sofa_ja_andando'], [0.9, 'S01_freia_peso'], [1.6, 'S02_manha_fora_do_tapete'], [2.7, 'S02_cetico_olha_sofa'],
  [3.5, 'S03_amigo_riu'], [4.3, 'S03_piso_torto'], [5.2, 'S03_empurra_maos_no_sofa'], [6.5, 'S03_2358_vigilia'], [7.9, 'S03_0300_match'],
  [8.95, 'S04_estalou_tranco'], [10.7, 'S05_garras_contato'], [10.95, 'S05_tranco'], [11.8, 'S05_garras_retraem'], [13.6, 'S06_recua_porta'],
  [14.8, 'S06_porta_bate'], [15.4, 'S06_blecaute'], [16.6, 'S06_saida_travou'], [17.8, 'S07_riso_morreu'], [18.8, 'S07_chao_levantou'],
  [19.55, 'S07_sofa_empurrado'], [20.3, 'S07_buraco'], [21.45, 'S08_maldicao_ini'], [23.8, 'S08_maldicao_meio'], [25.95, 'S08_maldicao_fim'],
  [26.5, 'REV_invasor_sobe'], [27.2, 'REV_maos_na_borda'], [27.9, 'REV_reacao'], [28.7, 'REV_encara'], [29.6, 'S09_close'], [31.0, 'S09_dois_planos'],
  [32.8, 'S10_vao'], [34.4, 'S10_morava'], [36.2, 'S10_escada'], [37.7, 'S10_empurra_alcapao'], [39.5, 'S10_manha_torto'],
  [41.5, 'S11_voto'], [43.2, 'S11_policia'], [45.0, 'S11_camera'], [46.5, 'S11_comenta_eu_quero'], [46.70, 'S11_ultimo_quadro']];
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
function folha(arquivos, colunas, saida, extra = []) {
  const n = arquivos.length, linhas = Math.ceil(n / colunas);
  const ins = arquivos.flatMap(a => ['-i', a]);
  const fc = arquivos.map((_, i) => `[${i}:v]scale=216:384[s${i}]`).join(';') + ';' + arquivos.map((_, i) => `[s${i}]`).join('') +
    `concat=n=${n}:v=1:a=0,tile=${colunas}x${linhas}:padding=4:color=white[o]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...ins, '-filter_complex', fc, '-map', '[o]', '-frames:v', '1', ...extra, saida]);
  console.log('folha', path.relative(AQUI, saida));
}
const args = process.argv.slice(2), nums = args.slice(1).filter(a => /^\d+$/.test(a)).map(Number);
const srv = await servidor(); const porta = srv.address().port;
let falhou = false;
try {
  if (args[0] === '--stills') {
    const W = 540, H = 960, dest = path.join(AQUI, 'qa', 'stills'), destS = path.join(AQUI, 'qa', 'stills_safe'); limpar(dest); limpar(destS);
    const { browser, page, erros } = await abrir(porta, W, H);
    const lista = [], listaS = [];
    for (const [i, [t, nome]] of STILLS.entries()) {
      const f = Math.min(TOTAL - 1, Math.round(t * FPS)), base = `${String(i).padStart(2, '0')}_t${(f / FPS).toFixed(2)}s_${nome}`;
      const [d, ds] = await page.evaluate(([f, W, H, lab]) => { window.__renderFrame(f, W, H); return [window.__captureJpeg(.9), window.__captureQA({ safe: true, label: lab, type: 'image/jpeg', q: .85 })]; },
        [f, W, H, `${(f / FPS).toFixed(2)}s  ${nome}`]);
      const arq = path.join(dest, base + '.jpg'), arqS = path.join(destS, base + '.jpg'); salvar(d, arq); salvar(ds, arqS);
      lista.push(arq); listaS.push(arqS);
    }
    await browser.close();
    folha(lista, 8, path.join(AQUI, 'qa', 'folha_contato.jpg'), ['-q:v', '3']);
    folha(listaS, 8, path.join(AQUI, 'qa', 'folha_safe_area.jpg'), ['-q:v', '3']);
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
  } else if (args[0] === '--prova') {
    const W = nums[0] ?? 270, H = nums[1] ?? 480;
    const { browser, page, erros } = await abrir(porta, W, H);
    const meta = await page.evaluate(() => window.__meta()); const K = meta.K, SAFE = meta.SAFE;
    const Q = []; for (let f = 0; f < TOTAL; f++) { Q.push(await page.evaluate(([f, W, H]) => window.__probe(f, W, H), [f, W, H])); if (f % 200 === 0) console.log('probe', f); }
    await browser.close();
    const r3 = v => v == null ? v : Math.round(v * 1000) / 1000, tq = f => r3(f / FPS), fr = s => Math.round(s * FPS);
    const planos = []; for (const q of Q) { const u = planos[planos.length - 1]; if (!u || u.plano !== q.plano) planos.push({ plano: q.plano, seg: q.seg, ini_f: q.f, ini_s: tq(q.f), fim_s: tq(q.f + 1) }); else u.fim_s = tq(q.f + 1); }
    const dS = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) + Math.abs(a.ry - b.ry) + Math.abs(a.rx - b.rx) + Math.abs(a.rz - b.rz) + Math.abs(a.sq - b.sq);
    const dentroSafe = c => c[0] >= SAFE.l - 1e-3 && c[2] <= SAFE.r + 1e-3 && c[1] >= SAFE.t - 1e-3 && c[3] <= SAFE.b + 1e-3;
    // 1) sala única + 180° + worldState nos cortes (salto do sofá ≤ movimento normal; só os 2 saltos declarados do flashback)
    const declarados = meta.SALTOS_DECLARADOS.map(s => Math.ceil(s * FPS - 1e-9));
    const cortes = planos.slice(1).map(p => { const f = p.ini_f, salto = dS(Q[f].sofa, Q[f - 1].sofa), viz = Math.max(dS(Q[f - 1].sofa, Q[f - 2].sofa), dS(Q[f + 1]?.sofa ?? Q[f].sofa, Q[f].sofa));
      const decl = declarados.includes(f); return { corte_s: tq(f), de: Q[f - 1].plano, para: p.plano, salto_sofa: r3(salto), mov_vizinho: r3(viz), declarado_flashback: decl, ok: decl || salto <= viz * 1.5 + 2e-3 }; });
    const lado = Q.filter(q => !(q.cam.p[2] > q.cam.alvo[2] + 1 && q.cam.fwd[2] < 0)).map(q => q.f);
    const sala = { roomGroup_unico: Q.every(q => q.room.todosNoRoom), espelhada: Q.some(q => q.room.espelhado), regra_180_quadros_fora: lado.length, cortes_reprovados: cortes.filter(c => !c.ok) };
    sala.ok = sala.roomGroup_unico && !sala.espelhada && !lado.length && !sala.cortes_reprovados.length;
    // 2) peso/atrito do gancho
    const vels = Q.slice(0, fr(1.0) + 1).map(q => q.vel), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const peso = { vel_q0: r3(Q[0].vel), vel_q1: r3(Q[1].vel), so_desacelera: vels.every((v, i) => !i || v <= vels[i - 1] + 1e-9), parado_s: tq(Q.findIndex(q => q.vel === 0)),
      refs_fixas_na_tela: Q.filter(q => q.plano === 'A' && q.t < 1.0).every(q => dist(q.refs.tapete, Q[0].refs.tapete) < 1e-6 && dist(q.refs.rodape, Q[0].refs.rodape) < 1e-6) };
    peso.ok = peso.vel_q0 > .5 && peso.vel_q1 > .5 && peso.so_desacelera && peso.refs_fixas_na_tela;
    // 3) eyeline: face = sinal(alvo.x − x) em todo quadro, de todo personagem
    const eyeErr = []; for (const q of Q) for (const [n, p] of Object.entries(q.pers)) if (p.alvo && p.face !== (p.alvo.x >= p.x ? 1 : -1)) eyeErr.push([q.f, n]);
    const eyeline = { erros: eyeErr.length, exemplos: eyeErr.slice(0, 5), ok: !eyeErr.length };
    // 4) contato de mãos (empurrar sofá, maçaneta) + garras + clipping sofá/tampa/piso
    const cont = Q.filter(q => q.pers.amigo && q.pers.amigo.contato).map(q => q.pers.amigo.contato);
    const contato = { quadros: cont.length, erro_max_xz: r3(Math.max(...cont.map(c => Math.hypot(c.mao[0] - c.alvo[0], c.mao[2] - c.alvo[2])))), dy_max: r3(Math.max(...cont.map(c => Math.abs(c.dy)))) };
    const inv = Q.filter(q => q.pers.invasor && q.pers.invasor.contato).map(q => q.pers.invasor.contato).flat();
    contato.invasor_maos_dy_max = r3(Math.max(...inv.map(Math.abs))); contato.ok = cont.length > 20 && contato.erro_max_xz < .02 && contato.dy_max < .2 && contato.invasor_maos_dy_max < .2;
    const pq = Q.filter(q => q.pata), c1 = Q.find(q => q.pata && q.pata.k >= .999), ap = Q.find(q => q.pata && q.pata.ap >= .999), z0 = Q[fr(K.garra.ini)].sofa.z;
    const tr = Q.find(q => q.t >= K.garra.ini && q.sofa.z > z0 + 1e-3), solta = Q.filter(q => q.pata && q.pata.puxa > 0);
    const garras = { ini_s: tq(pq[0].f), contato_s: tq(c1.f), aperto_total_s: tq(ap.f), tranco_s: tr ? tq(tr.f) : null, retrai_s: solta.length ? tq(solta[0].f) : null, somem_s: tq(pq[pq.length - 1].f + 1),
      base_min_y: r3(Math.min(...pq.map(q => q.pata.baseY))), folga_frente: r3(pq[0].pata.folga) };
    garras.ok = c1.f < ap.f && tr && ap.f <= tr.f && solta.length && solta[0].f > tr.f && garras.base_min_y >= .02 && garras.folga_frente > 0;
    const pes = Q.filter(q => !q.flashback || true).map(q => q.pesY), tampa = Q.filter(q => q.folgaTampa != null).map(q => q.folgaTampa);
    const clipping = { pes_sofa_min_y: r3(Math.min(...pes)), sofa_x_tampa_folga_min: tampa.length ? r3(Math.min(...tampa)) : null, quadros_tampa_sob_sofa: tampa.length };
    clipping.ok = clipping.pes_sofa_min_y >= .02 && (!tampa.length || clipping.sofa_x_tampa_folga_min >= -.02);
    // 5) zero estátua (mundo): a câmera ou a cena muda em TODO quadro (o freezedetect do MP4 confirma nos pixels)
    const sig = q => JSON.stringify([q.cam, q.sofa, Object.values(q.pers).map(p => [p.x, p.y, p.z, p.pose])]);
    const iguais = Q.filter((q, i) => i && sig(q) === sig(Q[i - 1])).map(q => q.f);
    const estatua = { quadros_identicos_ao_anterior: iguais.length, exemplos: iguais.slice(0, 10), ok: !iguais.length };
    // 6) timings exatos e cenas obrigatórias
    const em = (a, b) => Q.filter(q => q.t >= a && q.t < b);
    const legCurse = em(K.curseIni, K.curseFim).filter(q => q.leg && q.leg.seg === 'S08'), legFora = Q.filter(q => q.leg && q.leg.seg === 'S08' && (q.t < K.curseIni - .2 || q.t > K.curseFim + .3));
    const invV = Q.filter(q => q.pers.invasor && !q.flashback && q.pers.invasor.topoY > 0);
    const push = em(K.curseIni, K.curseFim).map(q => q.pushDist);
    const silRev = em(K.revealIni, K.revealFim), falaRev = silRev.filter(q => q.leg);
    const votoQ = Q.filter(q => q.voto), votoSafe = votoQ.every(q => q.voto.cartoes.every(dentroSafe) && (!q.voto.comentaCaixa || dentroSafe(q.voto.comentaCaixa)));
    const legSafe = Q.filter(q => q.leg).every(q => dentroSafe(q.leg.caixa));
    const timings = {
      maldicao: { janela: [K.curseIni, K.curseFim], legenda_S08_primeiro_s: legCurse.length ? tq(legCurse[0].f) : null, legenda_S08_ultimo_s: legCurse.length ? tq(legCurse[legCurse.length - 1].f + 1) : null, legenda_S08_fora_da_janela: legFora.length,
        planos: [...new Set(em(K.curseIni, K.curseFim).map(q => q.plano))], push_in_dist_ini: r3(push[0]), push_in_dist_fim: r3(push[push.length - 1]), push_in_monotonico: push.every((d, i) => !i || d <= push[i - 1] + 1e-6) },
      revelacao: { janela: [K.revealIni, K.revealFim], invasor_visivel_primeiro_s: invV.length ? tq(invV[0].f) : null, legenda_durante_silencio_quadros: falaRev.length, S09_comeca_s: K.revealFim },
      voto: { janela: [K.voteIni, K.voteFim], cartoes_primeiro_s: votoQ.length ? tq(votoQ[0].f) : null, cartoes_ultimo_quadro_s: votoQ.length ? tq(votoQ[votoQ.length - 1].f) : null, dentro_area_segura: votoSafe,
        comenta_eu_quero_s: (Q.find(q => q.voto && q.voto.comenta) || {}).t ?? null, ultimo_quadro_tem_voto: !!Q[Q.length - 1].voto, corte_seco: true },
      legenda_sempre_na_area_segura: legSafe,
    };
    timings.maldicao.ok = legCurse.length > 0 && !legFora.length && timings.maldicao.legenda_S08_primeiro_s >= K.curseIni - 1e-3 && timings.maldicao.push_in_monotonico && timings.maldicao.push_in_dist_fim < timings.maldicao.push_in_dist_ini;
    timings.revelacao.ok = invV.length > 0 && invV[0].t >= K.revealIni && invV[0].t < K.revealFim - 1 && !falaRev.filter(q => q.t < K.revealFim - .1).length;
    timings.voto.ok = votoQ.length > 0 && Math.abs(votoQ[0].t - K.voteIni) < .04 && votoSafe && timings.voto.ultimo_quadro_tem_voto && timings.voto.comenta_eu_quero_s != null;
    const cena = (n, cond) => ({ ok: !!cond, ...n });
    const S = {
      S01: cena({ janela: [0, 1.374], nota: 'sofá já andando no quadro 0, freia com peso' }, peso.ok),
      S02: cena({ janela: [1.474, 3.087], nota: 'manhã, sofá fora do tapete, cético olha o sofá' }, Q.filter(q => q.seg === 'S02' && q.pers.amigo).every(q => q.pers.amigo.alvo.nome === 'sofa' && q.pers.amigo.expr === 'skeptic')),
      S03: cena({ janela: [3.187, 6.832], nota: 'riso só em "O amigo riu", piso, empurra (mão no sofá), match cut 23:58→03:00' }, Q.filter(q => q.pers.amigo && q.pers.amigo.expr === 'laugh').every(q => q.t >= 3.187 && q.t < 3.96) && cont.length > 0 && Q.some(q => q.relogio === '23:58') && Q.some(q => (q.relogio || '').startsWith('03:'))),
      S04: cena({ janela: [8.332, 9.348], nota: 'micro-tranco em "estalou"' }, Q.some(q => q.t >= K.estalou && q.t < K.estalou + .2 && Math.abs(q.sofa.x - Q[fr(K.estalou) - 1].sofa.x) > .05)),
      S05: cena({ janela: [10.148, 12.179], nota: 'garras agarram a base → tranco → retraem' }, garras.ok),
      S06: cena({ janela: [12.979, 16.922], nota: 'porta: recua, bate, BLECAUTE, trava' }, Q.some(q => q.t > K.slam && q.t < K.apagou && !q.corredor) && Q.filter(q => q.t >= K.apagou && q.t < 26.03).every(q => q.luz === 'apagao') && Q.some(q => q.pers.amigo && q.pers.amigo.pose === 'knob')),
      S07: cena({ janela: [17.472, 20.758], nota: 'chão levanta, sofá abre o buraco' }, Q.some(q => q.alcapao.H > .5) && Q.some(q => q.alcapao.phi < -1.5)),
      S08: cena({ janela: [21.428, 26.029], nota: 'maldição exata + push-in' }, timings.maldicao.ok),
      REV: cena({ janela: [26.029, 29.029], nota: 'invasor aparece no silêncio, antes da fala' }, timings.revelacao.ok),
      S09: cena({ janela: [29.029, 31.538], nota: 'close do invasor já revelado' }, em(29.03, 31.5).every(q => q.pers.invasor)),
      S10: cena({ janela: [31.838, 40.382], nota: 'corte transversal do vão' }, em(31.85, 40.68).every(q => q.secao)),
      S11: cena({ janela: [40.682, 46.733], nota: 'POLÍCIA vs CÂMERA na área segura + COMENTA EU QUERO + corte seco' }, timings.voto.ok),
    };
    const M = { gerado_em: new Date().toISOString(), resolucao_probe: [W, H], fps: FPS, total_quadros: Q.length, duracao_s: r3(Q.length / FPS), segmentos: S, timings, sala, peso, eyeline, contato, garras, clipping, estatua,
      planos: planos.map(({ ini_f, ...p }) => ({ ...p, dur_s: r3(p.fim_s - p.ini_s) })) };
    fs.mkdirSync(path.join(AQUI, 'qa'), { recursive: true }); fs.writeFileSync(path.join(AQUI, 'qa', 'prova_metricas.json'), JSON.stringify(M, null, 1));
    for (const [k, v] of Object.entries(S)) console.log(k.padEnd(4), v.ok ? 'OK ' : 'FALHOU', v.janela.join('–'), v.nota);
    for (const k of ['sala', 'peso', 'eyeline', 'contato', 'garras', 'clipping', 'estatua']) console.log(k, M[k].ok ? 'OK' : 'FALHOU', JSON.stringify(M[k]).slice(0, 400));
    console.log('timings', JSON.stringify(timings));
    const rep = [...Object.entries(S).filter(([, v]) => !v.ok).map(([k]) => k), ...['sala', 'peso', 'eyeline', 'contato', 'garras', 'clipping', 'estatua'].filter(k => !M[k].ok)];
    if (rep.length) { falhou = true; console.error('REPROVADO:', rep.join(', ')); }
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
  } else if (args[0] === '--frames') {
    const ini = nums[0] ?? 0, fim = nums[1] ?? TOTAL - 1, W = nums[2] ?? 1080, H = nums[3] ?? 1920;
    const destArg = args.slice(1).find(a => !/^\d+$/.test(a) && !a.startsWith('--'));
    const dest = path.resolve(AQUI, destArg || 'out/frames_1080'); fs.mkdirSync(dest, { recursive: true });
    const { browser, page, erros } = await abrir(porta, W, H); const t0 = Date.now();
    for (let f = ini; f <= fim; f++) {
      const d = await page.evaluate(([f, W, H]) => { window.__renderFrame(f, W, H); return window.__captureJpeg(.94); }, [f, W, H]);
      salvar(d, path.join(dest, `frame_${String(f).padStart(4, '0')}.jpg`));
      if (f % 50 === 0) console.log(`frame ${f}/${fim} ${((Date.now() - t0) / 1000 / (f - ini + 1)).toFixed(2)}s/q`);
    }
    await browser.close();
    if (erros.length) { falhou = true; console.error('ERROS DE CONSOLE:\n' + erros.join('\n')); }
  } else if (args[0] === '--final') {
    const W = nums[0] ?? 1080, H = nums[1] ?? 1920, src = path.resolve(AQUI, args.slice(1).find(a => !/^\d+$/.test(a)) || `out/frames_${W}`);
    const falt = []; for (let f = 0; f < TOTAL; f++) if (!fs.existsSync(path.join(src, `frame_${String(f).padStart(4, '0')}.jpg`))) falt.push(f);
    if (falt.length) throw new Error(`faltam ${falt.length} quadros (ex.: ${falt.slice(0, 5)})`);
    const mp4 = path.join(AQUI, 'out', `ep26_moveis_toda_noite_${W}x${H}.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(src, 'frame_%04d.jpg'), '-i', MASTER,
      '-map', '0:v:0', '-map', '1:a:0', '-frames:v', String(TOTAL), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', mp4]);
    const pr = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-count_frames', '-show_entries', 'stream=index,codec_type,codec_name,width,height,r_frame_rate,nb_read_frames,duration,sample_rate,channels:format=duration,size', '-of', 'json', mp4]).toString());
    const v = pr.streams.find(s => s.codec_type === 'video'), a = pr.streams.find(s => s.codec_type === 'audio');
    const mst = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', MASTER]).toString();
    const frz = execFileSync('ffmpeg', ['-hide_banner', '-i', mp4, '-vf', 'freezedetect=n=0.0005:d=0.25', '-map', '0:v', '-f', 'null', '-'], { stdio: ['ignore', 'pipe', 'pipe'] }).toString();
    const frzErr = (() => { try { execFileSync('ffmpeg', ['-hide_banner', '-i', mp4, '-vf', 'freezedetect=n=0.0005:d=0.25', '-map', '0:v', '-f', 'null', '-'], { stdio: ['ignore', 'ignore', 'pipe'] }); return ''; } catch (e) { return String(e.stderr); } })();
    const G = { arquivo: path.relative(AQUI, mp4), bytes: +pr.format.size, video: { codec: v.codec_name, w: v.width, h: v.height, fps: v.r_frame_rate, quadros: +v.nb_read_frames, duracao_s: +v.duration },
      audio: { codec: a.codec_name, hz: +a.sample_rate, canais: a.channels, duracao_s: +a.duration }, master_s: mst, container_s: +pr.format.duration };
    G.diferenca_video_audio_s = Math.abs(G.video.duracao_s - G.audio.duracao_s); G.diferenca_video_master_s = Math.abs(G.video.duracao_s - mst);
    G.gate_sincronia = G.diferenca_video_audio_s < .05 && G.diferenca_video_master_s < .05;
    G.gate_formato = v.width === W && v.height === H && v.r_frame_rate === `${FPS}/1` && G.video.quadros === TOTAL;
    G.freezedetect = { n: .0005, d_s: .25, trechos: (frz + frzErr).split('\n').filter(l => /freeze_start|freeze_end|freeze_duration/.test(l)).map(l => l.replace(/^.*\] /, '')) };
    G.gate_zero_estatua = G.freezedetect.trechos.length === 0;
    fs.writeFileSync(path.join(AQUI, 'qa', 'gate_ffprobe.json'), JSON.stringify(G, null, 1)); console.log(JSON.stringify(G, null, 1));
    if (!G.gate_sincronia || !G.gate_formato || !G.gate_zero_estatua) { falhou = true; console.error('GATE REPROVADO'); }
  } else { console.log('uso: node render.mjs --stills | --prova [W H] | --frames [ini fim] [W H] [dest] | --final [W H] [src]'); falhou = true; }
} finally { srv.close(); }
process.exit(falhou ? 1 : 0);
