/*
 * ep12_fone_1_ano/scenes.js : Episodio 12 ("E se o Zeca nunca mais tirasse o fone de ouvido por 1 ano inteiro?")
 * Fabrica Zeca v3 (Formula 2: Zoeira Social de Compartilhamento) em HTML5 Canvas 2D (1080x1920, 30fps).
 *
 * Recursos v3 utilizados:
 *   - HUD TV-First (HUD.drawTopBarTV, zero regua lateral, fontes >= 34px, zona segura x=54..900, y<=880)
 *   - window.FX: punchIn, punchCam, impactFrame, smearTrail, freezeFrame
 *   - Transicoes: whip_left, whip_up, zoom_through, impact_bw, cut
 *   - Beto.squashPop, lipSync: true, expressoes bug_eyes / jaw_drop / dizzy
 *   - Contrato puro deterministico em funcao de t: zero Math.random, zero Date.now, zero emoji, zero travessao.
 */
(function (root) {
  'use strict';
  const W = 1080, H = 1920;
  const B = root.Beto, HUD = root.HUD;
  const INK = B.INK;
  const RAD = Math.PI / 180;

  // ----------------------------------------------------------------- matematica
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const eIO = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const eOut = k => 1 - Math.pow(1 - k, 3);
  const eIn = k => k * k * k;
  const eBack = k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
  function hash(n) { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
  function vnoise(x) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return lerp(hash(i), hash(i + 1), u) * 2 - 1; }

  function kf(t, pts, ef) {
    ef = ef || eIO;
    if (t <= pts[0][0]) return pts[0][1];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      if (t < b[0]) {
        const k = (t - a[0]) / Math.max(1e-6, b[0] - a[0]);
        return lerp(a[1], b[1], (b[2] || ef)(k));
      }
    }
    return pts[pts.length - 1][1];
  }
  function hits(t, list) {
    let a = 0;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const k = (t - h.t) / h.d;
      if (k >= 0 && k < 1) a += h.a * (1 - k) * (1 - k);
    }
    return a;
  }
  function applyCam(ctx, c, t) {
    const s = c.shake || 0;
    ctx.translate(W / 2 + s * vnoise(t * 28 + 3.1), H / 2 + s * vnoise(t * 28 + 17.7));
    ctx.rotate((c.r || 0) + s * 0.0012 * vnoise(t * 21 + 9.3));
    ctx.scale(c.z || 1, c.z || 1);
    ctx.translate(-(c.x === undefined ? W / 2 : c.x), -(c.y === undefined ? H / 2 : c.y));
  }
  const pelvisFromFeet = (feetY, s) => feetY - B.STAND_PELVIS * s;

  // -------------------------------------------------------- pinceis e helpers
  function vGrad(ctx, stops, y0, y1) {
    const g = ctx.createLinearGradient(0, y0 === undefined ? 0 : y0, 0, y1 === undefined ? H : y1);
    for (let i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
    return g;
  }
  function fillScreen(ctx, style) { ctx.fillStyle = style; ctx.fillRect(-160, -160, W + 320, H + 320); }
  function rr(ctx, x, y, w, h, r) { HUD.roundRect(ctx, x, y, w, h, r); }
  function outlined(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw || 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function label(ctx, txt, x, y, size, fill, align, font) {
    const sz = Math.max(36, size || 40);
    ctx.save();
    ctx.font = `${sz}px ${font || HUD.FONT_DISPLAY}`;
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
  function plaque(ctx, x, y, w, h, bg, borderCol, txt, txtCol, size) {
    const sz = Math.max(38, size || 42);
    if (HUD.registerBox && ctx.getTransform) {
      const m = ctx.getTransform();
      if (Math.abs(m.a) > 0.25 && Math.abs(m.d) > 0.25) {
        const sx = m.a * (x - w / 2) + m.e;
        const sy = m.d * (y - h / 2) + m.f;
        const sw = Math.abs(m.a) * w;
        const sh = Math.abs(m.d) * h;
        if (sy < 540) HUD.registerBox('banner', sx, sy, sw, sh, txt);
      }
    }
    ctx.save();
    rr(ctx, x - w / 2, y - h / 2, w, h, 22);
    ctx.fillStyle = bg; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = borderCol || '#FFD400'; ctx.stroke();
    rr(ctx, x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 16, 15);
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.stroke();
    label(ctx, txt, x, y + 3, sz, txtCol || '#FFFFFF');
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
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = strokeCol || INK; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.restore();
  }

  // ------------------------------------------------ Zeca + fone sincronizado
  /** Replica exatamente a matriz de transformacao da cabeca do Beto/Zeca em character.js. */
  function withZecaHead(ctx, st, o, fn) {
    const pose = typeof o.pose === 'string' ? B.POSES[o.pose] : (o.pose || (st && st.pose) || B.POSES.idle);
    const t = o.t || 0, s = o.scale || 1, sq = o.squash || 1;
    const breath = Math.sin(t * Math.PI * 2 / 2.6);
    const tl = B.DIM.torso * (1 + breath * 0.012);
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.rot || 0);
    ctx.scale(s / Math.sqrt(sq), s * sq);
    ctx.translate(0, pose.crouch || 0);
    ctx.rotate((pose.lean || 0) * RAD);
    ctx.translate(0, -tl - B.DIM.neck - B.DIM.headR * 0.82 + (pose.headDY || 0) + breath * 1.5);
    ctx.rotate((pose.head || 0) * RAD);
    fn(ctx);
    ctx.restore();
  }

  /** Nota musical vetorial limpa (zero emoji). */
  function drawMusicNote(ctx, x, y, s, col, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(8, 12); ctx.lineTo(8, -32); ctx.lineTo(36, -42); ctx.lineTo(36, 2); ctx.stroke();
    ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-2, 16, 15, 11, -0.35, 0, Math.PI * 2); outlined(ctx, col, 5);
    ctx.beginPath(); ctx.ellipse(26, 6, 15, 11, -0.35, 0, Math.PI * 2); outlined(ctx, col, 5);
    ctx.restore();
  }

  /** Fone headphone estilizado acompanhando a cabeca do Zeca (coordenadas locais da cabeca). */
  function drawHeadphoneLocal(ctx, hp) {
    const t = hp.t || 0;
    const bass = hp.bass || 0;
    const dirty = hp.dirty || 0;
    const fused = hp.fused || 0;
    const pullL = hp.pullL || 0;
    const pullR = hp.pullR || 0;
    const liftY = hp.liftY || 0;
    const tilt = hp.tilt || 0;
    const deadBat = !!hp.deadBat;
    const neonCol = deadBat
      ? (Math.sin(t * 20) > 0 ? '#FF2E3B' : '#450A0A')
      : (hp.neonCol || '#22D3EE');
    const vib = bass > 0 ? Math.sin(t * 42) * 3.5 * bass : 0;

    ctx.save();
    ctx.translate(0, -liftY);
    ctx.rotate(tilt);

    // Chiclete elastico rosa esticando entre a orelha e o fone (falsa_saida)
    if (pullL > 3 || pullR > 3) {
      for (const side of [-1, 1]) {
        const pull = side < 0 ? pullL : pullR;
        if (pull <= 3) continue;
        const xEar = side * 66;
        const xCup = side * (76 + pull);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(xEar, -14);
        ctx.quadraticCurveTo((xEar + xCup) / 2, -2, xCup, -18);
        ctx.lineTo(xCup, 28);
        ctx.quadraticCurveTo((xEar + xCup) / 2, 12, xEar, 22);
        ctx.closePath();
        outlined(ctx, '#F472B6', 5);
        // brilho no chiclete
        ctx.strokeStyle = '#FBCFE8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(xEar + side * 6, -4); ctx.lineTo(xCup - side * 8, -7); ctx.stroke();
        ctx.restore();
      }
    }

    // Ondas sonoras neon explodindo das conchas
    if (hp.soundWaves && hp.soundWaves > 0.05) {
      const sw = hp.soundWaves;
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const ph = ((t * 2.8 + i * 0.33) % 1);
          const rad = 28 + ph * 86 * sw;
          ctx.save();
          ctx.globalAlpha = (1 - ph) * 0.85 * sw;
          ctx.strokeStyle = i % 2 === 0 ? neonCol : '#FFD400';
          ctx.lineWidth = 7 - ph * 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          const cx = side * (86 + (side < 0 ? pullL : pullR));
          if (side > 0) ctx.arc(cx, 6, rad, -0.78, 0.78);
          else ctx.arc(cx, 6, rad, Math.PI - 0.78, Math.PI + 0.78);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Arco superior do headphone (passa por cima do cabelo espetado)
    const lx = -78 - pullL - vib;
    const rx = 78 + pullR + vib;
    const archTop = -108 - Math.max(pullL, pullR) * 0.14;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx, -8);
    ctx.bezierCurveTo(lx - 10, archTop, rx + 10, archTop, rx, -8);
    ctx.strokeStyle = INK; ctx.lineWidth = 30; ctx.stroke();
    ctx.strokeStyle = '#1E293B'; ctx.lineWidth = 18; ctx.stroke();
    ctx.strokeStyle = neonCol; ctx.lineWidth = 6; ctx.stroke();
    // almofada interna do arco
    ctx.beginPath();
    ctx.moveTo(-42, archTop + 26);
    ctx.quadraticCurveTo(0, archTop + 14, 42, archTop + 26);
    ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.stroke();
    ctx.strokeStyle = '#475569'; ctx.lineWidth = 10; ctx.stroke();
    ctx.restore();

    // Conchas auriculares (esquerda e direita)
    for (const side of [-1, 1]) {
      const cx = side < 0 ? lx : rx;
      const cy = 8;
      ctx.save();
      ctx.translate(cx, cy);
      // almofada interna encostada na orelha
      rr(ctx, side < 0 ? 4 : -18, -32, 14, 64, 7);
      outlined(ctx, dirty > 0.3 ? '#65A30D' : '#334155', 5);
      // corpo principal da concha
      const bx = side < 0 ? -24 : -4;
      rr(ctx, bx, -36, 28, 72, 14);
      outlined(ctx, '#0F172A', 6);
      // anel LED neon pulsante
      const ledX = side < 0 ? -15 : 5;
      rr(ctx, ledX, -23, 10, 46, 5);
      ctx.fillStyle = neonCol; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
      // brilho do LED
      if (!deadBat && bass > 0.1) {
        glow(ctx, ledX + 5, 0, 34, neonCol === '#FF2E3B' ? 'rgba(255,46,59,A)' : 'rgba(34,211,238,A)', 0.42 * bass);
      }
      // sujeira/suor acumulado (degrau_1 em diante)
      if (dirty > 0.2) {
        ctx.fillStyle = '#A3E635'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        const dropY = 34 + ((t * 36 + (side > 0 ? 12 : 0)) % 24);
        ctx.beginPath(); ctx.arc(side * 4, dropY, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // rebites/pressao de solda (Dia 240+)
      if (fused > 0.2) {
        ctx.strokeStyle = '#FF2E3B'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-side * 10, -28); ctx.lineTo(-side * 2, -20);
        ctx.moveTo(-side * 10, 28); ctx.lineTo(-side * 2, 20); ctx.stroke();
      }
      // maos segurando as conchas ao puxar (falsa_saida)
      if ((side < 0 ? pullL : pullR) > 6) {
        ctx.beginPath(); ctx.ellipse(side * 18, 4, 16, 22, 0, 0, Math.PI * 2);
        outlined(ctx, B.PAL.skin, 5);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawZeca(ctx, st, o, hpOpts) {
    const drawOpts = Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, o);
    B.draw(ctx, drawOpts);
    if (!hpOpts || !hpOpts.detached) {
      withZecaHead(ctx, st, drawOpts, c => drawHeadphoneLocal(c, Object.assign({ t: o.t }, hpOpts || {})));
    }
  }

  // Buffer reutilizavel (limpo a cada frame) para esculpir o formato de amendoim na cabeca do Zeca no payoff!
  const dentCv = document.createElement('canvas');
  dentCv.width = 760; dentCv.height = 820;
  const dentCtx = dentCv.getContext('2d');

  /** Desenha o Zeca com o famoso "HEADPHONE DENT" gigante (formato de amendoim na cabeca!). */
  function drawZecaPeanut(ctx, st, o, dentK) {
    const dk = clamp(dentK === undefined ? 1 : dentK, 0, 1);
    const localX = 380, localY = 510;
    const localOpts = Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, o, { x: localX, y: localY });

    dentCtx.save();
    dentCtx.setTransform(1, 0, 0, 1, 0, 0);
    dentCtx.clearRect(0, 0, dentCv.width, dentCv.height);
    B.draw(dentCtx, localOpts);

    if (dk > 0.05) {
      // 1. Esculpe o vale fundo em U no topo do cranio + cintura lateral tipo amendoim
      withZecaHead(dentCtx, st, localOpts, c => {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        // Remove todas as pontas do cabelo espetado para esculpir o formato limpo de amendoim sem fiapos soltos
        c.beginPath();
        c.moveTo(-125, -140);
        c.lineTo(125, -140);
        c.lineTo(125, -18);
        c.lineTo(68, -18);
        c.lineTo(68, -68);
        c.lineTo(36, -68);
        c.bezierCurveTo(32, -46 * dk - 72 * (1 - dk), -32, -46 * dk - 72 * (1 - dk), -36, -68);
        c.lineTo(-68, -68);
        c.lineTo(-68, -18);
        c.lineTo(-125, -18);
        c.closePath();
        c.fill();

        // Amassado lateral (cintura do amendoim nas orelhas/temporas)
        for (const side of [-1, 1]) {
          c.beginPath();
          c.ellipse(side * 80, 10, 22 * dk, 34 * dk, 0, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();

        // 2. Desenha tufos laterais limpos + lobulos de pele + vale fundo em U com contorno firme!
        c.save();
        // Dois tufos arredondados de cabelo espremidos para fora nas laterais da marca do arco
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 30, -68);
          c.bezierCurveTo(side * 44, -98, side * 78, -94, side * 74, -56);
          c.quadraticCurveTo(side * 58, -46, side * 30, -62);
          c.closePath();
          outlined(c, B.PAL.hair, 6.5);
        }

        // Sombra suave + contorno grosso preto do vale profundo em U do headphone dent
        c.beginPath();
        c.moveTo(-34, -74);
        c.bezierCurveTo(-28, -48, 28, -48, 34, -74);
        c.strokeStyle = B.PAL.skinShade; c.lineWidth = 11; c.lineCap = 'round'; c.stroke();
        c.strokeStyle = INK; c.lineWidth = 7.5; c.lineCap = 'round'; c.stroke();

        // Fechamento lateral da cintura de amendoim + orelhinhas amassadas para dentro
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(side * 66, -24);
          c.quadraticCurveTo(side * 54, 10, side * 66, 42);
          c.strokeStyle = INK; c.lineWidth = 7; c.stroke();
          c.beginPath();
          c.ellipse(side * 61, 10, 8, 14, 0, 0, Math.PI * 2);
          outlined(c, B.PAL.skin, 5);
        }
        c.restore();
      });
    }
    dentCtx.restore();

    ctx.drawImage(dentCv, o.x - localX, o.y - localY);
  }

  /** Fone solto girando no ar (usado no payoff quando sai da cabeca!). */
  function drawLooseHeadphone(ctx, x, y, s, rot, t) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    drawHeadphoneLocal(ctx, { t, bass: 0.4, dirty: 0.6, neonCol: '#FF2E3B', soundWaves: 0.5 });
    ctx.restore();
  }

  // ------------------------------------------------ personagens e props de apoio
  /** Titulo gigante TV-legivel ja 100% visivel no frame t = 0.0s (Hook). */
  function drawHookTitle(ctx, cx, cy, t) {
    const pulse = 1 + 0.025 * Math.sin(t * 10);
    const bw = 760, bh = 136;
    if (HUD.registerBox) HUD.registerBox('banner', cx - bw / 2, cy - bh / 2, bw, bh, '1 ANO DE FONE!');
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.018);
    ctx.scale(pulse, pulse);
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 26);
    ctx.fillStyle = 'rgba(11,15,25,0.92)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = '#22D3EE'; ctx.stroke();
    rr(ctx, -bw / 2 + 9, -bh / 2 + 9, bw - 18, bh - 18, 19);
    ctx.lineWidth = 3.5; ctx.strokeStyle = '#FFD400'; ctx.stroke();
    label(ctx, '1 ANO DE FONE!', 0, 5, 78, '#FFD400', 'center', HUD.FONT_DISPLAY);
    ctx.restore();
  }

  /** Chuveiro cromado despejando jatos d'agua animados direto no fone do Zeca (Hook). */
  function drawShower(ctx, x, y, targetX, targetY, t) {
    ctx.save();
    // cano vindo da parede direita
    ctx.strokeStyle = INK; ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 380, y - 55); ctx.lineTo(x + 30, y - 55); ctx.lineTo(x - 10, y - 10); ctx.stroke();
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 14; ctx.stroke();
    // cabecote do chuveiro
    ctx.save(); ctx.translate(x - 16, y); ctx.rotate(0.48);
    ctx.beginPath(); ctx.ellipse(0, 0, 68, 28, 0, 0, Math.PI * 2);
    outlined(ctx, '#E2E8F0', 7);
    ctx.beginPath(); ctx.ellipse(0, 8, 52, 16, 0, 0, Math.PI * 2);
    outlined(ctx, '#64748B', 4);
    ctx.restore();
    // jatos d'agua deterministicos mirando direto no fone do Zeca!
    ctx.strokeStyle = '#7DD3FC'; ctx.lineCap = 'round';
    for (let i = 0; i < 20; i++) {
      const col = (i % 5) - 2;
      const ph = ((t * 3.5 + hash(i * 19)) % 1);
      const x0 = x - 26 + col * 18;
      const y0 = y + 24;
      const dx = (targetX + col * 24) - x0;
      const dy = (targetY + 45) - y0;
      const px = x0 + dx * ph;
      const py = y0 + dy * ph;
      ctx.lineWidth = 6;
      ctx.globalAlpha = 0.90 * (1 - ph * 0.15);
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dx * 0.14, py + dy * 0.14);
      ctx.stroke();
    }
    // respingos cartoon quicando no topo do fone neon!
    ctx.globalAlpha = 0.95;
    for (let i = 0; i < 6; i++) {
      const ph = ((t * 4.2 + i * 0.18) % 1);
      const dir = (i % 2 === 0 ? -1 : 1) * (25 + (i % 3) * 28);
      const sx = targetX + dir * ph;
      const sy = targetY - Math.sin(ph * Math.PI) * 52 + ph * 18;
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath(); ctx.arc(sx, sy, 8 * (1 - ph * 0.4), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  /** Mae do Zeca gritando ao lado dele no quarto (Regra). */
  function drawMom(ctx, x, y, s, t, shoutK) {
    const lean = -0.06 - shoutK * 0.12;
    const shakeY = shoutK > 0.2 ? Math.sin(t * 28) * 5 * shoutK : 0;
    ctx.save(); ctx.translate(x, y + shakeY); ctx.scale(s, s); ctx.rotate(lean);
    // pernas
    rr(ctx, -34, 40, 26, 118, 12); outlined(ctx, '#1E293B', 6);
    rr(ctx, 8, 40, 26, 118, 12); outlined(ctx, '#1E293B', 6);
    // corpo + avental turquesa
    rr(ctx, -56, -86, 112, 140, 28); outlined(ctx, '#9333EA', 7);
    rr(ctx, -36, -54, 72, 102, 14); outlined(ctx, '#F8FAFC', 5);
    // coque de cabelo atras da cabeca
    ctx.beginPath(); ctx.arc(32, -182, 26, 0, Math.PI * 2); outlined(ctx, '#451A03', 6);
    // cabeca
    ctx.beginPath(); ctx.arc(0, -142, 52, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    // cabelo frente
    ctx.beginPath(); ctx.arc(4, -150, 52, Math.PI * 1.05, Math.PI * 2.02); outlined(ctx, '#451A03', 6);
    // olhos bravos olhando pra esquerda (pro Zeca!)
    for (const ex of [-22, 6]) {
      ctx.beginPath(); ctx.arc(ex, -146, 10, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
      ctx.beginPath(); ctx.arc(ex - 3, -146, 4.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -162); ctx.lineTo(-10, -155); ctx.moveTo(18, -164); ctx.lineTo(-4, -155); ctx.stroke();
    // boca aberta gritando!
    const mo = 12 + shoutK * 18 + Math.abs(Math.sin(t * 22)) * 8 * shoutK;
    ctx.beginPath(); ctx.ellipse(-14, -118, 18, mo * 0.65, 0, 0, Math.PI * 2); outlined(ctx, '#7F1D1D', 5);
    // bracos em concha gritando pra esquerda
    ctx.beginPath(); ctx.moveTo(-48, -56); ctx.lineTo(-92, -106);
    ctx.strokeStyle = INK; ctx.lineWidth = 28; ctx.lineCap = 'round'; ctx.stroke();
    ctx.strokeStyle = '#9333EA'; ctx.lineWidth = 16; ctx.stroke();
    ctx.beginPath(); ctx.arc(-96, -110, 14, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 5);
    ctx.restore();
  }

  /** Bacteria cartoon dancando na balada do fone (degrau_1). */
  function drawBacterium(ctx, x, y, s, col, t, phase) {
    const hop = Math.abs(Math.sin(t * 11 + phase)) * 26;
    const sq = 1 + Math.sin(t * 22 + phase) * 0.14;
    ctx.save();
    ctx.translate(x, y - hop);
    ctx.scale(s / Math.sqrt(sq), s * sq);
    // anteninhas/flagelos balancando
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const wag = Math.sin(t * 16 + phase + side) * 10;
      ctx.beginPath(); ctx.moveTo(side * 16, -26); ctx.quadraticCurveTo(side * 34, -52 + wag, side * 42, -38 + wag); ctx.stroke();
      ctx.beginPath(); ctx.arc(side * 42, -38 + wag, 7, 0, Math.PI * 2); outlined(ctx, '#FFD400', 4);
    }
    // corpo gelatinoso ovalado
    ctx.beginPath();
    ctx.ellipse(0, 0, 38, 30, 0, 0, Math.PI * 2);
    outlined(ctx, col, 6);
    // oculos escuros de festa!
    rr(ctx, -30, -14, 26, 17, 5); outlined(ctx, '#0B0F19', 4);
    rr(ctx, 4, -14, 26, 17, 5); outlined(ctx, '#0B0F19', 4);
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-25, -8); ctx.lineTo(-14, -10); ctx.moveTo(9, -8); ctx.lineTo(20, -10); ctx.stroke();
    // sorrisao feliz
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 6, 12, 0.15, Math.PI - 0.15); ctx.stroke();
    ctx.restore();
  }

  /** Zoom microscopico de balada neon dentro do fone (degrau_1). */
  function drawDiscoLoupe(ctx, cx, cy, r, t, k) {
    if (k <= 0.02) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(k, k);

    // cabo da lupa apontando limpo para o canto inferior direito
    ctx.save(); ctx.rotate(-0.72);
    rr(ctx, -18, r - 12, 36, 145, 16); outlined(ctx, '#334155', 7);
    ctx.restore();

    // interior recortado da lupa (clube noturno neon!)
    ctx.save();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = vGrad(ctx, [[0, '#1E1B4B'], [0.6, '#4C1D95'], [1, '#0F172A']], -r, r);
    ctx.fillRect(-r, -r, r * 2, r * 2);

    // feixes de laser girando
    const laserCols = ['#22D3EE', '#F472B6', '#A3E635', '#FFD400'];
    for (let i = 0; i < 4; i++) {
      const ang = Math.sin(t * 3.8 + i * 1.4) * 0.75 + (i - 1.5) * 0.28;
      ctx.save(); ctx.translate(0, -r + 58); ctx.rotate(ang);
      ctx.globalAlpha = 0.28; ctx.fillStyle = laserCols[i];
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-42, r * 2); ctx.lineTo(42, r * 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // globo espelhado girando no topo
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r + 54); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -r + 86, 40, 0, Math.PI * 2); outlined(ctx, '#E2E8F0', 5);
    ctx.strokeStyle = '#64748B'; ctx.lineWidth = 3;
    for (let gx = -24; gx <= 24; gx += 16) {
      ctx.beginPath(); ctx.ellipse(0, -r + 86, Math.abs(gx) + 4, 38, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // pista de subwoofer pulsante no chao da lupa
    const beat = Math.abs(Math.sin(t * 11));
    ctx.fillStyle = '#0F172A'; ctx.fillRect(-r, 118, r * 2, r);
    for (let i = 0; i < 6; i++) {
      const bx = -r + 22 + i * (r * 2 - 44) / 6;
      ctx.fillStyle = laserCols[(i + Math.floor(t * 6)) % 4];
      ctx.fillRect(bx, 122, 68, 22 + beat * 10);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.strokeRect(bx, 122, 68, 22 + beat * 10);
    }

    // 5 bacterias dancando no grave!
    drawBacterium(ctx, -145, 72, 0.92, '#A3E635', t, 0.0);
    drawBacterium(ctx, -58, 92, 1.05, '#F472B6', t, 1.2);
    drawBacterium(ctx, 42, 74, 1.02, '#22D3EE', t, 2.4);
    drawBacterium(ctx, 138, 92, 0.90, '#FACC15', t, 3.6);
    drawBacterium(ctx, -6, 2, 0.78, '#FB923C', t, 4.5);

    // notas musicais dentro da balada
    drawMusicNote(ctx, -165, -45 + Math.sin(t * 8) * 14, 0.78, '#FFD400', -0.2);
    drawMusicNote(ctx, 152, -32 + Math.cos(t * 9) * 14, 0.78, '#22D3EE', 0.22);
    ctx.restore();

    // aro metalico da lupa (borda completa nos 4 lados / 360 graus)
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.lineWidth = 18; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 9; ctx.strokeStyle = '#38BDF8'; ctx.stroke();
    // reflexo de lente
    ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r - 22, -Math.PI * 0.78, -Math.PI * 0.56); ctx.stroke();
    ctx.restore();
  }

  /** Professora na sala de aula (quebra_15s), congela em bloco de gelo quando Zeca berra OI?! */
  function drawTeacher(ctx, x, y, s, t, shockK, frozenK) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const recoil = shockK * -16;
    ctx.translate(recoil, 0);
    // pernas + saia
    rr(ctx, -32, 34, 24, 108, 10); outlined(ctx, '#1E293B', 6);
    rr(ctx, 8, 34, 24, 108, 10); outlined(ctx, '#1E293B', 6);
    // blazer verde-petroleo
    rr(ctx, -50, -82, 100, 128, 24); outlined(ctx, '#0F766E', 7);
    // cabeca + coque
    ctx.beginPath(); ctx.arc(-28, -172, 24, 0, Math.PI * 2); outlined(ctx, '#78350F', 6);
    ctx.beginPath(); ctx.arc(0, -134, 48, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath(); ctx.arc(-4, -142, 48, Math.PI * 0.95, Math.PI * 1.95); outlined(ctx, '#78350F', 6);
    // oculos
    rr(ctx, -26, -150, 26, 22, 6); outlined(ctx, '#FFFFFF', 4);
    rr(ctx, 4, -150, 26, 22, 6); outlined(ctx, '#FFFFFF', 4);
    const pr = shockK > 0.3 ? 3.5 : 5;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-10, -139, pr, 0, Math.PI * 2); ctx.arc(18, -139, pr, 0, Math.PI * 2); ctx.fill();
    // boca (falando vs chocada)
    if (shockK > 0.3) {
      ctx.beginPath(); ctx.ellipse(4, -110, 14, 18, 0, 0, Math.PI * 2); outlined(ctx, '#4A0F12', 4);
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(6, -116, 12, 0.2, Math.PI - 0.2); ctx.stroke();
    }
    // braco com giz apontando pro Zeca
    ctx.strokeStyle = INK; ctx.lineWidth = 26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(42, -52); ctx.lineTo(106, -68 - shockK * 36); ctx.stroke();
    ctx.strokeStyle = '#0F766E'; ctx.lineWidth = 15; ctx.stroke();
    ctx.beginPath(); ctx.arc(110, -70 - shockK * 36, 13, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 5);

    // Bloco de gelo cartoon sobre a professora quando todos congelam!
    if (frozenK > 0.05) {
      ctx.save();
      ctx.globalAlpha = 0.52 * frozenK;
      rr(ctx, -84, -214, 212, 372, 22);
      ctx.fillStyle = '#7DD3FC'; ctx.fill();
      ctx.globalAlpha = 0.92 * frozenK;
      ctx.lineWidth = 7; ctx.strokeStyle = '#E0F2FE'; ctx.stroke();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-58, -180); ctx.lineTo(-10, -120); ctx.moveTo(64, -90); ctx.lineTo(96, -44); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Colega de classe sentado na carteira (quebra_15s). */
  function drawClassmate(ctx, x, y, s, shirtCol, shockK, frozenK) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // tronco
    rr(ctx, -40, -56, 80, 92, 20); outlined(ctx, shirtCol, 6);
    // cabeca
    ctx.beginPath(); ctx.arc(0, -96, 38, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 6);
    ctx.beginPath(); ctx.arc(0, -104, 38, Math.PI, Math.PI * 2); outlined(ctx, '#1E293B', 5);
    // olhos
    for (const ex of [-13, 13]) {
      ctx.beginPath(); ctx.arc(ex, -96, shockK > 0.3 ? 11 : 8, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 3.5);
      ctx.beginPath(); ctx.arc(ex, -96, shockK > 0.3 ? 3 : 4, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    }
    if (shockK > 0.3) {
      ctx.beginPath(); ctx.ellipse(0, -76, 10, 13, 0, 0, Math.PI * 2); outlined(ctx, '#4A0F12', 4);
    }
    // carteira de madeira
    rr(ctx, -64, 16, 128, 28, 8); outlined(ctx, '#B45309', 6);
    rr(ctx, -50, 44, 16, 68, 5); outlined(ctx, '#475569', 5);
    rr(ctx, 34, 44, 16, 68, 5); outlined(ctx, '#475569', 5);
    if (frozenK > 0.05) {
      ctx.save();
      ctx.globalAlpha = 0.48 * frozenK;
      rr(ctx, -74, -148, 148, 266, 18);
      ctx.fillStyle = '#7DD3FC'; ctx.fill();
      ctx.globalAlpha = 0.9 * frozenK;
      ctx.lineWidth = 6; ctx.strokeStyle = '#E0F2FE'; ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Onibus urbano buzinando furioso (montagem Dia 120). */
  function drawCityBus(ctx, x, y, s, t, honkK) {
    const vib = honkK * Math.sin(t * 50) * 6;
    ctx.save(); ctx.translate(x + vib, y); ctx.scale(s, s);
    // corpo amarelo/laranja do busao
    rr(ctx, -230, -190, 460, 310, 34); outlined(ctx, '#FACC15', 8);
    // faixa vermelha
    ctx.fillStyle = '#DC2626'; ctx.fillRect(-226, 22, 452, 42);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(-226, 22, 452, 42);
    // letreiro superior legivel (>= 36px)
    rr(ctx, -145, -172, 290, 52, 12); outlined(ctx, '#0F172A', 5);
    label(ctx, 'BUSÃO 120', 0, -144, 38, '#FFD400');
    // parabrisa gigante com sobrancelha brava!
    rr(ctx, -195, -106, 390, 118, 18); outlined(ctx, '#38BDF8', 6);
    // reflexo no parabrisa
    ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-145, -90); ctx.lineTo(-95, -4); ctx.moveTo(-110, -90); ctx.lineTo(-65, -4); ctx.stroke();
    // farois acesos "furiosos"
    for (const fx of [-155, 155]) {
      glow(ctx, fx, 82, 72, 'rgba(254,240,138,A)', 0.55);
      ctx.beginPath(); ctx.arc(fx, 82, 26, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 5);
    }
    // rodas
    for (const wx of [-155, 155]) {
      rr(ctx, wx - 36, 114, 72, 48, 14); outlined(ctx, '#0F172A', 6);
    }
    // ondas vermelhas da buzina explodindo para a direita
    if (honkK > 0.1) {
      for (let i = 0; i < 3; i++) {
        const r = 68 + i * 54 + ((t * 180) % 54);
        ctx.strokeStyle = i % 2 === 0 ? '#FF2E3B' : '#FFD400';
        ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(235, 30, r, -0.65, 0.65); ctx.stroke();
      }
    }
    ctx.restore();
  }

  /** Icone gigante de bateria morta 0% (montagem Dia 240). */
  function drawDeadBattery(ctx, cx, cy, s, t) {
    const blink = Math.sin(t * 18) > -0.15;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    rr(ctx, -110, -52, 200, 104, 18); outlined(ctx, '#0F172A', 7);
    rr(ctx, 90, -24, 24, 48, 8); outlined(ctx, '#94A3B8', 6);
    if (blink) {
      rr(ctx, -96, -38, 28, 76, 8); outlined(ctx, '#FF2E3B', 4);
    }
    label(ctx, '0%', 12, 3, 56, blink ? '#FF2E3B' : '#FCA5A5');
    ctx.restore();
  }

  /** Medico da clinica de pe segurando pinca cirurgica travada exatamente no arco do fone (silencio_twist). */
  function drawDoctor(ctx, x, y, s, t, gripX, gripY) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // pernas e sapatos apoiados no chao da clinica
    rr(ctx, -34, 72, 28, 128, 12); outlined(ctx, '#1E293B', 6);
    rr(ctx, 8, 72, 28, 128, 12); outlined(ctx, '#1E293B', 6);
    ctx.beginPath(); ctx.ellipse(-18, 202, 26, 13, 0, 0, Math.PI * 2); outlined(ctx, '#0F172A', 5);
    ctx.beginPath(); ctx.ellipse(24, 202, 26, 13, 0, 0, Math.PI * 2); outlined(ctx, '#0F172A', 5);

    // jaleco branco
    rr(ctx, -56, -86, 112, 172, 26); outlined(ctx, '#F8FAFC', 7);
    // gravata azul
    ctx.beginPath(); ctx.moveTo(-12, -84); ctx.lineTo(12, -84); ctx.lineTo(16, -24); ctx.lineTo(0, -4); ctx.lineTo(-16, -24); ctx.closePath();
    outlined(ctx, '#0284C7', 5);
    // cabeca
    ctx.beginPath(); ctx.arc(0, -140, 50, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath(); ctx.arc(-4, -148, 50, Math.PI, Math.PI * 2); outlined(ctx, '#94A3B8', 6);
    // espelho frontal medico classico!
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-48, -162); ctx.lineTo(48, -162); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, -162, 22, 0, Math.PI * 2); outlined(ctx, '#E2E8F0', 5);
    ctx.beginPath(); ctx.arc(14, -162, 7, 0, Math.PI * 2); outlined(ctx, '#38BDF8', 3);
    // olhos super concentrados
    for (const ex of [-10, 22]) {
      ctx.beginPath(); ctx.arc(ex, -134, 9, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
      ctx.beginPath(); ctx.arc(ex + 3, -134, 4.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    }
    // mascara cirurgica azul
    rr(ctx, -28, -120, 68, 30, 8); outlined(ctx, '#38BDF8', 5);

    // Converte o alvo mundial (topo do arco do fone do Zeca) para coordenadas locais do medico!
    const lx = (gripX - x) / s;
    const ly = (gripY - y) / s;
    const shX = 46, shY = -58;
    // Mao fica a ~45% do caminho entre ombro e arco do fone; a pinca cobre o resto com precisao exata!
    const handX = lerp(shX, lx, 0.44);
    const handY = lerp(shY, ly, 0.44) - 22;

    // braco direito estendido segurando a PINCA gigante ate o topo do fone!
    ctx.strokeStyle = INK; ctx.lineWidth = 28; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(shX, shY); ctx.lineTo(handX, handY); ctx.stroke();
    ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = 16; ctx.stroke();
    // luva azul
    ctx.beginPath(); ctx.arc(handX, handY, 17, 0, Math.PI * 2); outlined(ctx, '#38BDF8', 5);

    // PINCA cirurgica metalica agarrando EXATAMENTE (lx, ly) no topo do arco do fone!
    const dx = lx - handX, dy = ly - handY;
    const len = Math.max(40, Math.hypot(dx, dy));
    const ang = Math.atan2(dy, dx);
    ctx.save();
    ctx.translate(handX, handY);
    ctx.rotate(ang);
    ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.55, -20, len, -8);
    ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.55, 16, len, 8);
    ctx.stroke();
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 7.5; ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /** Card comparativo vetorial de AMENDOIM na zona segura (payoff). */
  function drawPeanutCard(ctx, cx, cy, k, t) {
    if (k <= 0.02) return;
    const wob = Math.sin(t * 10) * 0.05;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(wob); ctx.scale(k, k);
    rr(ctx, -128, -120, 256, 240, 24);
    ctx.fillStyle = 'rgba(11,15,25,0.92)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#FFD400'; ctx.stroke();
    // amendoim vetorial desenhado em silhueta de oito
    ctx.save(); ctx.translate(0, -24); ctx.rotate(-0.22);
    ctx.beginPath();
    ctx.moveTo(0, -56);
    ctx.bezierCurveTo(38, -56, 40, -14, 22, 0);
    ctx.bezierCurveTo(44, 16, 42, 58, 0, 58);
    ctx.bezierCurveTo(-42, 58, -44, 16, -22, 0);
    ctx.bezierCurveTo(-40, -14, -38, -56, 0, -56);
    ctx.closePath();
    outlined(ctx, '#D97706', 6);
    ctx.strokeStyle = '#92400E'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-14, -34); ctx.lineTo(14, -22); ctx.moveTo(-16, 18); ctx.lineTo(16, 30); ctx.stroke();
    ctx.restore();
    label(ctx, 'AMENDOIM!', 0, 82, 38, '#FFD400');
    ctx.restore();
  }

  /** Icone vetorial de aviao de papel / compartilhar (fecho_loop, zero emoji). */
  function drawSharePlane(ctx, cx, cy, s, t) {
    const bob = Math.sin(t * 12) * 5;
    ctx.save(); ctx.translate(cx, cy + bob); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-44, 6);
    ctx.lineTo(48, -32);
    ctx.lineTo(16, 42);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    outlined(ctx, '#22D3EE', 6);
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(48, -32); ctx.lineTo(-4, 14); ctx.stroke();
    ctx.restore();
  }

  // ===================================================================== CENAS
  const SC = {};

  // ------------------------------------------------------------- 1. HOOK (0.0s NO CAOS: CHUVEIRO + FONE + TITULO!)
  SC.hook = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.02, pose: 'flex', expr: 'amazed', dur: 0.001, ease: 'inout' },
        { t: S.c('hook', 'fone'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'jurou'), pose: 'point_hook', expr: 'determined', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'tirar'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('hook'),
        S.c('hook', 'chuveiro'),
        S.c('hook', 'fone'),
        S.c('hook', 'jurou'),
        S.c('hook', 'tirar')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DIA 1', badgeT: S.start('hook'),
          label: 'AUDIÇÃO', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tChu = S.c('hook', 'chuveiro'), tFon = S.c('hook', 'fone'), tTir = S.c('hook', 'tirar');

      // Fundo banheiro azulejado ciano eletrico + vapor
      fillScreen(ctx, vGrad(ctx, [[0, '#0C4A6E'], [0.5, '#0369A1'], [1, '#0F172A']]));
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 4;
      for (let gx = 0; gx <= W; gx += 108) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy <= H; gy += 108) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      ctx.restore();

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.03], [tFon, 1.09, eBack], [s1, 1.05]]),
        shake: hits(t, [{ t: s0, a: 18, d: 0.30 }, { t: tFon, a: 16, d: 0.25 }, { t: tTir, a: 20, d: 0.30 }])
      }, [
        { t: tFon, dur: 0.24, x: 465, y: 840, z: 1.24, shake: 12 },
        { t: tTir, dur: 0.26, x: 485, y: 820, z: 1.28, shake: 14 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 470, 920, 28, 190, 1080, '#22D3EE', 0.26, t * 1.4);

      // Nuvens de vapor quente no fundo
      for (let i = 0; i < 6; i++) {
        const sx = 120 + i * 175;
        const sy = 1240 - ((t * 95 + i * 140) % 460);
        ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#E0F2FE';
        ctx.beginPath(); ctx.arc(sx, sy, 62 + (i % 2) * 24, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Piso do box do chuveiro
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1255, W + 320, 760);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Zeca curtindo o som debaixo do chuveiro com fone neon estourando ja em t = 0.0s!
      const zx = 465, scZ = 1.12;
      const bounce = Math.abs(Math.sin(t * 9.5)) * 18;
      const sq = B.squashPop(t, tFon, 0.28, 0.22) * B.squashPop(t, tTir, 0.28, 0.20);
      const zy = pelvisFromFeet(1252 - bounce, scZ);
      const hpTopY = zy - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82 + 95) * scZ;
      contactShadow(ctx, zx, 1258, 148, 0.36);

      // Chuveiro despejando agua DIRETAMENTE no fone neon do Zeca ja em t = 0.0s!
      drawShower(ctx, 735, 545, zx + 8, hpTopY, t);

      drawZeca(ctx, st, {
        x: zx, y: zy, scale: scZ, squash: sq, t,
        rim: { color: '#22D3EE', dir: [0.8, -0.6] }
      }, { bass: 1.0, soundWaves: 1.0, neonCol: '#22D3EE' });

      // Notas musicais eletricas voando em t = 0.0s
      drawMusicNote(ctx, 195, 735 + Math.sin(t * 7) * 24, 1.15, '#FFD400', -0.2);
      drawMusicNote(ctx, 755, 845 + Math.cos(t * 8) * 24, 1.05, '#F472B6', 0.24);
      ctx.restore();

      // TITULO GIGANTE TV-LEGIVEL JA 100% VISIVEL NO FRAME 0.0s (abaixo da zona segura HUD.SAFE_TV.belowTopBarY = 332)
      drawHookTitle(ctx, 490, 416, t);
    }
  };

  // ------------------------------------------------------------- 2. REGRA (DIA 1: SOM NO TALO, IGNORANDO A MAE!)
  SC.regra = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('regra', '100'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'mãe'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'inout' },
        { t: S.c('regra', 'chamando'), pose: 'jump_up', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('regra'),
        S.c('regra', 'música'),
        S.c('regra', '100'),
        S.c('regra', 'ignorando'),
        S.c('regra', 'mãe'),
        S.c('regra', 'chamando')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DIA 1', badgeT: S.start('regra'),
          label: 'AUDIÇÃO', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const tMus = S.c('regra', 'música'), t100 = S.c('regra', '100'), tMae = S.c('regra', 'mãe');
      const shoutK = clamp((t - (tMae - 0.12)) / 0.25, 0, 1);

      // Quarto do Zeca em tons quentes vibrantes
      fillScreen(ctx, vGrad(ctx, [[0, '#312E81'], [0.55, '#4338CA'], [1, '#1E1B4B']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 950,
        z: kf(t, [[s0, 1.0], [t100, 1.06, eBack], [tMae, 1.02], [s1, 1.06]]),
        shake: hits(t, [{ t: t100, a: 12, d: 0.22 }, { t: tMae, a: 16, d: 0.28 }])
      }, [
        { t: tMae, dur: 0.26, x: 640, y: 900, z: 1.22, shake: 12 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      // Janela + poster de musica no fundo
      rr(ctx, 86, 465, 210, 260, 18); outlined(ctx, '#0EA5E9', 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(191, 465); ctx.lineTo(191, 725); ctx.moveTo(86, 595); ctx.lineTo(296, 595); ctx.stroke();

      // Chao do quarto
      ctx.fillStyle = '#78350F'; ctx.fillRect(-160, 1255, W + 320, 760);
      ctx.strokeStyle = INK; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Escudo sonoro neon ao redor da cabeca do Zeca bloqueando os gritos da mae!
      const zx = 355, scZ = 1.02;
      const bounce = Math.abs(Math.sin(t * 10.5)) * 16;
      const sq = B.squashPop(t, t100, 0.26, 0.20);
      const zy = pelvisFromFeet(1252 - bounce, scZ);
      contactShadow(ctx, zx, 1258, 130, 0.34);

      if (shoutK > 0.1) {
        ctx.save();
        ctx.globalAlpha = 0.26 + 0.12 * Math.sin(t * 18);
        ctx.fillStyle = '#22D3EE';
        ctx.beginPath(); ctx.arc(zx, zy - 172, 164, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.lineWidth = 7; ctx.strokeStyle = '#22D3EE'; ctx.setLineDash([22, 14]); ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
      }

      drawZeca(ctx, st, {
        x: zx, y: zy, scale: scZ, squash: sq, t,
        rim: { color: '#22D3EE', dir: [-0.8, -0.6] }
      }, { bass: 1.0, soundWaves: 1.0, neonCol: '#22D3EE' });

      // Mae gritando na direita!
      drawMom(ctx, 790, 1085, 1.06, t, shoutK);

      // Balao de grito da mae batendo no escudo sonoro do Zeca!
      if (shoutK > 0.05) {
        const bk = eBack(shoutK);
        ctx.save(); ctx.translate(650, 695); ctx.scale(bk, bk);
        drawStarburst(ctx, 0, 0, 12, 152, 104, '#FFD400', INK, Math.sin(t * 14) * 0.08);
        label(ctx, 'ZECA!!', 0, 4, 58, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }

      // Notas musicais flutuando
      drawMusicNote(ctx, 180, 825 + Math.sin(t * 8) * 18, 0.96, '#FFD400', -0.18);
      drawMusicNote(ctx, 480, 650 + Math.cos(t * 9) * 18, 0.92, '#F472B6', 0.2);

      ctx.restore();

      // Placa complementar em espaco de tela abaixo do HUD superior (nunca sobe com zoom da camera!)
      const volK = eBack(clamp((t - tMus) / 0.22, 0, 1));
      if (volK > 0.05) {
        ctx.save(); ctx.translate(480, 392); ctx.scale(volK, volK);
        plaque(ctx, 0, 0, 460, 86, 'rgba(11,15,25,0.92)', '#2ED573', 'MÚSICA NO TALO!', '#2ED573', 44);
        ctx.restore();
      }
    }
  };

  // ------------------------------------------------------------- 3. DEGRAU_1 (SEMANA 1: ESPUMA GRUDA + BALADA DE BACTERIAS!)
  SC.degrau_1 = {
    transition: 'zoom_through',
    keys(S) {
      return [
        { t: S.start('degrau_1'), pose: 'idle', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('degrau_1', 'gruda'), pose: 'look_down', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('degrau_1', 'bactérias'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('degrau_1', 'festa'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('degrau_1'),
        S.c('degrau_1', 'espuma'),
        S.c('degrau_1', 'gruda'),
        S.c('degrau_1', 'bactérias'),
        S.c('degrau_1', 'festa'),
        S.c('degrau_1', 'fone')
      ];
    },
    hud(S, t) {
      const s0 = S.start('degrau_1'), tFes = S.c('degrau_1', 'festa');
      const aud = Math.round(HUD.roll(t, s0, tFes, 100, 85, 'lin'));
      return {
        barTV: {
          badge: 'DIA 7', badgeT: s0,
          label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('degrau_1'), s1 = S.end('degrau_1');
      const tGru = S.c('degrau_1', 'gruda'), tBac = S.c('degrau_1', 'bactérias'), tFes = S.c('degrau_1', 'festa');

      // Fundo verde-petroleo umido -> roxo disco quando abre o microscopio!
      const discoK = clamp((t - tBac) / 0.25, 0, 1);
      fillScreen(ctx, vGrad(ctx, [
        [0, discoK > 0.4 ? '#2E1065' : '#064E3B'],
        [0.55, discoK > 0.4 ? '#581C87' : '#065F46'],
        [1, '#0F172A']
      ]));

      ctx.save();
      root.FX.punchIn(ctx, t, tBac, 0.26, 480, 810, 1.32);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tGru, 1.07, eBack], [tBac, 1.02], [s1, 1.06]]),
        shake: hits(t, [{ t: tGru, a: 14, d: 0.25 }, { t: tBac, a: 18, d: 0.28 }, { t: tFes, a: 16, d: 0.26 }])
      }, t);

      // Zeca no plano principal (vai para o canto esquerdo-baixo quando a lupa microscopica domina)
      const zx = lerp(500, 260, eOut(discoK));
      const scZ = lerp(1.12, 0.94, eOut(discoK));
      const sq = B.squashPop(t, tGru, 0.28, -0.22);
      contactShadow(ctx, zx, 1272, 130, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1268, scZ), scale: scZ, squash: sq, t,
        rim: { color: '#A3E635', dir: [0.6, -0.8] }
      }, { bass: 0.7, dirty: 0.9, soundWaves: 0.6, neonCol: '#A3E635' });

      // Vapor esverdeado saindo do fone suado
      for (let i = 0; i < 6; i++) {
        const ph = ((t * 1.4 + i * 0.17) % 1);
        const sx = zx + (i % 2 === 0 ? -90 : 90) + Math.sin(t * 5 + i) * 18;
        const sy = 960 - ph * 220;
        ctx.save(); ctx.globalAlpha = 0.48 * (1 - ph);
        ctx.fillStyle = '#A3E635';
        ctx.beginPath(); ctx.arc(sx, sy, 22 + ph * 26, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }

      // Lupa microscopica ancorada por feixe de zoom diretamente a concha do fone do Zeca!
      const loupeK = eBack(clamp((t - (tBac - 0.04)) / 0.28, 0, 1));
      if (loupeK > 0.02) {
        const earX = zx + 74 * scZ, earY = 1005;
        ctx.save();
        ctx.globalAlpha = 0.32 * clamp(loupeK, 0, 1);
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(earX, earY);
        ctx.lineTo(575 - 120 * loupeK, 845 - 230 * loupeK);
        ctx.lineTo(575 - 180 * loupeK, 845 + 205 * loupeK);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 0.85 * clamp(loupeK, 0, 1);
        ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 5; ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.moveTo(earX, earY); ctx.lineTo(575 - 120 * loupeK, 845 - 230 * loupeK);
        ctx.moveTo(earX, earY); ctx.lineTo(575 - 180 * loupeK, 845 + 205 * loupeK);
        ctx.stroke(); ctx.setLineDash([]);
        ctx.restore();
        drawDiscoLoupe(ctx, 575, 845, 278, t, loupeK);
      }

      // Placa segura no topo abaixo do HUD (x=54..900, y>=332)
      if (t >= tBac - 0.04) {
        plaque(ctx, 480, 406, 580, 86, 'rgba(11,15,25,0.92)', '#A3E635', 'BALADA DE BACTÉRIAS!', '#A3E635', 46);
      } else {
        plaque(ctx, 480, 406, 540, 86, 'rgba(11,15,25,0.92)', '#FACC15', 'ESPUMA GRUDANDO!', '#FACC15', 46);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 4. QUEBRA_15S (SEGUNDO GANCHO: SALA DE AULA -> "OI?!" -> CONGELA!)
  SC.quebra_15s = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('quebra_15s'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'inout' },
        { t: S.c('quebra_15s', 'chama'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('quebra_15s', 'OI'), pose: 'shock_closeup', expr: 'scream', dur: 0.10, ease: 'back' },
        { t: S.c('quebra_15s', 'sussurrou'), pose: 'shrug_question', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('quebra_15s', 'congelam'), pose: 'shrug_question', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('quebra_15s'),
        S.c('quebra_15s', 'silêncio'),
        S.c('quebra_15s', 'professora'),
        S.c('quebra_15s', 'chama'),
        S.c('quebra_15s', 'OI'),
        S.c('quebra_15s', 'sussurrou'),
        S.c('quebra_15s', 'congelam')
      ];
    },
    hud(S, t) {
      const s0 = S.start('quebra_15s'), tOi = S.c('quebra_15s', 'OI');
      const aud = Math.round(HUD.roll(t, s0, tOi, 85, 68, 'lin'));
      return {
        barTV: {
          badge: 'DIA 15', badgeT: s0,
          label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: t >= tOi
        },
        alert: t >= tOi ? { t0: tOi, text: 'BERROU NO SILÊNCIO!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('quebra_15s'), s1 = S.end('quebra_15s');
      const tOi = S.c('quebra_15s', 'OI'), tSus = S.c('quebra_15s', 'sussurrou'), tCon = S.c('quebra_15s', 'congelam');
      const oiWord = S.w('quebra_15s', 'OI');
      const shoutK = clamp((t - tOi) / 0.14, 0, 1);
      const frozenK = clamp((t - (tCon - 0.08)) / 0.22, 0, 1);
      const tClass = root.FX.freezeFrame(t, tCon, Math.max(0.2, s1 - tCon));

      // Parede de sala de aula (esfria pro azul gelado quando todos congelam!)
      fillScreen(ctx, vGrad(ctx, [
        [0, frozenK > 0.3 ? '#0C4A6E' : '#FEF3C7'],
        [0.65, frozenK > 0.3 ? '#0369A1' : '#FDE68A'],
        [1, '#78350F']
      ]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tOi, 1.02], [tCon, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tOi, a: 28, d: 0.42 }, { t: tCon, a: 16, d: 0.28 }])
      }, [
        { t: tOi, dur: 0.34, x: 580, y: 910, z: 1.20, shake: 20 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      // Quadro-negro verde da sala (limpo abaixo do alerta y=420 -> y=444..670)
      rr(ctx, 84, 444, 800, 224, 18); outlined(ctx, '#14532D', 10);
      rr(ctx, 98, 458, 772, 196, 10);
      ctx.strokeStyle = '#92400E'; ctx.lineWidth = 8; ctx.stroke();
      label(ctx, frozenK > 0.3 ? 'SILÊNCIO TOTAL...' : 'PROVA SURPRESA: 2 + 2 = ?', 484, 556, 48, '#F8FAFC');

      // Piso da sala (elevado para deixar pes/carteiras 100% livres acima das legendas y=1440!)
      ctx.fillStyle = '#92400E'; ctx.fillRect(-160, 1220, W + 320, 760);

      // Professora na esquerda (reage e congela no bloco de gelo!)
      drawTeacher(ctx, 200, 1075, 0.94, tClass, shoutK, frozenK);

      // Dois colegas sentados que congelam chocados!
      drawClassmate(ctx, 410, 1110, 0.88, '#2563EB', shoutK, frozenK);
      drawClassmate(ctx, 855, 1110, 0.88, '#EC4899', shoutK, frozenK);

      // Ondas de choque do berro "OI?!" explodindo do Zeca!
      if (t >= tOi && t < tCon + 0.2) {
        const waveK = clamp((t - tOi) / 0.55, 0, 1);
        for (let i = 0; i < 3; i++) {
          const r = 90 + (waveK * 500) + i * 105;
          ctx.save();
          ctx.globalAlpha = Math.max(0, 0.85 - waveK * 0.7 - i * 0.15);
          ctx.strokeStyle = i % 2 === 0 ? '#FFD400' : '#FF2E3B';
          ctx.lineWidth = 14;
          ctx.beginPath(); ctx.arc(630, 860, r, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      // Zeca na carteira com lipSync: true quando berra OI?!
      const zx = 630, scZ = 0.96;
      const sq = B.squashPop(t, tOi, 0.30, 0.26);
      const isYelling = t >= tOi - 0.04 && t <= oiWord.t1 + 0.16;
      contactShadow(ctx, zx, 1222, 118, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1216, scZ), scale: scZ, squash: sq, t,
        lipSync: isYelling ? { seg: 'quebra_15s' } : false,
        rim: { color: shoutK > 0.3 ? '#FFD400' : '#FFFFFF', dir: [-0.8, -0.6] }
      }, { bass: 0.9, dirty: 0.6, soundWaves: isYelling ? 1.2 : 0.8, neonCol: '#22D3EE' });

      // Carteira de madeira completa com pernas apoiadas no piso na frente do Zeca!
      rr(ctx, 545, 1126, 170, 28, 8); outlined(ctx, '#B45309', 6);
      rr(ctx, 560, 1154, 16, 68, 5); outlined(ctx, '#475569', 5);
      rr(ctx, 684, 1154, 16, 68, 5); outlined(ctx, '#475569', 5);

      // Balao gigante explodindo "OI?!" na zona segura, 100% abaixo do alerta vermelho (y=420)!
      if (t >= tOi - 0.02 && t < tCon + 0.15) {
        const ok = eBack(clamp((t - (tOi - 0.02)) / 0.16, 0, 1));
        ctx.save(); ctx.translate(505, 650); ctx.scale(ok, ok);
        drawStarburst(ctx, 0, 0, 14, 174, 118, '#FFD400', INK, Math.sin(t * 22) * 0.06);
        label(ctx, 'OI?!', 0, 8, 104, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      } else if (t < tOi - 0.02) {
        plaque(ctx, 484, 392, 460, 82, 'rgba(11,15,25,0.88)', '#38BDF8', 'SHHH... SILÊNCIO', '#E0F2FE', 42);
      } else if (t >= tSus) {
        plaque(ctx, 484, 750, 540, 84, 'rgba(12,74,110,0.94)', '#7DD3FC', 'TODO MUNDO CONGELOU!', '#E0F2FE', 42);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. MONTAGEM (3 MICRO-CORTES: DIA 30 -> DIA 120 -> DIA 240!)
  SC.montagem = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('montagem'), pose: 'shock_closeup', expr: 'dizzy', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', '120'), pose: 'flex', expr: 'smug', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', 'dança'), pose: 'jump_up', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', '240'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', '25'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('montagem'),
        S.c('montagem', '30'),
        S.c('montagem', 'zumbido'),
        S.c('montagem', '120'),
        S.c('montagem', 'ônibus'),
        S.c('montagem', 'buzina'),
        S.c('montagem', 'dança'),
        S.c('montagem', '240'),
        S.c('montagem', 'bateria'),
        S.c('montagem', '25')
      ];
    },
    hud(S, t) {
      const s0 = S.start('montagem'), t120 = S.c('montagem', '120'), t240 = S.c('montagem', '240');
      const t25 = S.c('montagem', '25');
      if (t < t120) {
        const aud = Math.round(HUD.roll(t, s0, t120, 68, 52, 'lin'));
        return {
          barTV: { badge: 'DIA 30', badgeT: s0, label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: false }
        };
      }
      if (t < t240) {
        const aud = Math.round(HUD.roll(t, t120, t240, 52, 38, 'lin'));
        return {
          barTV: { badge: 'DIA 120', badgeT: t120, label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: true },
          alert: { t0: t120, text: 'NÃO ESCUTA A BUZINA!', y: 332 }
        };
      }
      const aud = Math.round(HUD.roll(t, t240, t25 + 0.2, 38, 25, 'lin'));
      return {
        barTV: { badge: 'DIA 240', badgeT: t240, label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: true },
        alert: { t0: t240, text: 'FONE FUNDIU NO CRÂNIO!', y: 332 }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('montagem'), s1 = S.end('montagem');
      const t120 = S.c('montagem', '120'), tOni = S.c('montagem', 'ônibus'), tDan = S.c('montagem', 'dança');
      const t240 = S.c('montagem', '240'), t25 = S.c('montagem', '25');

      // MICRO-CORTE A: DIA 30 - ZUMBIDO AGUDO ETERNO!
      if (t < t120) {
        fillScreen(ctx, vGrad(ctx, [[0, '#450A0A'], [0.5, '#991B1B'], [1, '#18181B']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.04], [t120, 1.15, eIn]]),
          shake: 11 + hits(t, [{ t: s0, a: 16, d: 0.25 }])
        }, t);

        // Aneis concentricos de zumbido tinindo na cabeca!
        for (let i = 0; i < 6; i++) {
          const r = 110 + ((t * 320 + i * 115) % 680);
          ctx.save();
          ctx.globalAlpha = clamp(1 - r / 790, 0.1, 0.72);
          ctx.strokeStyle = i % 2 === 0 ? '#FFD400' : '#FCA5A5';
          ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(495, 860, r, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
        // Onda senoidal aguda rasgando a tela
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 9;
        ctx.beginPath();
        for (let x = 40; x <= 940; x += 18) {
          const yy = 560 + Math.sin(x * 0.08 + t * 38) * 32;
          if (x === 40) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();

        plaque(ctx, 480, 412, 540, 88, 'rgba(11,15,25,0.92)', '#FFD400', 'PIIIIIIIII... ZUMBIDO!', '#FFD400', 48);

        const zx = 495, scZ = 1.16;
        drawZeca(ctx, st, {
          x: zx, y: pelvisFromFeet(1290, scZ), scale: scZ, t,
          rim: { color: '#FFD400', dir: [0, -1] }
        }, { bass: 0.9, dirty: 0.7, soundWaves: 0.9, neonCol: '#FF2E3B' });
        ctx.restore();
        return;
      }

      // MICRO-CORTE B: DIA 120 - ONIBUS BUZINANDO E ZECA DANCANDO COM FX.smearTrail!
      if (t < t240) {
        fillScreen(ctx, vGrad(ctx, [[0, '#EA580C'], [0.48, '#F59E0B'], [1, '#1E293B']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 950,
          z: kf(t, [[t120, 1.0], [tOni, 1.07, eBack], [t240, 1.04]]),
          shake: hits(t, [{ t: t120, a: 18, d: 0.25 }, { t: tOni, a: 22, d: 0.35 }]) + 5
        }, t);

        // Silhueta de predios no por do sol
        ctx.fillStyle = '#431407';
        const bld = [[0, 620, 170, 560], [160, 530, 190, 650], [340, 660, 180, 520], [510, 560, 220, 620], [720, 610, 360, 570]];
        for (let i = 0; i < bld.length; i++) ctx.fillRect(bld[i][0], bld[i][1], bld[i][2], bld[i][3]);

        // Asfalto + faixa de pedestres
        ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1140, W + 320, 860);
        ctx.fillStyle = '#F8FAFC';
        for (let fx = 80; fx <= 960; fx += 140) ctx.fillRect(fx, 1190, 84, 52);

        // Onibus urbano freado na esquerda buzinando furioso!
        const busK = eOut(clamp((t - t120) / 0.35, 0, 1));
        const busX = lerp(-120, 240, busK);
        const honkK = clamp((t - (tOni - 0.1)) / 0.2, 0, 1);
        drawCityBus(ctx, busX, 1020, 0.92, t, honkK);

        if (honkK > 0.1) {
          ctx.save(); ctx.translate(515, 625);
          drawStarburst(ctx, 0, 0, 12, 148, 100, '#FF2E3B', INK, Math.sin(t * 24) * 0.08);
          label(ctx, 'FOMMM!!', 0, 5, 52, '#FFD400', 'center', HUD.FONT_CAPTION);
          ctx.restore();
        }

        // Zeca deslizando/dancando no meio da rua com FX.smearTrail!
        const walkK = clamp((t - t120) / Math.max(0.4, t240 - t120), 0, 1);
        const zx = lerp(575, 785, eIO(walkK));
        const hop = Math.abs(Math.sin(t * 12)) * 28;
        const scZ = 0.98;
        const sq = B.squashPop(t, tDan, 0.28, 0.22);
        contactShadow(ctx, zx, 1255, 122, 0.36);

        root.FX.smearTrail(ctx, (c, k) => {
          drawZeca(c, st, {
            x: zx, y: pelvisFromFeet(1250 - hop, scZ), scale: scZ, squash: k === 0 ? sq : 1,
            rot: Math.sin(t * 10) * 0.08, t,
            rim: { color: '#FFD400', dir: [-1, -0.4] }
          }, { bass: 1.0, dirty: 0.85, soundWaves: k === 0 ? 1.0 : 0, neonCol: '#22D3EE' });
        }, 3, 62, 0, 0.38);

        ctx.restore();
        return;
      }

      // MICRO-CORTE C: DIA 240 - BATERIA MORTA + FONE FUNDIDO + AUDICAO 25%!
      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.5, '#4C0519'], [1, '#09090B']]));
      ctx.save();
      root.FX.punchIn(ctx, t, t25, 0.26, 495, 860, 1.38);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[t240, 1.04], [t25, 1.12, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: t240, a: 20, d: 0.28 }, { t: t25, a: 24, d: 0.30 }])
      }, t);

      speedLines(ctx, 495, 880, 26, 180, 1100, '#FF2E3B', 0.25, -t * 1.6);

      // Zeca em panico com o fone morto e fundido na cabeca!
      const zx = 495, scZ = 1.14;
      const sq = B.squashPop(t, t25, 0.26, -0.22);

      // Feixe de diagnostico ancorando a bateria 0% diretamente a concha do fone!
      const ledX = zx + 88 * scZ, ledY = 852;
      ctx.save();
      ctx.strokeStyle = '#FF2E3B'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
      ctx.beginPath(); ctx.moveTo(ledX, ledY); ctx.lineTo(540, 610); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#FF2E3B';
      ctx.beginPath(); ctx.arc(ledX, ledY, 10, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      // Bateria 0% conectada ao LED do fone (abaixo do alerta y=420 -> y=545)
      drawDeadBattery(ctx, 495, 545, 0.98, t);

      contactShadow(ctx, zx, 1286, 134, 0.4);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1282, scZ), scale: scZ, squash: sq, t,
        rim: { color: '#FF2E3B', dir: [0, -1] }
      }, { bass: 0, dirty: 1.0, fused: 1.0, deadBat: true, soundWaves: 0 });

      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. FALSA_SAIDA (PUXA COM FORCA -> SOLDOU FEITO CHICLETE -> VOLTA ESTALANDO!)
  SC.falsa_saida = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('falsa_saida'), pose: 'shock_closeup', expr: 'focus', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'força'), pose: 'shock_closeup', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'chiclete'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'volta'), pose: 'land', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('falsa_saida', 'cabeça'), pose: 'land', expr: 'dizzy', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('falsa_saida'),
        S.c('falsa_saida', 'puxa'),
        S.c('falsa_saida', 'força'),
        S.c('falsa_saida', 'soldou'),
        S.c('falsa_saida', 'chiclete'),
        S.c('falsa_saida', 'volta'),
        S.c('falsa_saida', 'cabeça')
      ];
    },
    hud(S, t) {
      const s0 = S.start('falsa_saida'), tSol = S.c('falsa_saida', 'soldou');
      const aud = Math.round(HUD.roll(t, s0, tSol, 25, 18, 'lin'));
      return {
        barTV: {
          badge: 'DIA 300', badgeT: s0,
          label: 'AUDIÇÃO', value: aud + '%', progress: aud / 100, alert: true
        },
        alert: t >= tSol ? { t0: tSol, text: 'FONE SOLDADO!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('falsa_saida'), s1 = S.end('falsa_saida');
      const tPux = S.c('falsa_saida', 'puxa'), tFor = S.c('falsa_saida', 'força');
      const tSol = S.c('falsa_saida', 'soldou'), tVol = S.c('falsa_saida', 'volta'), tCab = S.c('falsa_saida', 'cabeça');

      const snapped = t >= tVol;
      // Quanto Zeca estica as conchas pra fora antes de estalar de volta!
      let pull = 0;
      if (t < tVol) {
        const strain = clamp((t - tPux) / Math.max(0.25, tVol - tPux), 0, 1);
        pull = 56 * eOut(strain) + Math.sin(t * 44) * 4 * strain;
      } else {
        // Estalo elastico rapido voltando na cabeca!
        const rk = clamp((t - tVol) / 0.14, 0, 1);
        pull = 56 * (1 - eIn(rk));
      }

      fillScreen(ctx, vGrad(ctx, [
        [0, snapped ? '#7F1D1D' : '#312E81'],
        [0.52, snapped ? '#DC2626' : '#C2410C'],
        [1, '#0F172A']
      ]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tFor, 1.12, eIn], [tVol, 1.08], [s1, 1.04]]),
        shake: (t >= tPux && !snapped ? 7 : 0) + hits(t, [{ t: tVol, a: 34, d: 0.35 }, { t: tCab, a: 22, d: 0.30 }])
      }, [
        { t: tVol, dur: 0.28, x: 495, y: 860, z: 1.36, shake: 24 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 495, 880, 30, 180, 1140, snapped ? '#FFD400' : '#F472B6', 0.34, t * 2.2);

      // Chao
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1265, W + 320, 760);

      const zx = 495, scZ = 1.14;
      const sqPull = !snapped ? (1 + clamp(pull / 56, 0, 1) * 0.12) : B.squashPop(t, tVol, 0.32, -0.28);
      contactShadow(ctx, zx, 1272, 145, 0.38);

      // Na hora do estalo de volta, FX.smearTrail no impacto da cabeca!
      const isSnapping = t >= tVol && t < tVol + 0.26;
      const drawActor = (c) => {
        drawZeca(c, st, {
          x: zx, y: pelvisFromFeet(1268, scZ), scale: scZ, squash: sqPull, t,
          rim: { color: snapped ? '#FFD400' : '#F472B6', dir: [0, -1] }
        }, {
          bass: 0, dirty: 0.9, fused: 1.0, deadBat: true,
          pullL: pull, pullR: pull, soundWaves: 0
        });
      };

      if (isSnapping) {
        root.FX.smearTrail(ctx, (c) => drawActor(c), 3, 0, -24, 0.36);
      } else {
        drawActor(ctx);
      }

      // Efeito comico "PLAC!" explodindo quando o fone volta na cabeca (sem placa duplicada abaixo do alerta!)
      if (t >= tVol) {
        const pk = eBack(clamp((t - tVol) / 0.18, 0, 1));
        ctx.save(); ctx.translate(495, 575); ctx.scale(pk, pk);
        drawStarburst(ctx, 0, 0, 12, 175, 118, '#FFD400', INK, Math.sin(t * 20) * 0.08);
        label(ctx, 'PLAC!!', 0, 6, 82, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      } else if (t < tSol - 0.04) {
        plaque(ctx, 480, 408, 490, 84, 'rgba(11,15,25,0.92)', '#FFD400', 'PUXANDO COM TUDO!', '#FFD400', 44);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 7. SILENCIO_TWIST (CARTELA "1 ANO DEPOIS" + MEDICO COM PINCA + FREEZE!)
  SC.silencio_twist = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('silencio_twist'), pose: 'idle', expr: 'panic', dur: 0.12, ease: 'inout' },
        { t: S.c('silencio_twist', 'médico'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('silencio_twist', 'pinça'), pose: 'freezing_hug', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('silencio_twist'),
        S.c('silencio_twist', 'depois'),
        S.c('silencio_twist', 'médico'),
        S.c('silencio_twist', 'puxa'),
        S.c('silencio_twist', 'pinça')
      ];
    },
    hud(S, t) {
      const tMed = S.c('silencio_twist', 'médico');
      // Esconde HUD durante a cartela cheia "1 ANO DEPOIS" para maximo impacto cinematografico!
      if (t < tMed - 0.04) {
        return { barTV: null, alert: null };
      }
      return {
        barTV: {
          badge: 'DIA 365', badgeT: tMed,
          label: 'AUDIÇÃO', value: '12%', progress: 0.12, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('silencio_twist'), s1 = S.end('silencio_twist');
      const tMed = S.c('silencio_twist', 'médico'), tPux = S.c('silencio_twist', 'puxa'), tPin = S.c('silencio_twist', 'pinça');

      // METADE 1: CARTELA DE SALTO TEMPORAL EM TELA CHEIA "1 ANO DEPOIS"
      if (t < tMed - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.5, '#0F172A'], [1, '#020617']]));
        glow(ctx, 500, 635, 520, 'rgba(255,212,0,A)', 0.24);
        speedLines(ctx, 500, 635, 24, 240, 980, '#FFD400', 0.12, t * 0.4);

        const enterK = eBack(clamp((t - s0) / 0.22, 0, 1));
        const zoomK = 1 + 0.05 * clamp((t - s0) / Math.max(0.3, tMed - s0), 0, 1);

        // Cartela cinematografica gigante e limpa (zona segura x=54..900, y<=880 + livre das legendas y=1440!)
        ctx.save();
        ctx.translate(490, 630);
        ctx.scale(enterK * zoomK, enterK * zoomK);
        rr(ctx, -390, -236, 780, 472, 34);
        ctx.fillStyle = 'rgba(11,15,25,0.96)'; ctx.fill();
        ctx.lineWidth = 10; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        rr(ctx, -372, -218, 744, 436, 24);
        ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.stroke();

        // Icone vetorial de relogio minimalista com respiro limpo acima de "1 ANO" (zero emoji)
        ctx.beginPath(); ctx.arc(0, -162, 34, 0, Math.PI * 2); outlined(ctx, '#1E293B', 6);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 5.5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, -162); ctx.lineTo(0, -182); ctx.moveTo(0, -162); ctx.lineTo(17, -155); ctx.stroke();

        label(ctx, '1 ANO', 0, -14, 152, '#FFD400', 'center', HUD.FONT_DISPLAY);
        label(ctx, 'DEPOIS...', 0, 132, 108, '#FFFFFF', 'center', HUD.FONT_DISPLAY);
        ctx.restore();
        return;
      }

      // METADE 2: CLINICA MEDICA + PINCA PUXANDO O FONE + FX.freezeFrame PRE-PAYOFF!
      const tFreeze = Math.max(tPin + 0.14, s1 - 0.26);
      const tAnim = root.FX.freezeFrame(t, tFreeze, 0.35);
      const isFrozen = t >= tFreeze;
      const pullK = clamp((tAnim - tPux) / Math.max(0.25, tFreeze - tPux), 0, 1);

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.45, '#134E4A'], [1, '#0F172A']]));

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 920,
        z: kf(tAnim, [[tMed, 1.0], [tPin, 1.12, eIn], [tFreeze, 1.16]]),
        shake: isFrozen ? 0 : (pullK * 6)
      }, tAnim);

      // Luz cirurgica de teto iluminando a cabeca do Zeca
      ctx.save();
      ctx.globalAlpha = 0.20;
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath(); ctx.moveTo(445, 310); ctx.lineTo(665, 310); ctx.lineTo(860, 1265); ctx.lineTo(280, 1265); ctx.closePath(); ctx.fill();
      ctx.restore();

      // Piso limpo da clinica (acima das legendas y=1440!)
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1255, W + 320, 760);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Cruz medica vetorial discreta na parede da clinica
      rr(ctx, 745, 455, 110, 110, 18); outlined(ctx, '#F8FAFC', 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(785, 474, 30, 72);
      ctx.fillRect(764, 495, 72, 30);

      // Maca da clinica apoiada no piso em y = 1255
      rr(ctx, 435, 1135, 320, 42, 14); outlined(ctx, '#CBD5E1', 7);
      rr(ctx, 465, 1177, 26, 80, 8); outlined(ctx, '#475569', 6);
      rr(ctx, 695, 1177, 26, 80, 8); outlined(ctx, '#475569', 6);

      // Zeca tenso em pe/sentado na maca
      const zx = 595, scZ = 0.98;
      const zy = pelvisFromFeet(1148, scZ);
      const liftY = pullK * 36;
      drawZeca(ctx, st, {
        x: zx, y: zy, scale: scZ, t: tAnim,
        rim: { color: '#5EEAD4', dir: [0, -1] }
      }, {
        bass: 0, dirty: 0.9, fused: 1.0, deadBat: true,
        liftY, soundWaves: 0
      });

      // Coordenada exata do topo do arco do fone na cabeca do Zeca (para travar a pinca e as faiscas!)
      const breath = Math.sin(tAnim * Math.PI * 2 / 2.6);
      const tl = B.DIM.torso * (1 + breath * 0.012);
      const poseNow = st.pose || B.POSES.freezing_hug;
      const headCenterY = zy + (poseNow.crouch || 0) * scZ + (-tl - B.DIM.neck - B.DIM.headR * 0.82 + (poseNow.headDY || 0) + breath * 1.5) * scZ;
      const archGripX = zx - 8;
      const archGripY = headCenterY - (84 + liftY) * scZ;

      // Medico em pe no piso da clinica (y=1050 -> pes em 1255!) agarrando EXATAMENTE o arco do fone com a pinca!
      contactShadow(ctx, 215, 1258, 100, 0.36);
      drawDoctor(ctx, 215, 1050, 1.0, tAnim, archGripX, archGripY);

      // Faiscas de tensao EXATAMENTE onde a pinca aperta o arco do fone!
      if (pullK > 0.15) {
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + tAnim * 6;
          ctx.beginPath();
          ctx.moveTo(archGripX + Math.cos(a) * 24, archGripY + Math.sin(a) * 24);
          ctx.lineTo(archGripX + Math.cos(a) * 54, archGripY + Math.sin(a) * 54);
          ctx.stroke();
        }
      }

      if (isFrozen) {
        // Sutil moldura vermelha de tensao congelada pre-payoff
        ctx.strokeStyle = 'rgba(255,46,59,0.75)'; ctx.lineWidth = 14;
        ctx.strokeRect(18, 18, W - 36, H - 36);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 8. PAYOFF (IMPACT FRAME + CABECA DE AMENDOIM + DIZZY + GRAVE ECOANDO!)
  SC.payoff = {
    transition: 'impact_bw',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'amendoim'), pose: 'shock_closeup', expr: 'dizzy', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'grave'), pose: 'space_float_panic', expr: 'dizzy', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'ecoando'), pose: 'shrug_question', expr: 'dizzy', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'sai'),
        S.c('payoff', 'cabeça'),
        S.c('payoff', 'amendoim'),
        S.c('payoff', 'escuta'),
        S.c('payoff', 'grave'),
        S.c('payoff', 'ecoando')
      ];
    },
    hud(S, t) {
      const s0 = S.start('payoff'), tAme = S.c('payoff', 'amendoim');
      return {
        barTV: {
          badge: 'DIA 365', badgeT: s0,
          label: 'AUDIÇÃO', value: '12%', progress: 0.12, alert: true
        },
        alert: t >= tAme ? { t0: tAme, text: 'EFEITO PERMANENTE!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tCab = S.c('payoff', 'cabeça'), tAme = S.c('payoff', 'amendoim');
      const tGra = S.c('payoff', 'grave'), tEco = S.c('payoff', 'ecoando');

      // Impact Frame P&B de 2 quadros no pico da revelacao "amendoim"!
      if (root.FX.impactFrame(ctx, t, tAme, 2)) return;

      // Fundo explosivo de climax comico roxo-ouro
      fillScreen(ctx, vGrad(ctx, [[0, '#3B0764'], [0.5, '#7E22CE'], [1, '#0F172A']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 920,
        z: kf(t, [[s0, 1.06], [tAme, 1.14, eBack], [tGra, 1.08], [s1, 1.12]]),
        shake: hits(t, [
          { t: s0, a: 28, d: 0.35 },
          { t: tAme, a: 32, d: 0.40 },
          { t: tGra, a: 24, d: 0.35 },
          { t: tEco, a: 20, d: 0.30 }
        ])
      }, [
        { t: tCab, dur: 0.24, x: 520, y: 800, z: 1.30, shake: 16 },
        { t: tGra, dur: 0.28, x: 520, y: 820, z: 1.32, shake: 18 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 520, 860, 32, 180, 1180, '#FFD400', 0.36, t * 2.4);

      // Ondas de grave ("TUM... TUM...") ecoando de dentro da cabeca do Zeca!
      if (t >= tGra - 0.12) {
        for (let i = 0; i < 4; i++) {
          const ph = ((t * 2.1 + i * 0.25) % 1);
          const rad = 110 + ph * 460;
          ctx.save();
          ctx.globalAlpha = (1 - ph) * 0.85;
          ctx.strokeStyle = i % 2 === 0 ? '#FFD400' : '#F472B6';
          ctx.lineWidth = 14 - ph * 8;
          ctx.beginPath(); ctx.arc(520, 810, rad, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        }
      }

      // Piso (elevado para manter pes 100% livres acima das legendas mesmo no zoom!)
      ctx.fillStyle = '#1E1B4B'; ctx.fillRect(-160, 1228, W + 320, 760);

      // Zeca com a CABECA DE AMENDOIM (headphone dent gigante!) + jaw_drop -> dizzy!
      const zx = 520, scZ = 1.18;
      const sq = B.squashPop(t, s0, 0.30, 0.24) * B.squashPop(t, tGra, 0.28, -0.18);
      contactShadow(ctx, zx, 1236, 152, 0.42);
      drawZecaPeanut(ctx, st, {
        x: zx, y: pelvisFromFeet(1232, scZ), scale: scZ, squash: sq, t,
        rim: { color: '#FFD400', dir: [0, -1] }
      }, 1.0);

      // Fone solto voando girando pro alto-direita logo apos sair!
      const flyK = clamp((t - s0) / 0.85, 0, 1);
      if (flyK < 0.98) {
        const fx = lerp(550, 870, eOut(flyK));
        const fy = lerp(740, 495, eOut(flyK)) - Math.sin(flyK * Math.PI) * 90;
        drawLooseHeadphone(ctx, fx, fy, 0.92, flyK * 4.5, t);
      }

      // Card comparativo AMENDOIM ancorado a cabeca amassada do Zeca por linha tracejada!
      if (t >= tAme - 0.04) {
        const pk = eBack(clamp((t - (tAme - 0.04)) / 0.22, 0, 1));
        ctx.save();
        ctx.globalAlpha = clamp(pk, 0, 1);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.moveTo(318, 695); ctx.lineTo(445, 792); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#FFD400';
        ctx.beginPath(); ctx.arc(445, 792, 10, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        drawPeanutCard(ctx, 198, 655, pk, t);
      }

      // Placas pulsantes "TUM!" do grave ecoando na zona segura
      if (t >= tGra - 0.04) {
        const pulse = 1 + 0.14 * Math.abs(Math.sin(t * 10));
        ctx.save(); ctx.translate(775, 605); ctx.rotate(0.12); ctx.scale(pulse, pulse);
        label(ctx, 'TUM!', 0, 0, 76, '#FFD400', 'center', HUD.FONT_CAPTION);
        ctx.restore();
        ctx.save(); ctx.translate(770, 725); ctx.rotate(-0.10); ctx.scale(pulse * 0.88, pulse * 0.88);
        label(ctx, 'TUM...', 0, 0, 56, '#F472B6', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 9. FECHO_LOOP (FORMULA 2: ZOEIRA SOCIAL DE COMPARTILHAMENTO!)
  SC.fecho_loop = {
    transition: 'zoom_through',
    keys(S) {
      return [
        { t: S.start('fecho_loop'), pose: 'point_hook', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'amigo'), pose: 'point_hook', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'fone'), pose: 'point_hook', expr: 'smug', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_loop'),
        S.c('fecho_loop', 'Manda'),
        S.c('fecho_loop', 'amigo'),
        S.c('fecho_loop', 'dorme'),
        S.c('fecho_loop', 'fone')
      ];
    },
    hud(S) {
      const s0 = S.start('fecho_loop');
      return {
        barTV: {
          badge: 'ZECA', badgeT: s0, badgeBg: '#FFD400', badgeCol: INK,
          label: 'DESAFIO DO FONE', value: '365 DIAS', progress: 0.12, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_loop'), s1 = S.end('fecho_loop');
      const tAmi = S.c('fecho_loop', 'amigo'), tDor = S.c('fecho_loop', 'dorme'), tFon = S.c('fecho_loop', 'fone');

      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.5, '#1D4ED8'], [1, '#0F172A']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 950,
        z: kf(t, [[s0, 1.0], [tAmi, 1.05, eBack], [s1, 1.04]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.24 }, { t: tFon, a: 22, d: 0.28 }])
      }, [
        { t: tFon, dur: 0.22, x: 510, y: 920, z: 1.22, shake: 16 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 510, 960, 28, 200, 1160, '#FFD400', 0.24, t * 1.1);

      // Piso da cena final para ancorar cama e personagem sem nada flutuando solto!
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-160, 1264, W + 320, 760);
      ctx.strokeStyle = '#334155'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-160, 1264); ctx.lineTo(W + 160, 1264); ctx.stroke();

      // Cama ancorada no piso a esquerda com travesseiro pousado em cima (zero prop flutuando!)
      const zFloat = Math.sin(t * 7) * 10;
      ctx.save();
      // Cabeceira e pes da cama apoiados no piso y=1264
      rr(ctx, 74, 1020, 32, 244, 10); outlined(ctx, '#78350F', 6);
      rr(ctx, 74, 1148, 280, 62, 14); outlined(ctx, '#1E3A8A', 6);
      rr(ctx, 74, 1210, 280, 26, 8); outlined(ctx, '#92400E', 6);
      rr(ctx, 320, 1210, 26, 54, 6); outlined(ctx, '#78350F', 6);
      // Cobertor azul dobrado sobre o colchao
      rr(ctx, 184, 1142, 174, 72, 16); outlined(ctx, '#38BDF8', 6);
      // Travesseiro fofo apoiado no colchao encostado na cabeceira
      ctx.save();
      ctx.translate(154, 1126);
      ctx.rotate(-0.12);
      ctx.beginPath();
      ctx.moveTo(-54, -26); ctx.quadraticCurveTo(0, -36, 54, -26);
      ctx.quadraticCurveTo(64, 0, 54, 26); ctx.quadraticCurveTo(0, 36, -54, 26);
      ctx.quadraticCurveTo(-64, 0, -54, -26); ctx.closePath();
      outlined(ctx, '#F8FAFC', 6);
      ctx.strokeStyle = '#60A5FA'; ctx.lineWidth = 4;
      for (let sx = -26; sx <= 26; sx += 18) { ctx.beginPath(); ctx.moveTo(sx, -22); ctx.lineTo(sx, 22); ctx.stroke(); }
      ctx.restore();
      ctx.restore();
      label(ctx, 'ZZZ', 164, 1018 - zFloat * 0.6, 50, '#7DD3FC', 'center', HUD.FONT_CAPTION);

      // Zeca heroi centralizado apontando com fone torto + lipSync: true!
      const zx = 505, scZ = 1.22;
      const sq = B.squashPop(t, tAmi, 0.24, 0.16) * B.squashPop(t, tFon, 0.24, 0.22);
      glow(ctx, zx, 980, 320, 'rgba(255,212,0,A)', 0.30);
      contactShadow(ctx, zx, 1268, 155, 0.38);

      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'fecho_loop' },
        rim: { color: '#FFD400', dir: [0, -1] }
      }, { bass: 0.9, tilt: 0.24, soundWaves: 0.9, neonCol: '#22D3EE' });

      // Smartphone ancorado diretamente sob o dedo apontando do Zeca (x=760, y=930)!
      const popR = eBack(clamp((t - (tAmi - 0.14)) / 0.22, 0, 1));
      if (popR > 0.05) {
        ctx.save();
        ctx.translate(788, 936);
        ctx.rotate(0.08);
        ctx.scale(popR, popR);
        // Corpo do smartphone tocado pela mao direita do Zeca
        rr(ctx, -74, -124, 148, 248, 24); outlined(ctx, '#0F172A', 7);
        rr(ctx, -60, -102, 120, 198, 14); ctx.fillStyle = '#1E293B'; ctx.fill();
        // Botao circular de compartilhar dentro da tela do celular
        ctx.beginPath(); ctx.arc(0, -10, 48, 0, Math.PI * 2); outlined(ctx, '#0B0F19', 5);
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        drawSharePlane(ctx, 2, -8, 0.72, t);
        label(ctx, 'ENVIAR', 0, 66, 34, '#FFD400', 'center', HUD.FONT_DISPLAY);
        ctx.restore();
        // Onda de toque no contato do dedo com a tela do celular
        ctx.save();
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 5;
        ctx.globalAlpha = 0.55 + 0.35 * Math.sin(t * 16);
        ctx.beginPath(); ctx.arc(712, 926, 26 + Math.sin(t * 16) * 8, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Badge visual complementar de ZOEIRA SOCIAL na zona segura (registrado para auditoria!)
      const cardK = eBack(clamp((t - s0) / 0.20, 0, 1));
      const pulse = t >= tFon ? (1.03 + 0.03 * Math.sin(t * 18)) : 1.0;
      const cw = 780, ch = 188;
      if (HUD.registerBox) HUD.registerBox('banner', 486 - cw / 2, 446 - ch / 2, cw, ch, 'MARCA ESSE AMIGO!');
      ctx.save();
      ctx.translate(486, 446);
      ctx.scale(cardK * pulse, cardK * pulse);
      rr(ctx, -cw / 2, -ch / 2, cw, ch, 28);
      ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = '#FFD400'; ctx.stroke();
      rr(ctx, -cw / 2 + 9, -ch / 2 + 9, cw - 18, ch - 18, 20);
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#22D3EE'; ctx.stroke();

      drawSharePlane(ctx, -292, 0, 1.04, t);
      label(ctx, 'MARCA ESSE AMIGO!', 48, -32, 56, '#FFD400', 'center', HUD.FONT_DISPLAY);
      label(ctx, 'DO FONE 24 HORAS', 48, 36, 48, '#FFFFFF', 'center', HUD.FONT_DISPLAY);
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
