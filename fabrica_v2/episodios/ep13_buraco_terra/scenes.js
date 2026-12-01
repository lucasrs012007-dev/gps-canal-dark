/*
 * ep13_buraco_terra/scenes.js : "E se o Zeca pulasse num buraco que atravessa a Terra inteira?"
 * Fabrica Zeca v3.1 (42s-46s, 9 segmentos, Frame 0.0s no Caos, Quebra Coriolis aos ~15s,
 * HUD TV-First Profundidade + Temperatura, props 100% ancorados, silencio_pre real,
 * Loop Semantico Perfeito + Enquete Visual Muda 1 vs 2 legivel >= 2.8s).
 * 100% deterministico: sem aleatoriedade nem relogio, zero emojis, zero travessoes.
 */
(function (root) {
  'use strict';

  const W = 1080, H = 1920;
  const B = root.Beto;
  const HUD = root.HUD;
  const INK = '#0B0F19';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const eOut = k => 1 - Math.pow(1 - k, 3);
  const eIn = k => k * k * k;
  const eIO = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const eBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };

  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

  function kf(t, keys) {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t <= b[0]) {
        const k = clamp((t - a[0]) / Math.max(1e-4, b[0] - a[0]), 0, 1);
        return lerp(a[1], b[1], b[2] ? b[2](k) : eIO(k));
      }
    }
    return keys[keys.length - 1][1];
  }

  function hits(t, list) {
    let a = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i], dt = t - h.t;
      if (dt >= 0 && dt < h.d) a = Math.max(a, h.a * Math.pow(1 - dt / h.d, 2));
    }
    return a;
  }

  function applyCam(ctx, cam, t) {
    let sx = 0, sy = 0;
    if (cam.shake > 0.2) {
      sx = Math.sin(t * 74) * cam.shake;
      sy = Math.cos(t * 62 + 1.2) * cam.shake * 0.72;
    }
    ctx.translate(W / 2 + sx, H / 2 + sy);
    if (cam.r) ctx.rotate(cam.r);
    ctx.scale(cam.z || 1, cam.z || 1);
    ctx.translate(-(cam.x === undefined ? W / 2 : cam.x), -(cam.y === undefined ? H / 2 : cam.y));
  }

  function vGrad(ctx, stops) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }

  function fillScreen(ctx, style) { ctx.fillStyle = style; ctx.fillRect(0, 0, W, H); }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  function outlined(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw || 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }

  function label(ctx, txt, x, y, size, fill, align, font) {
    const sz = Math.max(34, size || 40);
    ctx.save();
    ctx.font = `900 ${sz}px ${font || HUD.FONT_DISPLAY}`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (fill !== INK) {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(7, sz * 0.16);
      ctx.strokeStyle = INK; ctx.strokeText(txt, x, y);
    }
    ctx.fillStyle = fill; ctx.fillText(txt, x, y);
    ctx.restore();
  }

  function glow(ctx, x, y, r, color, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color.replace('A', String(a)));
    g.addColorStop(1, color.replace('A', '0'));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  function contactShadow(ctx, x, y, w, a) {
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000000';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function speedLines(ctx, cx, cy, count, innerR, outerR, col, alpha, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash(i * 11) * 0.12;
      const r0 = innerR + hash(i * 19) * 70;
      const r1 = outerR + hash(i * 23) * 140;
      ctx.lineWidth = 5 + (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStarburst(ctx, cx, cy, spikes, rOuter, rInner, fill, strokeCol, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const a = (i / (spikes * 2)) * Math.PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = strokeCol || INK; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  function drawVerticalStreaks(ctx, t, speed, col, count, xMin, xMax, alpha) {
    ctx.save();
    ctx.strokeStyle = col; ctx.globalAlpha = alpha || 0.45; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const x = lerp(xMin, xMax, hash(i * 17 + 3));
      const len = 110 + hash(i * 29) * 210;
      const y = ((hash(i * 41) * 2200 - t * speed) % 2200 + 2200) % 2200 - 200;
      ctx.lineWidth = 4 + (i % 3) * 2.5;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke();
    }
    ctx.restore();
  }

  function pelvisFromFeet(feetY, scale) { return feetY - B.STAND_PELVIS * (scale || 1); }

  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }

  // ===================================================================== PROPS & CENARIOS VETORIAIS

  /** Titulo gigante TV-legivel ja 100% visivel em t=0.0s (abaixo do HUD y >= 332). */
  function drawHookTitle(ctx, cx, cy, t) {
    const pulse = 1 + 0.025 * Math.sin(t * 10);
    const bw = 760, bh = 132;
    if (HUD.registerBox) HUD.registerBox('banner', cx - bw / 2, cy - bh / 2, bw, bh, 'BURACO NA TERRA!');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.016);
    ctx.scale(pulse, pulse);
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 26);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#F97316'; ctx.stroke();
    rr(ctx, -bw / 2 + 10, -bh / 2 + 10, bw - 20, bh - 20, 18);
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#FFD400'; ctx.stroke();
    label(ctx, 'BURACO NA TERRA!', 0, 4, 80, '#FFD400', 'center', HUD.FONT_DISPLAY);
    ctx.restore();
  }

  /** Paredes rochosas verticais do tunel com camadas passando pra cima conforme o Zeca cai! */
  function drawTunnelWalls(ctx, t, speed, leftX, rightX, palette) {
    const pal = palette || { rockA: '#451A03', rockB: '#78350F', edge: '#F59E0B', vein: '#290E02' };
    // Parede esquerda
    ctx.fillStyle = pal.rockA;
    ctx.fillRect(-180, -200, leftX + 180, H + 400);
    // Parede direita
    ctx.fillRect(rightX, -200, W - rightX + 180, H + 400);

    // Camadas horizontais subindo rapido para dar sensacao real de velocidade!
    const bandH = 190;
    const off = ((t * speed) % (bandH * 2));
    for (let y = -bandH * 2; y < H + bandH * 2; y += bandH) {
      const yy = y - off;
      const idx = Math.floor((y + 400) / bandH);
      ctx.fillStyle = idx % 2 === 0 ? pal.rockB : pal.vein;
      ctx.fillRect(-160, yy, leftX + 150, bandH * 0.48);
      ctx.fillRect(rightX + 10, yy + 30, W - rightX + 160, bandH * 0.48);
    }

    // Borda recortada irregular das paredes do tunel
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(leftX, -180);
    for (let y = -180; y <= H + 200; y += 72) {
      const jag = Math.sin((y + t * speed) * 0.025) * 14;
      ctx.lineTo(leftX + jag, y);
    }
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(rightX, -180);
    for (let y = -180; y <= H + 200; y += 72) {
      const jag = Math.cos((y + t * speed) * 0.025) * 14;
      ctx.lineTo(rightX + jag, y);
    }
    ctx.stroke();

    // Rim luminoso na quina da parede
    ctx.strokeStyle = pal.edge; ctx.lineWidth = 5; ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.moveTo(leftX - 8, -180); ctx.lineTo(leftX - 8, H + 200);
    ctx.moveTo(rightX + 8, -180); ctx.lineTo(rightX + 8, H + 200);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  /** Cone de sinalizacao apoiado no chao da borda do buraco. */
  function drawCone(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    rr(ctx, -34, -10, 68, 16, 6); outlined(ctx, '#EA580C', 5);
    ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(-7, -76); ctx.lineTo(7, -76); ctx.lineTo(24, -10); ctx.closePath();
    outlined(ctx, '#F97316', 5);
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath(); ctx.moveTo(-16, -34); ctx.lineTo(-11, -52); ctx.lineTo(11, -52); ctx.lineTo(16, -34); ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Escavadeira amarela ancorada na borda direita do buraco (Hook). */
  function drawExcavator(ctx, x, y, s) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // Esteira apoiada no solo
    rr(ctx, -84, -30, 168, 34, 17); outlined(ctx, '#1E293B', 6);
    for (let wx = -54; wx <= 54; wx += 36) {
      ctx.beginPath(); ctx.arc(wx, -13, 10, 0, Math.PI * 2); outlined(ctx, '#94A3B8', 4);
    }
    // Cabine amarela
    rr(ctx, -64, -104, 128, 76, 14); outlined(ctx, '#FACC15', 6);
    rr(ctx, -50, -90, 56, 44, 8); outlined(ctx, '#38BDF8', 5);
    // Braco mecanico apontando pro buraco
    ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-54, -70); ctx.lineTo(-132, -134); ctx.lineTo(-182, -52); ctx.stroke();
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(-54, -70); ctx.lineTo(-132, -134); ctx.lineTo(-182, -52); ctx.stroke();
    // Concha da escavadeira
    ctx.beginPath(); ctx.arc(-188, -36, 28, -0.3, Math.PI * 1.1); ctx.closePath();
    outlined(ctx, '#475569', 6);
    ctx.restore();
  }

  /** Globo da Terra em corte transversal mostrando o tunel de 12.742 km (Regra). */
  function drawEarthCutaway(ctx, cx, cy, R, t, zecaProg) {
    ctx.save(); ctx.translate(cx, cy);
    // Atmosfera azul
    glow(ctx, 0, 0, R + 90, 'rgba(56,189,248,A)', 0.36);

    // Crosta / Oceano
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); outlined(ctx, '#0284C7', 9);

    // Continente Brasil no topo do globo
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, R - 4, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.ellipse(-70, -R + 58, 120, 56, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.ellipse(90, -R + 68, 95, 44, 0.2, 0, Math.PI * 2); ctx.fill();
    // Ilhas no outro lado (base)
    ctx.beginPath();
    ctx.ellipse(-45, R - 44, 72, 34, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.ellipse(78, R - 50, 62, 28, -0.2, 0, Math.PI * 2); ctx.fill();

    // Camadas internas em corte central!
    // Manto laranja-vermelho
    ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, Math.PI * 2); outlined(ctx, '#EA580C', 6);
    // Nucleo externo amarelo-fogo
    ctx.beginPath(); ctx.arc(0, 0, R * 0.50, 0, Math.PI * 2); outlined(ctx, '#FACC15', 6);
    // Nucleo interno branco-ouro brilhante
    const corePulse = 1 + 0.05 * Math.sin(t * 10);
    ctx.beginPath(); ctx.arc(0, 0, R * 0.24 * corePulse, 0, Math.PI * 2); outlined(ctx, '#FEF9C3', 6);

    // O TUNEL RETO rasgando de ponta a ponta!
    rr(ctx, -38, -R - 10, 76, R * 2 + 20, 12);
    ctx.fillStyle = '#0B0F19'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#FFD400'; ctx.stroke();

    // Rastro luminoso da queda do Zeca dentro do tunel
    const zy = lerp(-R + 28, R - 32, clamp(zecaProg, 0, 1));
    const tg = ctx.createLinearGradient(0, -R, 0, zy);
    tg.addColorStop(0, 'rgba(34,211,238,0)');
    tg.addColorStop(1, 'rgba(255,212,0,0.92)');
    ctx.fillStyle = tg;
    ctx.fillRect(-16, -R, 32, Math.max(10, zy + R));

    // Pontinho vermelho (moletom do Zeca) despencando pelo tunel!
    ctx.beginPath(); ctx.arc(0, zy, 24, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    ctx.beginPath(); ctx.arc(0, zy - 16, 13, 0, Math.PI * 2); outlined(ctx, '#FDBA74', 4);
    ctx.restore();

    // Borda externa nitida do globo
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();

    // Etiquetas ancoradas ao polo norte (BRASIL) e polo sul (OUTRO LADO)
    label(ctx, 'BRASIL', -175, -R - 22, 42, '#4ADE80');
    ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-105, -R - 14); ctx.lineTo(-42, -R + 10); ctx.stroke();

    label(ctx, 'OUTRO LADO', 190, R + 28, 38, '#38BDF8');
    ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(100, R + 18); ctx.lineTo(42, R - 6); ctx.stroke();

    ctx.restore();
  }

  /** Trem de metro passando no corte subterraneo (Degrau 1). */
  function drawMetroCutaway(ctx, yBase, t, prog) {
    ctx.save();
    // Tunel horizontal do metro rasgando a rocha atras do poco
    rr(ctx, -80, yBase - 130, W + 160, 210, 20);
    outlined(ctx, '#1E293B', 8);
    // Trilhos
    ctx.fillStyle = '#64748B'; ctx.fillRect(-80, yBase + 54, W + 160, 18);
    // Placa da estacao ancorada na parede do tunel do metro
    rr(ctx, 74, yBase - 114, 210, 56, 10); outlined(ctx, '#1D4ED8', 5);
    label(ctx, 'METRÔ', 179, yBase - 84, 38, '#FFFFFF');

    // Vagao do metro deslizando da esquerda pra direita
    const tx = lerp(-260, 420, clamp(prog, 0, 1));
    ctx.save(); ctx.translate(tx, yBase + 46);
    rr(ctx, -220, -118, 440, 114, 20); outlined(ctx, '#CBD5E1', 7);
    ctx.fillStyle = '#2563EB'; ctx.fillRect(-216, -42, 432, 26);
    // Janelas + farol amarelo
    for (let j = -170; j <= 110; j += 94) {
      rr(ctx, j, -100, 68, 46, 8); outlined(ctx, '#FEF08A', 5);
    }
    ctx.beginPath(); ctx.arc(204, -22, 16, 0, Math.PI * 2); outlined(ctx, '#FFD400', 4);
    ctx.restore();
    ctx.restore();
  }

  /** Cristais e estalactites de caverna ancorados nas paredes (Degrau 1). */
  function drawCavernCrystals(ctx, yBase, leftX, rightX) {
    ctx.save();
    const drawCluster = (cx, cy, dir) => {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(dir, 1);
      const pts = [[0, -45, 76, -86, 52, -16], [0, -10, 105, -22, 54, 24], [0, 18, 68, 52, 22, 56]];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[2], p[3]); ctx.lineTo(p[4], p[5]); ctx.closePath();
        outlined(ctx, i === 1 ? '#22D3EE' : '#38BDF8', 5);
      }
      ctx.restore();
    };
    drawCluster(leftX - 8, yBase, 1);
    drawCluster(rightX + 8, yBase + 48, -1);
    ctx.restore();
  }

  /** Chama vetorial estilizada para friccao na parede e guarda-chuva queimando. */
  function drawFlame(ctx, x, y, s, t, rot) {
    const fl = 1 + 0.14 * Math.sin(t * 28 + x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s * fl);
    ctx.beginPath();
    ctx.moveTo(0, -68);
    ctx.bezierCurveTo(38, -28, 44, 18, 0, 36);
    ctx.bezierCurveTo(-44, 18, -38, -28, 0, -68);
    ctx.closePath();
    outlined(ctx, '#F97316', 5);
    ctx.beginPath();
    ctx.moveTo(0, -36);
    ctx.bezierCurveTo(18, -10, 20, 14, 0, 24);
    ctx.bezierCurveTo(-20, 14, -18, -10, 0, -36);
    ctx.closePath();
    ctx.fillStyle = '#FEF08A'; ctx.fill();
    ctx.restore();
  }

  /** Latinha de refrigerante amassada ancorada em card de comparacao (Montagem - Pressao). */
  function drawCrushedCanCard(ctx, cx, cy, k, t) {
    if (k <= 0.02) return;
    const wob = Math.sin(t * 14) * 0.05;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(wob); ctx.scale(k, k);
    rr(ctx, -118, -118, 236, 236, 24);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#FF2E3B'; ctx.stroke();
    // Latinha vermelha amassada em zigue-zague
    ctx.save(); ctx.translate(0, -18);
    ctx.beginPath();
    ctx.moveTo(-42, -52); ctx.lineTo(42, -52);
    ctx.lineTo(30, -18); ctx.lineTo(46, 6); ctx.lineTo(24, 30); ctx.lineTo(40, 52);
    ctx.lineTo(-40, 52); ctx.lineTo(-24, 24); ctx.lineTo(-44, 2); ctx.lineTo(-26, -24);
    ctx.closePath();
    outlined(ctx, '#EF4444', 6);
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath(); ctx.ellipse(0, -52, 40, 10, 0, 0, Math.PI * 2); outlined(ctx, '#CBD5E1', 5);
    ctx.restore();
    label(ctx, 'LATINHA!', 0, 78, 38, '#FFD400');
    ctx.restore();
  }

  /** Guarda-chuva cartoon fisicamente ancorado na mao do Zeca (aberto -> avesso -> queimado!). */
  function drawAnchoredUmbrella(ctx, gripX, gripY, state, t) {
    // state: 'open' | 'inverted' | 'burned'
    ctx.save();
    ctx.translate(gripX, gripY);
    const vib = state === 'open' ? Math.sin(t * 20) * 0.04 : Math.sin(t * 36) * 0.12;
    ctx.rotate(vib);

    // Cabo J ancorado exatamente na mao em (0, 0)
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -210); ctx.stroke();
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -210); ctx.stroke();
    // Curva do cabo na mao
    ctx.strokeStyle = '#D97706'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.arc(14, 24, 14, 0, Math.PI); ctx.stroke();

    if (state === 'open') {
      // Cupula aberta colorida tentando frear o vento
      ctx.beginPath();
      ctx.arc(0, -185, 165, Math.PI, 0, false);
      ctx.quadraticCurveTo(110, -206, 55, -185);
      ctx.quadraticCurveTo(0, -208, -55, -185);
      ctx.quadraticCurveTo(-110, -206, -165, -185);
      ctx.closePath();
      outlined(ctx, '#2563EB', 8);
      // Gomo central amarelo
      ctx.beginPath();
      ctx.moveTo(0, -350);
      ctx.quadraticCurveTo(64, -275, 55, -185);
      ctx.quadraticCurveTo(0, -208, -55, -185);
      ctx.quadraticCurveTo(-64, -275, 0, -350);
      ctx.closePath();
      outlined(ctx, '#FFD400', 6);
    } else if (state === 'inverted') {
      // Virado ao avesso em V violento pro alto!
      ctx.beginPath();
      ctx.moveTo(0, -188);
      ctx.quadraticCurveTo(-86, -225, -162, -324);
      ctx.quadraticCurveTo(-64, -272, 0, -242);
      ctx.quadraticCurveTo(64, -272, 162, -324);
      ctx.quadraticCurveTo(86, -225, 0, -188);
      ctx.closePath();
      outlined(ctx, '#EF4444', 8);
      // Varetas expostas dobradas
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(0, -188); ctx.lineTo(-148, -310);
      ctx.moveTo(0, -188); ctx.lineTo(148, -310);
      ctx.stroke();
    } else {
      // Esqueleto de metal chamuscado + chamas e fumaca!
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      const ribs = [[-136, -305], [-72, -318], [72, -318], [136, -305]];
      for (let i = 0; i < ribs.length; i++) {
        ctx.beginPath(); ctx.moveTo(0, -196); ctx.lineTo(ribs[i][0], ribs[i][1]); ctx.stroke();
      }
      drawFlame(ctx, -95, -280, 0.72, t, -0.2);
      drawFlame(ctx, 90, -275, 0.68, t + 0.5, 0.2);
      drawFlame(ctx, 0, -245, 0.88, t + 1.0, 0);
    }
    ctx.restore();
  }

  /** Icone vetorial de GOLFINHO + PULMAO luminoso (Card 1 da enquete muda). */
  function drawDolphinLungIcon(ctx, cx, cy, s, t) {
    const bob = Math.sin(t * 7) * 5;
    ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(s, s);
    // Corpo do golfinho estilizado pulando em arco
    ctx.beginPath();
    ctx.moveTo(-88, 22);
    ctx.quadraticCurveTo(-48, -68, 38, -42);
    ctx.quadraticCurveTo(78, -28, 96, -2);
    ctx.quadraticCurveTo(64, 18, 28, 12);
    ctx.quadraticCurveTo(-24, 12, -56, 48);
    ctx.lineTo(-86, 56); ctx.lineTo(-72, 26); ctx.closePath();
    outlined(ctx, '#38BDF8', 6);
    // Barbatana dorsal
    ctx.beginPath(); ctx.moveTo(-14, -46); ctx.quadraticCurveTo(-24, -84, 10, -48); ctx.closePath();
    outlined(ctx, '#0284C7', 5);
    // Olho simpatico
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(54, -18, 6, 0, Math.PI * 2); ctx.fill();
    // Pulmoes brilhantes super-oxigenados dentro do peito do golfinho!
    const pulse = 1 + 0.08 * Math.sin(t * 10);
    ctx.save(); ctx.translate(8, -10); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#F472B6'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(-14, 0, 13, 19, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(14, 0, 13, 19, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
    // Bolhas de ar
    ctx.fillStyle = '#E0F2FE';
    ctx.beginPath(); ctx.arc(92, -38, 8, 0, Math.PI * 2); ctx.arc(106, -56, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  /** Icone vetorial de MOSQUITO PROIBIDO (Card 2 da enquete muda - Sem Mosquitos). */
  function drawNoMosquitoIcon(ctx, cx, cy, s, t) {
    const buzz = Math.sin(t * 28) * 3;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    // Asas batendo atras
    ctx.save(); ctx.translate(0, buzz * 0.4);
    ctx.fillStyle = 'rgba(224,242,254,0.88)'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.ellipse(-28, -28, 34, 15, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(26, -28, 34, 15, 0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Pernas fininhas do mosquito
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, 12); ctx.lineTo(-34, 42); ctx.lineTo(-48, 28);
    ctx.moveTo(8, 12); ctx.lineTo(36, 42); ctx.lineTo(50, 26);
    ctx.stroke();
    // Corpo e abdome listrado
    ctx.beginPath(); ctx.ellipse(-6, 16, 15, 28, 0.35, 0, Math.PI * 2); outlined(ctx, '#475569', 5);
    ctx.beginPath(); ctx.arc(14, -8, 15, 0, Math.PI * 2); outlined(ctx, '#334155', 5);
    // Tromba longa
    ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(26, -10); ctx.lineTo(66, -22); ctx.stroke();
    ctx.restore();

    // Circulo vermelho de PROIBIDO por cima!
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-52, -52); ctx.lineTo(52, 52); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 81, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  // ===================================================================== CENAS
  const SC = {};

  // ------------------------------------------------------------- 1. HOOK (0.0s NO CAOS: QUEDA NO BURACO + ESCAVADEIRA + TITULO!)
  SC.hook = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freefall_scream', expr: 'scream', dur: 0.001, ease: 'inout' },
        { t: S.c('hook', 'buraco'), pose: 'freefall_scream', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'despenca'), pose: 'soar_spread', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('hook', 'hora'), pose: 'freefall_scream', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('hook'),
        S.c('hook', 'segundos'),
        S.c('hook', 'buraco'),
        S.c('hook', 'despenca'),
        S.c('hook', 'mil'),
        S.c('hook', 'hora')
      ];
    },
    hud(S, t) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const km = HUD.roll(t, s0, s1, 0.2, 4.5, 'in');
      const temp = Math.round(HUD.roll(t, s0, s1, 26, 52, 'lin'));
      return {
        barTV: {
          badge: km.toFixed(1).replace('.', ',') + ' KM', badgeT: s0,
          label: 'TEMPERATURA', value: temp + ' °C', progress: 0.08, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tDes = S.c('hook', 'despenca'), tHor = S.c('hook', 'hora');

      // Fundo do poco descendo do ceu para o fundo brilhante da Terra!
      fillScreen(ctx, vGrad(ctx, [[0, '#0C4A6E'], [0.35, '#0F172A'], [0.78, '#450A0A'], [1, '#EA580C']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tDes, 1.07, eIn], [tHor, 1.12, eBack], [s1, 1.08]]),
        shake: 8 + hits(t, [{ t: s0, a: 20, d: 0.28 }, { t: tDes, a: 18, d: 0.26 }, { t: tHor, a: 24, d: 0.30 }])
      }, [
        { t: tHor, dur: 0.24, x: 540, y: 920, z: 1.24, shake: 18 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      // Paredes do tunel subindo rapido ja no frame 0.0s!
      const leftX = 240, rightX = 840;
      drawTunnelWalls(ctx, t, 880, leftX, rightX);

      // Brilho quente vindo do fundo do buraco
      glow(ctx, 540, 1460, 480, 'rgba(249,115,22,A)', 0.55);

      // Borda da superficie subindo rapidamente nos primeiros 1.2s (mostra a escavadeira e os cones no t=0.0!)
      const rimY = lerp(700, -320, eIn(clamp((t - s0) / 1.5, 0, 1)));
      if (rimY > -260) {
        // Grama nas duas bordas da superficie
        ctx.fillStyle = '#22C55E';
        ctx.fillRect(-160, rimY - 36, leftX + 160, 42);
        ctx.fillRect(rightX, rimY - 36, W - rightX + 160, 42);
        ctx.strokeStyle = INK; ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(-160, rimY - 36); ctx.lineTo(leftX, rimY - 36);
        ctx.moveTo(rightX, rimY - 36); ctx.lineTo(W + 160, rimY - 36);
        ctx.stroke();
        // Cones na esquerda e escavadeira na direita ancorados no solo!
        drawCone(ctx, 130, rimY - 36, 0.96);
        drawExcavator(ctx, 975, rimY - 36, 0.88);
      }

      // Linhas verticais de vento passando voando pra cima!
      drawVerticalStreaks(ctx, t, 1750, '#E0F2FE', 18, leftX + 24, rightX - 24, 0.55);

      // Zeca despencando em queda livre com FX.smearTrail ja no segundo 0.0!
      const zy = lerp(890, 995, clamp((t - s0) / Math.max(0.4, s1 - s0), 0, 1)) + Math.sin(t * 18) * 14;
      const scZ = 1.12;
      const sq = B.squashPop(t, tDes, 0.24, 0.22);
      root.FX.smearTrail(ctx, (c, k) => {
        drawZeca(c, st, {
          x: 540, y: zy, scale: scZ, squash: k === 0 ? sq : 1,
          rot: Math.sin(t * 14) * 0.14, t,
          rim: { color: '#FFD400', dir: [0, 1] }
        });
      }, 3, 0, 72, 0.42);

      // Medidor de velocidade ancorado por seta lateral ao Zeca quando passa de mil por hora!
      if (t >= tDes - 0.04) {
        const vk = eBack(clamp((t - (tDes - 0.04)) / 0.20, 0, 1));
        ctx.save(); ctx.translate(540, zy + 245); ctx.scale(vk, vk);
        rr(ctx, -185, -42, 370, 84, 18);
        ctx.fillStyle = 'rgba(11,15,25,0.92)'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        label(ctx, '1.000 KM/H!', 0, 4, 48, '#FFD400', 'center', HUD.FONT_DISPLAY);
        ctx.restore();
      }
      ctx.restore();

      // TITULO GIGANTE TV-LEGIVEL EM ESPACO DE TELA ABAIXO DO HUD (y=406, zero sobreposicao!)
      drawHookTitle(ctx, 540, 406, t);
    }
  };

  // ------------------------------------------------------------- 2. REGRA (GLOBO DA TERRA EM CORTE: 12.742 KM DO BRASIL AO OUTRO LADO!)
  SC.regra = {
    transition: 'zoom_through',
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'point_hook', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'quilômetros'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'rasgando'), pose: 'freefall_scream', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'lado'), pose: 'freefall_scream', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('regra'),
        S.c('regra', 'túnel'),
        S.c('regra', '12'),
        S.c('regra', 'quilômetros'),
        S.c('regra', 'Brasil'),
        S.c('regra', 'lado')
      ];
    },
    hud(S, t) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const km = Math.round(HUD.roll(t, s0, s1, 5, 22, 'lin'));
      const temp = Math.round(HUD.roll(t, s0, s1, 52, 110, 'lin'));
      return {
        barTV: {
          badge: km + ' KM', badgeT: s0,
          label: 'TEMPERATURA', value: temp + ' °C', progress: 0.12, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const t12 = S.c('regra', '12'), tRas = S.c('regra', 'rasgando');

      // Espaco sideral escuro destacando o planeta Terra em corte!
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.5, '#0F172A'], [1, '#1E1B4B']]));
      // Estrelas deterministicas
      ctx.fillStyle = '#E2E8F0';
      for (let i = 0; i < 36; i++) {
        const sx = hash(i * 13) * W, sy = hash(i * 29 + 7) * 1400;
        const r = 2 + (i % 3) * 1.5;
        ctx.globalAlpha = 0.4 + 0.4 * Math.sin(t * 5 + i);
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      const cam = root.FX.punchCam(t, {
        x: 540, y: 950,
        z: kf(t, [[s0, 0.98], [t12, 1.04, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tRas, a: 16, d: 0.26 }])
      }, [
        { t: t12, dur: 0.24, x: 540, y: 860, z: 1.14, shake: 10 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      // Globo da Terra em corte centralizado (y=830, R=320 -> ocupa y=510..1150, 100% livre de HUD e legendas!)
      const zecaProg = clamp((t - s0) / Math.max(0.5, s1 - s0), 0, 1);
      drawEarthCutaway(ctx, 540, 845, 325, t, zecaProg);

      // Cotas vetoriais ancoradas lateralmente ao globo medindo "12.742 KM"
      const calK = eBack(clamp((t - (t12 - 0.06)) / 0.24, 0, 1));
      if (calK > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(calK, 0, 1);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        const cx = 148;
        ctx.beginPath();
        ctx.moveTo(cx, 520); ctx.lineTo(cx, 1170);
        ctx.moveTo(cx - 22, 520); ctx.lineTo(cx + 22, 520);
        ctx.moveTo(cx - 22, 1170); ctx.lineTo(cx + 22, 1170);
        ctx.stroke();
        // Placa do valor ancorada diretamente sobre a haste da cota!
        rr(ctx, cx - 104, 804, 212, 82, 16);
        ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
        ctx.lineWidth = 6; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        label(ctx, '12.742 KM', cx + 2, 848, 38, '#FFD400');
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 3. DEGRAU_1 (METRO -> CAVERNAS -> FOGUETE!)
  SC.degrau_1 = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('degrau_1'), pose: 'freefall_scream', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('degrau_1', 'metrô'), pose: 'dodge_lean', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('degrau_1', 'cavernas'), pose: 'soar_spread', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('degrau_1', 'foguete'), pose: 'super_launch', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('degrau_1'),
        S.c('degrau_1', 'minuto'),
        S.c('degrau_1', 'metrô'),
        S.c('degrau_1', 'cavernas'),
        S.c('degrau_1', 'acelera'),
        S.c('degrau_1', 'foguete')
      ];
    },
    hud(S, t) {
      const s0 = S.start('degrau_1'), s1 = S.end('degrau_1');
      const km = Math.round(HUD.roll(t, s0, s1, 22, 120, 'in'));
      const temp = Math.round(HUD.roll(t, s0, s1, 110, 480, 'in'));
      return {
        barTV: {
          badge: km + ' KM', badgeT: s0,
          label: 'TEMPERATURA', value: temp + ' °C', progress: 0.22, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('degrau_1'), s1 = S.end('degrau_1');
      const tMet = S.c('degrau_1', 'metrô'), tCav = S.c('degrau_1', 'cavernas'), tFog = S.c('degrau_1', 'foguete');
      const isCav = t >= tCav - 0.10;
      const isFog = t >= tFog - 0.14;

      fillScreen(ctx, vGrad(ctx, isFog
        ? [[0, '#1E1B4B'], [0.55, '#7C2D12'], [1, '#EA580C']]
        : (isCav ? [[0, '#0F172A'], [0.5, '#164E63'], [1, '#082F49']] : [[0, '#1C1917'], [0.55, '#292524'], [1, '#0F172A']])));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tCav, 1.05], [tFog, 1.12, eBack], [s1, 1.08]]),
        shake: (isFog ? 14 : 6) + hits(t, [{ t: tMet, a: 14, d: 0.22 }, { t: tFog, a: 24, d: 0.30 }])
      }, [
        { t: tFog, dur: 0.24, x: 540, y: 920, z: 1.24, shake: 16 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      const leftX = 210, rightX = 870;
      drawTunnelWalls(ctx, t, isFog ? 2100 : 1200, leftX, rightX, isCav
        ? { rockA: '#0F172A', rockB: '#1E293B', edge: '#22D3EE', vein: '#082F49' }
        : { rockA: '#3F2305', rockB: '#5C3D2E', edge: '#F59E0B', vein: '#271408' });

      // Metro passando no fundo do corte subterraneo durante o bloco "metro"!
      if (t < tCav + 0.25) {
        const mProg = clamp((t - s0) / Math.max(0.4, tCav - s0), 0, 1);
        const my = lerp(1120, 420, mProg);
        drawMetroCutaway(ctx, my, t, mProg);
      }

      // Cristais luminosos na parede durante "cavernas"!
      if (t >= tCav - 0.15 && t < tFog + 0.15) {
        const cProg = clamp((t - (tCav - 0.15)) / Math.max(0.4, tFog - tCav + 0.2), 0, 1);
        drawCavernCrystals(ctx, lerp(1160, 560, cProg), leftX, rightX);
      }

      drawVerticalStreaks(ctx, t, isFog ? 2800 : 1900, isFog ? '#FFD400' : '#7DD3FC', 22, leftX + 20, rightX - 20, 0.65);

      // Zeca despencando como foguete (cone aerodinamico laranja colado nele quando acelera!)
      const zy = 950 + Math.sin(t * 20) * 14;
      const scZ = 1.10;
      const sq = B.squashPop(t, tFog, 0.28, 0.26);

      if (isFog) {
        // Cone de choque supersonico ancorado sob o corpo do Zeca (igual foguete!)
        ctx.save();
        ctx.translate(540, zy + 45);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-195, -90); ctx.quadraticCurveTo(0, 260, 195, -90); ctx.stroke();
        ctx.strokeStyle = '#F97316'; ctx.lineWidth = 18; ctx.globalAlpha = 0.65;
        ctx.beginPath(); ctx.moveTo(-165, -70); ctx.quadraticCurveTo(0, 225, 165, -70); ctx.stroke();
        ctx.restore();
      }

      root.FX.smearTrail(ctx, (c, k) => {
        drawZeca(c, st, {
          x: 540, y: zy, scale: scZ, squash: k === 0 ? sq : 1,
          rot: isFog ? 0 : Math.sin(t * 14) * 0.10, t,
          rim: { color: isFog ? '#FFD400' : '#22D3EE', dir: [0, 1] }
        });
      }, 4, 0, isFog ? 92 : 64, 0.44);

      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 4. QUEBRA_15S (EFEITO CORIOLIS: RASPA NA PAREDE PEGANDO FOGO + "TA QUENTE!")
  SC.quebra_15s = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('quebra_15s'), pose: 'dodge_lean', expr: 'shock', dur: 0.12, ease: 'back' },
        { t: S.c('quebra_15s', 'raspa'), pose: 'dodge_lean', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('quebra_15s', 'fogo'), pose: 'shock_closeup', expr: 'panic', dur: 0.10, ease: 'back' },
        { t: S.c('quebra_15s', 'TÁ'), pose: 'shock_closeup', expr: 'scream', dur: 0.08, ease: 'back' },
        { t: S.c('quebra_15s', 'QUENTE'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('quebra_15s'),
        S.c('quebra_15s', 'gira'),
        S.c('quebra_15s', 'raspa'),
        S.c('quebra_15s', 'parede'),
        S.c('quebra_15s', 'fogo'),
        S.c('quebra_15s', 'TÁ'),
        S.c('quebra_15s', 'QUENTE')
      ];
    },
    hud(S, t) {
      const s0 = S.start('quebra_15s'), tRas = S.c('quebra_15s', 'raspa'), s1 = S.end('quebra_15s');
      const km = Math.round(HUD.roll(t, s0, s1, 120, 480, 'lin'));
      const temp = Math.round(HUD.roll(t, s0, s1, 480, 1250, 'in'));
      return {
        barTV: {
          badge: km + ' KM', badgeT: s0,
          label: 'TEMPERATURA', value: temp.toLocaleString('pt-BR') + ' °C', progress: 0.36, alert: true
        },
        alert: t >= tRas - 0.05 ? { t0: tRas - 0.05, text: 'EFEITO CORIOLIS!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('quebra_15s'), s1 = S.end('quebra_15s');
      const tRas = S.c('quebra_15s', 'raspa'), tFog = S.c('quebra_15s', 'fogo');
      const tTa = S.c('quebra_15s', 'TÁ'), tQue = S.c('quebra_15s', 'QUENTE');
      const queWord = S.w('quebra_15s', 'QUENTE');
      const slamK = eBack(clamp((t - (tRas - 0.08)) / 0.24, 0, 1));
      const fireK = clamp((t - (tFog - 0.12)) / 0.22, 0, 1);

      fillScreen(ctx, vGrad(ctx, [[0, '#450A0A'], [0.48, '#9A3412'], [1, '#EA580C']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 930,
        z: kf(t, [[s0, 1.0], [tRas, 1.08, eBack], [tTa, 1.14, eBack], [s1, 1.08]]),
        shake: 14 + hits(t, [{ t: tRas, a: 30, d: 0.40 }, { t: tTa, a: 28, d: 0.36 }])
      }, [
        { t: tTa, dur: 0.30, x: 640, y: 880, z: 1.24, shake: 20 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      const leftX = 160, rightX = 800;
      drawTunnelWalls(ctx, t, 2400, leftX, rightX, { rockA: '#450A0A', rockB: '#7C2D12', edge: '#FFD400', vein: '#2A0A0A' });

      // Setas curvas amarelas mostrando a rotacao da Terra empurrando o Zeca pra parede!
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const yy = 640 + i * 165;
        ctx.beginPath();
        ctx.moveTo(230, yy + 32);
        ctx.quadraticCurveTo(430, yy - 32, 620, yy + 10);
        ctx.stroke();
        // Ponta da seta
        ctx.beginPath(); ctx.moveTo(590, yy - 16); ctx.lineTo(626, yy + 10); ctx.lineTo(584, yy + 32); ctx.stroke();
      }
      ctx.restore();

      // Zeca esmagado raspando na parede direita com faiscas e fogo no ponto de contato!
      const zx = lerp(520, rightX - 96, clamp(slamK, 0, 1.05));
      const zy = 955 + Math.sin(t * 32) * 10;
      const scZ = 1.08;
      const sq = B.squashPop(t, tRas, 0.28, -0.26);
      const isYelling = t >= tTa - 0.04 && t <= queWord.t1 + 0.16;

      // Rastro de fogo e faiscas saindo EXATAMENTE do atrito entre Zeca e a parede direita!
      if (slamK > 0.35) {
        const contactX = rightX - 14;
        for (let i = 0; i < 6; i++) {
          const fy = zy - 170 + i * 68 - ((t * 420) % 70);
          drawFlame(ctx, contactX - 18, fy, 0.72 + (i % 2) * 0.28, t + i * 0.4, -0.35);
        }
        // Faiscas quentes voando pra esquerda a partir da parede
        ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 12; i++) {
          const ph = ((t * 4.5 + i * 0.19) % 1);
          const sx = contactX - ph * (240 + hash(i * 11) * 180);
          const sy = zy - 120 + hash(i * 19) * 260 - ph * 140;
          ctx.globalAlpha = 1 - ph;
          ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + 36, sy + 18); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      drawZeca(ctx, st, {
        x: zx, y: zy, scale: scZ, squash: sq, rot: 0.22 * clamp(slamK, 0, 1), t,
        lipSync: isYelling ? { seg: 'quebra_15s' } : false,
        rim: { color: fireK > 0.2 ? '#FFD400' : '#F97316', dir: [1, 0] }
      });

      // Balao explosivo "TA QUENTE!" abaixo do alerta vermelho (y=665, x=345, folga limpa!)
      if (t >= tTa - 0.02) {
        const bk = eBack(clamp((t - (tTa - 0.02)) / 0.16, 0, 1));
        ctx.save(); ctx.translate(345, 665); ctx.scale(bk, bk);
        drawStarburst(ctx, 0, 0, 14, 188, 128, '#FFD400', INK, Math.sin(t * 24) * 0.06);
        label(ctx, 'TÁ QUENTE!', 0, 6, 54, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. MONTAGEM (3 MICRO-CORTES: LAVA -> PRESSAO LATINHA -> NUCLEO SOL!)
  SC.montagem = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('montagem'), pose: 'freefall_scream', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', 'tênis'), pose: 'look_down', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'pressão'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'latinha'), pose: 'land', expr: 'dizzy', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'núcleo'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'Sol'), pose: 'shock_closeup', expr: 'amazed', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('montagem'),
        S.c('montagem', 'lava'),
        S.c('montagem', 'tênis'),
        S.c('montagem', 'pressão'),
        S.c('montagem', 'esmaga'),
        S.c('montagem', 'latinha'),
        S.c('montagem', 'núcleo'),
        S.c('montagem', 'graus'),
        S.c('montagem', 'Sol')
      ];
    },
    hud(S, t) {
      const s0 = S.start('montagem'), tPre = S.c('montagem', 'pressão'), tNuc = S.c('montagem', 'núcleo');
      const s1 = S.end('montagem');
      if (t < tPre) {
        const km = Math.round(HUD.roll(t, s0, tPre, 600, 2200, 'lin'));
        const temp = Math.round(HUD.roll(t, s0, tPre, 1400, 2600, 'lin'));
        return {
          barTV: { badge: km.toLocaleString('pt-BR') + ' KM', badgeT: s0, label: 'TEMPERATURA', value: temp.toLocaleString('pt-BR') + ' °C', progress: 0.56, alert: true },
          alert: { t0: s0, text: 'MANTO DE LAVA!', y: 332 }
        };
      }
      if (t < tNuc) {
        const km = Math.round(HUD.roll(t, tPre, tNuc, 2400, 4600, 'lin'));
        const temp = Math.round(HUD.roll(t, tPre, tNuc, 2800, 4100, 'lin'));
        return {
          barTV: { badge: km.toLocaleString('pt-BR') + ' KM', badgeT: tPre, label: 'TEMPERATURA', value: temp.toLocaleString('pt-BR') + ' °C', progress: 0.74, alert: true },
          alert: { t0: tPre, text: 'PRESSÃO 300X!', y: 332 }
        };
      }
      const km = Math.round(HUD.roll(t, tNuc, s1, 4800, 5900, 'lin'));
      const temp = Math.round(HUD.roll(t, tNuc, s1, 4500, 5500, 'in'));
      return {
        barTV: { badge: km.toLocaleString('pt-BR') + ' KM', badgeT: tNuc, label: 'TEMPERATURA', value: temp.toLocaleString('pt-BR') + ' °C', progress: 0.90, alert: true },
        alert: { t0: tNuc, text: 'QUENTE IGUAL O SOL!', y: 332 }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('montagem'), s1 = S.end('montagem');
      const tLav = S.c('montagem', 'lava'), tTen = S.c('montagem', 'tênis');
      const tPre = S.c('montagem', 'pressão'), tLat = S.c('montagem', 'latinha');
      const tNuc = S.c('montagem', 'núcleo'), tSol = S.c('montagem', 'Sol');

      // MICRO-CORTE A: MANTO - LAVA DERRETENDO O TENIS!
      if (t < tPre) {
        fillScreen(ctx, vGrad(ctx, [[0, '#7F1D1D'], [0.5, '#DC2626'], [1, '#F59E0B']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.04], [tTen, 1.15, eBack], [tPre, 1.10]]),
          shake: 10 + hits(t, [{ t: tLav, a: 20, d: 0.28 }])
        }, t);

        drawTunnelWalls(ctx, t, 1800, 185, 895, { rockA: '#450A0A', rockB: '#991B1B', edge: '#FACC15', vein: '#7F1D1D' });

        // Bolhas incandescentes de lava subindo nas laterais
        for (let i = 0; i < 8; i++) {
          const lx = i % 2 === 0 ? 225 + (i % 3) * 18 : 855 - (i % 3) * 18;
          const ly = ((1500 - t * 650 + i * 210) % 1500 + 1500) % 1500;
          ctx.beginPath(); ctx.arc(lx, ly, 26 + (i % 3) * 10, 0, Math.PI * 2);
          outlined(ctx, '#FACC15', 5);
        }

        const zy = 910, scZ = 1.16;
        const sq = B.squashPop(t, tTen, 0.26, 0.22);
        drawZeca(ctx, st, {
          x: 540, y: zy, scale: scZ, squash: sq, t,
          rim: { color: '#FEF08A', dir: [0, 1] }
        });

        // Gotas derretidas e fumaca saindo EXATAMENTE dos tenis do Zeca!
        const shoeY = zy + B.STAND_PELVIS * scZ - 12;
        for (let d = 0; d < 6; d++) {
          const ph = ((t * 3.2 + d * 0.17) % 1);
          const dx = 540 + (d % 2 === 0 ? -52 : 52) + Math.sin(d * 7) * 20;
          const dy = shoeY + ph * 190;
          ctx.beginPath(); ctx.arc(dx, dy, 15 * (1 - ph * 0.5), 0, Math.PI * 2);
          outlined(ctx, d % 2 === 0 ? '#EF4444' : '#FACC15', 4);
        }
        drawFlame(ctx, 488, shoeY - 12, 0.65, t, -0.15);
        drawFlame(ctx, 592, shoeY - 12, 0.65, t + 0.7, 0.15);
        ctx.restore();
        return;
      }

      // MICRO-CORTE B: PRESSAO ESMAGANDO IGUAL LATINHA!
      if (t < tNuc) {
        fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.5, '#4338CA'], [1, '#0F172A']]));
        ctx.save();
        const sqz = eBack(clamp((t - tPre) / 0.36, 0, 1));
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[tPre, 1.02], [tLat, 1.12, eBack], [tNuc, 1.08]]),
          shake: 12 + hits(t, [{ t: tPre, a: 22, d: 0.26 }, { t: tLat, a: 28, d: 0.30 }])
        }, t);

        // Dois pistoes gigantes de pressao avancando da esquerda e da direita!
        const gap = lerp(310, 130, clamp(sqz, 0, 1));
        const drawPiston = (side) => {
          const px = side < 0 ? (540 - gap - 260) : (540 + gap);
          rr(ctx, px, 640, 260, 560, 22); outlined(ctx, '#475569', 8);
          // Faixas de perigo amarelo/preto na face de impacto
          const faceX = side < 0 ? px + 226 : px + 8;
          ctx.fillStyle = '#FFD400'; ctx.fillRect(faceX, 660, 26, 520);
          ctx.fillStyle = INK;
          for (let sy = 670; sy < 1150; sy += 64) ctx.fillRect(faceX, sy, 26, 26);
        };
        drawPiston(-1);
        drawPiston(1);

        // Zeca espremido verticalmente no meio dos pistoes!
        const zx = 540, scZ = 1.12;
        ctx.save();
        ctx.translate(zx, 960);
        ctx.scale(lerp(1.0, 0.62, clamp(sqz, 0, 1)), lerp(1.0, 1.24, clamp(sqz, 0, 1)));
        ctx.translate(-zx, -960);
        drawZeca(ctx, st, {
          x: zx, y: 960, scale: scZ, t,
          rim: { color: '#38BDF8', dir: [0, -1] }
        });
        ctx.restore();

        // Card da LATINHA amassada ancorado por linha tracejada ao Zeca espremido!
        if (t >= tLat - 0.08) {
          const ck = eBack(clamp((t - (tLat - 0.08)) / 0.22, 0, 1));
          ctx.save();
          ctx.strokeStyle = '#FF2E3B'; ctx.lineWidth = 6; ctx.setLineDash([12, 10]);
          ctx.beginPath(); ctx.moveTo(310, 565); ctx.lineTo(485, 760); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = '#FF2E3B'; ctx.beginPath(); ctx.arc(485, 760, 10, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          drawCrushedCanCard(ctx, 210, 565, ck, t);
        }
        ctx.restore();
        return;
      }

      // MICRO-CORTE C: NUCLEO - 5.500 GRAUS BRILHANDO IGUAL O SOL!
      fillScreen(ctx, vGrad(ctx, [[0, '#7C2D12'], [0.45, '#F59E0B'], [1, '#FEF08A']]));
      ctx.save();
      root.FX.punchIn(ctx, t, tSol, 0.26, 540, 880, 1.34);
      applyCam(ctx, {
        x: 540, y: 920,
        z: kf(t, [[tNuc, 1.04], [tSol, 1.14, eBack], [s1, 1.10]]),
        shake: 14 + hits(t, [{ t: tNuc, a: 24, d: 0.30 }, { t: tSol, a: 28, d: 0.32 }])
      }, t);

      speedLines(ctx, 540, 880, 32, 160, 1200, '#FEF9C3', 0.45, t * 2.0);
      glow(ctx, 540, 920, 560, 'rgba(254,249,195,A)', 0.72);

      // Sol vetorial comparativo ancorado ao lado do nucleo brilhante!
      if (t >= tSol - 0.14) {
        const sk = eBack(clamp((t - (tSol - 0.14)) / 0.22, 0, 1));
        ctx.save();
        ctx.translate(220, 595); ctx.scale(sk, sk);
        drawStarburst(ctx, 0, 0, 12, 102, 74, '#FACC15', '#EA580C', t * 1.4);
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 5);
        label(ctx, 'SOL', 0, 4, 44, '#B45309');
        ctx.restore();
        // Sinal de igualdade conectando o Sol ao nucleo!
        label(ctx, '=', 378, 595, 76, '#FFFFFF');
      }

      // Zeca ofuscado pelo brilho solar do nucleo!
      const scZ = 1.16;
      const sq = B.squashPop(t, tSol, 0.26, 0.20);
      drawZeca(ctx, st, {
        x: 560, y: 965, scale: scZ, squash: sq, t,
        rim: { color: '#FFFFFF', dir: [0, 1] }
      });
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. FALSA_SAIDA (GUARDA-CHUVA ANCORADO NA MAO -> AVESSO -> QUEIMA!)
  SC.falsa_saida = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('falsa_saida'), pose: 'flex', expr: 'smug', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'frear'), pose: 'jump_up', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'avesso'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('falsa_saida', 'queima'), pose: 'freefall_scream', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('falsa_saida'),
        S.c('falsa_saida', 'guarda-chuva'),
        S.c('falsa_saida', 'frear'),
        S.c('falsa_saida', 'vento'),
        S.c('falsa_saida', 'avesso'),
        S.c('falsa_saida', 'queima')
      ];
    },
    hud(S, t) {
      const s0 = S.start('falsa_saida'), tQue = S.c('falsa_saida', 'queima'), s1 = S.end('falsa_saida');
      const km = Math.round(HUD.roll(t, s0, s1, 5900, 6220, 'lin'));
      return {
        barTV: {
          badge: km.toLocaleString('pt-BR') + ' KM', badgeT: s0,
          label: 'TEMPERATURA', value: '5.500 °C', progress: 0.94, alert: true
        },
        alert: t >= tQue - 0.06 ? { t0: tQue - 0.06, text: 'FREIO DESTRUÍDO!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('falsa_saida'), s1 = S.end('falsa_saida');
      const tGua = S.c('falsa_saida', 'guarda-chuva'), tAve = S.c('falsa_saida', 'avesso'), tQue = S.c('falsa_saida', 'queima');
      const uState = t >= tQue - 0.04 ? 'burned' : (t >= tAve - 0.04 ? 'inverted' : 'open');

      fillScreen(ctx, vGrad(ctx, uState === 'burned'
        ? [[0, '#450A0A'], [0.5, '#B91C1C'], [1, '#F97316']]
        : [[0, '#1E1B4B'], [0.5, '#7C2D12'], [1, '#EA580C']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 920,
        z: kf(t, [[s0, 1.0], [tAve, 1.12, eBack], [tQue, 1.08], [s1, 1.06]]),
        shake: (uState === 'open' ? 6 : 16) + hits(t, [{ t: tAve, a: 28, d: 0.34 }, { t: tQue, a: 26, d: 0.32 }])
      }, [
        { t: tAve, dur: 0.26, x: 540, y: 780, z: 1.24, shake: 18 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      drawTunnelWalls(ctx, t, uState === 'open' ? 1200 : 2500, 175, 905, { rockA: '#450A0A', rockB: '#7C2D12', edge: '#FACC15', vein: '#2A0A0A' });
      drawVerticalStreaks(ctx, t, uState === 'open' ? 1400 : 2900, uState === 'burned' ? '#FFD400' : '#E0F2FE', 22, 195, 885, 0.62);

      // Zeca segurando o cabo do guarda-chuva fisicamente ancorado a mao direita erguida!
      const zx = 540, zy = 1045 + Math.sin(t * 16) * 12, scZ = 1.08;
      const sq = B.squashPop(t, tGua, 0.24, 0.20) * B.squashPop(t, tAve, 0.24, -0.22);

      // Guarda-chuva desenhado logo atras da mao direita real do Zeca (zx + 118, zy - 146)!
      const uPop = eBack(clamp((t - (s0 + 0.04)) / 0.20, 0, 1));
      if (uPop > 0.05) {
        const handX = zx + 118, handY = zy - 146;
        ctx.save();
        ctx.translate(handX, handY); ctx.scale(uPop, uPop); ctx.translate(-handX, -handY);
        drawAnchoredUmbrella(ctx, handX, handY, uState, t);
        ctx.restore();
      }

      drawZeca(ctx, st, {
        x: zx, y: zy, scale: scZ, squash: sq, t,
        rim: { color: '#FFD400', dir: [0, 1] }
      });

      // Estalo comico "CRAC!" quando o guarda-chuva vira ao avesso!
      if (t >= tAve - 0.02 && t < tQue + 0.10) {
        const bk = eBack(clamp((t - (tAve - 0.02)) / 0.16, 0, 1));
        ctx.save(); ctx.translate(290, 560); ctx.scale(bk, bk);
        drawStarburst(ctx, 0, 0, 12, 148, 100, '#FFD400', INK, -0.1);
        label(ctx, 'CRAC!!', 0, 5, 58, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 7. SILENCIO_TWIST (CENTRO DA TERRA: 6.371 KM -> GRAVIDADE 0 G -> FREEZE!)
  SC.silencio_twist = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('silencio_twist'), pose: 'space_float_panic', expr: 'amazed', dur: 0.16, ease: 'inout' },
        { t: S.c('silencio_twist', 'zera'), pose: 'space_float_panic', expr: 'curious', dur: 0.18, ease: 'inout' },
        { t: S.c('silencio_twist', 'para'), pose: 'space_float_panic', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('silencio_twist'),
        S.c('silencio_twist', 'centro'),
        S.c('silencio_twist', 'Terra'),
        S.c('silencio_twist', 'gravidade'),
        S.c('silencio_twist', 'zera'),
        S.c('silencio_twist', 'para')
      ];
    },
    hud(S, t) {
      const s0 = S.start('silencio_twist'), tZer = S.c('silencio_twist', 'zera');
      const gVal = HUD.roll(t, s0, tZer, 1.0, 0.0, 'out');
      return {
        barTV: {
          badge: '6.371 KM', badgeT: s0, badgeBg: '#22D3EE', badgeCol: INK,
          label: 'GRAVIDADE', value: gVal.toFixed(1).replace('.', ',') + ' G',
          progress: clamp(gVal, 0, 1), alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('silencio_twist'), s1 = S.end('silencio_twist');
      const tZer = S.c('silencio_twist', 'zera'), tPar = S.c('silencio_twist', 'para');

      // Congelamento absoluto pre-payoff (casa com o silencio_pre: 0.22 real do audio!)
      const tFreeze = Math.max(tPar + 0.12, s1 - 0.26);
      const tAnim = root.FX.freezeFrame(t, tFreeze, 0.40);
      const isFrozen = t >= tFreeze;

      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.48, '#1E1B4B'], [1, '#020617']]));

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 920,
        z: kf(tAnim, [[s0, 0.98], [tZer, 1.08, eIO], [tFreeze, 1.14]]),
        shake: 0
      }, tAnim);

      // Camara esferica do centro exato da Terra com aneis gravitacionais calmos!
      glow(ctx, 540, 880, 500, 'rgba(250,204,21,A)', 0.42);
      for (let i = 1; i <= 4; i++) {
        const r = i * 115 + Math.sin(tAnim * 2.4 + i) * 10;
        ctx.strokeStyle = i === 1 ? '#FEF08A' : 'rgba(56,189,248,0.48)';
        ctx.lineWidth = i === 1 ? 7 : 4;
        ctx.beginPath(); ctx.arc(540, 880, r, 0, Math.PI * 2); ctx.stroke();
      }
      // Ponto central luminoso da gravidade zero
      ctx.beginPath(); ctx.arc(540, 880, 26, 0, Math.PI * 2); outlined(ctx, '#FEF9C3', 5);

      // Pedrinhas brilhantes flutuando em gravidade zero e desacelerando ate parar!
      const slowK = 1 - clamp((tAnim - tZer) / Math.max(0.25, tFreeze - tZer), 0, 0.92);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + tAnim * 0.45 * slowK;
        const rad = 245 + (i % 3) * 65;
        const rx = 540 + Math.cos(ang) * rad;
        const ry = 880 + Math.sin(ang) * rad;
        ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang);
        rr(ctx, -18, -14, 36, 28, 8); outlined(ctx, i % 2 === 0 ? '#F59E0B' : '#94A3B8', 4);
        ctx.restore();
      }

      // Zeca flutuando leve em gravidade zero (rotacionando suavemente ate congelar!)
      const zRot = Math.sin(tAnim * 1.8) * 0.35 * slowK;
      const zFloatY = 890 + Math.sin(tAnim * 2.2) * 24 * slowK;
      drawZeca(ctx, st, {
        x: 540, y: zFloatY, scale: 1.06, rot: zRot, t: tAnim,
        rim: { color: '#FEF08A', dir: [0, -1] }
      });

      if (isFrozen) {
        ctx.strokeStyle = 'rgba(255,212,0,0.72)'; ctx.lineWidth = 14;
        ctx.strokeRect(18, 18, W - 36, H - 36);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 8. PAYOFF (IMPACT FRAME + IOIO HUMANO QUICANDO NO NUCLEO PRA SEMPRE!)
  SC.payoff = {
    transition: 'impact_bw',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'freefall_scream', expr: 'jaw_drop', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'ioiô'), pose: 'space_float_panic', expr: 'dizzy', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'quicando'), pose: 'soar_spread', expr: 'dizzy', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'sempre'), pose: 'space_float_panic', expr: 'dizzy', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'puxa'),
        S.c('payoff', 'volta'),
        S.c('payoff', 'ioiô'),
        S.c('payoff', 'quicando'),
        S.c('payoff', 'núcleo'),
        S.c('payoff', 'sempre')
      ];
    },
    hud(S, t) {
      const s0 = S.start('payoff'), tIoi = S.c('payoff', 'ioiô');
      return {
        barTV: {
          badge: '6.371 KM', badgeT: s0, badgeBg: '#FF2E3B', badgeCol: '#FFFFFF',
          label: 'ESTADO FINAL', value: t >= tIoi ? 'IOIÔ ETERNO' : 'PUXADO!',
          progress: 1.0, alert: true
        },
        alert: t >= tIoi ? { t0: tIoi, text: 'PRESO NO NÚCLEO!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tIoi = S.c('payoff', 'ioiô'), tQui = S.c('payoff', 'quicando'), tSem = S.c('payoff', 'sempre');

      // Impact Frame P&B de 2 quadros no corte do drop e no pico "ioio"!
      if (root.FX.impactFrame(ctx, t, s0, 2)) return;
      if (root.FX.impactFrame(ctx, t, tIoi, 2)) return;

      fillScreen(ctx, vGrad(ctx, [[0, '#3B0764'], [0.46, '#9A3412'], [1, '#0F172A']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 910,
        z: kf(t, [[s0, 1.05], [tIoi, 1.12, eBack], [tQui, 1.06], [s1, 1.08]]),
        shake: hits(t, [
          { t: s0, a: 30, d: 0.34 },
          { t: tIoi, a: 28, d: 0.36 },
          { t: tQui, a: 22, d: 0.30 },
          { t: tSem, a: 24, d: 0.34 }
        ])
      }, [
        { t: tIoi, dur: 0.24, x: 540, y: 880, z: 1.24, shake: 16 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 540, 880, 32, 180, 1200, '#FFD400', 0.34, t * 2.2);

      // Mini-planeta / tunel central em corte por onde o Zeca quica como ioio!
      const coreX = 540, coreY = 890;
      glow(ctx, coreX, coreY, 440, 'rgba(250,204,21,A)', 0.45);
      // Halo do planeta atras
      ctx.beginPath(); ctx.arc(coreX, coreY, 345, 0, Math.PI * 2); outlined(ctx, 'rgba(15,23,42,0.78)', 8);
      ctx.beginPath(); ctx.arc(coreX, coreY, 240, 0, Math.PI * 2); outlined(ctx, 'rgba(234,88,12,0.72)', 6);
      // Tunel vertical atravessando o planeta
      rr(ctx, coreX - 110, coreY - 355, 220, 710, 28);
      ctx.fillStyle = '#090D16'; ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#FFD400'; ctx.stroke();

      // Nucleo dourado girando no centro exato do tunel
      ctx.beginPath(); ctx.arc(coreX, coreY, 64, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 7);
      ctx.beginPath(); ctx.arc(coreX, coreY, 34, 0, Math.PI * 2); outlined(ctx, '#F97316', 5);

      // Oscilacao senoidal de IOIO HUMANO atravessando o nucleo pra cima e pra baixo!
      const osc = Math.sin((t - s0) * 6.4);
      const zy = coreY + osc * 255;
      const dyVel = Math.cos((t - s0) * 6.4) * 78;

      // Corda elastica de ioio fisicamente ancorada entre o nucleo da Terra e a cintura do Zeca!
      ctx.save();
      ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(coreX, coreY); ctx.lineTo(coreX, zy); ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4; ctx.setLineDash([12, 10]);
      ctx.beginPath(); ctx.moveTo(coreX, coreY); ctx.lineTo(coreX, zy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Zeca tonto (dizzy) quicando no nucleo com FX.smearTrail e squash no rebote!
      const bounceSquash = 1 + (Math.abs(osc) > 0.85 ? -0.18 : 0.12);
      root.FX.smearTrail(ctx, (c, k) => {
        drawZeca(c, st, {
          x: coreX, y: zy, scale: 0.94, squash: k === 0 ? bounceSquash : 1,
          rot: osc * 0.45, t,
          rim: { color: '#FFD400', dir: [0, osc > 0 ? -1 : 1] }
        });
      }, 3, 0, dyVel, 0.42);

      // Starburst "BOING!" quando quica nos extremos!
      if (Math.abs(osc) > 0.72) {
        const bx = osc > 0 ? 790 : 285;
        const by = osc > 0 ? 1055 : 620;
        ctx.save(); ctx.translate(bx, by); ctx.rotate(osc * 0.14);
        drawStarburst(ctx, 0, 0, 12, 128, 86, '#FFD400', INK, 0);
        label(ctx, 'BOING!', 0, 4, 46, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 9. FECHO_LOOP (LOOP SEMANTICO PERFEITO + ENQUETE VISUAL MUDA 1 VS 2!)
  SC.fecho_loop = {
    transition: 'whip_up',
    loopWhip: true,
    pollRange(S) {
      return { t0: S.start('fecho_loop'), t1: S.end('fecho_loop') };
    },
    keys(S) {
      return [
        { t: S.start('fecho_loop'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'Zeca'), pose: 'point_hook', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'queda'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_loop'),
        S.c('fecho_loop', 'sempre'),
        S.c('fecho_loop', 'Zeca'),
        S.c('fecho_loop', 'recomeça'),
        S.c('fecho_loop', 'queda'),
        Math.max(S.start('fecho_loop') + 0.2, S.end('fecho_loop') - 0.17)
      ];
    },
    hud(S) {
      const s0 = S.start('fecho_loop');
      return {
        barTV: {
          badge: 'PRÓXIMO', badgeT: s0, badgeBg: '#FFD400', badgeCol: INK,
          label: 'ESCOLHE NOS COMENTÁRIOS', value: '1 OU 2?',
          progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_loop'), s1 = S.end('fecho_loop');
      const tZec = S.c('fecho_loop', 'Zeca'), tQue = S.c('fecho_loop', 'queda');

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.46, '#1E3A8A'], [1, '#09090B']]));
      speedLines(ctx, 477, 940, 26, 200, 1140, '#FFD400', 0.22, t * 0.8);

      // Piso limpo para ancorar o Zeca abaixo dos dois cards da enquete!
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1264, W, 660);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1264); ctx.lineTo(W, 1264); ctx.stroke();

      // Alternancia visual limpa entre Opcao 1 e Opcao 2 (enquete 100% muda!)
      const act1 = t < tZec;
      const act2 = t >= tZec;

      // CARD 1 (ESQUERDA): 1: PULMAO DE GOLFINHO -> x=62..438, y=382..814 (100% dentro da zona segura!)
      const c1In = eBack(clamp((t - s0) / 0.16, 0, 1));
      const c1Sc = c1In * (act1 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
      if (HUD.registerBox) HUD.registerBox('poll', 62, 382, 376, 432, '1: PULMÃO DE GOLFINHO');
      ctx.save();
      ctx.translate(250, 598); ctx.scale(c1Sc, c1Sc);
      if (act1) glow(ctx, 0, 0, 235, 'rgba(34,211,238,A)', 0.45);
      rr(ctx, -188, -216, 376, 432, 28);
      ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act1 ? 8 : 5;
      ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();

      ctx.beginPath(); ctx.arc(-132, -158, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
      label(ctx, '1', -132, -155, 48, INK);
      drawDolphinLungIcon(ctx, 4, -44, 0.96, t);
      label(ctx, 'PULMÃO DE', 0, 104, 38, '#A5F3FC');
      label(ctx, 'GOLFINHO', 0, 158, 48, '#FFFFFF');
      ctx.restore();

      // CARD 2 (DIREITA): 2: SEM MOSQUITOS -> x=516..892, y=382..814 (100% dentro da zona segura!)
      const c2In = eBack(clamp((t - (s0 + 0.05)) / 0.16, 0, 1));
      const c2Sc = c2In * (act2 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
      if (HUD.registerBox) HUD.registerBox('poll', 516, 382, 376, 432, '2: SEM MOSQUITOS');
      ctx.save();
      ctx.translate(704, 598); ctx.scale(c2Sc, c2Sc);
      if (act2) glow(ctx, 0, 0, 235, 'rgba(239,68,68,A)', 0.45);
      rr(ctx, -188, -216, 376, 432, 28);
      ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act2 ? 8 : 5;
      ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();

      ctx.beginPath(); ctx.arc(-132, -158, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
      label(ctx, '2', -132, -155, 48, '#FFFFFF');
      drawNoMosquitoIcon(ctx, 6, -44, 0.96, t);
      label(ctx, 'SEM', 0, 104, 42, '#FCA5A5');
      label(ctx, 'MOSQUITOS', 0, 158, 46, '#FFFFFF');
      ctx.restore();

      // Selo central "OU" com folga limpa entre os 2 cards!
      ctx.save();
      ctx.beginPath(); ctx.arc(477, 598, 34, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
      label(ctx, 'OU', 477, 601, 36, INK);
      ctx.restore();

      // Zeca ancorado no piso abaixo dos cards (y=920..1264, 100% livre das legendas y=1440!)
      const sq = B.squashPop(t, tZec, 0.24, 0.18) * B.squashPop(t, tQue, 0.22, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tQue, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tZec, a: 10, d: 0.22 }])
      }, t);
      glow(ctx, 477, 1085, 220, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, 477, 1266, 120, 0.38);
      drawZeca(ctx, st, {
        x: 477, y: pelvisFromFeet(1262, 0.85), scale: 0.85, squash: sq, t,
        look: act1 ? -1 : 1,
        lipSync: { seg: 'fecho_loop' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
