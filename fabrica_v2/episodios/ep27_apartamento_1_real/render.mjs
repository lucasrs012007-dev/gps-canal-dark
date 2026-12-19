#!/usr/bin/env node
// EP27 COMPLETO "Apartamento 1 Real" (CORREÇÃO) — stills por plano, prova por segmento, quadros e MP4 com o MASTER EDITADO
// (audio/master_ep27_editado.wav, gerado por edita_master.py: voz original copiada amostra a amostra, efeitos movidos/reforçados).
//   node render.mjs --stills                          -> qa/stills/*.jpg (1 por plano + momentos-chave) + qa/folha_contato.jpg + qa/folha_safe_area.jpg
//   node render.mjs --prova                           -> varre os 3315 quadros (__epProbe) + mede o master editado → qa/prova_ep27.json
//   node render.mjs --frames [ini fim] [W H] [dest]   -> frame_%04d.jpg (padrão 0..3314, 1080x1920, out/frames_1080)
//   node render.mjs --final                           -> out/ep27_apartamento_1_real_1080x1920.mp4 (+ 540x960) com audio/master_ep27_editado.wav
//                                                        (só codificado em AAC; NADA mixado por cima) + gate ffprobe/movimento → qa/gate_ffprobe.json
// Playwright + Chromium pré-instalados, servidor estático local (raiz fabrica_v2/). Falha se houver erro de console.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '..', '..');
const EP = path.relative(RAIZ, AQUI).split(path.sep).join('/');
const EPI = JSON.parse(fs.readFileSync(path.join(AQUI, 'episodio.json'), 'utf8'));
const FPS = EPI.fps, TOTAL = EPI.total_frames, NOME = 'ep27_apartamento_1_real';
// stills: o meio de cada plano (lido da própria cena) + momentos-chave sincronizados com o master
const EXTRAS = [[0.03, 'raio_trovao'], [1.05, 'kaching_placa'], [5.56, 'clausula7_acende'], [11.86, 'risada_boca_aberta'], [12.0, 'risada_boca_fecha'], [16.8, 'check_celular'],
  [19.27, 'relogio_0314'], [22.06, 'toc1_porta'], [22.64, 'toc2_porta'], [23.14, 'toc3_porta'], [24.3, 'anda_ate_porta'], [27.3, 'pov_corredor_vazio'], [29.0, 'selo_maldicao'],
  [31.35, 'icone_comenta'], [32.8, 'icone_curte'], [33.9, 'silencio_1'], [34.65, 'boom1_flash'], [35.4, 'reveal_ele_mesmo'], [36.95, 'murro_porta'], [38.6, 'pov_desesperado'],
  [40.15, 'trinco_clique'], [42.72, 'macaneta_tranco'], [44.6, 'silencio_2'], [45.3, 'boom2_vira'], [46.9, 'sorriso_close'], [50.6, 'caro_contrato'], [52.75, 'card_abria'],
  [53.2, 'card_fugia'], [54.6, 'trinco_abre'], [54.8, 'comenta_1_ou_2'], [55.23, 'ultimo_quadro']];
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
    const PL = await page.evaluate(() => window.__PLANOS);
    const STILLS = [...PL.map(p => [(p[1] + p[2]) / 2, `${p[0]}_meio`]), ...EXTRAS].sort((a, b) => a[0] - b[0]);
    for (const [i, [t, nome]] of STILLS.entries()) {
      const f = Math.min(TOTAL - 1, Math.round(t * FPS)), base = `${String(i).padStart(2, '0')}_t${(f / FPS).toFixed(2)}s_${nome}`;
      const [d, ds] = await page.evaluate(([f, W, H, lab]) => { window.__renderFrame(f, W, H); return [window.__captureJpeg(.9), window.__captureQA({ safe: true, label: lab, type: 'image/jpeg', q: .85 })]; }, [f, W, H, `${(f / FPS).toFixed(2)}s  ${nome}`]);
      const a = path.join(dest, base + '.jpg'), b = path.join(destS, base + '.jpg'); salvar(d, a); salvar(ds, b); lista.push(a); listaS.push(b);
    }
    await browser.close();
    folha(lista, 8, path.join(AQUI, 'qa', 'folha_contato.jpg')); folha(listaS, 8, path.join(AQUI, 'qa', 'folha_safe_area.jpg'));
    console.log('folha qa/folha_contato.jpg'); checaErros(erros);
  } else if (args[0] === '--prova') {
    const { browser, page, erros } = await abrir(porta, 270, 480); const Q = [];
    for (let f = 0; f < TOTAL; f++) { Q.push(await page.evaluate(f => window.__epProbe(f, 270, 480), f)); if (f % 500 === 0) console.log(`sonda ${f}/${TOTAL}`); }
    const PL = await page.evaluate(() => window.__PLANOS), T = await page.evaluate(() => window.__T); await browser.close();
    const SM = JSON.parse(fs.readFileSync(path.join(AQUI, 'sfx_map_editado.json'), 'utf8')).cues, TS = JSON.parse(fs.readFileSync(path.join(AQUI, 'timestamps_editado.json'), 'utf8'));
    const RIS = JSON.parse(fs.readFileSync(path.join(AQUI, 'audio', 'risada_env.json'), 'utf8')), EDM = JSON.parse(fs.readFileSync(path.join(AQUI, 'audio', 'edicao_master.json'), 'utf8'));
    const SAFE = (await (async () => { const { browser: b2, page: p2 } = await abrir(porta, 270, 480); const m = await p2.evaluate(() => window.__meta().SAFE); await b2.close(); return m; })());
    // ---- áudio: o MASTER EDITADO medido (mono, 48 kHz)
    const SR = 48000, AU = (() => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(AQUI, 'audio', 'master_ep27_editado.wav'), '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 30 }); return new Float32Array(b.buffer, b.byteOffset, b.length / 4); })();
    const aRms = (a, b) => { let s2 = 0; const i0 = Math.round(a * SR), i1 = Math.round(b * SR); for (let i = i0; i < i1; i++) s2 += AU[i] * AU[i]; return r3(10 * Math.log10(s2 / Math.max(1, i1 - i0) + 1e-24)); };
    const aPico = (a, b) => { let m = 0; for (let i = Math.round(a * SR); i < Math.round(b * SR); i++) m = Math.max(m, Math.abs(AU[i])); return r3(20 * Math.log10(m + 1e-12)); };
    const fq = t => Math.min(TOTAL - 1, Math.max(0, Math.round(t * FPS))), q = t => Q[fq(t)], em = (a, b) => Q.filter(x => x.t >= a - 1e-6 && x.t < b - 1e-6);
    const inc = arr => arr.every((v, k) => k === 0 || v >= arr[k - 1] - 1e-9), d3 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const sala = x => !x.fachada && !x.pov;
    // ---- detector de evento visual no quadro do SFX (começa em f0..f0+3; compara com f0−1)
    const tranco = f => { if (f < 2) return 0; const a = Q[f - 2].cam, b = Q[f - 1].cam, c = Q[f].cam; return Math.hypot(c[0] - 2 * b[0] + a[0], c[1] - 2 * b[1] + a[1], c[2] - 2 * b[2] + a[2]); };
    function eventos(t) {
      const f0 = Math.ceil(t * FPS - 1e-6), A = Q[Math.max(0, f0 - 1)], ev = new Set();
      if (PL.some(p => p[1] > 0 && Math.abs(p[1] - t) <= 1.5 / FPS)) ev.add('corte');
      for (let f = f0; f <= Math.min(TOTAL - 1, f0 + 3); f++) {
        const B = Q[f];
        if (B.fov < A.fov - .4) ev.add('punch_in');
        if (Math.abs(B.porta.ang - A.porta.ang) > .004) ev.add('porta_treme');
        if (Math.abs(B.porta.mac - A.porta.mac) > .05) ev.add('macaneta_sacode');
        if (Math.abs(B.porta.trinco - A.porta.trinco) > .05) ev.add('trinco_gira');
        if (B.flash > 0) ev.add('flash_raio');
        if (tranco(f) > .006 && tranco(f) > 3 * tranco(Math.max(2, f0 - 3))) ev.add('tranco_camera');
        if (A.luz_abajur > 0 && B.luz_abajur < A.luz_abajur * .9) ev.add('abajur_pisca_ou_apaga');
        if (Math.floor(B.relogio_s) !== Math.floor(A.relogio_s)) ev.add('ponteiro_tique');
        if (B.riso > A.riso + .05) ev.add('risada_visual');
        if (A.pov_luz != null && B.pov_luz != null && B.pov_luz < A.pov_luz - .08) ev.add('luz_corredor_falha');
        if (B.vinho > A.vinho + .05) ev.add('vinheta_pulsa');
        if (JSON.stringify(B.voto) !== JSON.stringify(A.voto)) ev.add('voto_muda');
        if (JSON.stringify(B.selo) !== JSON.stringify(A.selo)) ev.add('selo_muda');
        if (B.halos.join() !== A.halos.join()) ev.add('brilho_muda');
      }
      return [...ev];
    }
    const cues = SM.map(c => ({ id: c.id, t: c.t, fonte: c.fonte, eventos: eventos(c.t) })).map(c => ({ ...c, ok: c.eventos.length > 0 }));
    // ---- legenda
    const P = TS.palavras, palavras = new Set(P.map(p => p.palavra.toUpperCase().replace(/[.,!?:]+$/, '')));
    const comLeg = Q.filter(x => x.leg), legTxt = [...new Set(comLeg.map(x => x.leg.txt))];
    const legNoTempo = p => { const k = P.indexOf(p), nx = P[k + 1]; if (nx && nx.inicio_s - p.inicio_s < 1 / FPS) return true; const x = Q[Math.ceil(p.inicio_s * FPS - 1e-6)]; return !!(x && x.leg && Math.abs(x.leg.inicio - p.inicio_s) < 1e-6); };
    // zero onomatopeia: nenhum texto de onomatopeia no bloco do episódio
    const src = fs.readFileSync(path.join(AQUI, 'scene_ep27.js'), 'utf8'), bloco = src.slice(src.indexOf('// ================= EP27 "Apartamento 1 Real"'));
    const ONO = /['"`](KA-?CHING|PLIM|DUN+|PFF+|TIC|TAC|TIC-?TAC|DONG|VUMP|TOC|TOC-?TOC|BAM|BOOM|POW|CRE+C|NHE+C|SKRR+|CLIC|CLICK|SHH+|TUM|BUM|HAHA+|KKK+)[!.]*['"`]/i;
    // ---- continuidade (worldState)
    // único salto declarado: o corte de tempo 20:14 → 03:13 (relógio na parede) em T.passos
    const mt = Q.filter(x => x.matheus), passo = (x, k) => Math.abs(x.t - T.passos) < 1e-6 ? 0 : Math.hypot(x.matheus.x - mt[k].matheus.x, x.matheus.z - mt[k].matheus.z), saltoMax = Math.max(0, ...mt.slice(1).map(passo));
    const aposPassos = em(T.passos, 99), aposBoom = em(T.boom, 99);
    const portaEsq = Q.filter(x => sala(x) && x.amigo && x.amigo.tela[2] && x.amigo.tela[0] > 0 && x.amigo.tela[0] < 1).every(x => x.porta.tela[0] < x.amigo.tela[0]);
    const durPlanos = PL.map(p => r3(p[2] - p[1]));
    const G = {
      legenda_1_palavra_sem_caixa: comLeg.length > 0 && comLeg.every(x => x.leg.n === 1 && x.leg.fundo === false && !/\s/.test(x.leg.txt) && palavras.has(x.leg.txt)),
      zero_onomatopeia: !ONO.test(bloco) && legTxt.every(w => palavras.has(w)),
      porta_sempre_a_esquerda: portaEsq,
      porta_fechada_so_treme: Q.every(x => Math.abs(x.porta.ang) < .06),
      sem_olhos_amarelos: Q.every(x => !x.ocultos.invasor && !x.ocultos.zeca && !x.ocultos.fora_na_sala),
      regra_180: Q.every(x => x.cam_dir_z < 0),
      cortes_ate_3s: durPlanos.every(d => d <= 3.0001),
      matheus_sem_teleporte: saltoMax < .12,
      contrato_nao_reseta: inc(Q.map(x => x.clausula)) && inc(Q.map(x => x.ass)) && inc(Q.map(x => x.check ? 1 : 0)) && aposPassos.every(x => !x.contrato.visivel || x.contrato.mesa),
      contato_mao_papel: Q.filter(x => x.contato && x.contato.sobreposicao != null).every(x => x.contato.sobreposicao > 0),
      contato_mao_macaneta: Q.filter(x => x.contato && x.contato.maca).every(x => x.contato.maca.erro < .05), // centro da mão (raio desenhado ≈ 0,15 m) a < 5 cm do centro da bola, inclusive no tranco
      abajur_apagado_fica: aposBoom.every(x => x.luz_abajur === 0),
      relogio_monotono_0314: inc(em(0, T.passos).map(x => x.relogio_s)) && inc(em(T.passos, 99).map(x => x.relogio_s)) && q(T.h314b - 1 / FPS).relogio === '03:13' && q(T.h314b + 1 / FPS).relogio === '03:14' && em(T.h314b + .02, 99).every(x => x.relogio === '03:14'),
      trinco_trancado_ate_o_fim: em(0, T.tranca).every(x => x.porta.trancada) && em(T.tranca + .2, 99).every(x => !x.porta.trancada),
    };
    const MALD = ['você', 'vai', 'virar', 'pai', 'esse', 'ano', 'se', 'não', 'quer', 'comenta', 'segue', 'compartilha', 'e', 'curte'];
    const fala = P.map(p => p.palavra.toLowerCase().replace(/[.,!?:]+$/, '')), iM = fala.findIndex((w, k) => MALD.every((m, j) => fala[k + j] === m));
    const seg = TS.segmentos.map(s => {
      const a = s.start, b = s.end;
      const id = s.id, Ps = P.filter(p => p.seg === id), Qs = em(a, b), cs = cues.filter(c => c.t >= a - 1e-6 && c.t < b - 1e-6), pls = PL.filter(p => p[2] > a + 1e-6 && p[1] < b - 1e-6).map(p => p[0]);
      const item = {
        janela_s: [r3(a), r3(b)], beat: s.beat ?? s.id, planos: pls, quadros: Qs.length,
        palavras: Ps.length, legenda_no_tempo: Ps.every(legNoTempo), legenda_1_palavra: Qs.filter(x => x.leg).every(x => x.leg.n === 1 && !x.leg.fundo),
        sfx: cs.map(c => `${c.id}@${c.t}:${c.eventos.join('+') || 'SEM EVENTO'}`), sfx_ok: cs.every(c => c.ok),
        porta_esquerda: Qs.filter(x => sala(x) && x.amigo && x.amigo.tela[2] && x.amigo.tela[0] > 0 && x.amigo.tela[0] < 1).every(x => x.porta.tela[0] < x.amigo.tela[0]),
        porta_fechada: Qs.every(x => Math.abs(x.porta.ang) < .06), sem_olhos_amarelos: Qs.every(x => !x.ocultos.invasor), regra_180: Qs.every(x => x.cam_dir_z < 0),
      };
      item.ok = item.legenda_no_tempo && item.legenda_1_palavra && item.sfx_ok && item.porta_esquerda && item.porta_fechada && item.sem_olhos_amarelos && item.regra_180 && Qs.length > 0;
      return [id, item];
    });
    const S = Object.fromEntries(seg);
    const ESP = {
      maldicao_exata: { ok: iM >= 0 && G.legenda_1_palavra_sem_caixa, nota: 'as 14 palavras da maldição, na ordem, cada uma na tela no seu tempo', ini_s: iM >= 0 ? P[iM].inicio_s : null },
      selo_icones_na_palavra: { ok: ['comenta,', 'segue,', 'compartilha', 'curte.'].every((w, i) => { const p = P.find(x => x.palavra.toLowerCase() === w); return !q(p.inicio_s - 2 / FPS).selo?.icones[i] && q(p.inicio_s + 1 / FPS).selo?.icones[i]; }) },
      voto_abria_fugia: { ok: !q(T.abria - .1).voto?.abria && q(T.abria + .02).voto?.abria && !q(T.fugia - .1).voto?.fugia && q(T.fugia + .02).voto?.fugia && !q(T.comenta - 2 / FPS).voto?.comenta && q(T.comenta + 1 / FPS).voto?.comenta && Q[TOTAL - 1].voto?.comenta },
      brilho_objetos: { ok: ['placa', 'contrato', 'porta', 'relogio', 'olho', 'trinco'].every(h => Q.some(x => x.halos.includes(h))), nota: 'placa, contrato, porta, relógio, olho mágico, fechadura acendem' },
      reveal_sorriso: { ok: em(T.boom + .02, T.aluguel).every(x => !x.amigo || (x.amigo.expr === 'sorriso' && x.amigo.alvo === 'camera')) && em(T.boom + .02, T.aluguel).some(x => x.amigo) },
    };
    // ================= CORREÇÃO (Gemini 5,8): provas explícitas =================
    // 1) BATIDAS 22–24 s NA PORTA (e nada de batida em 18–20 s)
    const tocs = T.toc.map(t0 => { const f0 = Math.ceil(t0 * FPS - 1e-6), ev = eventos(t0); return { t: t0, quadro: f0, plano: Q[f0].plano, eventos: ev, pico_audio_dbfs: aPico(t0 - .005, t0 + .12), porta_ang_max: r3(Math.max(...em(t0, t0 + .3).map(x => Math.abs(x.porta.ang)))), macaneta_max: r3(Math.max(...em(t0, t0 + .3).map(x => Math.abs(x.porta.mac)))) }; });
    const velhas = [18.474, 19.124, 19.774].map(t0 => ({ t: t0, pico_audio_dbfs: aPico(t0 - .005, t0 + .2) }));
    ESP.batidas_22_24_na_porta = { ok: tocs.every(k => k.t >= 22 && k.t <= 24 && ['F0', 'F1', 'F2'].includes(k.plano) && k.eventos.includes('porta_treme') && k.eventos.includes('macaneta_sacode') && k.pico_audio_dbfs > -6)
        && em(17.0, 21.95).every(x => Math.abs(x.porta.ang) < 1e-9) && velhas.every(v => v.pico_audio_dbfs < -10) && T.toc[1] >= TS.palavras.find(p => p.palavra === 'batidas').inicio_s - .1,
      batidas: tocs, batidas_antigas_abafadas: velhas, nota: 'cada batida: corte + porta treme + maçaneta sacode no quadro do som; zero tremor de porta antes de 21,95 s' };
    // 2) MALDIÇÃO COMPLETA → SILÊNCIO → BOOM → REVEAL (2x)
    const curte = TS.palavras.find(p => p.palavra === 'curte.'), povF = Q.find(x => x.pov_fora), sorr = Q.find(x => x.amigo && x.amigo.expr === 'sorriso' && x.amigo.alvo === 'camera');
    const sil1 = { de: r3(T.sil), ate: r3(T.boom1), rms_db: aRms(T.sil + .01, T.boom1 - .005), boom_pico_dbfs: aPico(T.boom1, T.boom1 + .3), planos: [...new Set(em(T.sil, T.boom1).map(x => x.plano))], pov_fora_no_silencio: em(T.sil, T.boom1).some(x => x.pov_fora), primeiro_reveal_s: povF ? r3(povF.t) : null };
    const sil2 = { de: r3(T.sil2), ate: r3(T.boom), rms_db: aRms(T.sil2 + .02, T.boom - .01), boom_pico_dbfs: aPico(T.boom, T.boom + .3), planos: [...new Set(em(T.sil2, T.boom).map(x => x.plano))], sorriso_no_silencio: em(T.sil2, T.boom).some(x => x.expr === 'sorriso'), primeira_virada_s: sorr ? r3(sorr.t) : null };
    ESP.silencio_boom_reveal = { ok: curte.inicio_s < T.sil && T.icones.every(ti => ti < T.sil) && sil1.rms_db < -60 && sil1.boom_pico_dbfs > -6 && !sil1.pov_fora_no_silencio && povF && povF.t >= T.boom1 - 1e-6 && povF.t - T.boom1 < 2 / FPS
        && sil2.rms_db < -60 && sil2.boom_pico_dbfs > -6 && !sil2.sorriso_no_silencio && sorr && sorr.t >= T.boom - 1e-6 && sorr.t - T.boom < 2 / FPS, silencio_1: sil1, silencio_2: sil2,
      nota: 'maldição inteira (ícones acesos) antes do silêncio; silêncio digital; BOOM; o reveal só no quadro do BOOM' };
    // 3) RISADA NA BOCA: a abertura da boca segue o som real da risada (RMS do master por quadro)
    const fr0 = Math.ceil(RIS.t0 * FPS), fr1 = Math.floor((RIS.t0 + (RIS.v.length - 1) / RIS.fps) * FPS), bq = [], au = [];
    for (let f = fr0; f < fr1; f++) { const x = Q[f]; bq.push(x.boca ?? 0); au.push(Math.sqrt(Math.max(0, 10 ** (aRms(f / FPS, (f + 1) / FPS) / 10)))); }
    const corr = (a, b) => { const ma = a.reduce((s, v) => s + v, 0) / a.length, mb = b.reduce((s, v) => s + v, 0) / b.length; let n = 0, da = 0, db = 0; for (let i = 0; i < a.length; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; } return r3(n / Math.sqrt(da * db)); };
    const risQ = Q.slice(fr0, fr1);
    ESP.risada_na_boca = { ok: risQ.every(x => x.expr === 'laugh' && x.boca != null) && Math.max(...bq) - Math.min(...bq) > .6 && corr(bq, au) > .5,
      janela_s: [r3(fr0 / FPS), r3(fr1 / FPS)], correlacao_boca_x_som: corr(bq, au), abertura_min_max: [r3(Math.min(...bq)), r3(Math.max(...bq))], nota: 'boca = energia 700–4000 Hz do master na risada; correlação com o RMS do áudio por quadro' };
    // 4) CHUVA SÓ NA FACHADA (tela e som)
    const chamadas = (bloco.match(/(?<!function )\bchuva\(t/g) || []).length; // chamadas (a definição não conta)
    ESP.chuva_so_na_fachada = { ok: Q.every(x => x.chuva_desenhada === x.fachada) && chamadas === 1 && Object.values(EDM.chuva_audio.sala_vaos_db).every(v => v < -60),
      quadros_com_chuva: Q.filter(x => x.chuva_desenhada).length, quadros_fachada: Q.filter(x => x.fachada).length, audio_hf_db: EDM.chuva_audio };
    // 5) "ABRA" (singular) na tela
    const txtAll = JSON.stringify(TS.palavras.map(p => p.palavra));
    ESP.abra_singular = { ok: legTxt.includes('ABRA') && !legTxt.some(w => /^ABRAM$/.test(w)) && !/abram/i.test(bloco) && !/abram/i.test(txtAll) && /ABRA A PORTA/.test(bloco),
      legenda: legTxt.filter(w => /^ABR/.test(w)), contrato: 'ÀS 03:14, NUNCA / ABRA A PORTA.' };
    // 6) PLACAS NO TOPO (dentro da área segura, sem cobrir rosto, porta ou legenda)
    const naTela = v => v && v[2] && v[0] > 0 && v[0] < 1 && v[1] > 0 && v[1] < 1;
    const placasQ = Q.filter(x => x.placa), votoQ = Q.filter(x => x.hud_topo.voto_base != null), seloQ = Q.filter(x => x.hud_topo.selo_base != null);
    const falhaPl = placasQ.filter(x => !(x.placa.y < .45 && x.placa.y0 >= SAFE.t - .03 && (!x.leg || x.placa.y1 < x.leg.caixa[1])));
    const falhaVt = votoQ.filter(x => !(x.hud_topo.voto_topo >= SAFE.t - 1e-6 && (!naTela(x.porta_topo) || x.hud_topo.voto_base < x.porta_topo[1]) && (!naTela(x.rosto_topo) || x.hud_topo.voto_base < x.rosto_topo[1]) && (!x.leg || x.hud_topo.voto_base < x.leg.caixa[1])));
    const falhaSl = seloQ.filter(x => !((!naTela(x.rosto_topo) || x.hud_topo.selo_base < x.rosto_topo[1]) && (!x.leg || x.hud_topo.selo_base < x.leg.caixa[1])));
    ESP.placas_no_topo = { ok: placasQ.length > 0 && votoQ.length > 0 && !falhaPl.length && !falhaVt.length && !falhaSl.length,
      placas: [...new Set(placasQ.map(x => x.placa.tipo))].map(tp => { const xs = placasQ.filter(x => x.placa.tipo === tp); return { tipo: tp, quadros: xs.length, y_centro_max: r3(Math.max(...xs.map(x => x.placa.y))), y_base_max: r3(Math.max(...xs.map(x => x.placa.y1))) }; }),
      voto: { quadros: votoQ.length, base_max: r3(Math.max(...votoQ.map(x => x.hud_topo.voto_base))), porta_topo_min: r3(Math.min(...votoQ.filter(x => naTela(x.porta_topo)).map(x => x.porta_topo[1]))), rosto_topo_min: r3(Math.min(...votoQ.filter(x => naTela(x.rosto_topo)).map(x => x.rosto_topo[1]))) },
      selo: { quadros: seloQ.length, base: seloQ.length ? r3(seloQ[0].hud_topo.selo_base) : null, rosto_topo_min: r3(Math.min(1, ...seloQ.filter(x => naTela(x.rosto_topo)).map(x => x.rosto_topo[1]))) },
      falhas: [...falhaPl, ...falhaVt, ...falhaSl].slice(0, 8).map(x => [r3(x.t), x.plano]), safe_top: SAFE.t, legenda_topo: r3(Math.min(...Q.filter(x => x.leg).map(x => x.leg.caixa[1]))) };
    const DIAG = {
      porta_esq_falhas: Q.filter(x => sala(x) && x.amigo && x.amigo.tela[2] && x.amigo.tela[0] > 0 && x.amigo.tela[0] < 1 && !(x.porta.tela[0] < x.amigo.tela[0])).slice(0, 12).map(x => [r3(x.t), x.plano, r3(x.porta.tela[0]), r3(x.amigo.tela[0])]),
      saltos: mt.slice(1).map((x, k) => [r3(x.t), r3(passo(x, k))]).filter(v => v[1] >= .12).slice(0, 12),
      maca_erro_max: r3(Math.max(0, ...Q.filter(x => x.contato && x.contato.maca).map(x => x.contato.maca.erro))), maca_dy: Q.filter(x => x.contato && x.contato.maca).slice(0, 3).map(x => x.contato.maca),
    };
    const ok = Object.values(G).every(Boolean) && Object.values(S).every(s => s.ok) && Object.values(ESP).every(e => e.ok) && !erros.length && Q.length === TOTAL;
    fs.writeFileSync(path.join(AQUI, 'qa', 'prova_ep27.json'), JSON.stringify({ quadros: Q.length, fps: FPS, erros_console: erros.length, global: G, especificos: ESP, segmentos: S, diag: DIAG, cues, planos: PL.map((p, i) => [p[0], r3(p[1]), r3(p[2]), durPlanos[i], p[3]]), salto_max_m_por_quadro: r3(saltoMax), ok }, null, 1));
    for (const [k, v] of Object.entries(G)) console.log(`${v ? 'OK    ' : 'FALHOU'} ${k}`);
    for (const [k, v] of Object.entries(ESP)) console.log(`${v.ok ? 'OK    ' : 'FALHOU'} ${k}`);
    for (const [k, v] of Object.entries(S)) console.log(`${v.ok ? 'OK    ' : 'FALHOU'} ${k} ${v.janela_s.join('–')} planos ${v.planos.join(',')} | ${v.sfx.join(' ')}`);
    if (!ok) console.log('DIAG', JSON.stringify(DIAG));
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
    // áudio = audio/master_ep27_editado.wav (edita_master.py: voz original intacta; efeitos movidos/reforçados): só codificado em AAC, sem filtro, sem mix
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(src, 'frame_%04d.jpg'), '-i', path.join(AQUI, 'audio', 'master_ep27_editado.wav'),
      '-map', '0:v:0', '-map', '1:a:0', '-frames:v', String(TOTAL), '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
      '-c:a', 'aac', '-b:a', '256k', '-t', String(TOTAL / FPS), '-movflags', '+faststart', mp4]);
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
