/*
 * ep11_5_estrelas_procurado/scenes.js : Episodio 11 (Piloto Fabrica Zeca v3)
 * "E se o Zeca pegasse 5 estrelas de procurado na vida real por uma besteira?"
 *
 * Arquitetura v3:
 *  - 9 cenas originais em HTML5 Canvas 2D (1080x1920, 30fps), duracao alvo ~44s.
 *  - Formula 1: Loop Semantico Perfeito + Enquete Visual Muda (whip_up nos ultimos 5 quadros).
 *  - HUD TV-First via HUD.drawTopBarTV (5 estrelas integradas, sem regua lateral).
 *  - Fontes TV-First: ZERO texto menor que 34px em props, placas ou cards.
 *  - Zona segura mobile/TV: cards, placas e enquete dentro de x = 54..900, y <= 880.
 *  - Contrato puro: funcao deterministica do tempo t. Zero Math.random, zero Date.now,
 *    zero emoji, zero travessao ou meia-risca.
 */
(function (root) {
  'use strict';
  const W = 1080, H = 1920;
  const B = root.Beto, HUD = root.HUD;
  const INK = B.INK;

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
  function camApply(ctx, c, t) {
    const s = c.shake || 0;
    ctx.translate(W / 2 + s * vnoise(t * 28 + 3.1), H / 2 + s * vnoise(t * 28 + 17.7));
    ctx.rotate((c.r || 0) + s * 0.0012 * vnoise(t * 19 + 9.3));
    ctx.scale(c.z, c.z);
    ctx.translate(-c.x, -c.y);
  }
  function applyCam(ctx, baseCam, punches, t) {
    const c = (punches && punches.length && root.FX)
      ? root.FX.punchCam(t, baseCam, punches)
      : Object.assign({ x: 540, y: 960, z: 1, r: 0, shake: 0 }, baseCam || {});
    camApply(ctx, c, t);
  }
  function drawZeca(ctx, st, o) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, o));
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
    const sz = Math.max(34, size || 38);
    ctx.save();
    ctx.font = `${sz}px ${font || HUD.FONT_DISPLAY}`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (fill !== INK) {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, sz * 0.16);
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
  function pill(ctx, x, y, w, h, bg, borderCol, txt, txtCol, size) {
    const sz = Math.max(34, size || 38);
    ctx.save();
    rr(ctx, x - w / 2, y - h / 2, w, h, 20);
    outlined(ctx, bg, 6);
    if (borderCol) {
      ctx.strokeStyle = borderCol; ctx.lineWidth = 4;
      rr(ctx, x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12, 14); ctx.stroke();
    }
    label(ctx, txt, x, y + 2, sz, txtCol);
    ctx.restore();
  }
  function drawBalloon(ctx, x, y, txt, scale, bgCol, txtCol, size) {
    if (scale <= 0.02) return;
    const sz = Math.max(36, size || 40);
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.font = `${sz + 2}px ${HUD.FONT_DISPLAY}`;
    const bw = Math.min(820, ctx.measureText(txt).width + 64);
    const bh = Math.max(82, sz + 38);
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 24);
    outlined(ctx, bgCol || '#FFD400', 7);
    label(ctx, txt, 0, 3, sz, txtCol || INK);
    ctx.restore();
  }
  function speedLines(ctx, cx, cy, count, innerR, outerR, col, alpha, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash(i * 11) * 0.12;
      const r0 = innerR + hash(i * 19) * 80;
      const r1 = outerR + hash(i * 23) * 140;
      ctx.lineWidth = 5 + (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawStarsBg(ctx, count, maxY, t) {
    ctx.save(); ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      const tw = 0.72 + 0.28 * Math.sin(t * 3.2 + i * 2.1);
      ctx.globalAlpha = (0.35 + 0.6 * hash(i * 41)) * tw;
      ctx.beginPath();
      ctx.arc(hash(i * 17) * W, hash(i * 29) * (maxY || H), 2.5 + hash(i * 53) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  /** Giroflex vermelho/azul iluminando a cena de perseguicao. */
  function drawSirenWash(ctx, t, intensity) {
    const phase = Math.sin(t * 15);
    const aRed = (phase > 0 ? phase : 0.15) * (intensity || 0.34);
    const aBlu = (phase < 0 ? -phase : 0.15) * (intensity || 0.34);
    glow(ctx, 140, 620, 640, 'rgba(255,46,59,A)', aRed);
    glow(ctx, 940, 620, 640, 'rgba(37,99,235,A)', aBlu);
  }
  /** Cidade estilizada ao fundo (silhueta com janelas acesas). */
  function drawCitySkyline(ctx, baseY, scrollX, dark) {
    const pal = dark ? ['#0F172A', '#1E293B', '#172554'] : ['#334155', '#475569', '#1E3A8A'];
    const winCol = dark ? '#FEF08A' : '#BAE6FD';
    ctx.save();
    for (let i = -2; i < 12; i++) {
      const bw = 110 + (i % 3) * 34;
      const bh = 220 + hash(i * 37 + 100) * 280;
      const bx = ((i * 138 - scrollX) % 1656 + 1656) % 1656 - 220;
      rr(ctx, bx, baseY - bh, bw, bh + 40, 8);
      outlined(ctx, pal[Math.abs(i) % pal.length], 5);
      ctx.fillStyle = winCol;
      for (let wy = baseY - bh + 28; wy < baseY - 36; wy += 42) {
        for (let wx = bx + 18; wx < bx + bw - 28; wx += 34) {
          if (hash(wx * 3 + wy * 7) > 0.38) {
            ctx.globalAlpha = dark ? 0.65 : 0.45;
            ctx.fillRect(wx, wy, 18, 22);
          }
        }
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ------------------------------------------------ props vetoriais 2D tematicos
  /** Titulo gigante de impacto TV-legivel ja 100% visivel em t = 0.0s. */
  function drawHookTitle(ctx, cx, cy, t) {
    const pulse = 1 + 0.025 * Math.sin(t * 10);
    const sirenRed = Math.sin(t * 16) > 0;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.02);
    ctx.scale(pulse, pulse);

    const bw = 780, bh = 136;
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 26);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = sirenRed ? '#FF2E3B' : '#3B82F6'; ctx.stroke();
    rr(ctx, -bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16, 20);
    ctx.lineWidth = 4; ctx.strokeStyle = '#FFD400'; ctx.stroke();

    label(ctx, '5 ESTRELAS POR NADA!', 0, 5, 66, '#FFD400');
    ctx.restore();
  }

  /** Viatura de policia cartoon com giroflex piscando e rodas girando. */
  function drawPoliceCar(ctx, x, y, s, t, flip) {
    const bob = Math.sin(t * 22 + x * 0.01) * 4;
    const redOn = Math.sin(t * 18) > 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale((flip ? -1 : 1) * s, s);

    // brilho giroflex
    glow(ctx, -8, -112, 130, redOn ? 'rgba(255,46,59,A)' : 'rgba(59,130,246,A)', 0.55);

    // carroceria principal
    ctx.beginPath();
    ctx.moveTo(-165, 22); ctx.lineTo(-165, -24); ctx.lineTo(-108, -36);
    ctx.lineTo(-68, -94); ctx.lineTo(66, -94); ctx.lineTo(116, -34);
    ctx.lineTo(172, -16); ctx.lineTo(172, 26); ctx.closePath();
    outlined(ctx, '#0F172A', 7);

    // porta branca central + faixa azul
    rr(ctx, -72, -32, 144, 54, 8); outlined(ctx, '#F8FAFC', 5);
    ctx.fillStyle = '#2563EB'; ctx.fillRect(-158, -6, 322, 14);
    // janelas azuis
    ctx.beginPath(); ctx.moveTo(-94, -36); ctx.lineTo(-62, -82); ctx.lineTo(-6, -82); ctx.lineTo(-6, -36); ctx.closePath();
    outlined(ctx, '#38BDF8', 5);
    ctx.beginPath(); ctx.moveTo(6, -36); ctx.lineTo(6, -82); ctx.lineTo(58, -82); ctx.lineTo(98, -36); ctx.closePath();
    outlined(ctx, '#38BDF8', 5);

    // giroflex no teto
    rr(ctx, -38, -114, 38, 22, 6); outlined(ctx, redOn ? '#FF2E3B' : '#7F1D1D', 5);
    rr(ctx, 0, -114, 38, 22, 6); outlined(ctx, redOn ? '#1E3A8A' : '#3B82F6', 5);

    // farol frontal amarelo + feixe
    ctx.beginPath(); ctx.arc(162, -2, 14, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 4);
    // rodas
    for (const wx of [-98, 98]) {
      ctx.save(); ctx.translate(wx, 30); ctx.rotate(t * 16);
      ctx.beginPath(); ctx.arc(0, 0, 36, 0, Math.PI * 2); outlined(ctx, '#1E293B', 7);
      ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); outlined(ctx, '#CBD5E1', 5);
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(14, 0); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Helicoptero de policia ou TV com rotor giratorio e holofote volumetrico. */
  function drawHelicopter(ctx, x, y, s, t, flip, isTV) {
    const hover = Math.sin(t * 4.5) * 12;
    ctx.save();
    ctx.translate(x, y + hover);
    ctx.scale((flip ? -1 : 1) * s, s);

    // cone de holofote abaixo do nariz
    ctx.save();
    ctx.globalAlpha = 0.24;
    ctx.beginPath(); ctx.moveTo(56, 36); ctx.lineTo(240, 480); ctx.lineTo(-90, 480); ctx.closePath();
    ctx.fillStyle = '#FEF08A'; ctx.fill();
    ctx.restore();

    // cauda + rotor traseiro
    ctx.beginPath(); ctx.moveTo(-64, -18); ctx.lineTo(-210, -24); ctx.lineTo(-225, -62); ctx.lineTo(-195, -62); ctx.lineTo(-175, -10); ctx.lineTo(-64, 16); ctx.closePath();
    outlined(ctx, isTV ? '#DC2626' : '#0F172A', 6);
    ctx.save(); ctx.translate(-208, -42); ctx.rotate(t * 28);
    rr(ctx, -6, -34, 12, 68, 4); outlined(ctx, '#CBD5E1', 4);
    ctx.restore();

    // esquis de pouso
    ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-78, 62); ctx.lineTo(94, 62); ctx.moveTo(-42, 32); ctx.lineTo(-50, 62); ctx.moveTo(46, 32); ctx.lineTo(54, 62); ctx.stroke();
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 5; ctx.stroke();

    // fuselagem arredondada
    ctx.beginPath(); ctx.ellipse(0, -6, 108, 54, 0, 0, Math.PI * 2);
    outlined(ctx, isTV ? '#EF4444' : '#1E293B', 7);
    // faixa central
    rr(ctx, -84, -4, 168, 22, 8); outlined(ctx, isTV ? '#FFD400' : '#3B82F6', 4);
    // cabine de vidro
    ctx.beginPath(); ctx.ellipse(42, -16, 56, 34, 0.1, -Math.PI * 0.55, Math.PI * 0.45); ctx.closePath();
    outlined(ctx, '#38BDF8', 5);
    // camera ou holofote embaixo
    ctx.beginPath(); ctx.arc(62, 36, 18, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 5);

    // mastro + rotor principal
    rr(ctx, -12, -82, 24, 28, 6); outlined(ctx, '#64748B', 5);
    const bladeW = 190 + Math.sin(t * 42) * 35;
    rr(ctx, -bladeW, -88, bladeW * 2, 12, 6); outlined(ctx, '#E2E8F0', 4);
    ctx.restore();
  }

  /** Guarda do parque com quepe verde, bigode e apito ou radio. */
  function drawGuard(ctx, x, y, s, t, mode) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // pernas
    rr(ctx, -36, 10, 28, 108, 12); outlined(ctx, '#14532D', 6);
    rr(ctx, 8, 10, 28, 108, 12); outlined(ctx, '#14532D', 6);
    // tronco uniforme verde-parque
    rr(ctx, -56, -108, 112, 128, 24); outlined(ctx, '#15803D', 7);
    // distintivo dourado
    HUD.drawStar(ctx, 24, -68, 16, '#FFD400', INK);
    // cabeca brava
    ctx.beginPath(); ctx.arc(0, -156, 48, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    // quepe de guarda
    rr(ctx, -50, -214, 100, 38, 14); outlined(ctx, '#14532D', 6);
    rr(ctx, -58, -184, 116, 14, 6); outlined(ctx, '#0F172A', 5);
    // olhos + sobrancelha furiosa
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-16, -156, 6.5, 0, Math.PI * 2); ctx.arc(16, -156, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-30, -172); ctx.lineTo(-4, -162); ctx.moveTo(30, -172); ctx.lineTo(4, -162); ctx.stroke();
    // bigode grosso
    ctx.beginPath(); ctx.ellipse(-12, -134, 18, 8, -0.15, 0, Math.PI * 2); ctx.ellipse(12, -134, 18, 8, 0.15, 0, Math.PI * 2);
    outlined(ctx, '#3A2416', 4);

    if (mode === 'radio') {
      // braco erguendo radio transmissor com ondas
      rr(ctx, 44, -152, 34, 66, 10); outlined(ctx, '#1E293B', 6);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(68, -152); ctx.lineTo(68, -206); ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const r = 20 + i * 20 + ((t * 48) % 20);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(68, -206, r, -Math.PI * 0.75, -Math.PI * 0.1); ctx.stroke();
      }
    } else {
      // apito prateado soprando!
      rr(ctx, -52, -132, 38, 18, 8); outlined(ctx, '#CBD5E1', 4);
      const pulse = 1 + 0.16 * Math.sin(t * 24);
      ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-64, -124); ctx.lineTo(-92 * pulse, -144);
      ctx.moveTo(-64, -124); ctx.lineTo(-96 * pulse, -124);
      ctx.moveTo(-64, -124); ctx.lineTo(-92 * pulse, -104);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Skate colorido cartoon sob os pes do Zeca. */
  function drawSkateboard(ctx, x, y, s, rot, t) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // rodinhas laranjas girando
    for (const wx of [-74, 74]) {
      ctx.save(); ctx.translate(wx, 22); ctx.rotate(t * 24);
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); outlined(ctx, '#F97316', 5);
      ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      ctx.restore();
    }
    // shape curvado amarelo e vermelho
    ctx.beginPath();
    ctx.moveTo(-125, -8); ctx.quadraticCurveTo(-110, 12, -88, 12);
    ctx.lineTo(88, 12); ctx.quadraticCurveTo(110, 12, 125, -8);
    ctx.lineTo(114, -18); ctx.quadraticCurveTo(100, -4, 84, -4);
    ctx.lineTo(-84, -4); ctx.quadraticCurveTo(-100, -4, -114, -18); ctx.closePath();
    outlined(ctx, '#FFD400', 6);
    ctx.restore();
  }

  /** Ancora de telejornal exagerado na bancada do plantao ao vivo. */
  function drawNewsAnchor(ctx, x, y, s, t) {
    const talk = Math.abs(Math.sin(t * 18));
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // terno azul marinho + camisa + gravata vermelha
    rr(ctx, -84, -84, 168, 160, 28); outlined(ctx, '#1E3A8A', 7);
    ctx.beginPath(); ctx.moveTo(-28, -84); ctx.lineTo(0, -14); ctx.lineTo(28, -84); ctx.closePath(); outlined(ctx, '#F8FAFC', 5);
    ctx.beginPath(); ctx.moveTo(-11, -74); ctx.lineTo(11, -74); ctx.lineTo(14, -18); ctx.lineTo(0, 6); ctx.lineTo(-14, -18); ctx.closePath();
    outlined(ctx, '#EF4444', 5);

    // cabeca dramatica + topete prateado de ancora de TV
    ctx.beginPath(); ctx.arc(0, -142, 54, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath();
    ctx.moveTo(-54, -156); ctx.quadraticCurveTo(-48, -222, 18, -214);
    ctx.quadraticCurveTo(64, -206, 54, -150); ctx.quadraticCurveTo(12, -172, -54, -156); ctx.closePath();
    outlined(ctx, '#CBD5E1', 6);

    // olhos arregalados + boca falando dramaticamente
    for (const ex of [-18, 18]) {
      ctx.beginPath(); ctx.arc(ex, -148, 12, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
      ctx.beginPath(); ctx.arc(ex, -148, 5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-34, -168); ctx.lineTo(-6, -162); ctx.moveTo(34, -168); ctx.lineTo(6, -162); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -112, 18, 8 + talk * 14, 0, 0, Math.PI * 2); outlined(ctx, '#7F1D1D', 5);

    // braco apontando pro monitor!
    ctx.save(); ctx.translate(82, -46); ctx.rotate(-0.45 + Math.sin(t * 10) * 0.12);
    rr(ctx, -16, -24, 92, 34, 16); outlined(ctx, '#1E3A8A', 6);
    ctx.beginPath(); ctx.arc(82, -8, 18, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 5);
    ctx.restore();
    ctx.restore();
  }

  /** Agente da SWAT descendo de corda pelo teto da padaria! */
  function drawSwatAgent(ctx, x, y, s, ropeTopY) {
    ctx.save();
    // corda vertical esticada ate o teto
    ctx.strokeStyle = INK; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(x, ropeTopY); ctx.lineTo(x, y - 80 * s); ctx.stroke();
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6; ctx.stroke();

    ctx.translate(x, y); ctx.scale(s, s);
    // pernas dobradas no rapel
    rr(ctx, -38, 14, 28, 76, 12); outlined(ctx, '#0F172A', 6);
    rr(ctx, 10, 4, 28, 76, 12); outlined(ctx, '#0F172A', 6);
    // colete tatico preto
    rr(ctx, -48, -74, 96, 98, 20); outlined(ctx, '#1E293B', 7);
    rr(ctx, -34, -46, 68, 30, 8); outlined(ctx, '#FFD400', 4);
    // bracos segurando a corda
    rr(ctx, -56, -78, 28, 56, 12); outlined(ctx, '#0F172A', 6);
    rr(ctx, 28, -78, 28, 56, 12); outlined(ctx, '#0F172A', 6);
    // capacete tatico + visor ciano brilhante
    ctx.beginPath(); ctx.arc(0, -114, 42, 0, Math.PI * 2); outlined(ctx, '#0F172A', 7);
    rr(ctx, -32, -124, 64, 24, 10); outlined(ctx, '#22D3EE', 5);
    ctx.restore();
  }

  /** Tanque militar cartoon verde-oliva na esquina! */
  function drawTank(ctx, x, y, s, t) {
    const rumble = Math.sin(t * 28) * 3;
    ctx.save(); ctx.translate(x, y + rumble); ctx.scale(s, s);
    // canhao comprido apontando para a direita
    rr(ctx, 35, -138, 215, 28, 10); outlined(ctx, '#365314', 7);
    rr(ctx, 232, -144, 28, 40, 8); outlined(ctx, '#1A2E05', 6);
    // torre superior + estrela branca
    rr(ctx, -98, -164, 178, 78, 22); outlined(ctx, '#4D7C0F', 7);
    HUD.drawStar(ctx, -18, -124, 22, '#F8FAFC', INK);
    // chassi blindado
    ctx.beginPath();
    ctx.moveTo(-195, -24); ctx.lineTo(-155, -88); ctx.lineTo(155, -88); ctx.lineTo(195, -24);
    ctx.lineTo(182, 24); ctx.lineTo(-182, 24); ctx.closePath();
    outlined(ctx, '#3F6212', 7);
    // esteiras + rodas blindadas
    rr(ctx, -196, 14, 392, 74, 36); outlined(ctx, '#1E293B', 8);
    for (let i = -3; i <= 3; i++) {
      ctx.save(); ctx.translate(i * 48, 51); ctx.rotate(t * 10);
      ctx.beginPath(); ctx.arc(0, 0, 22, 0, Math.PI * 2); outlined(ctx, '#64748B', 5);
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Caca supersonico cruzando o ceu com cone Mach! */
  function drawFighterJet(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // chama da turbina
    const fl = 82 + Math.sin(t * 50) * 20;
    ctx.beginPath(); ctx.moveTo(-125, -10); ctx.lineTo(-125 - fl, 0); ctx.lineTo(-125, 10); ctx.closePath();
    outlined(ctx, '#F97316', 4);
    // asas delta + fuselagem
    ctx.beginPath();
    ctx.moveTo(155, 0); ctx.lineTo(20, -24); ctx.lineTo(-75, -88); ctx.lineTo(-112, -88);
    ctx.lineTo(-72, -16); ctx.lineTo(-128, -14); ctx.lineTo(-128, 14);
    ctx.lineTo(-72, 16); ctx.lineTo(-112, 88); ctx.lineTo(-75, 88);
    ctx.lineTo(20, 24); ctx.closePath();
    outlined(ctx, '#CBD5E1', 6);
    // cabine dourada
    ctx.beginPath(); ctx.ellipse(48, -4, 38, 12, 0, 0, Math.PI * 2); outlined(ctx, '#38BDF8', 4);
    // cone sonico branco
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(14, 0, 22, 92, 0, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
    ctx.restore();
  }

  /** Poste giratorio classico de barbearia (vermelho, branco e azul). */
  function drawBarberPole(ctx, x, y, h, t) {
    ctx.save(); ctx.translate(x, y);
    rr(ctx, -28, -h / 2 - 22, 56, 22, 10); outlined(ctx, '#CBD5E1', 5);
    rr(ctx, -28, h / 2, 56, 22, 10); outlined(ctx, '#CBD5E1', 5);
    ctx.save();
    rr(ctx, -22, -h / 2, 44, h, 8); ctx.clip();
    ctx.fillStyle = '#F8FAFC'; ctx.fillRect(-24, -h / 2, 48, h);
    const shift = (t * 95) % 64;
    for (let sy = -h / 2 - 80; sy < h / 2 + 80; sy += 64) {
      ctx.fillStyle = '#EF4444';
      ctx.beginPath(); ctx.moveTo(-30, sy + shift); ctx.lineTo(30, sy + shift - 22); ctx.lineTo(30, sy + shift - 4); ctx.lineTo(-30, sy + shift + 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2563EB';
      ctx.beginPath(); ctx.moveTo(-30, sy + shift + 32); ctx.lineTo(30, sy + shift + 10); ctx.lineTo(30, sy + shift + 28); ctx.lineTo(-30, sy + shift + 50); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    rr(ctx, -22, -h / 2, 44, h, 8); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }

  /** Bigode falso exagerado que descola da cara do Zeca! */
  function drawFakeMustache(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.bezierCurveTo(-18, -22, -48, -14, -56, 6);
    ctx.bezierCurveTo(-60, 18, -42, 22, -32, 12);
    ctx.bezierCurveTo(-20, 18, -6, 12, 0, 4);
    ctx.bezierCurveTo(6, 12, 20, 18, 32, 12);
    ctx.bezierCurveTo(42, 22, 60, 18, 56, 6);
    ctx.bezierCurveTo(48, -14, 18, -22, 0, -6);
    ctx.closePath();
    outlined(ctx, '#1E1B4B', 5);
    ctx.restore();
  }

  /** General militar dramatico com quepe de estrela, medalhas e megafone gigante! */
  function drawGeneral(ctx, x, y, s, t, raiseK) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // botas e pernas
    rr(ctx, -40, 10, 32, 118, 12); outlined(ctx, '#365314', 6);
    rr(ctx, 8, 10, 32, 118, 12); outlined(ctx, '#365314', 6);
    // jaqueta militar cheia de medalhas exageradas!
    rr(ctx, -64, -118, 128, 138, 24); outlined(ctx, '#4D7C0F', 7);
    const medCols = ['#FFD400', '#EF4444', '#3B82F6', '#22D3EE'];
    for (let i = 0; i < 4; i++) {
      rr(ctx, -46 + i * 24, -84, 18, 24, 4); outlined(ctx, medCols[i], 3);
    }
    // ombreiras douradas
    rr(ctx, -72, -120, 38, 18, 8); outlined(ctx, '#FFD400', 4);
    rr(ctx, 34, -120, 38, 18, 8); outlined(ctx, '#FFD400', 4);

    // cabeca + quepe com estrela dourada
    ctx.beginPath(); ctx.arc(0, -164, 50, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath(); ctx.moveTo(-64, -196); ctx.lineTo(-44, -238); ctx.lineTo(44, -238); ctx.lineTo(64, -196); ctx.closePath();
    outlined(ctx, '#365314', 6);
    rr(ctx, -56, -198, 112, 16, 6); outlined(ctx, '#0F172A', 5);
    HUD.drawStar(ctx, 0, -216, 15, '#FFD400', INK);

    // olhar severo + bigode grisalho enorme
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-16, -166, 6.5, 0, Math.PI * 2); ctx.arc(16, -166, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-32, -182); ctx.lineTo(-4, -172); ctx.moveTo(32, -182); ctx.lineTo(4, -172); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -142, 38, 12, 0, 0, Math.PI * 2); outlined(ctx, '#CBD5E1', 5);

    // braco erguendo MEGAFONE GIGANTE!
    const ang = lerp(0.35, -0.18, eBack(clamp(raiseK, 0, 1)));
    ctx.save(); ctx.translate(58, -88); ctx.rotate(ang);
    rr(ctx, -14, -18, 72, 34, 14); outlined(ctx, '#4D7C0F', 6);
    // corpo do megafone
    ctx.beginPath(); ctx.moveTo(42, -14); ctx.lineTo(138, -56); ctx.lineTo(138, 44); ctx.lineTo(42, 6); ctx.closePath();
    outlined(ctx, '#FFD400', 6);
    rr(ctx, 128, -58, 18, 104, 8); outlined(ctx, '#EF4444', 5);
    // ondas sonoras saindo do megafone
    const wv = Math.sin(t * 20) * 6;
    ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(160, -22); ctx.lineTo(196 + wv, -42);
    ctx.moveTo(162, -4); ctx.lineTo(204 + wv, -4);
    ctx.moveTo(160, 14); ctx.lineTo(196 + wv, 34);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /** Icone Card 1 (Enquete muda): BURACO NA TERRA (corte do planeta com tunel ate o nucleo!). */
  function drawEarthTunnelIcon(ctx, cx, cy, s, t) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    glow(ctx, 0, 0, 108, 'rgba(249,115,22,A)', 0.36);
    // planeta Terra
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); outlined(ctx, '#0284C7', 6);
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, 70, 0, Math.PI * 2); ctx.clip();
    // continentes verdes
    ctx.fillStyle = '#22C55E';
    ctx.beginPath(); ctx.ellipse(-44, -22, 28, 22, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(46, 18, 26, 30, 0.2, 0, Math.PI * 2); ctx.fill();
    // tunel vertical rasgando de polo a polo + nucleo de magma brilhante!
    ctx.fillStyle = '#1E293B'; ctx.fillRect(-16, -76, 32, 152);
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); outlined(ctx, '#F97316', 5);
    ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fillStyle = '#FEF08A'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-16, -74); ctx.lineTo(-16, 74); ctx.moveTo(16, -74); ctx.lineTo(16, 74); ctx.stroke();
    ctx.restore();
    // borda externa nitida + seta caindo no tunel
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    const fallY = -98 + ((t * 58) % 24);
    ctx.fillStyle = '#FFD400'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, fallY + 24); ctx.lineTo(-14, fallY); ctx.lineTo(14, fallY); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  /** Icone Card 2 (Enquete muda): PULMAO DE GOLFINHO (golfinho saltando + bolhas de ar!). */
  function drawDolphinLungIcon(ctx, cx, cy, s, t) {
    const hop = Math.sin(t * 6) * 7;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    glow(ctx, 0, 0, 108, 'rgba(34,211,238,A)', 0.42);
    // circulo oceanico
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); outlined(ctx, '#0369A1', 6);
    // golfinho estilizado saltando em arco
    ctx.save(); ctx.translate(0, hop);
    ctx.beginPath();
    ctx.moveTo(-54, 24);
    ctx.quadraticCurveTo(-24, -54, 42, -26);
    ctx.lineTo(66, -12); ctx.lineTo(44, -2);
    ctx.quadraticCurveTo(6, -14, -26, 30);
    ctx.lineTo(-42, 46); ctx.lineTo(-48, 30); ctx.closePath();
    outlined(ctx, '#38BDF8', 6);
    // barbatana dorsal
    ctx.beginPath(); ctx.moveTo(-14, -28); ctx.quadraticCurveTo(-2, -56, 12, -32); ctx.closePath();
    outlined(ctx, '#0EA5E9', 5);
    // olho simpatico
    ctx.beginPath(); ctx.arc(34, -18, 5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
    // bolhas de oxigenio subindo!
    for (let i = 0; i < 3; i++) {
      const by = 44 - ((t * 54 + i * 32) % 86);
      const bx = -44 + i * 18;
      ctx.beginPath(); ctx.arc(bx, by, 7 + i * 2, 0, Math.PI * 2); outlined(ctx, '#BAE6FD', 3.5);
    }
    ctx.restore();
  }

  // ============================================================== 9 CENAS V3
  const SC = {};

  // ----------------------------------------------------------------- 1. HOOK (FRAME 0.0s NO CAOS!)
  SC.hook = {
    keys(S) {
      return [
        { t: S.start('hook') - 0.5, pose: 'dodge_lean', expr: 'panic', dur: 0.05, ease: 'inout' },
        { t: S.c('hook', 'procurado'), pose: 'high_jump_arch', expr: 'scream', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'pisou'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'grama'), pose: 'land', expr: 'jaw_drop', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('hook'),
        S.c('hook', 'procurado'),
        S.c('hook', 'pisou'),
        S.c('hook', 'grama')
      ];
    },
    hud(S, t) {
      const s0 = S.start('hook');
      return {
        barTV: {
          badge: '5 ESTRELAS', badgeT: s0,
          label: 'PROCURADO', value: 'EXÉRCITO!',
          stars: 5, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tPro = S.c('hook', 'procurado'), tPis = S.c('hook', 'pisou'), tGra = S.c('hook', 'grama');
      const shake = 10 + hits(t, [{ t: s0, a: 26, d: 0.42 }, { t: tPro, a: 28, d: 0.36 }, { t: tGra, a: 24, d: 0.32 }]);

      // Ceu noturno de perseguicao com giroflex vermelho/azul JA EM t = 0.0s!
      fillScreen(ctx, vGrad(ctx, [[0, '#050816'], [0.48, '#0F172A'], [1, '#1E1B4B']]));
      drawStarsBg(ctx, 32, 760, t);
      drawSirenWash(ctx, t, 0.44);

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.04], [tPro, 1.12, eBack], [tGra, 1.08], [s1, 1.04]]),
        shake
      }, [
        { t: tPro, dur: 0.24, x: 520, y: 940, z: 1.18, shake: 14 },
        { t: tGra, dur: 0.22, x: 520, y: 960, z: 1.15, shake: 12 }
      ], t);

      speedLines(ctx, 500, 860, 28, 170, 1100, '#FF2E3B', 0.34, t * 1.6);
      drawCitySkyline(ctx, 1080, t * 240, true);

      // asfalto + faixa amarela passando rapido
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1075, W + 320, 920);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1075); ctx.lineTo(W + 160, 1075); ctx.stroke();
      ctx.fillStyle = '#FFD400';
      const stripeOff = (t * 620) % 180;
      for (let sx = -180; sx < W + 240; sx += 180) {
        ctx.fillRect(sx - stripeOff, 1215, 96, 16);
      }

      // helicoptero com holofote no alto JA EM t = 0.0s!
      drawHelicopter(ctx, 720 - Math.sin(t * 2.2) * 32, 600, 0.86, t, true, false);

      // viatura perseguindo Zeca pela esquerda JA EM t = 0.0s!
      drawPoliceCar(ctx, 210 + Math.sin(t * 6) * 14, 1140, 0.96, t, false);

      // Zeca disparando em panico com rastro smearTrail JA EM t = 0.0s!
      const zx = 610 + Math.sin(t * 14) * 14;
      const bounceY = Math.abs(Math.sin(t * 15)) * 34;
      const sq = B.squashPop(t, tPro, 0.28, 0.24);
      contactShadow(ctx, zx, 1215, 118, 0.38);
      root.FX.smearTrail(ctx, (c, k) => {
        drawZeca(c, st, {
          x: zx, y: pelvisFromFeet(1210 - bounceY, 1.02), scale: 1.02, squash: k === 0 ? sq : 1,
          rot: 0.14, t, wind: [-55, -12],
          rim: { color: Math.sin(t * 16) > 0 ? '#FF2E3B' : '#3B82F6', dir: [-1, -0.4] }
        });
      }, 3, 48, 0, 0.34);

      // selo comico "PISOU NA GRAMA!" quando revela o motivo absurdo!
      if (t >= tPis - 0.05) {
        const kP = eBack(clamp((t - (tPis - 0.05)) / 0.2, 0, 1));
        drawBalloon(ctx, 475, 535, 'PISOU NA GRAMA?!', kP, '#22C55E', '#FFFFFF', 42);
      }
      ctx.restore();

      // TITULO GIGANTE TV-LEGIVEL JA 100% VISIVEL EM t = 0.0s!
      drawHookTitle(ctx, 505, 420, t);
    }
  };

  // ----------------------------------------------------------------- 2. REGRA (PARQUE + PLACA + 1 ESTRELA!)
  SC.regra = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'placa'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('regra', 'acende'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('regra', 'hora'), pose: 'dodge_lean', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('regra', 'Zeca'),
        S.c('regra', 'placa'),
        S.c('regra', 'acende'),
        S.c('regra', 'estrela'),
        S.c('regra', 'hora')
      ];
    },
    hud(S, t) {
      const s0 = S.start('regra'), tAce = S.c('regra', 'acende');
      const on = t >= tAce;
      return {
        barTV: {
          badge: on ? '1 ESTRELA' : '0 ESTRELAS',
          badgeT: on ? tAce : s0,
          badgeBg: on ? '#FFD400' : '#2ED573',
          badgeCol: INK,
          label: 'CRIME NO PARQUE',
          value: on ? 'PISOU!' : 'PASSEIO',
          stars: on ? 1 : 0,
          alert: on
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const tPla = S.c('regra', 'placa'), tAce = S.c('regra', 'acende');
      const stepped = t >= tAce;

      // Parque ensolarado vibrante (contraste total com o hook noturno!)
      fillScreen(ctx, vGrad(ctx, [[0, '#0284C7'], [0.46, '#38BDF8'], [0.72, '#BAE6FD'], [1, '#16A34A']]));

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tAce, 1.1, eBack], [s1, 1.05]]),
        shake: hits(t, [{ t: tAce, a: 24, d: 0.35 }])
      }, [
        { t: tAce, dur: 0.24, x: 450, y: 900, z: 1.22, shake: 12 }
      ], t);

      // nuvens fofas com contorno externo limpo (sem circulos se cruzando!)
      for (const [cx, cy, r] of [[185, 515, 48], [790, 495, 52]]) {
        ctx.save(); ctx.translate(cx, cy);
        ctx.beginPath();
        ctx.moveTo(-r * 1.35, r * 0.45);
        ctx.bezierCurveTo(-r * 1.55, -r * 0.25, -r * 0.9, -r * 0.65, -r * 0.45, -r * 0.45);
        ctx.bezierCurveTo(-r * 0.2, -r * 1.15, r * 0.65, -r * 1.1, r * 0.72, -r * 0.38);
        ctx.bezierCurveTo(r * 1.35, -r * 0.45, r * 1.55, r * 0.25, r * 1.15, r * 0.45);
        ctx.closePath();
        outlined(ctx, '#FFFFFF', 5);
        ctx.restore();
      }
      for (const [tx, ty] of [[135, 895], [885, 880]]) {
        rr(ctx, tx - 22, ty, 44, 180, 8); outlined(ctx, '#78350F', 6);
        ctx.beginPath(); ctx.arc(tx, ty - 24, 92, 0, Math.PI * 2); outlined(ctx, '#15803D', 7);
      }

      // calcada a esquerda + gramado verde proibido a direita!
      ctx.fillStyle = '#CBD5E1'; ctx.fillRect(-160, 1055, 485, 920);
      ctx.fillStyle = '#22C55E'; ctx.fillRect(325, 1055, W, 920);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1055); ctx.lineTo(W + 160, 1055); ctx.moveTo(325, 1055); ctx.lineTo(325, 1980); ctx.stroke();

      // tufo de grama destacado onde o tenis do Zeca pisa!
      ctx.strokeStyle = '#15803D'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      for (let g = 0; g < 5; g++) {
        const gx = 375 + g * 24;
        const bend = stepped ? 18 : 0;
        ctx.beginPath(); ctx.moveTo(gx, 1215); ctx.quadraticCurveTo(gx + bend, 1170, gx + (g - 2) * 8 + bend, 1155 + bend * 0.7); ctx.stroke();
      }

      // PLACA GIGANTE "NAO PISE NA GRAMA" dentro da zona segura (x=535..865, y=615..780)!
      const signPop = eBack(clamp((t - (tPla - 0.2)) / 0.25, 0.84, 1));
      ctx.save(); ctx.translate(700, 698); ctx.scale(signPop, signPop);
      rr(ctx, -14, 72, 28, 360, 8); outlined(ctx, '#92400E', 6);
      rr(ctx, -165, -86, 330, 166, 20); outlined(ctx, '#F8FAFC', 7);
      rr(ctx, -151, -72, 302, 138, 14); ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 6; ctx.stroke();
      label(ctx, 'NÃO PISE', 0, -24, 50, '#DC2626');
      label(ctx, 'NA GRAMA!', 0, 32, 44, INK);
      ctx.restore();

      // Guarda do parque furioso surgindo a direita assim que Zeca pisa!
      if (t >= tAce - 0.1) {
        const gIn = eBack(clamp((t - (tAce - 0.1)) / 0.24, 0, 1));
        drawGuard(ctx, lerp(1100, 805, clamp(gIn, 0, 1.06)), 1100, 0.94, t, 'whistle');
      }

      // Zeca atravessando da calcada para a grama (limpo sem encostar na placa!)
      const zx = kf(t, [[s0, 245], [tPla, 305], [tAce, 418, eBack], [s1, 422]]);
      const sq = B.squashPop(t, tAce, 0.30, -0.24);
      contactShadow(ctx, zx, 1218, 122, 0.32);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1214, 1.0), scale: 1.0, squash: sq, t,
        look: stepped ? 1 : 0.4,
        rim: { color: stepped ? '#FFD400' : '#FFFFFF', dir: [0.6, -0.8] }
      });

      // ESTRELA DOURADA GIGANTE acendendo em cima do Zeca!
      if (stepped) {
        const sk = eBack(clamp((t - tAce) / 0.22, 0, 1));
        glow(ctx, zx, 615, 165 * sk, 'rgba(255,212,0,A)', 0.65);
        ctx.save(); ctx.translate(zx, 615); ctx.scale(sk, sk);
        HUD.drawStar(ctx, 0, 0, 68, '#FFD400', INK);
        ctx.restore();
        drawBalloon(ctx, 480, 425, '+1 ESTRELA NA HORA!', sk, '#FF2E3B', '#FFFFFF', 40);
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 3. DEGRAU 1 (2 ESTRELAS: VIATURAS + SKATE SMEAR!)
  SC.degrau_1 = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('degrau_1'), pose: 'crouch_charge', expr: 'determined', dur: 0.14, ease: 'back' },
        { t: S.c('degrau_1', 'viaturas'), pose: 'dodge_lean', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('degrau_1', 'salta'), pose: 'high_jump_arch', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('degrau_1', 'skate'), pose: 'soar_spread', expr: 'scream', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('degrau_1', 'Duas'),
        S.c('degrau_1', 'guarda'),
        S.c('degrau_1', 'viaturas'),
        S.c('degrau_1', 'bairro'),
        S.c('degrau_1', 'salta'),
        S.c('degrau_1', 'skate')
      ];
    },
    hud(S, t) {
      const s0 = S.start('degrau_1'), tVia = S.c('degrau_1', 'viaturas');
      return {
        barTV: {
          badge: '2 ESTRELAS', badgeT: s0,
          label: 'PERSEGUIÇÃO',
          value: t < tVia ? 'REFORÇO!' : 'VIATURAS!',
          stars: 2, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('degrau_1'), s1 = S.end('degrau_1');
      const tGua = S.c('degrau_1', 'guarda'), tVia = S.c('degrau_1', 'viaturas'), tSal = S.c('degrau_1', 'salta');
      const shake = 5 + hits(t, [{ t: tVia, a: 22, d: 0.35 }, { t: tSal, a: 26, d: 0.35 }]);

      // Fim de tarde alaranjado no bairro
      fillScreen(ctx, vGrad(ctx, [[0, '#312E81'], [0.42, '#C2410C'], [0.74, '#FB923C'], [1, '#1E293B']]));
      drawSirenWash(ctx, t, 0.3);

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tVia, 1.08], [tSal, 1.14, eBack], [s1, 1.06]]),
        shake
      }, [
        { t: tSal, dur: 0.26, x: 640, y: 860, z: 1.24, shake: 12 }
      ], t);

      speedLines(ctx, 520, 900, 22, 220, 1080, '#FEF08A', 0.25, 0);

      // casas coloridas do bairro passando em paralaxe
      const scroll = (t - s0) * 320;
      const houseCols = ['#F59E0B', '#EC4899', '#38BDF8', '#A855F7', '#22C55E'];
      for (let i = -1; i < 8; i++) {
        const hx = ((i * 240 - scroll) % 1920 + 1920) % 1920 - 260;
        rr(ctx, hx, 815, 200, 250, 10); outlined(ctx, houseCols[Math.abs(i) % houseCols.length], 6);
        ctx.beginPath(); ctx.moveTo(hx - 14, 820); ctx.lineTo(hx + 100, 725); ctx.lineTo(hx + 214, 820); ctx.closePath();
        outlined(ctx, '#7C2D12', 6);
        rr(ctx, hx + 35, 865, 52, 54, 6); outlined(ctx, '#FEF08A', 4);
        rr(ctx, hx + 115, 865, 52, 54, 6); outlined(ctx, '#FEF08A', 4);
      }

      // rua de asfalto + rampa/lombada amarela!
      ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1060, W + 320, 920);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-160, 1060); ctx.lineTo(W + 160, 1060); ctx.stroke();
      ctx.fillStyle = '#F8FAFC';
      const dash = (t * 580) % 170;
      for (let dx = -170; dx < W + 200; dx += 170) ctx.fillRect(dx - dash, 1185, 88, 14);

      // rampa de skate surgindo perto de tSal!
      const rampX = kf(t, [[s0, 1180], [tSal - 0.1, 610], [s1, 340]]);
      ctx.beginPath(); ctx.moveTo(rampX - 110, 1235); ctx.lineTo(rampX + 75, 1145); ctx.lineTo(rampX + 75, 1235); ctx.closePath();
      outlined(ctx, '#FFD400', 6);

      // Guarda chamando reforco no radio no inicio, depois viaturas entrando com tudo!
      if (t < tVia + 0.15) {
        const gX = lerp(230, -140, clamp((t - (tVia - 0.2)) / 0.35, 0, 1));
        drawGuard(ctx, gX, 1110, 0.94, t, 'radio');
        if (t >= tGua - 0.05 && t < tVia) {
          drawBalloon(ctx, 290, 740, 'REFORÇO JÁ!', eBack(clamp((t - tGua) / 0.2, 0, 1)), '#FFD400', INK, 38);
        }
      }
      if (t >= tVia - 0.15) {
        const carIn = eOut(clamp((t - (tVia - 0.15)) / 0.45, 0, 1));
        drawPoliceCar(ctx, lerp(-240, 175, carIn), 1120, 0.78, t, false);
        drawPoliceCar(ctx, lerp(-360, 295, carIn), 1180, 0.92, t + 0.2, false);
      }

      // Zeca no SKATE saltando alto com rastro FX.smearTrail + Beto.squashPop!
      const jumpK = clamp((t - tSal) / 0.85, 0, 1);
      const jumpArc = Math.sin(jumpK * Math.PI) * 245;
      const zx = kf(t, [[s0, 560], [tVia, 640], [tSal, 660], [s1, 700]]);
      const zFeet = 1205 - jumpArc;
      const skateRot = jumpK > 0 && jumpK < 1 ? -0.28 * Math.sin(jumpK * Math.PI * 2) : -0.05;
      const sq = B.squashPop(t, tSal, 0.34, 0.28);

      contactShadow(ctx, zx, 1230, lerp(128, 66, jumpArc / 245), 0.34);
      root.FX.smearTrail(ctx, (c, k) => {
        drawSkateboard(c, zx, zFeet + 16, 0.94, skateRot, t);
        drawZeca(c, st, {
          x: zx, y: pelvisFromFeet(zFeet, 0.98), scale: 0.98, squash: k === 0 ? sq : 1,
          rot: skateRot * 0.65, t, wind: [-62, jumpArc > 30 ? 22 : -8],
          rim: { color: '#FFD400', dir: [0.5, -1] }
        });
      }, 3, 56, jumpArc > 30 ? -14 : 0, 0.36);

      if (t >= tSal - 0.04) {
        drawBalloon(ctx, 480, 445, 'FUGA DE SKATE!', eBack(clamp((t - tSal) / 0.2, 0, 1)), '#FFD400', INK, 42);
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 4. QUEBRA 15s (TROCA DE GENERO: PLANTAO AO VIVO + LIP-SYNC!)
  SC.quebra_15s = {
    transition: 'zoom_through',
    keys(S) {
      return [
        { t: S.start('quebra_15s'), pose: 'shock_closeup', expr: 'shock', dur: 0.12, ease: 'back' },
        { t: S.c('quebra_15s', 'vilão'), pose: 'shrug_question', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('quebra_15s', 'grita'), pose: 'point_hook', expr: 'scream', dur: 0.12, ease: 'back' },
        { t: S.c('quebra_15s', 'grama'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('quebra_15s', 'Plantão'),
        S.c('quebra_15s', 'jornal'),
        S.c('quebra_15s', 'vilão'),
        S.c('quebra_15s', 'Zeca'),
        S.c('quebra_15s', 'foi'),
        S.c('quebra_15s', 'grama')
      ];
    },
    hud(S, t) {
      const s0 = S.start('quebra_15s'), tFoi = S.c('quebra_15s', 'foi');
      return {
        barTV: {
          badge: 'AO VIVO', badgeT: s0, badgeBg: '#FF2E3B', badgeCol: '#FFFFFF',
          label: 'PLANTÃO NA TV',
          value: t < tFoi ? 'VILÃO?!' : 'FOI GRAMA!',
          stars: 2, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('quebra_15s'), s1 = S.end('quebra_15s');
      const tVil = S.c('quebra_15s', 'vilão'), tZec = S.c('quebra_15s', 'Zeca'), tFoi = S.c('quebra_15s', 'foi'), tGra = S.c('quebra_15s', 'grama');
      const isZecaShot = t >= tZec - 0.05;

      if (!isZecaShot) {
        // BEAT 1: ESTUDIO DE TELEJORNAL AO VIVO + HELICOPTERO DA TV NO MONITOR!
        fillScreen(ctx, vGrad(ctx, [[0, '#0B1120'], [0.45, '#1E3A8A'], [1, '#0F172A']]));

        ctx.save();
        applyCam(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tVil, 1.07, eBack], [tZec, 1.05]]), shake: hits(t, [{ t: s0, a: 20, d: 0.3 }, { t: tVil, a: 16, d: 0.28 }]) }, [
          { t: tVil, dur: 0.24, x: 640, y: 650, z: 1.18, shake: 10 }
        ], t);

        // grade luminosa de estudio de noticias
        ctx.strokeStyle = 'rgba(56,189,248,0.22)'; ctx.lineWidth = 3;
        for (let gx = 0; gx <= W; gx += 72) { ctx.beginPath(); ctx.moveTo(gx, 300); ctx.lineTo(gx, 1300); ctx.stroke(); }
        for (let gy = 300; gy <= 1300; gy += 72) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

        // Telao de fundo com foto de procurado + helicoptero da TV (x=420..885, y=455..805)
        rr(ctx, 420, 455, 465, 350, 20); outlined(ctx, '#0F172A', 7);
        rr(ctx, 434, 469, 437, 244, 12); outlined(ctx, '#7F1D1D', 4);
        drawHelicopter(ctx, 750, 540, 0.56, t, true, true);
        // retrato dramatico do Zeca no telao
        ctx.save(); rr(ctx, 444, 479, 210, 224, 10); ctx.clip();
        ctx.fillStyle = '#1E293B'; ctx.fillRect(444, 479, 210, 224);
        drawZeca(ctx, { pose: B.POSES.shock_closeup, expr: B.EXPR.bug_eyes, blinkBoost: 0 }, { x: 548, y: 770, scale: 1.05, t });
        ctx.restore();
        rr(ctx, 444, 479, 210, 224, 10); ctx.lineWidth = 5; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        label(ctx, 'VILÃO SUPREMO', 652, 756, 44, '#FFD400');

        // Ancora de telejornal exagerado na bancada (rosto 100% livre e visivel!)
        drawNewsAnchor(ctx, 235, 975, 1.08, t);
        // bancada de noticias futurista
        rr(ctx, 56, 975, 840, 200, 22); outlined(ctx, '#1D4ED8', 7);
        rr(ctx, 84, 1000, 784, 40, 10); outlined(ctx, '#EF4444', 4);
        label(ctx, 'JORNAL DO CAOS  24H', 476, 1106, 48, '#FFFFFF');
        ctx.restore();

        // Tarja vermelha de plantao em espaco de tela (limpa abaixo do barTV y=306 e acima do estudio!)
        const recOn = Math.sin(t * 10) > -0.2;
        rr(ctx, 62, 340, 830, 74, 18); outlined(ctx, '#DC2626', 6);
        ctx.beginPath(); ctx.arc(106, 377, 14, 0, Math.PI * 2);
        ctx.fillStyle = recOn ? '#FFD400' : '#7F1D1D'; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        label(ctx, 'PLANTÃO: PERIGO NA GRAMA!', 505, 379, 42, '#FFFFFF');
        return;
      }

      // BEAT 2: CORTE PRO CLOSE-UP DO ZECA NA RUA COM LIP-SYNC GRITANDO "FOI SO A GRAMA!"
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#1E3A8A'], [1, '#334155']]));
      drawSirenWash(ctx, t, 0.36);

      ctx.save();
      root.FX.punchIn(ctx, t, tFoi, 0.28, 520, 840, 1.18);
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[tZec, 1.02], [tGra, 1.09, eBack], [s1, 1.05]]),
        shake: hits(t, [{ t: tFoi, a: 18, d: 0.3 }, { t: tGra, a: 24, d: 0.35 }])
      }, [], t);

      speedLines(ctx, 500, 900, 32, 180, 1080, '#FFD400', 0.34, t * 2.1);

      // microfone de reporter entrando pela esquerda apontado pro Zeca!
      ctx.save(); ctx.translate(215, 995); ctx.rotate(-0.42);
      rr(ctx, -18, 0, 36, 175, 10); outlined(ctx, '#334155', 6);
      rr(ctx, -38, -54, 76, 62, 14); outlined(ctx, '#EF4444', 6);
      ctx.beginPath(); ctx.arc(0, -70, 30, 0, Math.PI * 2); outlined(ctx, '#0F172A', 6);
      ctx.restore();

      // Zeca falando direto para a camera com lipSync: true + squashPop (pes bem acima da legenda!)
      const sq = B.squashPop(t, tFoi, 0.30, 0.24);
      drawZeca(ctx, st, {
        x: 525, y: 1015, scale: 1.28, squash: sq, t,
        lipSync: t >= tFoi ? true : false,
        rim: { color: '#38BDF8', dir: [-1, -0.5] }
      });

      // balao de grito direto do Zeca
      if (t >= tFoi - 0.04) {
        const bk = eBack(clamp((t - (tFoi - 0.04)) / 0.18, 0, 1));
        drawBalloon(ctx, 490, 470, 'FOI SÓ A GRAMA!', bk, '#FFD400', INK, 52);
      }
      ctx.restore();

      // Enquadramento fixo de camera de TV (cantoneiras brancas em espaco de tela dentro da zona segura!)
      ctx.save();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.lineCap = 'square';
      ctx.beginPath();
      ctx.moveTo(64, 412); ctx.lineTo(64, 348); ctx.lineTo(128, 348);
      ctx.moveTo(890, 412); ctx.lineTo(890, 348); ctx.lineTo(826, 348);
      ctx.moveTo(64, 1188); ctx.lineTo(64, 1252); ctx.lineTo(128, 1252);
      ctx.moveTo(890, 1188); ctx.lineTo(890, 1252); ctx.lineTo(826, 1252);
      ctx.stroke();
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 5. MONTAGEM (3 MICRO-CORTES: 3, 4 E 5 ESTRELAS!)
  SC.montagem = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('montagem'), pose: 'dodge_lean', expr: 'panic', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'helicóptero'), pose: 'look_down', expr: 'shock', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', '4'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'padaria'), pose: 'crouch_charge', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('montagem', '5'), pose: 'high_jump_arch', expr: 'scream', dur: 0.10, ease: 'back' },
        { t: S.c('montagem', 'caça'), pose: 'freefall_scream', expr: 'bug_eyes', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('montagem', '3'),
        S.c('montagem', 'bloqueio'),
        S.c('montagem', 'helicóptero'),
        S.c('montagem', '4'),
        S.c('montagem', 'SWAT'),
        S.c('montagem', 'padaria'),
        S.c('montagem', '5'),
        S.c('montagem', 'tanque'),
        S.c('montagem', 'caça'),
        S.c('montagem', 'céu')
      ];
    },
    hud(S, t) {
      const s0 = S.start('montagem'), t4 = S.c('montagem', '4'), t5 = S.c('montagem', '5');
      if (t < t4) {
        return {
          barTV: { badge: '3 ESTRELAS', badgeT: s0, label: 'ESCALA DE CAOS', value: 'BLOQUEIO!', stars: 3, alert: true }
        };
      }
      if (t < t5) {
        return {
          barTV: { badge: '4 ESTRELAS', badgeT: t4, label: 'ESCALA DE CAOS', value: 'SWAT!', stars: 4, alert: true }
        };
      }
      return {
        barTV: { badge: '5 ESTRELAS', badgeT: t5, label: 'NÍVEL MÁXIMO', value: 'EXÉRCITO!', stars: 5, alert: true },
        alert: { t0: t5, text: 'ALERTA TOTAL: 5 ESTRELAS!', y: 332 }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('montagem'), s1 = S.end('montagem');
      const tHel = S.c('montagem', 'helicóptero');
      const t4 = S.c('montagem', '4'), tSwat = S.c('montagem', 'SWAT');
      const t5 = S.c('montagem', '5'), tTan = S.c('montagem', 'tanque'), tCac = S.c('montagem', 'caça');

      // MICRO-CORTE 1: 3 ESTRELAS (BLOQUEIO NA AVENIDA + HELICOPTERO!)
      if (t < t4) {
        fillScreen(ctx, vGrad(ctx, [[0, '#0B1120'], [0.55, '#1E293B'], [1, '#0F172A']]));
        drawSirenWash(ctx, t, 0.42);
        ctx.save();
        applyCam(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.02], [tHel, 1.12, eBack]]), shake: 6 + hits(t, [{ t: s0, a: 24, d: 0.3 }, { t: tHel, a: 20, d: 0.3 }]) }, [
          { t: tHel, dur: 0.22, x: 540, y: 660, z: 1.2, shake: 10 }
        ], t);

        drawCitySkyline(ctx, 1020, 40, true);
        ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1020, W + 320, 960);

        // barreira de viaturas + cavaletes listrados bloqueando a avenida!
        drawPoliceCar(ctx, 210, 1040, 0.85, t, false);
        drawPoliceCar(ctx, 740, 1040, 0.85, t + 0.3, true);
        for (const bx of [375, 575]) {
          rr(ctx, bx - 85, 1035, 170, 46, 8); outlined(ctx, '#FFD400', 6);
          ctx.fillStyle = INK;
          for (let k = -68; k <= 52; k += 40) ctx.fillRect(bx + k, 1040, 18, 36);
          rr(ctx, bx - 68, 1081, 14, 52, 4); outlined(ctx, '#64748B', 4);
          rr(ctx, bx + 54, 1081, 14, 52, 4); outlined(ctx, '#64748B', 4);
        }

        // helicoptero enorme descendo acima da avenida com holofote!
        const helY = kf(t, [[s0, 430], [tHel, 585, eBack]]);
        drawHelicopter(ctx, 495, helY, 1.08, t, false, false);

        // Zeca freiando assustado no meio da avenida!
        contactShadow(ctx, 480, 1240, 120, 0.38);
        drawZeca(ctx, st, {
          x: 480, y: pelvisFromFeet(1235, 1.0), scale: 1.0,
          squash: B.squashPop(t, s0, 0.28, -0.22), t,
          rim: { color: '#FEF08A', dir: [0, -1] }
        });
        pill(ctx, 477, 420, 560, 74, '#0B0F19', '#FFD400', 'BLOQUEIO NA AVENIDA!', '#FFD400', 42);
        ctx.restore();
        return;
      }

      // MICRO-CORTE 2: 4 ESTRELAS (SWAT DESCENDO DE CORDA NA PADARIA!)
      if (t < t5) {
        fillScreen(ctx, vGrad(ctx, [[0, '#451A03'], [0.55, '#92400E'], [1, '#78350F']]));
        ctx.save();
        applyCam(ctx, { x: 540, y: 960, z: kf(t, [[t4, 1.02], [tSwat, 1.1, eBack]]), shake: 6 + hits(t, [{ t: t4, a: 28, d: 0.3 }, { t: tSwat, a: 24, d: 0.35 }]) }, [
          { t: tSwat, dur: 0.24, x: 480, y: 840, z: 1.18, shake: 12 }
        ], t);

        // paredes quentes da padaria + claraboia quebrada no teto abaixo da placa!
        ctx.fillStyle = '#FEF3C7'; ctx.fillRect(-120, 520, W + 240, 720);
        // abertura escura da claraboia quebrada no teto (y=515) de onde descem as cordas!
        rr(ctx, 130, 502, 710, 36, 10); outlined(ctx, '#0F172A', 6);
        // placa PADARIA dentro da zona segura, totalmente livre acima da claraboia!
        pill(ctx, 480, 425, 520, 82, '#78350F', '#FFD400', 'PADARIA DO BAIRRO', '#FFD400', 44);
        // prateleira de paes ao fundo
        rr(ctx, 90, 760, 780, 26, 8); outlined(ctx, '#92400E', 5);
        for (let px = 155; px <= 785; px += 126) {
          ctx.beginPath(); ctx.ellipse(px, 738, 46, 22, -0.1, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 5);
        }

        // Zeca escondido ATRAS do balcao segurando uma baguete!
        const zx = 485;
        drawZeca(ctx, st, {
          x: zx, y: pelvisFromFeet(1200, 1.0), scale: 1.0,
          squash: B.squashPop(t, tSwat, 0.28, 0.24), t,
          rim: { color: '#FEF08A', dir: [0, -1] }
        });
        // baguete dourada na mao
        ctx.save(); ctx.translate(zx + 96, 965); ctx.rotate(0.42);
        ctx.beginPath(); ctx.ellipse(0, 0, 62, 20, 0, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 5);
        ctx.restore();

        // balcao da padaria NA FRENTE das pernas do Zeca (fisicamente encaixado!)
        rr(ctx, 64, 1050, 830, 225, 20); outlined(ctx, '#B45309', 7);
        rr(ctx, 96, 1082, 766, 94, 12); outlined(ctx, '#E0F2FE', 5);
        // pao de queijo na vitrine
        for (let pq = 165; pq <= 785; pq += 95) {
          ctx.beginPath(); ctx.arc(pq, 1146, 22, 0, Math.PI * 2); outlined(ctx, '#FACC15', 4);
        }

        // 3 agentes SWAT descendo rapido de corda pela claraboia (ropeTopY = 520, zero choque com placa!)
        const dropK = eOut(clamp((t - (t4 + 0.06)) / 0.52, 0, 1));
        const agents = [
          [210, lerp(590, 860, dropK)],
          [485, lerp(560, 745, dropK)],
          [760, lerp(590, 870, dropK)]
        ];
        for (let i = 0; i < agents.length; i++) {
          const ax = agents[i][0], ay = agents[i][1];
          root.FX.smearTrail(ctx, (c) => {
            drawSwatAgent(c, ax, ay, 0.86, 520);
          }, 2, 0, dropK < 0.92 ? 40 : 0, 0.28);
        }

        // cacos de vidro da claraboia caindo
        ctx.fillStyle = '#BAE6FD'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
          const gx = 160 + i * 62;
          const gy = 525 + ((t - t4) * (460 + hash(i * 19) * 240));
          if (gy < 1220) {
            ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + 18, gy + 10); ctx.lineTo(gx + 6, gy + 26); ctx.closePath();
            ctx.fill(); ctx.stroke();
          }
        }
        ctx.restore();
        return;
      }

      // MICRO-CORTE 3: 5 ESTRELAS (TANQUE NA ESQUINA + CACA SUPERSONICO NO CEU!)
      fillScreen(ctx, vGrad(ctx, [[0, '#450A0A'], [0.46, '#DC2626'], [0.8, '#F97316'], [1, '#1E293B']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[t5, 1.04], [tTan, 1.12, eBack], [tCac, 1.16, eBack], [s1, 1.08]]),
        shake: 10 + hits(t, [{ t: t5, a: 30, d: 0.35 }, { t: tTan, a: 28, d: 0.35 }, { t: tCac, a: 32, d: 0.4 }])
      }, [
        { t: tTan, dur: 0.24, x: 380, y: 1020, z: 1.22, shake: 14 },
        { t: tCac, dur: 0.24, x: 540, y: 660, z: 1.24, shake: 16 }
      ], t);

      speedLines(ctx, 520, 860, 32, 180, 1120, '#FFD400', 0.4, t * 2.4);
      drawCitySkyline(ctx, 1080, 120, true);
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1075, W + 320, 920);

      // CACA SUPERSONICO rasgando o ceu com smearTrail!
      const jetK = clamp((t - (tCac - 0.35)) / 1.15, 0, 1.3);
      const jetX = lerp(-180, 1220, jetK);
      const jetY = 610 - jetK * 95;
      root.FX.smearTrail(ctx, (c) => {
        drawFighterJet(c, jetX, jetY, 1.08, t);
      }, 3, 72, -10, 0.36);

      // TANQUE MILITAR gigante entrando pela esquerda!
      const tankIn = eOut(clamp((t - (t5 - 0.05)) / 0.55, 0, 1));
      drawTank(ctx, lerp(-260, 265, tankIn), 1145, 1.05, t);

      // Zeca fugindo desesperado na direita!
      const zx = 720 + Math.sin(t * 18) * 14;
      contactShadow(ctx, zx, 1225, 115, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1218 - Math.abs(Math.sin(t * 16)) * 36, 0.98), scale: 0.98,
        squash: B.squashPop(t, tTan, 0.28, 0.24), rot: 0.14, t,
        rim: { color: '#FFD400', dir: [-1, -0.5] }
      });
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 6. FALSA SAIDA (BARBEARIA -> MESMO MOLETOM + BIGODE CAI!)
  SC.falsa_saida = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('falsa_saida'), pose: 'dodge_lean', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'sai'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('falsa_saida', 'vermelho'), pose: 'shrug_question', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('falsa_saida', 'bigode'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('falsa_saida', 'cai'), pose: 'land', expr: 'dizzy', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('falsa_saida', 'entra'),
        S.c('falsa_saida', 'zerar'),
        S.c('falsa_saida', 'sai'),
        S.c('falsa_saida', 'vermelho'),
        S.c('falsa_saida', 'bigode'),
        S.c('falsa_saida', 'cai')
      ];
    },
    hud(S, t) {
      const s0 = S.start('falsa_saida');
      const tZer = S.c('falsa_saida', 'zerar'), tVer = S.c('falsa_saida', 'vermelho');
      const inShop = t >= tZer && t < tVer;
      const busted = t >= tVer;
      return {
        barTV: {
          badge: inShop ? '0 ESTRELAS' : '5 ESTRELAS',
          badgeT: inShop ? tZer : (busted ? tVer : s0),
          badgeBg: inShop ? '#2ED573' : '#FF2E3B',
          badgeCol: inShop ? INK : '#FFFFFF',
          label: 'DISFARCE GENIAL',
          value: inShop ? 'ZEROU?!' : (busted ? 'DESCOBERTO!' : 'BARBEARIA'),
          stars: inShop ? 0 : 5,
          alert: busted
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('falsa_saida'), s1 = S.end('falsa_saida');
      const tEnt = S.c('falsa_saida', 'entra'), tZer = S.c('falsa_saida', 'zerar');
      const tSai = S.c('falsa_saida', 'sai'), tVer = S.c('falsa_saida', 'vermelho');
      const tBig = S.c('falsa_saida', 'bigode'), tCai = S.c('falsa_saida', 'cai');

      // Congelamento comico breve (freezeFrame) bem na hora que o bigode solta!
      const tf = root.FX.freezeFrame(t, tBig + 0.04, 0.16);
      const busted = t >= tVer;

      fillScreen(ctx, vGrad(ctx, busted
        ? [[0, '#1E1B4B'], [0.55, '#7F1D1D'], [1, '#0F172A']]
        : [[0, '#0F172A'], [0.52, '#1E3A8A'], [1, '#1E293B']]));
      if (busted) drawSirenWash(ctx, t, 0.42);

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(tf, [[s0, 1.0], [tSai, 1.08], [tBig, 1.18, eBack], [s1, 1.1]]),
        shake: hits(t, [{ t: tVer, a: 26, d: 0.32 }, { t: tBig, a: 24, d: 0.3 }])
      }, [
        { t: tVer, dur: 0.24, x: 485, y: 1020, z: 1.24, shake: 12 },
        { t: tBig, dur: 0.22, x: 485, y: 840, z: 1.28, shake: 10 }
      ], tf);

      // calcada
      ctx.fillStyle = '#475569'; ctx.fillRect(-160, 1185, W + 320, 820);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-160, 1185); ctx.lineTo(W + 160, 1185); ctx.stroke();

      // Fachada da BARBEARIA (x=135..825, y=490..1185)
      rr(ctx, 135, 535, 690, 650, 22); outlined(ctx, '#F8FAFC', 8);
      // toldo listrado vermelho e branco
      for (let i = 0; i < 8; i++) {
        rr(ctx, 130 + i * 87.5, 525, 88, 72, 10);
        outlined(ctx, i % 2 === 0 ? '#EF4444' : '#FFFFFF', 5);
      }
      // placa BARBEARIA dentro da zona segura
      pill(ctx, 480, 465, 540, 84, '#0B0F19', '#38BDF8', 'BARBEARIA 0 ESTRELAS', '#FFD400', 40);

      // postes giratorios nos dois lados da porta!
      drawBarberPole(ctx, 215, 895, 250, tf);
      drawBarberPole(ctx, 745, 895, 250, tf);

      // porta central da barbearia
      rr(ctx, 355, 700, 250, 485, 16); outlined(ctx, '#0F172A', 7);
      rr(ctx, 378, 724, 204, 210, 10); outlined(ctx, '#38BDF8', 5);

      if (t < tSai) {
        // Zeca entrando voando na barbearia + nuvem de corte de cabelo!
        if (t < tZer) {
          const inK = eIn(clamp((t - tEnt) / Math.max(0.25, tZer - tEnt), 0, 1));
          const zx = lerp(110, 470, inK);
          root.FX.smearTrail(ctx, (c) => {
            drawZeca(c, st, { x: zx, y: pelvisFromFeet(1200, 0.96), scale: 0.96, rot: 0.14, t: tf });
          }, 3, 44, 0, 0.34);
        } else {
          // nuvem cartoon de corte + tesoura pulando na porta!
          const scC = 1 + 0.1 * Math.sin(tf * 26);
          ctx.save(); ctx.translate(480, 910); ctx.scale(scC, scC);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * Math.PI * 2 + tf * 5;
            ctx.beginPath(); ctx.arc(Math.cos(a) * 68, Math.sin(a) * 52, 54, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 6);
          }
          label(ctx, 'VAPT! VUPT!', 0, 6, 44, '#EF4444');
          ctx.restore();
        }
      } else {
        // Zeca sai todo confiante... com o MESMO MOLETOM VERMELHO + bigode falso!
        const outK = eBack(clamp((t - tSai) / 0.24, 0, 1));
        const zx = 435;
        const zScale = 1.04 * clamp(outK, 0.4, 1.04);
        const zy = pelvisFromFeet(1218, zScale);
        const sq = B.squashPop(t, tBig, 0.32, 0.28);

        contactShadow(ctx, zx, 1222, 130, 0.36);
        drawZeca(ctx, st, {
          x: zx, y: zy, scale: zScale, squash: sq, t: tf,
          rim: { color: busted ? '#FF2E3B' : '#FFD400', dir: [0, -1] }
        });

        // Posicao do bigode falso: colado no rosto ate tBig, depois caindo limpo na frente!
        const headCenterY = zy - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * zScale;
        const mustBaseY = headCenterY + 26 * zScale;
        if (t < tBig) {
          drawFakeMustache(ctx, zx, mustBaseY, 1.05, 0);
        } else {
          const dropK = clamp((t - tBig) / 0.65, 0, 1);
          const my = dropK < 0.55
            ? lerp(mustBaseY + 34, 1208, eIn(dropK / 0.55))
            : 1208 - Math.abs(Math.sin(((dropK - 0.55) / 0.45) * Math.PI * 1.5)) * 88 * (1 - (dropK - 0.55) / 0.45);
          const mx = zx + 26 + dropK * 70;
          drawFakeMustache(ctx, mx, my, 1.08, dropK * 2.6);
          drawBalloon(ctx, 235, 725, 'BOING!', eBack(clamp((t - tBig) / 0.18, 0, 1)), '#FFD400', INK, 46);
        }

        // Tag vermelha + seta apontando pro MOLETOM VERMELHO sem cobrir o Zeca!
        if (t >= tVer - 0.05) {
          const tagK = eBack(clamp((t - (tVer - 0.05)) / 0.2, 0, 1));
          ctx.save(); ctx.translate(715, 765); ctx.scale(tagK, tagK);
          // seta amarela apontando pro moletom do Zeca (a esquerda-baixo)
          ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-125, 36); ctx.lineTo(-195, 135); ctx.stroke();
          ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 8; ctx.stroke();
          pill(ctx, 0, 0, 344, 74, '#FF2E3B', '#FFD400', 'MESMO MOLETOM!', '#FFFFFF', 36);
          ctx.restore();
        }
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 7. SILENCIO TWIST (BECO + HOLOFOTES + LASERS + FREEZEFRAME!)
  SC.silencio_twist = {
    transition: 'zoom_through',
    keys(S) {
      return [
        { t: S.start('silencio_twist'), pose: 'freezing_hug', expr: 'panic', dur: 0.14, ease: 'inout' },
        { t: S.c('silencio_twist', 'holofotes'), pose: 'shock_closeup', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('silencio_twist', 'lasers'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('silencio_twist', 'ninguém'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.12, ease: 'inout' }
      ];
    },
    ev(S) {
      return [
        S.c('silencio_twist', 'beco'),
        S.c('silencio_twist', 'holofotes'),
        S.c('silencio_twist', 'lasers'),
        S.c('silencio_twist', 'ninguém'),
        S.c('silencio_twist', 'respira')
      ];
    },
    hud(S) {
      const s0 = S.start('silencio_twist');
      return {
        barTV: {
          badge: '5 ESTRELAS', badgeT: s0,
          label: 'SEM SAÍDA', value: 'ENCURRALADO',
          stars: 5, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('silencio_twist'), s1 = S.end('silencio_twist');
      const tHol = S.c('silencio_twist', 'holofotes');
      const tLas = S.c('silencio_twist', 'lasers');
      const tRes = S.c('silencio_twist', 'respira');

      // FX.freezeFrame trava o tempo no suspense maximo antes do silencio_pre!
      const tf = root.FX.freezeFrame(t, tRes, 0.24);

      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.6, '#0F172A'], [1, '#09090B']]));

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 950,
        z: kf(tf, [[s0, 1.0], [tLas, 1.12], [tRes, 1.24, eIn], [s1, 1.24]]),
        shake: t >= tRes ? 0 : (t >= tLas ? 4.5 : 2)
      }, [
        { t: tLas, dur: 0.20, x: 520, y: 920, z: 1.16, shake: 8 }
      ], tf);

      // Muro de tijolos sem saida no beco escuro!
      ctx.fillStyle = '#1E1B24'; ctx.fillRect(150, 420, 780, 820);
      ctx.strokeStyle = '#09090B'; ctx.lineWidth = 5;
      for (let row = 0; row < 16; row++) {
        const by = 440 + row * 50;
        ctx.beginPath(); ctx.moveTo(150, by); ctx.lineTo(930, by); ctx.stroke();
        const off = (row % 2) * 44;
        for (let bx = 150 + off; bx < 930; bx += 88) {
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by + 50); ctx.stroke();
        }
      }
      // paredes laterais em perspectiva
      ctx.beginPath(); ctx.moveTo(-140, 260); ctx.lineTo(150, 420); ctx.lineTo(150, 1240); ctx.lineTo(-140, 1520); ctx.closePath(); outlined(ctx, '#0F172A', 7);
      ctx.beginPath(); ctx.moveTo(1220, 260); ctx.lineTo(930, 420); ctx.lineTo(930, 1240); ctx.lineTo(1220, 1520); ctx.closePath(); outlined(ctx, '#0F172A', 7);
      ctx.fillStyle = '#09090B'; ctx.fillRect(-160, 1240, W + 320, 740);

      // 3 HOLOFOTES brancos convergindo no Zeca!
      const spotK = clamp((tf - (tHol - 0.15)) / 0.24, 0.25, 1);
      ctx.save();
      ctx.globalAlpha = 0.24 * spotK;
      ctx.fillStyle = '#F8FAFC';
      for (const sx of [60, 520, 980]) {
        ctx.beginPath(); ctx.moveTo(sx, 240); ctx.lineTo(520 + 185, 1245); ctx.lineTo(520 - 185, 1245); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
      glow(ctx, 520, 1020, 260, 'rgba(255,255,255,A)', 0.26 * spotK);

      // Zeca colado no muro tremendo!
      const shiverX = t >= tRes ? 0 : Math.sin(tf * 56) * 4;
      contactShadow(ctx, 520, 1242, 130, 0.45);
      drawZeca(ctx, st, {
        x: 520 + shiverX, y: pelvisFromFeet(1238, 1.06), scale: 1.06, t: tf,
        rim: { color: '#FFFFFF', dir: [0, -1] }
      });

      // 9 LASERS VERMELHOS mirando no Zeca!
      if (t >= tLas - 0.08) {
        const lasK = clamp((tf - (tLas - 0.08)) / 0.26, 0, 1);
        const targets = [
          [520, 845], [492, 875], [548, 882], [516, 940], [478, 990],
          [555, 985], [520, 1030], [495, 1075], [545, 1065]
        ];
        const origins = [
          [-40, 420], [-40, 680], [-40, 960], [220, 260], [520, 220],
          [840, 260], [1120, 440], [1120, 720], [1120, 990]
        ];
        ctx.save();
        for (let i = 0; i < targets.length; i++) {
          const ox = origins[i][0], oy = origins[i][1];
          const tx = targets[i][0] + Math.sin(tf * 8 + i) * 5;
          const ty = targets[i][1] + Math.cos(tf * 9 + i) * 5;
          const cx = lerp(ox, tx, lasK), cy = lerp(oy, ty, lasK);
          ctx.strokeStyle = 'rgba(255,46,59,0.72)'; ctx.lineWidth = 4;
          ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(cx, cy); ctx.stroke();
          if (lasK > 0.85) {
            glow(ctx, tx, ty, 24, 'rgba(255,46,59,A)', 0.85);
            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath(); ctx.arc(tx, ty, 5.5, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();
      }

      if (t >= tRes - 0.05) {
        pill(ctx, 480, 445, 480, 74, '#0B0F19', '#FF2E3B', 'SILÊNCIO TOTAL...', '#FFFFFF', 42);
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 8. PAYOFF (IMPACT FRAME + GENERAL + FOTO DA FOLHA + MULTA R$ 2!)
  SC.payoff = {
    transition: 'impact_bw',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'shock', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'foto'), pose: 'look_down', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'multa'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'reais'), pose: 'shrug_question', expr: 'jaw_drop', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'megafone'),
        S.c('payoff', 'foto'),
        S.c('payoff', 'folha'),
        S.c('payoff', 'multa'),
        S.c('payoff', '2'),
        S.c('payoff', 'reais')
      ];
    },
    hud(S, t) {
      const s0 = S.start('payoff'), tMul = S.c('payoff', 'multa');
      const fined = t >= tMul;
      return {
        barTV: {
          badge: fined ? 'MULTA!' : '5 ESTRELAS',
          badgeT: fined ? tMul : s0,
          badgeBg: fined ? '#FFD400' : '#FF2E3B',
          badgeCol: fined ? INK : '#FFFFFF',
          label: 'VEREDITO FINAL',
          value: fined ? 'R$ 2,00!' : 'CRIME?!',
          stars: fined ? 0 : 5,
          alert: !fined
        },
        alert: fined ? { t0: tMul, text: 'TUDO ISSO POR 2 REAIS!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tMeg = S.c('payoff', 'megafone'), tFot = S.c('payoff', 'foto');
      const tMul = S.c('payoff', 'multa'), tRea = S.c('payoff', 'reais');

      // IMPACT FRAME P&B de 2 quadros no corte do drop!
      if (root.FX.impactFrame(ctx, t, s0, 2)) return;

      const fined = t >= tMul;
      fillScreen(ctx, vGrad(ctx, fined
        ? [[0, '#1E1B4B'], [0.48, '#B45309'], [1, '#0F172A']]
        : [[0, '#0F172A'], [0.55, '#1E293B'], [1, '#09090B']]));

      ctx.save();
      root.FX.punchIn(ctx, t, tFot, 0.24, 340, 640, 1.18);
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.06], [tFot, 1.04], [tMul, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 28, d: 0.35 }, { t: tFot, a: 20, d: 0.28 }, { t: tMul, a: 32, d: 0.42 }, { t: tRea, a: 20, d: 0.3 }])
      }, [
        { t: tMul, dur: 0.26, x: 520, y: 820, z: 1.2, shake: 14 }
      ], t);

      if (fined) speedLines(ctx, 500, 860, 28, 180, 1100, '#FFD400', 0.36, t * 1.4);

      // piso do beco iluminado
      ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1195, W + 320, 800);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-160, 1195); ctx.lineTo(W + 160, 1195); ctx.stroke();

      // General dramatico entrando pela esquerda com megafone!
      const genIn = eBack(clamp((t - s0) / 0.26, 0, 1));
      const genX = lerp(-120, 235, clamp(genIn, 0, 1.08));
      const megaK = clamp((t - (tMeg - 0.1)) / 0.24, 0, 1);
      contactShadow(ctx, genX, 1218, 118, 0.35);
      drawGeneral(ctx, genX, 1088, 1.02, t, megaK);

      // Zeca a direita com bug_eyes -> jaw_drop + Beto.squashPop!
      const sq = B.squashPop(t, tMul, 0.36, 0.30);
      contactShadow(ctx, 710, 1218, 126, 0.36);
      drawZeca(ctx, st, {
        x: 710, y: pelvisFromFeet(1214, 1.04), scale: 1.04, squash: sq, t,
        look: -1,
        rim: { color: '#FFD400', dir: [-1, -0.4] }
      });

      // FOTO GIGANTE DA PROVA DO CRIME ("1 FOLHA AMASSADA") dentro de x=90..500, y=450..810!
      if (t >= tFot - 0.06 && t < tMul) {
        const fk = eBack(clamp((t - (tFot - 0.06)) / 0.22, 0, 1));
        ctx.save(); ctx.translate(310, 635); ctx.rotate(-0.04); ctx.scale(fk, fk);
        rr(ctx, -195, -175, 390, 350, 20); outlined(ctx, '#F8FAFC', 8);
        rr(ctx, -170, -148, 340, 224, 12); outlined(ctx, '#DCFCE7', 5);
        // folhinha de grama minuscula levemente torta com lupa/circulo vermelho!
        ctx.strokeStyle = '#16A34A'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-8, 42); ctx.quadraticCurveTo(4, -22, 34, -46); ctx.stroke();
        ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(10, -8, 62, 0, Math.PI * 2); ctx.stroke();
        label(ctx, 'CRIME GRAVE!', 0, 126, 46, '#DC2626');
        ctx.restore();
      }

      // BOLETO / MULTA GIGANTE "MULTA: R$ 2,00" (x=125..835, y=482..722, folga limpa abaixo do alert y=420!)
      if (fined) {
        const tk = eBack(clamp((t - tMul) / 0.22, 0, 1));
        ctx.save(); ctx.translate(480, 602); ctx.rotate(-0.02); ctx.scale(tk, tk);
        glow(ctx, 0, 0, 360, 'rgba(255,212,0,A)', 0.42);
        rr(ctx, -350, -118, 700, 236, 28); outlined(ctx, '#FEF08A', 8);
        rr(ctx, -332, -100, 664, 200, 20); ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 6; ctx.stroke();
        label(ctx, 'MULTA: R$ 2,00', 0, -24, 76, '#DC2626');
        label(ctx, 'MOTIVO: 1 FOLHA AMASSADA', 0, 52, 38, INK);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 9. FECHO LOOP (FORMULA 1: LOOP SEMANTICO + ENQUETE VISUAL MUDA!)
  SC.fecho_loop = {
    transition: 'whip_up',
    loopWhip: true,
    keys(S) {
      return [
        { t: S.start('fecho_loop'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'Zeca'), pose: 'point_hook', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_loop', 'pegou'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_loop'),
        S.c('fecho_loop', 'assim'),
        S.c('fecho_loop', 'Zeca'),
        S.c('fecho_loop', 'pegou'),
        Math.max(S.start('fecho_loop') + 0.2, S.end('fecho_loop') - 0.17)
      ];
    },
    hud(S) {
      const s0 = S.start('fecho_loop');
      return {
        barTV: {
          badge: 'ZECA', badgeT: s0, badgeBg: '#FFD400', badgeCol: INK,
          label: 'PRÓXIMO EPISÓDIO', value: '1 OU 2?',
          stars: 5, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_loop'), s1 = S.end('fecho_loop');
      const tAss = S.c('fecho_loop', 'assim'), tZec = S.c('fecho_loop', 'Zeca'), tPeg = S.c('fecho_loop', 'pegou');

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#1D4ED8'], [1, '#09090B']]));
      drawStarsBg(ctx, 28, 1280, t);
      speedLines(ctx, 477, 940, 24, 210, 1120, '#FFD400', 0.22, t * 0.7);

      // Faixa superior da enquete muda dentro da zona segura (x=137..817, y=340..408)
      pill(ctx, 477, 374, 680, 68, '#0B0F19', '#FFD400', 'PRÓXIMO: COMENTA 1 OU 2', '#FFD400', 36);

      // Alternancia visual sutil destacando Card 1 e Card 2 (SEM narracao!)
      const act1 = t >= tAss && t < tZec;
      const act2 = t >= tZec;

      // CARD 1 (ESQUERDA): 1: BURACO NA TERRA -> x=62..438, y=440..836 (100% dentro de x=54..900, y<=880!)
      const c1In = eBack(clamp((t - s0) / 0.20, 0, 1));
      const c1Sc = c1In * (act1 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
      ctx.save();
      ctx.translate(250, 638); ctx.scale(c1Sc, c1Sc);
      if (act1) glow(ctx, 0, 0, 225, 'rgba(249,115,22,A)', 0.45);
      rr(ctx, -188, -198, 376, 396, 26);
      ctx.fillStyle = act1 ? 'rgba(30,27,75,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act1 ? 8 : 5;
      ctx.strokeStyle = act1 ? '#FFD400' : '#F97316'; ctx.stroke();

      ctx.beginPath(); ctx.arc(-132, -142, 34, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
      label(ctx, '1', -132, -139, 48, INK);
      drawEarthTunnelIcon(ctx, 10, -48, 0.96, t);
      label(ctx, 'BURACO', 0, 96, 48, '#FFFFFF');
      label(ctx, 'NA TERRA', 0, 148, 38, '#FDBA74');
      ctx.restore();

      // CARD 2 (DIREITA): 2: PULMAO DE GOLFINHO -> x=516..892, y=440..836 (100% dentro de x=54..900, y<=880!)
      const c2In = eBack(clamp((t - (s0 + 0.08)) / 0.20, 0, 1));
      const c2Sc = c2In * (act2 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
      ctx.save();
      ctx.translate(704, 638); ctx.scale(c2Sc, c2Sc);
      if (act2) glow(ctx, 0, 0, 225, 'rgba(34,211,238,A)', 0.45);
      rr(ctx, -188, -198, 376, 396, 26);
      ctx.fillStyle = act2 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act2 ? 8 : 5;
      ctx.strokeStyle = act2 ? '#FFD400' : '#22D3EE'; ctx.stroke();

      ctx.beginPath(); ctx.arc(-132, -142, 34, 0, Math.PI * 2); outlined(ctx, '#22D3EE', 5);
      label(ctx, '2', -132, -139, 48, INK);
      drawDolphinLungIcon(ctx, 10, -48, 0.96, t);
      label(ctx, 'PULMÃO DE', 0, 96, 38, '#A5F3FC');
      label(ctx, 'GOLFINHO', 0, 148, 46, '#FFFFFF');
      ctx.restore();

      // Selo central "OU" com folga limpa entre os 2 cards!
      ctx.save();
      ctx.beginPath(); ctx.arc(477, 638, 32, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
      label(ctx, 'OU', 477, 641, 36, INK);
      ctx.restore();

      // Zeca abaixo dos cards (y=925..1265, limpo entre cards y=836 e legendas y=1340!)
      const sq = B.squashPop(t, tZec, 0.28, 0.22);
      ctx.save();
      applyCam(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tPeg, 1.05, eBack], [s1, 1.02]]), shake: hits(t, [{ t: tZec, a: 10, d: 0.22 }]) }, [], t);
      glow(ctx, 477, 1090, 220, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, 477, 1268, 118, 0.36);
      drawZeca(ctx, st, {
        x: 477, y: pelvisFromFeet(1264, 0.84), scale: 0.84, squash: sq, t,
        look: act1 ? -1 : (act2 ? 1 : 0),
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
