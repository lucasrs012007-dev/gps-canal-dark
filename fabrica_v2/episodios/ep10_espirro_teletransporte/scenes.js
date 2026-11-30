/*
 * ep10_espirro_teletransporte/scenes.js : Episodio 10 ("E se cada espirro do Zeca teletransportasse ele pra qualquer lugar?")
 * 12 cenarios originais de ritmo ultra-rapido (~63s) em HTML5 Canvas 2D (1080x1920, 30fps).
 *
 * Reusa 100% do motor visual Opus (window.Beto e window.HUD) sem alterar arquivos da engine.
 * Protagonista oficial do canal: Zeca (moletom vermelho).
 * TRAVA 1: Frame 0.0s ja no caos (portal espiral na Antartida + pinguins chocados + titulo gigante).
 * TRAVA 2: CTA final de Escolha A ou B com dois cards lado a lado (1: LER MENTES vs 2: INVISIVEL).
 * Contrato: funcao pura do tempo t. Zero estado mutavel, 100% deterministico, zero emoji ou travessao.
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
    for (const h of list) {
      const k = (t - h.t) / h.d;
      if (k >= 0 && k < 1) a += h.a * (1 - k) * (1 - k);
    }
    return a;
  }
  function camApply(ctx, c, t) {
    const s = c.shake || 0;
    ctx.translate(W / 2 + s * vnoise(t * 26 + 3.1), H / 2 + s * vnoise(t * 26 + 17.7));
    ctx.rotate((c.r || 0) + s * 0.0012 * vnoise(t * 19 + 9.3));
    ctx.scale(c.z, c.z);
    ctx.translate(-c.x, -c.y);
  }
  function drawZeca(ctx, st, o) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, o));
  }
  const pelvisFromFeet = (feetY, s) => feetY - B.STAND_PELVIS * s;

  // ------------------------------------------------------- poses customizadas
  B.POSES.balance_spire = Object.assign({}, B.POSES.idle, {
    lean: 6, head: -6, ua_r: 98, la_r: 94, ua_l: 86, la_l: 90,
    th_r: 14, sh_r: -8, th_l: 12, sh_l: 4
  });
  B.POSES.plant_flag = Object.assign({}, B.POSES.idle, {
    lean: -4, head: -4, ua_r: 126, la_r: 144, hand_r: 1,
    ua_l: 68, la_l: 132, hand_l: 0, th_r: 14, sh_r: -4, th_l: 10, sh_l: 4
  });
  B.POSES.point_card_left = Object.assign({}, B.POSES.idle, {
    lean: -5, head: -8, ua_l: 136, la_l: 146, hand_l: 2, ua_r: 22, la_r: 10, hand_r: 0
  });
  B.POSES.point_card_right = Object.assign({}, B.POSES.idle, {
    lean: 5, head: 8, ua_r: 136, la_r: 146, hand_r: 2, ua_l: 22, la_l: 10, hand_l: 0
  });

  const BALANCE_SPIRE = 'balance_spire';
  const PLANT_FLAG = 'plant_flag';
  const POINT_CARD_LEFT = 'point_card_left';
  const POINT_CARD_RIGHT = 'point_card_right';

  // -------------------------------------------------------- pinceis e helpers
  function vGrad(ctx, stops, y0, y1) {
    const g = ctx.createLinearGradient(0, y0 === undefined ? 0 : y0, 0, y1 === undefined ? H : y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }
  function fillScreen(ctx, style) { ctx.fillStyle = style; ctx.fillRect(-120, -120, W + 240, H + 240); }
  function rr(ctx, x, y, w, h, r) { HUD.roundRect(ctx, x, y, w, h, r); }
  function outlined(ctx, fill, lw) {
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw || 6; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
  }
  function label(ctx, txt, x, y, size, fill, align, font) {
    ctx.save();
    ctx.font = `${size}px ${font || HUD.FONT_DISPLAY}`;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    if (fill !== INK) {
      ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(6, size * 0.16);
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
    ctx.save();
    rr(ctx, x - w / 2, y - h / 2, w, h, 18);
    outlined(ctx, bg, 6);
    if (borderCol) {
      ctx.strokeStyle = borderCol; ctx.lineWidth = 3;
      rr(ctx, x - w / 2 + 6, y - h / 2 + 6, w - 12, h - 12, 12); ctx.stroke();
    }
    label(ctx, txt, x, y + 2, size || 36, txtCol);
    ctx.restore();
  }
  function speedLines(ctx, cx, cy, count, innerR, outerR, col, alpha, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    ctx.globalAlpha = alpha; ctx.strokeStyle = col; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + hash(i * 11) * 0.12;
      const r0 = innerR + hash(i * 19) * 80;
      const r1 = outerR + hash(i * 23) * 140;
      ctx.lineWidth = 4 + (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawStars(ctx, count, maxY, t) {
    ctx.save(); ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      const tw = t ? (0.75 + 0.25 * Math.sin(t * 3 + i * 2.1)) : 1;
      ctx.globalAlpha = (0.3 + 0.65 * hash(i * 41)) * tw;
      ctx.beginPath();
      ctx.arc(hash(i * 17) * W, hash(i * 29) * (maxY || H), 2 + hash(i * 53) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
  function drawBalloon(ctx, x, y, txt, scale, bgCol, txtCol, size) {
    if (scale <= 0.02) return;
    const sz = size || 40;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.font = `${sz + 4}px ${HUD.FONT_DISPLAY}`;
    const bw = ctx.measureText(txt).width + 58, bh = Math.max(76, sz + 38);
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 22);
    outlined(ctx, bgCol || '#FFD400', 7);
    label(ctx, txt, 0, 3, sz, txtCol || INK);
    ctx.restore();
  }

  // ---------------------------- HUD custom (Distancia de Casa: 0 KM -> 384.400 KM)
  const DIST_MARKS = [
    { km: 0, txt: 'CASA' },
    { km: 1000, txt: '1k km' },
    { km: 5000, txt: '5k km' },
    { km: 20000, txt: '20k km' },
    { km: 100000, txt: '100k' },
    { km: 384400, txt: '384k' }
  ];
  const LMAX_DIST = Math.log10(1 + 384400 / 100);
  function distNorm(km) {
    return clamp(Math.log10(1 + Math.max(0, km) / 100) / LMAX_DIST, 0, 1);
  }
  function distColor(km, isAlert) {
    if (isAlert || km >= 150000) return '#FF2E3B';
    if (km >= 14000) return '#FF7A29';
    if (km >= 5000) return '#FFD400';
    if (km >= 500) return '#22D3EE';
    return '#2ED573';
  }
  function fmtDist(km) {
    if (km < 1) return '0 KM';
    return HUD.fmtNum(Math.round(km), 0) + ' KM';
  }
  function teleportHud(opts) {
    return function drawTeleportHud(ctx, t) {
      const km = Math.max(0, typeof opts.km === 'function' ? opts.km(t) : (opts.km || 0));
      const isAlert = typeof opts.alert === 'function' ? !!opts.alert(t) : !!opts.alert;
      const pulse = isAlert ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.6) : 0;

      // 1. PAINEL SUPERIOR (y=124, h=158, borda completa nos 4 lados)
      if (!opts.hideTop) {
        const y = 124, h = 158, padX = 24, gap = 22;
        const badgeTxt = typeof opts.badge === 'function' ? opts.badge(t) : (opts.badge || 'ESPIRRO 1');
        const labTxt = typeof opts.label === 'function' ? opts.label(t) : (opts.label || 'DISTÂNCIA DE CASA');
        const valTxt = opts.value !== undefined
          ? (typeof opts.value === 'function' ? opts.value(t) : opts.value)
          : fmtDist(km);

        ctx.save();
        ctx.font = `48px ${HUD.FONT_DISPLAY}`;
        const bw = Math.max(ctx.measureText('ESPIRRO 12').width, ctx.measureText(badgeTxt).width) + 38;
        ctx.font = `28px ${HUD.FONT_DISPLAY}`;
        const lw = ctx.measureText(labTxt).width;
        ctx.font = `58px ${HUD.FONT_DISPLAY}`;
        const vw = Math.max(ctx.measureText(valTxt).width, 280);
        const rightW = Math.max(lw, vw, 315);
        const totalW = Math.min(960, padX + bw + gap + rightW + padX);
        const x = (W - totalW) / 2;

        rr(ctx, x, y, totalW, h, 28);
        ctx.fillStyle = 'rgba(11,15,25,0.88)'; ctx.fill();
        ctx.lineWidth = isAlert ? 6 : 4;
        ctx.strokeStyle = isAlert ? `rgba(255,46,59,${0.65 + 0.35 * pulse})` : 'rgba(255,255,255,0.88)';
        ctx.stroke();

        // selo esquerdo com pop
        const pk = clamp((t - (opts.badgeT || -9)) / 0.26, 0, 1);
        const ps = pk < 1 ? 0.65 + 0.35 * eBack(pk) : 1;
        const bx = x + padX, by = y + 20, bh = h - 40;
        const bCol = typeof opts.badgeCol === 'function' ? opts.badgeCol(t) : opts.badgeCol;
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(ps, ps);
        rr(ctx, -bw / 2, -bh / 2, bw, bh, 18);
        ctx.fillStyle = bCol || (isAlert ? '#FF2E3B' : '#FFD400'); ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = isAlert && !bCol ? '#FFFFFF' : INK;
        ctx.font = `46px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(badgeTxt, 0, 3);
        ctx.restore();

        // coluna direita: rotulo + valor + barra em 10 blocos
        const rx = bx + bw + gap;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = `28px ${HUD.FONT_DISPLAY}`;
        ctx.fillStyle = isAlert ? '#FF8A92' : '#A9BCE0';
        ctx.fillText(labTxt, rx, y + 40);

        ctx.font = `58px ${HUD.FONT_DISPLAY}`;
        ctx.fillStyle = isAlert ? (pulse > 0.5 ? '#FFFFFF' : '#FFD0D4') : '#FFFFFF';
        ctx.fillText(valTxt, rx, y + 102);

        const segs = 10, segGap = 6, barW = rightW - 6, segW = (barW - segGap * (segs - 1)) / segs;
        const barY = y + 122, barH = 18;
        const filled = opts.blocks !== undefined
          ? (typeof opts.blocks === 'function' ? opts.blocks(t) : opts.blocks)
          : Math.max(km > 0 ? 1 : 0, Math.round(distNorm(km) * segs));
        for (let i = 0; i < segs; i++) {
          const sx = rx + i * (segW + segGap);
          const col = i < 3 ? '#2ED573' : (i < 6 ? '#22D3EE' : (i < 8 ? '#FFD400' : '#FF2E3B'));
          rr(ctx, sx, barY, segW, barH, 4);
          ctx.fillStyle = i < filled ? col : 'rgba(255,255,255,0.14)';
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. REGUA LOGARITMICA VERTICAL DE DISTANCIA (borda direita x=1012, y=420..1080)
      if (!opts.hideGauge) {
        const x = 1012, y0 = 1080, y1 = 420;
        const yOf = v => y0 - distNorm(v) * (y0 - y1);
        const vib = (opts.vibrate && (km >= 5000 || isAlert)) ? vnoise(t * 46) * (isAlert ? 5.2 : 2.8) : 0;
        const col = distColor(km, isAlert);

        ctx.save();
        ctx.translate(vib, 0);
        rr(ctx, x - 14, y1 - 24, 28, y0 - y1 + 48, 14);
        ctx.fillStyle = 'rgba(11,15,25,0.80)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.stroke();

        const ym = yOf(km);
        const fillH = Math.max(4, y0 + 10 - ym);
        rr(ctx, x - 7, ym, 14, fillH, 7);
        ctx.fillStyle = col; ctx.fill();

        ctx.font = `22px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (const mk of DIST_MARKS) {
          const yy = yOf(mk.km);
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x - 14, yy); ctx.lineTo(x - 26, yy); ctx.stroke();
          ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(11,15,25,0.92)'; ctx.lineJoin = 'round';
          ctx.strokeText(mk.txt, x - 32, yy + 1);
          ctx.fillStyle = mk.km >= 100000 ? '#FF6B6B' : 'rgba(255,255,255,0.96)';
          ctx.fillText(mk.txt, x - 32, yy + 1);
        }

        // losango indicador
        ctx.save(); ctx.translate(x, ym);
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(18, 0); ctx.lineTo(0, 18); ctx.lineTo(-18, 0); ctx.closePath();
        ctx.fillStyle = col; ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
        ctx.restore();
        ctx.restore();
      }
    };
  }

  // ------------------------------------------------ props e efeitos 2D tematicos
  /** Portal espiral roxo/ciano de teletransporte rasgado no ar! */
  function drawPortal(ctx, cx, cy, rx, ry, t, alpha) {
    if (alpha <= 0.02 || rx <= 2) return;
    const ratioY = Math.max(0.15, ry / Math.max(1, rx));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(cx, cy);
    glow(ctx, 0, 0, Math.max(rx, ry) * 1.65, 'rgba(168,85,247,A)', 0.55);
    glow(ctx, 0, 0, Math.max(rx, ry) * 1.15, 'rgba(34,211,238,A)', 0.50);

    // perspectiva eliptica aplicada ANTES de girar circulos espirais internos
    ctx.save();
    ctx.scale(1, ratioY);
    ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2);
    outlined(ctx, '#4C1D95', 8);

    const rings = [
      { k: 0.84, col: '#7C3AED' },
      { k: 0.65, col: '#06B6D4' },
      { k: 0.45, col: '#A855F7' },
      { k: 0.25, col: '#E0F2FE' }
    ];
    for (let i = 0; i < rings.length; i++) {
      const r = rings[i];
      ctx.save();
      ctx.rotate(t * (i % 2 ? -4.2 : 5.4) + i * 0.9);
      ctx.beginPath();
      ctx.arc(0, 0, rx * r.k, 0, Math.PI * 2);
      ctx.fillStyle = r.col; ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 5;
      ctx.setLineDash([32, 24]); ctx.stroke(); ctx.setLineDash([]);
      ctx.restore();
    }
    ctx.restore();

    // raios eletricos saindo do portal
    ctx.strokeStyle = '#67E8F9'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 + t * 2.2;
      const x1 = Math.cos(ang) * rx * 0.95, y1 = Math.sin(ang) * ry * 0.95;
      const xm = Math.cos(ang + 0.14) * rx * 1.22, ym = Math.sin(ang + 0.14) * ry * 1.22;
      const x2 = Math.cos(ang - 0.06) * rx * 1.42, y2 = Math.sin(ang - 0.06) * ry * 1.42;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(xm, ym); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.restore();
  }

  /** Titulo gigante de impacto ja 100% visivel em t = 0.0s (TRAVA 1). */
  function drawImpactTitle(ctx, cx, cy, t) {
    const pulse = 1 + 0.024 * Math.sin(t * 9.5);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.022);
    ctx.scale(pulse, pulse);

    // placa de fundo com borda completa nos 4 lados (limpa entre HUD y=282, regua direita e portal)
    const bw = 740, bh = 138;
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 26);
    ctx.fillStyle = 'rgba(11,15,25,0.92)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = '#22D3EE'; ctx.stroke();
    rr(ctx, -bw / 2 + 8, -bh / 2 + 8, bw - 16, bh - 16, 20);
    ctx.lineWidth = 3; ctx.strokeStyle = '#FFD400'; ctx.stroke();

    label(ctx, 'ESPIRRO = TELETRANSPORTE!', 0, 5, 60, '#FFD400', 'center', HUD.FONT_DISPLAY);
    ctx.restore();
  }

  /** Travesseiro fofo de pijama voando junto com o Zeca! */
  function drawPillow(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-64, -36);
    ctx.quadraticCurveTo(0, -48, 64, -36);
    ctx.quadraticCurveTo(76, 0, 64, 36);
    ctx.quadraticCurveTo(0, 48, -64, 36);
    ctx.quadraticCurveTo(-76, 0, -64, -36);
    ctx.closePath();
    outlined(ctx, '#F8FAFC', 6);
    ctx.strokeStyle = '#60A5FA'; ctx.lineWidth = 6;
    for (let sx = -36; sx <= 36; sx += 24) {
      ctx.beginPath(); ctx.moveTo(sx, -34); ctx.lineTo(sx, 34); ctx.stroke();
    }
    ctx.restore();
  }

  /** Pinguim carismatico 2D (chocado ou olhando torto!). */
  function drawPenguin(ctx, x, y, s, flip, mood, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * s, s);
    const hop = mood === 'shock' ? Math.abs(Math.sin(t * 10)) * 12 : Math.sin(t * 3) * 3;
    ctx.translate(0, -hop);

    // pes laranjas
    for (const fx of [-22, 22]) {
      ctx.beginPath(); ctx.ellipse(fx, 80, 22, 10, 0, 0, Math.PI * 2); outlined(ctx, '#F97316', 5);
    }
    // asas
    const flap = mood === 'shock' ? 0.55 + Math.sin(t * 22) * 0.25 : 0.12;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 46, 0); ctx.rotate(side * -flap);
      ctx.beginPath(); ctx.ellipse(side * 12, 18, 16, 44, side * 0.25, 0, Math.PI * 2); outlined(ctx, '#0F172A', 6);
      ctx.restore();
    }
    // corpo preto + barriga branca
    ctx.beginPath(); ctx.ellipse(0, 12, 52, 72, 0, 0, Math.PI * 2); outlined(ctx, '#1E293B', 7);
    ctx.beginPath(); ctx.ellipse(0, 22, 34, 52, 0, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 4);

    // olhos
    for (const ex of [-17, 17]) {
      ctx.beginPath(); ctx.arc(ex, -24, mood === 'shock' ? 14 : 11, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
      const px = mood === 'skeptic' ? ex - 4 : ex;
      ctx.beginPath(); ctx.arc(px, -24, mood === 'shock' ? 5 : 5.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      if (mood === 'skeptic') {
        // palpebra reta olhando torto!
        ctx.fillStyle = '#1E293B'; ctx.fillRect(ex - 13, -37, 26, 12);
        ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(ex - 13, -25); ctx.lineTo(ex + 13, -25); ctx.stroke();
      }
    }
    // bico laranja
    ctx.beginPath(); ctx.moveTo(-12, -10); ctx.lineTo(12, -10); ctx.lineTo(0, 8); ctx.closePath();
    outlined(ctx, '#FB923C', 5);

    if (mood === 'shock') {
      // marca de susto vetorial acima da cabeca
      label(ctx, '!', 0, -82, 46, '#FFD400');
    }
    ctx.restore();
  }

  /** Nevasca deterministica na Antartida. */
  function drawSnow(ctx, count, t) {
    ctx.save(); ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      const sx = ((hash(i * 19) * (W + 200) + t * (140 + hash(i * 7) * 160)) % (W + 200)) - 100;
      const sy = ((hash(i * 31) * H + t * (260 + hash(i * 13) * 240)) % H);
      const r = 3 + hash(i * 43) * 6;
      ctx.globalAlpha = 0.45 + 0.5 * hash(i * 23);
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** Planeta Terra com continentes + pinos aleatorios opcionais. */
  function drawEarthGlobe(ctx, cx, cy, r, rot, showPins, t) {
    ctx.save(); ctx.translate(cx, cy);
    glow(ctx, 0, 0, r * 1.38, 'rgba(56,189,248,A)', 0.36);
    ctx.save(); ctx.rotate(rot || 0);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); outlined(ctx, '#0284C7', Math.max(5, r * 0.055));
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Math.max(4, r - 3), 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#22C55E'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, r * 0.035);
    ctx.beginPath(); ctx.ellipse(-r * 0.34, -r * 0.18, r * 0.34, r * 0.24, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r * 0.34, r * 0.12, r * 0.28, r * 0.34, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.12, r * 0.46, r * 0.22, r * 0.15, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.beginPath(); ctx.ellipse(r * 0.08, -r * 0.56, r * 0.32, r * 0.09, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();

    if (showPins) {
      const pts = [[-0.45, -0.25], [0.42, -0.35], [0.15, 0.38], [-0.32, 0.42], [0.48, 0.18]];
      const activeIdx = Math.floor((t || 0) * 6) % pts.length;
      for (let i = 0; i < pts.length; i++) {
        const px = pts[i][0] * r, py = pts[i][1] * r;
        const isAct = i === activeIdx;
        ctx.beginPath(); ctx.arc(px, py, isAct ? 15 : 8, 0, Math.PI * 2);
        outlined(ctx, isAct ? '#FFD400' : '#FF2E3B', 4);
        if (isAct) {
          ctx.beginPath(); ctx.arc(px, py, 26, 0, Math.PI * 2);
          ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 4; ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  /** Grafico circular de 71% agua na Terra. */
  function drawPie71(ctx, cx, cy, r, k) {
    if (k <= 0.02) return;
    ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k);
    // 71% azul oceano (lado direito + inferior)
    const start = -Math.PI / 2;
    const split = start + Math.PI * 2 * 0.71;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, start, split); ctx.closePath();
    outlined(ctx, '#0284C7', 6);
    // 29% terra verde (quadrante superior esquerdo)
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, split, start + Math.PI * 2); ctx.closePath();
    outlined(ctx, '#22C55E', 6);
    // rotulo bem centralizado dentro do setor azul!
    label(ctx, '71%', r * 0.30, r * 0.14, 42, '#FFFFFF');
    label(ctx, 'ÁGUA', r * 0.30, r * 0.48, 24, '#BAE6FD');
    ctx.restore();
  }

  /** Juiz de futebol estilizado erguendo o cartao vermelho gigante! */
  function drawReferee(ctx, x, y, s, t, raiseK) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // pernas
    rr(ctx, -38, 12, 28, 118, 12); outlined(ctx, '#0F172A', 6);
    rr(ctx, 10, 12, 28, 118, 12); outlined(ctx, '#0F172A', 6);
    // tronco listrado preto e branco
    rr(ctx, -56, -110, 112, 132, 24); outlined(ctx, '#F8FAFC', 7);
    ctx.save(); rr(ctx, -56, -110, 112, 132, 24); ctx.clip();
    ctx.fillStyle = '#0F172A';
    for (let sx = -42; sx <= 42; sx += 28) ctx.fillRect(sx, -112, 14, 136);
    ctx.restore();
    rr(ctx, -56, -110, 112, 132, 24); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();

    // cabeca brava + apito
    ctx.beginPath(); ctx.arc(0, -158, 48, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath(); ctx.arc(0, -168, 46, Math.PI, Math.PI * 2); outlined(ctx, '#1E293B', 6);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-16, -160, 6, 0, Math.PI * 2); ctx.arc(16, -160, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-28, -176); ctx.lineTo(-4, -168); ctx.moveTo(28, -176); ctx.lineTo(4, -168); ctx.stroke();
    rr(ctx, -36, -140, 32, 18, 8); outlined(ctx, '#94A3B8', 4);

    // braco esquerdo erguido para fora-esquerda exibindo CARTAO VERMELHO sem cobrir o rosto!
    const ang = lerp(0.15, -0.72, eBack(clamp(raiseK, 0, 1)));
    ctx.save(); ctx.translate(-54, -84); ctx.rotate(ang);
    rr(ctx, -17, -125, 34, 135, 16); outlined(ctx, '#0F172A', 6);
    const cardScale = 0.72 + 0.45 * eBack(clamp(raiseK, 0, 1));
    ctx.save(); ctx.translate(0, -142); ctx.rotate(-ang * 0.75); ctx.scale(cardScale, cardScale);
    glow(ctx, 0, -25, 110, 'rgba(255,46,59,A)', 0.55);
    rr(ctx, -44, -86, 88, 122, 12); outlined(ctx, '#EF4444', 7);
    rr(ctx, -32, -72, 64, 94, 6); ctx.strokeStyle = 'rgba(255,255,255,0.48)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  /** Camelo do Saara mastigando o capuz do Zeca! */
  function drawCamel(ctx, x, y, s, t) {
    const chew = Math.sin(t * 14);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);

    // pernas compridas
    for (const lx of [-65, -25, 35, 72]) {
      rr(ctx, lx - 12, 20, 24, 145, 10); outlined(ctx, '#D97706', 6);
      rr(ctx, lx - 15, 152, 30, 18, 6); outlined(ctx, '#78350F', 5);
    }
    // corpo + corcova grande
    ctx.beginPath(); ctx.ellipse(10, -10, 115, 62, 0, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 7);
    ctx.beginPath(); ctx.ellipse(15, -62, 62, 54, 0, Math.PI, Math.PI * 2); outlined(ctx, '#F59E0B', 7);

    // pescoco inclinado para a esquerda (em direcao ao Zeca)
    ctx.beginPath();
    ctx.moveTo(-70, -12);
    ctx.quadraticCurveTo(-155, -24, -172, -135);
    ctx.lineTo(-124, -135);
    ctx.quadraticCurveTo(-110, -55, -45, -45);
    ctx.closePath();
    outlined(ctx, '#F59E0B', 7);

    // cabeca do camelo mastigando!
    ctx.save(); ctx.translate(-168, -145);
    // orelhas
    ctx.beginPath(); ctx.ellipse(26, -34, 12, 20, 0.3, 0, Math.PI * 2); outlined(ctx, '#D97706', 5);
    // cranio + focinho
    ctx.beginPath(); ctx.ellipse(-18, -4, 62, 36, -0.06, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 7);
    // mandibula mastigando em loop
    ctx.save(); ctx.translate(-30, 18 + chew * 6);
    ctx.beginPath(); ctx.ellipse(-18, 8, 38, 16, 0.1 + chew * 0.08, 0, Math.PI * 2); outlined(ctx, '#D97706', 6);
    // pedaco do capuz vermelho do Zeca na boca!
    ctx.beginPath(); ctx.ellipse(-48, 2, 24, 16, -0.2, 0, Math.PI * 2); outlined(ctx, '#E8322A', 5);
    ctx.restore();
    // olho entediado
    ctx.beginPath(); ctx.arc(4, -12, 13, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
    ctx.beginPath(); ctx.arc(0, -10, 5.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = '#D97706'; ctx.fillRect(-10, -26, 28, 13);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-10, -13); ctx.lineTo(18, -13); ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /** Tubarao do Pacifico sorrindo e dando oi com a barbatana! */
  function drawShark(ctx, x, y, s, t) {
    const bob = Math.sin(t * 5) * 14;
    const wave = Math.sin(t * 14) * 0.38;
    ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);

    // barbatana dorsal atras
    ctx.beginPath(); ctx.moveTo(40, -90); ctx.quadraticCurveTo(105, -165, 115, -75); ctx.closePath();
    outlined(ctx, '#475569', 7);

    // corpo emergindo da agua
    ctx.beginPath();
    ctx.moveTo(-105, 120);
    ctx.quadraticCurveTo(-115, -110, 5, -120);
    ctx.quadraticCurveTo(118, -110, 108, 120);
    ctx.closePath();
    outlined(ctx, '#64748B', 8);

    // barriga clara
    ctx.beginPath(); ctx.ellipse(-18, 42, 62, 74, 0, 0, Math.PI * 2); outlined(ctx, '#E2E8F0', 5);

    // barbatana lateral levantada acenando OI!
    ctx.save(); ctx.translate(-92, 12); ctx.rotate(-0.6 + wave);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(-78, -56, -98, -12); ctx.quadraticCurveTo(-68, 28, 0, 26); ctx.closePath();
    outlined(ctx, '#475569', 7);
    ctx.restore();

    // sorriso gigante de dentes triangulares
    ctx.beginPath();
    ctx.moveTo(-78, -12);
    ctx.quadraticCurveTo(-18, -42, 46, -12);
    ctx.quadraticCurveTo(-18, 48, -78, -12);
    ctx.closePath();
    outlined(ctx, '#7F1D1D', 6);
    // dentes brancos
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    for (let dx = -58; dx <= 28; dx += 20) {
      ctx.beginPath(); ctx.moveTo(dx, -22); ctx.lineTo(dx + 10, -2); ctx.lineTo(dx + 20, -22); ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // olhos simpaticos
    for (const ex of [-44, 18]) {
      ctx.beginPath(); ctx.arc(ex, -64, 15, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
      ctx.beginPath(); ctx.arc(ex - 4, -64, 7, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.beginPath(); ctx.arc(ex - 7, -68, 3, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    }
    ctx.restore();
  }

  /** Prendedor de roupa amarelo gigante preso no nariz! */
  function drawClothespin(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // duas hastes de madeira/amarelo
    ctx.save(); ctx.rotate(-0.12);
    rr(ctx, -10, -48, 22, 62, 6); outlined(ctx, '#FACC15', 5);
    ctx.restore();
    ctx.save(); ctx.rotate(0.12);
    rr(ctx, -12, -48, 22, 62, 6); outlined(ctx, '#EAB308', 5);
    ctx.restore();
    // mola metalica no centro
    ctx.beginPath(); ctx.arc(0, -10, 10, 0, Math.PI * 2); outlined(ctx, '#CBD5E1', 4);
    ctx.restore();
  }

  /** Bolha/cupula de vidro blindado com duto de entrada de ar na esquerda. */
  function drawGlassBubble(ctx, cx, cy, r, t, dangerK) {
    ctx.save();
    // duto de entrada de ar no lado esquerdo superior
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.85, cy - r * 0.45);
    ctx.lineTo(cx - r * 1.28, cy - r * 0.45);
    ctx.lineTo(cx - r * 1.28, cy - r * 0.72);
    ctx.lineTo(cx - r * 1.02, cy - r * 0.72);
    ctx.lineTo(cx - r * 1.02, cy - r * 0.22);
    ctx.lineTo(cx - r * 0.78, cy - r * 0.22);
    ctx.closePath();
    outlined(ctx, '#64748B', 6);
    // funil de entrada de ar no topo do duto
    ctx.beginPath();
    ctx.moveTo(cx - r * 1.44, cy - r * 0.84);
    ctx.lineTo(cx - r * 0.86, cy - r * 0.84);
    ctx.lineTo(cx - r * 1.00, cy - r * 0.68);
    ctx.lineTo(cx - r * 1.30, cy - r * 0.68);
    ctx.closePath();
    outlined(ctx, '#94A3B8', 6);
    ctx.restore();

    // interior translucido da bolha
    const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    if (dangerK > 0.05) {
      g.addColorStop(0, `rgba(254,202,202,${0.12 + 0.16 * dangerK})`);
      g.addColorStop(1, `rgba(239,68,68,${0.22 + 0.24 * dangerK})`);
    } else {
      g.addColorStop(0, 'rgba(224,242,254,0.14)');
      g.addColorStop(1, 'rgba(56,189,248,0.28)');
    }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 5; ctx.strokeStyle = dangerK > 0.3 ? '#FCA5A5' : '#BAE6FD'; ctx.stroke();

    // reflexos curvos de vidro
    ctx.strokeStyle = 'rgba(255,255,255,0.68)'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r - 24, -Math.PI * 0.78, -Math.PI * 0.56); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(cx, cy, r - 24, -Math.PI * 0.48, -Math.PI * 0.42); ctx.stroke();

    // base metalica com parafusos
    rr(ctx, cx - r * 0.62, cy + r * 0.82, r * 1.24, 48, 16); outlined(ctx, '#334155', 7);
    for (let bx = -0.45; bx <= 0.46; bx += 0.3) {
      ctx.beginPath(); ctx.arc(cx + r * bx, cy + r * 0.82 + 24, 7, 0, Math.PI * 2); outlined(ctx, '#94A3B8', 3);
    }
    ctx.restore();
  }

  /** Gato laranja travesso empurrando o pote de pimenta! */
  function drawCat(ctx, x, y, s, t, pawPush) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // rabo abanando
    ctx.strokeStyle = INK; ctx.lineWidth = 24; ctx.lineCap = 'round';
    const tailWag = Math.sin(t * 7) * 18;
    ctx.beginPath(); ctx.moveTo(-45, 20); ctx.quadraticCurveTo(-105, -20 + tailWag, -85, -75 + tailWag); ctx.stroke();
    ctx.strokeStyle = '#F97316'; ctx.lineWidth = 14; ctx.stroke();

    // corpo gordinho
    ctx.beginPath(); ctx.ellipse(-10, 12, 56, 46, 0, 0, Math.PI * 2); outlined(ctx, '#FB923C', 6);
    // orelhas pontudas
    ctx.beginPath(); ctx.moveTo(-36, -42); ctx.lineTo(-46, -92); ctx.lineTo(-6, -64); ctx.closePath(); outlined(ctx, '#FB923C', 6);
    ctx.beginPath(); ctx.moveTo(36, -42); ctx.lineTo(46, -92); ctx.lineTo(6, -64); ctx.closePath(); outlined(ctx, '#FB923C', 6);
    // cabeca
    ctx.beginPath(); ctx.ellipse(2, -40, 48, 40, 0, 0, Math.PI * 2); outlined(ctx, '#FB923C', 6);
    // listras na testa
    ctx.strokeStyle = '#C2410C'; ctx.lineWidth = 5;
    for (const sx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(sx, -76); ctx.lineTo(sx, -62); ctx.stroke(); }
    // olhos de vilao travesso (semi-cerrados)
    for (const ex of [-16, 18]) {
      ctx.beginPath(); ctx.ellipse(ex, -42, 11, 9, 0, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 4);
      ctx.beginPath(); ctx.arc(ex + 2, -41, 4.5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
      ctx.fillStyle = '#FB923C'; ctx.fillRect(ex - 12, -53, 24, 9);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ex - 12, -44); ctx.lineTo(ex + 12, -44); ctx.stroke();
    }
    // focinho + sorriso travesso
    ctx.beginPath(); ctx.moveTo(-4, -28); ctx.lineTo(6, -28); ctx.lineTo(1, -21); ctx.closePath(); ctx.fillStyle = '#F43F5E'; ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-12, -16); ctx.quadraticCurveTo(1, -10, 14, -18); ctx.stroke();

    // patinha direita empurrando o pote!
    const px = 42 + pawPush * 52;
    ctx.beginPath(); ctx.ellipse(px, 2, 24, 14, -0.1, 0, Math.PI * 2); outlined(ctx, '#FED7AA', 5);
    ctx.restore();
  }

  /** Pote gigante de PIMENTA tombando e soltando po vermelho! */
  function drawPepperJar(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // tampa vermelha furada
    rr(ctx, -32, -68, 64, 24, 8); outlined(ctx, '#DC2626', 6);
    // corpo do pote
    rr(ctx, -40, -46, 80, 108, 16); outlined(ctx, '#7F1D1D', 6);
    // rotulo amarelo legivel
    rr(ctx, -35, -18, 70, 52, 6); outlined(ctx, '#FEF08A', 4);
    label(ctx, 'PIMENTA', 0, 10, 20, '#991B1B');
    ctx.restore();
  }

  /** Bandeira do Zeca fincada na Lua! */
  function drawMoonFlag(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    // mastro
    ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -280); ctx.stroke();
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 8; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -285, 11, 0, Math.PI * 2); outlined(ctx, '#FFD400', 4);

    // pano da bandeira (com haste horizontal superior igual bandeira lunar!)
    const wave = Math.sin(t * 5) * 6;
    ctx.beginPath();
    ctx.moveTo(6, -270);
    ctx.quadraticCurveTo(92, -276 + wave, 178, -268 - wave);
    ctx.lineTo(178, -162 - wave);
    ctx.quadraticCurveTo(92, -170 + wave, 6, -162);
    ctx.closePath();
    outlined(ctx, '#E8322A', 6);
    label(ctx, 'ZECA', 92, -214, 52, '#FFD400');
    ctx.restore();
  }

  /** Icone vetorial de telepatia / ler mentes (Card 1 da CTA, zero emoji). */
  function drawMindIcon(ctx, cx, cy, s, t) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    // ondas mentais pulsando limpas acima do balao
    for (let i = 0; i < 3; i++) {
      const r = 56 + i * 22 + ((t * 32) % 22);
      const a = clamp(1 - (r - 56) / 72, 0.2, 0.92);
      ctx.strokeStyle = `rgba(192,132,252,${a})`; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -14, r, -Math.PI * 0.80, -Math.PI * 0.20); ctx.stroke();
    }
    // balao de pensamento limpo sem cruzamento interno de bordas
    rr(ctx, -68, -44, 136, 78, 36); outlined(ctx, '#9333EA', 6);
    // bolinhas do balao de pensamento
    ctx.beginPath(); ctx.arc(-28, 52, 11, 0, Math.PI * 2); outlined(ctx, '#E9D5FF', 4);
    ctx.beginPath(); ctx.arc(-46, 70, 7, 0, Math.PI * 2); outlined(ctx, '#E9D5FF', 4);
    // olho telepatico nitido no centro do balao
    ctx.beginPath(); ctx.ellipse(0, -5, 36, 22, 0, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 5);
    ctx.beginPath(); ctx.arc(0, -5, 12, 0, Math.PI * 2); ctx.fillStyle = '#5B21B6'; ctx.fill();
    ctx.beginPath(); ctx.arc(-4, -9, 4, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.restore();
  }

  /** Icone vetorial de silhueta pontilhada ficando invisivel (Card 2 da CTA, zero emoji). */
  function drawInvisibleIcon(ctx, cx, cy, s, t) {
    const fade = 0.45 + 0.35 * Math.sin(t * 5);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
    // linhas horizontais de desaparecimento
    ctx.strokeStyle = '#67E8F9'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    for (let i = -2; i <= 2; i++) {
      const yy = i * 24;
      const off = Math.sin(t * 6 + i) * 8;
      ctx.beginPath(); ctx.moveTo(-78 + off, yy); ctx.lineTo(-48 + off, yy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(48 - off, yy); ctx.lineTo(78 - off, yy); ctx.stroke();
    }
    // silhueta pontilhada do Zeca
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.fillStyle = 'rgba(34,211,238,0.22)';
    ctx.beginPath(); ctx.arc(0, -34, 28, 0, Math.PI * 2); ctx.fill();
    rr(ctx, -32, -2, 64, 72, 24); ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 6; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.arc(0, -34, 28, 0, Math.PI * 2); ctx.stroke();
    rr(ctx, -32, -2, 64, 72, 24); ctx.stroke();
    ctx.setLineDash([]);
    // olhinhos flutuando no nada!
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-10, -36, 5, 0, Math.PI * 2); ctx.arc(10, -36, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ============================================================== 12 CENAS
  const SC = {};

  // ----------------------------------------------------------------- 1. HOOK (TRAVA 1: FRAME 0.0s NO CAOS!)
  SC.hook = {
    keys(S) {
      return [
        { t: S.start('hook') - 0.5, pose: 'freefall_scream', expr: 'scream', dur: 0.05, ease: 'inout' },
        { t: S.c('hook', 'caiu'), pose: 'land', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'Antártida'), pose: 'freezing_hug', expr: 'freezing', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('hook', 'espirrou'), S.c('hook', 'caiu'), S.c('hook', 'pijama'), S.c('hook', 'Antártida')]; },
    hud(S) {
      const s0 = S.start('hook'), tCai = S.c('hook', 'caiu');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 1', badgeT: s0, badgeCol: '#22D3EE',
          label: 'DISTÂNCIA DE CASA',
          km: t => t < tCai ? 4800 : 4800,
          alert: false, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tCai = S.c('hook', 'caiu'), tAnt = S.c('hook', 'Antártida');
      // tremor ativo JA EM t = 0.0s!
      const shake = 10 + hits(t, [{ t: s0, a: 26, d: 0.45 }, { t: tCai, a: 34, d: 0.48 }, { t: tAnt, a: 22, d: 0.35 }]);

      // Ceu antartico gelado com aurora boreal
      fillScreen(ctx, vGrad(ctx, [[0, '#041428'], [0.42, '#0C4A6E'], [0.76, '#38BDF8'], [1, '#082F49']]));
      // faixa de aurora verde/roxa no ceu
      ctx.save(); ctx.globalAlpha = 0.36;
      ctx.beginPath();
      ctx.moveTo(-60, 480);
      ctx.quadraticCurveTo(320, 340 + Math.sin(t * 2.5) * 35, 620, 460);
      ctx.quadraticCurveTo(880, 540 - Math.sin(t * 2.5) * 28, 1140, 390);
      ctx.lineTo(1140, 580); ctx.lineTo(-60, 620); ctx.closePath();
      ctx.fillStyle = vGrad(ctx, [[0, '#34D399'], [0.5, '#A855F7'], [1, 'rgba(34,211,238,0)']], 340, 620);
      ctx.fill();
      ctx.restore();

      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.06], [tCai, 1.14, eBack], [s1, 1.04]]), shake }, t);

      // linhas de velocidade e caos JA EM t = 0.0s!
      speedLines(ctx, 510, 820, 30, 180, 1080, '#67E8F9', 0.35, t * 1.4);

      // mar gelado + montanhas ao fundo
      ctx.beginPath(); ctx.moveTo(-80, 1120); ctx.lineTo(140, 860); ctx.lineTo(340, 1120); ctx.closePath();
      outlined(ctx, '#BAE6FD', 6);
      ctx.beginPath(); ctx.moveTo(640, 1120); ctx.lineTo(870, 840); ctx.lineTo(1120, 1120); ctx.closePath();
      outlined(ctx, '#7DD3FC', 6);
      ctx.fillStyle = '#0369A1'; ctx.fillRect(-120, 1115, W + 240, 860);

      // iceberg principal onde Zeca aterrissa
      ctx.beginPath();
      ctx.moveTo(145, 1145); ctx.lineTo(235, 1085); ctx.lineTo(790, 1085); ctx.lineTo(875, 1150);
      ctx.lineTo(815, 1280); ctx.lineTo(205, 1280); ctx.closePath();
      outlined(ctx, '#E0F2FE', 8);
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath(); ctx.moveTo(145, 1145); ctx.lineTo(875, 1150); ctx.lineTo(815, 1280); ctx.lineTo(205, 1280); ctx.closePath();
      ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();

      // PORTAL ESPIRAL ROXO/CIANO JA ABERTO EM t = 0.0s!
      const pScale = kf(t, [[s0, 1.0], [tCai, 1.15, eBack], [tAnt, 0.72], [s1, 0.35]]);
      drawPortal(ctx, 495, 625, 220 * pScale, 92 * pScale, t, 1.0);

      // travesseiro de pijama saindo voando do portal ja em t = 0.0s!
      const pilX = kf(t, [[s0, 315], [tCai, 245, eOut], [s1, 225]]);
      const pilY = kf(t, [[s0, 745], [tCai, 1080, eOut], [s1, 1095]]);
      drawPillow(ctx, pilX, pilY, 0.92, kf(t, [[s0, -0.55], [tCai, -0.15], [s1, -0.1]]));

      // Zeca caindo do portal ja no caos em t = 0.0s e pousando no iceberg!
      const zY = kf(t, [[s0, 835], [tCai, pelvisFromFeet(1140, 1.02), eOut], [s1, pelvisFromFeet(1140, 1.02)]]);
      const zRot = kf(t, [[s0, -0.16], [tCai, 0, eBack], [s1, 0]]);
      contactShadow(ctx, 495, 1145, kf(t, [[s0, 70], [tCai, 130]]), 0.34);
      drawZeca(ctx, st, {
        x: 495, y: zY, scale: 1.02, rot: zRot, t,
        wind: [28, -45],
        rim: { color: '#22D3EE', dir: [0, -1] }
      });

      // 3 Pinguins chocados ao redor do iceberg JA VISIVEIS EM t = 0.0s!
      drawPenguin(ctx, 215, 1110, 0.88, false, 'shock', t);
      drawPenguin(ctx, 735, 1105, 0.90, true, 'shock', t + 0.3);
      drawPenguin(ctx, 835, 1150, 0.74, true, 'shock', t + 0.7);

      ctx.restore();

      // Nevasca + TITULO GIGANTE DE IMPACTO JA VISIVEL EM t = 0.0s (limpo entre HUD y=282, regua direita e portal)!
      drawSnow(ctx, 42, t);
      drawImpactTitle(ctx, 465, 388, t);
    }
  };

  // ----------------------------------------------------------------- 2. REGRA (SALA + GLOBO ALEATORIO + 71% AGUA)
  SC.regra = {
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'point_hook', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('regra', 'espirro'), pose: 'shrug_question', expr: 'curious', dur: 0.16, ease: 'back' },
        { t: S.c('regra', 'planeta'), pose: 'shock_closeup', expr: 'shock', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('regra', 'Zeca'), S.c('regra', 'espirro'), S.c('regra', 'aleatório'), S.c('regra', 'planeta')]; },
    hud(S) {
      const s0 = S.start('regra'), tEsp = S.c('regra', 'espirro');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 0', badgeT: s0, badgeCol: '#2ED573',
          label: t => t < tEsp ? 'EM CASA (SALA)' : 'DESTINO ALEATÓRIO',
          value: t => t < tEsp ? '0 KM' : '??? KM',
          km: 0, blocks: t => t < tEsp ? 1 : 4
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const tEsp = S.c('regra', 'espirro'), tPla = S.c('regra', 'planeta');

      // Sala aconchegante do Zeca
      fillScreen(ctx, vGrad(ctx, [[0, '#1E293B'], [0.6, '#334155'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tPla, 1.1, eBack], [s1, 1.05]]), shake: hits(t, [{ t: tPla, a: 18, d: 0.3 }]) }, t);

      // piso + tapete + janela + sofa
      ctx.fillStyle = '#475569'; ctx.fillRect(-120, 1185, W + 240, 780);
      ctx.beginPath(); ctx.ellipse(490, 1215, 320, 44, 0, 0, Math.PI * 2); outlined(ctx, '#7C2D12', 5);
      // janela atras
      rr(ctx, 110, 560, 230, 220, 12); outlined(ctx, '#38BDF8', 7);
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(225, 560); ctx.lineTo(225, 780); ctx.moveTo(110, 670); ctx.lineTo(340, 670); ctx.stroke();
      // sofa azul
      rr(ctx, 125, 965, 450, 225, 24); outlined(ctx, '#1D4ED8', 7);
      rr(ctx, 155, 1055, 390, 95, 16); outlined(ctx, '#2563EB', 5);

      // Zeca normal na sala
      contactShadow(ctx, 355, 1215, 115, 0.32);
      drawZeca(ctx, st, { x: 355, y: pelvisFromFeet(1215, 1.0), scale: 1.0, t, rim: { color: '#FFD400', dir: [-0.7, -0.7] } });

      // Globo da Terra com pinos de teletransporte piscando a direita quando apresenta a regra!
      const globeK = eBack(clamp((t - tEsp) / 0.28, 0, 1));
      if (globeK > 0.02) {
        drawPortal(ctx, 715, 865, 195 * globeK, 195 * globeK, t, 0.45);
        drawEarthGlobe(ctx, 715, 865, 155 * globeK, t * 0.85, true, t);
        pill(ctx, 715, 1070, 345, 68, '#0B0F19', '#22D3EE', '71% É ÁGUA!', '#22D3EE', 36);
      }

      pill(ctx, 495, 445, 660, 84, '#0B0F19', '#FFD400',
        t < tEsp ? 'ESSE É O ZECA NA SALA' : '1 ESPIRRO = LUGAR ALEATÓRIO!',
        '#FFD400', 38);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 3. ESPIRRO 1 (ANTARTIDA - 4.800 KM)
  SC.espirro1 = {
    keys(S) {
      return [
        { t: S.start('espirro1'), pose: 'land', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('espirro1', 'congelando'), pose: 'freezing_hug', expr: 'freezing', dur: 0.16, ease: 'back' },
        { t: S.c('espirro1', 'pinguins'), pose: 'freezing_hug', expr: 'freezing', dur: 0.14, ease: 'inout' }
      ];
    },
    ev(S) { return [S.c('espirro1', 'cinco'), S.c('espirro1', 'congelando'), S.c('espirro1', 'pinguins'), S.c('espirro1', 'torto')]; },
    hud(S) {
      const s0 = S.start('espirro1'), tCin = S.c('espirro1', 'cinco');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 1', badgeT: s0, badgeCol: '#22D3EE',
          label: 'ANTÁRTIDA (-40 GRAUS)',
          km: t => HUD.roll(t, s0, tCin + 0.35, 1, 4800, 'lin')
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro1'), s1 = S.end('espirro1');
      const tCon = S.c('espirro1', 'congelando'), tPin = S.c('espirro1', 'pinguins');

      fillScreen(ctx, vGrad(ctx, [[0, '#0C4A6E'], [0.55, '#38BDF8'], [1, '#E0F2FE']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.02], [tPin, 1.12, eBack], [s1, 1.06]]), shake: hits(t, [{ t: s0, a: 22, d: 0.35 }]) }, t);

      // montanhas geladas + planicie de gelo
      ctx.beginPath(); ctx.moveTo(-80, 1110); ctx.lineTo(180, 740); ctx.lineTo(440, 1110); ctx.closePath(); outlined(ctx, '#BAE6FD', 6);
      ctx.beginPath(); ctx.moveTo(560, 1110); ctx.lineTo(840, 710); ctx.lineTo(1140, 1110); ctx.closePath(); outlined(ctx, '#7DD3FC', 6);
      ctx.fillStyle = '#E0F2FE'; ctx.fillRect(-120, 1105, W + 240, 860);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-120, 1105); ctx.lineTo(W + 120, 1105); ctx.stroke();

      // portal fechando em cima
      const pClose = clamp(1 - (t - s0) / 0.55, 0, 1);
      if (pClose > 0.02) drawPortal(ctx, 470, 610, 190 * pClose, 75 * pClose, t, pClose);

      // Zeca congelando tremendo de frio!
      drawPillow(ctx, 310, 1165, 0.8, -0.2);
      contactShadow(ctx, 470, 1200, 120, 0.28);
      drawZeca(ctx, st, {
        x: 470 + (t >= tCon ? Math.sin(t * 68) * 5 : 0),
        y: pelvisFromFeet(1200, 1.06), scale: 1.06, t,
        rim: { color: '#BAE6FD', dir: [0, -1] }
      });

      // 3 Pinguins olhando torto (skeptic!)
      drawPenguin(ctx, 180, 1125, 0.92, false, 'skeptic', t);
      drawPenguin(ctx, 735, 1120, 0.95, true, 'skeptic', t + 0.4);
      drawPenguin(ctx, 845, 1165, 0.78, true, 'skeptic', t + 0.9);

      if (t >= tPin - 0.1) {
        drawBalloon(ctx, 715, 920, '"DE PIJAMA?!"', eBack(clamp((t - (tPin - 0.1)) / 0.2, 0, 1)), '#FFFFFF', '#0B0F19', 34);
      }
      ctx.restore();
      drawSnow(ctx, 45, t);
    }
  };

  // ------------------------------------------------------------- 4. ESPIRRO 2 (TOQUIO - 18.500 KM - PARA-RAIOS!)
  SC.espirro2 = {
    keys(S) {
      return [
        { t: S.start('espirro2'), pose: BALANCE_SPIRE, expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('espirro2', 'equilibrando'), pose: 'dodge_lean', expr: 'scream', dur: 0.16, ease: 'back' },
        { t: S.c('espirro2', 'Tóquio'), pose: BALANCE_SPIRE, expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('espirro2', 'dezoito'), S.c('espirro2', 'equilibrando'), S.c('espirro2', 'Tóquio')]; },
    hud(S) {
      const s0 = S.start('espirro2'), tDez = S.c('espirro2', 'dezoito');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 2', badgeT: s0, badgeCol: '#FF7A29',
          label: 'TÓQUIO, JAPÃO',
          km: t => HUD.roll(t, s0, tDez + 0.4, 4800, 18500, 'lin'),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro2'), s1 = S.end('espirro2');
      const tToq = S.c('espirro2', 'Tóquio');
      const shake = 5 + hits(t, [{ t: s0, a: 24, d: 0.35 }, { t: tToq, a: 30, d: 0.4 }]);

      // Ceu noturno neon de Toquio
      fillScreen(ctx, vGrad(ctx, [[0, '#090920'], [0.55, '#1E1B4B'], [1, '#4C1D95']]));
      drawStars(ctx, 34, 900, t);

      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tToq, 1.12, eBack], [s1, 1.06]]), shake }, t);

      // Relampago dramatico quando fala Toquio!
      if (t >= tToq && t < tToq + 0.45) {
        ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(760, 290); ctx.lineTo(680, 520); ctx.lineTo(745, 560); ctx.lineTo(635, 840); ctx.stroke();
      }

      // Skyline de arranha-ceus neon la embaixo dando vertigem (placas dentro da zona segura!)
      const blds = [
        [52, 138, 540, '#0F172A', '#EC4899', 'TOKYO'],
        [205, 125, 455, '#1E293B', '#22D3EE', 'NEON'],
        [680, 130, 515, '#1E293B', '#A855F7', '24H'],
        [825, 135, 580, '#0F172A', '#F43F5E', '']
      ];
      for (const [bx, bw, bh, col, neon, txt] of blds) {
        rr(ctx, bx, 1520 - bh, bw, bh, 8); outlined(ctx, col, 6);
        for (let wy = 1520 - bh + 26; wy < 1440; wy += 38) {
          rr(ctx, bx + 16, wy, bw - 32, 16, 4); ctx.fillStyle = neon; ctx.globalAlpha = 0.72; ctx.fill(); ctx.globalAlpha = 1;
        }
        if (txt) pill(ctx, bx + bw / 2, 1520 - bh + 44, bw - 14, 42, '#0B0F19', neon, txt, neon, 24);
      }

      // Topo pontudo do arranha-ceu central + haste de para-raios!
      ctx.beginPath(); ctx.moveTo(350, 1520); ctx.lineTo(445, 1210); ctx.lineTo(545, 1210); ctx.lineTo(640, 1520); ctx.closePath();
      outlined(ctx, '#334155', 7);
      // haste metalica do para-raios
      rr(ctx, 484, 1020, 22, 200, 8); outlined(ctx, '#CBD5E1', 6);
      ctx.beginPath(); ctx.arc(495, 1020, 18, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
      // faiscas eletricas no para-raios
      ctx.strokeStyle = '#67E8F9'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        const a = t * 8 + i * 1.57;
        ctx.beginPath(); ctx.moveTo(495, 1020); ctx.lineTo(495 + Math.cos(a) * 44, 1020 + Math.sin(a) * 30); ctx.stroke();
      }

      // portal fechando atras
      const pClose = clamp(1 - (t - s0) / 0.5, 0, 1);
      if (pClose > 0.02) drawPortal(ctx, 495, 620, 185 * pClose, 80 * pClose, t, pClose);

      // Zeca equilibrando no topo do para-raios balancando no vento!
      const sway = Math.sin(t * 7.5) * 0.14;
      drawZeca(ctx, st, {
        x: 495 + Math.sin(t * 7.5) * 16,
        y: pelvisFromFeet(1018, 0.96), scale: 0.96, rot: sway, t,
        wind: [55, -10], rim: { color: '#EC4899', dir: [-1, -0.4] }
      });

      pill(ctx, 495, 430, 460, 74, '#0B0F19', '#EC4899', 'TÓQUIO: 333 METROS!', '#FFD400', 38);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. ESPIRRO 3 (FINAL DE FUTEBOL - 11.200 KM - CARTAO VERMELHO!)
  SC.espirro3 = {
    keys(S) {
      return [
        { t: S.start('espirro3'), pose: 'land', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('espirro3', 'futebol'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('espirro3', 'cartão'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('espirro3', 'pijama'), S.c('espirro3', 'final'), S.c('espirro3', 'cartão'), S.c('espirro3', 'vermelho')]; },
    hud(S) {
      const s0 = S.start('espirro3'), tFin = S.c('espirro3', 'final'), tCar = S.c('espirro3', 'cartão');
      return {
        bar: null, ruler: null,
        alert: { t0: tCar, text: 'CARTÃO VERMELHO!' },
        customHud: teleportHud({
          badge: 'ESPIRRO 3', badgeT: s0, badgeCol: '#FFD400',
          label: 'FINAL DE FUTEBOL',
          km: t => HUD.roll(t, s0, tFin + 0.3, 18500, 11200, 'lin')
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro3'), s1 = S.end('espirro3');
      const tCar = S.c('espirro3', 'cartão'), tVer = S.c('espirro3', 'vermelho');
      const shake = hits(t, [{ t: s0, a: 22, d: 0.35 }, { t: tCar, a: 28, d: 0.4 }, { t: tVer, a: 24, d: 0.35 }]);

      // Ceu noturno de estadio + refletores
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.45, '#1E3A8A'], [1, '#14532D']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tCar, 1.12, eBack], [s1, 1.06]]), shake }, t);

      // refletores do estadio
      for (const lx of [165, 845]) {
        glow(ctx, lx, 520, 260, 'rgba(254,249,195,A)', 0.42);
        rr(ctx, lx - 55, 485, 110, 44, 10); outlined(ctx, '#F8FAFC', 5);
      }

      // arquibancadas lotadas de torcida colorida pulando!
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-100, 620, W + 200, 380);
      const crowdCols = ['#EF4444', '#FACC15', '#3B82F6', '#22C55E', '#F8FAFC', '#F97316'];
      for (let row = 0; row < 5; row++) {
        const ry = 665 + row * 62;
        for (let i = 0; i < 18; i++) {
          const cx = 35 + i * 56;
          const jump = Math.abs(Math.sin(t * 7 + i * 1.3 + row)) * 12;
          ctx.beginPath(); ctx.arc(cx, ry - jump, 16, 0, Math.PI * 2);
          ctx.fillStyle = crowdCols[(i + row * 3) % crowdCols.length]; ctx.fill();
          ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
        }
      }
      // placar da final no alto da arquibancada
      pill(ctx, 495, 585, 420, 74, '#0B0F19', '#22C55E', 'FINAL  0 x 0', '#FFD400', 42);

      // gramado verde listrado + linha do meio campo + bola de futebol
      ctx.fillStyle = '#16A34A'; ctx.fillRect(-120, 995, W + 240, 980);
      ctx.fillStyle = '#15803D';
      for (let gx = -80; gx < W + 120; gx += 160) ctx.fillRect(gx, 995, 80, 980);
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-100, 1060); ctx.lineTo(W + 100, 1060); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(495, 1185, 220, 56, 0, 0, Math.PI * 2); ctx.stroke();

      // bola de futebol rolando
      const ballX = 225 + Math.sin(t * 3) * 18;
      ctx.beginPath(); ctx.arc(ballX, 1185, 34, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 5);
      ctx.beginPath(); ctx.arc(ballX, 1185, 13, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();

      // Zeca de pijama no meio do campo com travesseiro caido
      drawPillow(ctx, 195, 1095, 0.72, -0.25);
      contactShadow(ctx, 355, 1215, 125, 0.34);
      drawZeca(ctx, st, { x: 355, y: pelvisFromFeet(1215, 1.02), scale: 1.02, t, rim: { color: '#FEF08A', dir: [0, -1] } });

      // Juiz entrando da direita e erguendo o CARTAO VERMELHO GIGANTE!
      const refIn = eOut(clamp((t - (tCar - 0.55)) / 0.38, 0, 1));
      const refX = lerp(1100, 725, refIn);
      const raiseK = clamp((t - (tCar - 0.15)) / 0.28, 0, 1);
      drawReferee(ctx, refX, 1095, 0.98, t, raiseK);

      if (t >= tVer - 0.1) {
        drawBalloon(ctx, 495, 470, 'EXPULSO DE PIJAMA!', eBack(clamp((t - (tVer - 0.1)) / 0.2, 0, 1)), '#EF4444', '#FFFFFF', 36);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. ESPIRRO 4 (DESERTO DO SAARA - 8.900 KM - CAMELO!)
  SC.espirro4 = {
    keys(S) {
      return [
        { t: S.start('espirro4'), pose: 'land', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('espirro4', 'camelo'), pose: 'dodge_lean', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('espirro4', 'capuz'), pose: 'shock_closeup', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('espirro4', 'cai'), S.c('espirro4', 'Saara'), S.c('espirro4', 'camelo'), S.c('espirro4', 'capuz')]; },
    hud(S) {
      const s0 = S.start('espirro4'), tSaa = S.c('espirro4', 'Saara');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 4', badgeT: s0, badgeCol: '#FFD400',
          label: 'DESERTO DO SAARA (48 GRAUS)',
          km: t => HUD.roll(t, s0, tSaa + 0.35, 11200, 8900, 'lin')
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro4'), s1 = S.end('espirro4');
      const tCam = S.c('espirro4', 'camelo'), tCap = S.c('espirro4', 'capuz');

      // Ceu escaldante do Saara + sol gigante
      fillScreen(ctx, vGrad(ctx, [[0, '#C2410C'], [0.48, '#F59E0B'], [0.82, '#FDE68A'], [1, '#D97706']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tCam, 1.1, eBack], [s1, 1.05]]), shake: hits(t, [{ t: s0, a: 22, d: 0.3 }, { t: tCap, a: 20, d: 0.3 }]) }, t);

      // Sol escaldante
      glow(ctx, 210, 520, 220, 'rgba(254,240,138,A)', 0.65);
      ctx.beginPath(); ctx.arc(210, 520, 84, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 6);

      // Piramides distantes + dunas douradas
      ctx.beginPath(); ctx.moveTo(540, 1020); ctx.lineTo(680, 770); ctx.lineTo(830, 1020); ctx.closePath(); outlined(ctx, '#D97706', 6);
      ctx.beginPath(); ctx.moveTo(740, 1020); ctx.lineTo(845, 840); ctx.lineTo(960, 1020); ctx.closePath(); outlined(ctx, '#B45309', 6);
      ctx.beginPath();
      ctx.moveTo(-120, 1040); ctx.quadraticCurveTo(260, 960, 560, 1045); ctx.quadraticCurveTo(860, 1110, 1200, 1015);
      ctx.lineTo(1200, 1980); ctx.lineTo(-120, 1980); ctx.closePath();
      outlined(ctx, '#FBBF24', 7);

      // Zeca suando tentando escapar na areia
      const pull = t >= tCap ? Math.sin(t * 22) * 8 : 0;
      contactShadow(ctx, 355 + pull, 1215, 125, 0.32);
      drawZeca(ctx, st, {
        x: 355 + pull, y: pelvisFromFeet(1215, 1.04), scale: 1.04, t, look: 1,
        rim: { color: '#FEF08A', dir: [-0.8, -0.6] }
      });

      // Camelo carismatico mastigando o capuz do Zeca a direita!
      drawCamel(ctx, 705, 1045, 1.18, t);

      if (t >= tCam - 0.1) {
        drawBalloon(ctx, 515, 595, '"NHAC! NHAC!"', eBack(clamp((t - (tCam - 0.1)) / 0.18, 0, 1)), '#FFFFFF', '#B45309', 40);
      }
      pill(ctx, 495, 430, 470, 76, '#0B0F19', '#F59E0B', 'SAARA: 48 GRAUS!', '#FFD400', 38);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 7. ESPIRRO 5 (71% OCEANO - PACIFICO COM TUBARAO!)
  SC.espirro5 = {
    keys(S) {
      return [
        { t: S.start('espirro5'), pose: 'freefall_scream', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('espirro5', 'Cai'), pose: 'space_float_panic', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('espirro5', 'tubarão'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('espirro5', 'setenta'), S.c('espirro5', 'oceano'), S.c('espirro5', 'Cai'), S.c('espirro5', 'tubarão')]; },
    hud(S) {
      const s0 = S.start('espirro5'), tCai = S.c('espirro5', 'Cai'), tTub = S.c('espirro5', 'tubarão');
      return {
        bar: null, ruler: null,
        alert: { t0: tTub, text: 'TUBARÃO NA ÁREA!' },
        customHud: teleportHud({
          badge: 'ESPIRRO 5', badgeT: s0, badgeCol: '#22D3EE',
          label: 'OCEANO PACÍFICO',
          km: t => HUD.roll(t, s0, tCai + 0.35, 8900, 12600, 'lin'),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro5'), s1 = S.end('espirro5');
      const tCai = S.c('espirro5', 'Cai'), tTub = S.c('espirro5', 'tubarão');
      const shake = hits(t, [{ t: tCai, a: 26, d: 0.38 }, { t: tTub, a: 28, d: 0.4 }]);

      // Ceu azul oceanico + horizonte de mar sem fim
      fillScreen(ctx, vGrad(ctx, [[0, '#0369A1'], [0.46, '#38BDF8'], [0.56, '#0284C7'], [1, '#082F49']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tTub, 1.12, eBack], [s1, 1.06]]), shake }, t);

      // ondas de fundo
      ctx.fillStyle = '#0369A1';
      ctx.beginPath(); ctx.moveTo(-120, 1020);
      for (let x = -120; x <= W + 160; x += 120) {
        ctx.quadraticCurveTo(x + 60, 985 + Math.sin(t * 5 + x * 0.02) * 18, x + 120, 1020);
      }
      ctx.lineTo(W + 160, 1980); ctx.lineTo(-120, 1980); ctx.closePath();
      ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();

      // Grafico 71% AGUA em destaque no topo esquerdo (antes do alerta de tubarao)
      if (t < tTub) {
        const pieK = eBack(clamp((t - s0) / 0.24, 0, 1));
        drawPie71(ctx, 225, 550, 118, pieK);
        pill(ctx, 560, 535, 360, 78, '#0B0F19', '#22D3EE', '71% É OCEANO!', '#FFD400', 40);
      }

      // Zeca caindo / flutuando desesperado na agua!
      const zY = kf(t, [[s0, 740], [tCai, 1085, eOut], [s1, 1085 + Math.sin(t * 6) * 16]]);
      drawZeca(ctx, st, { x: 355, y: zY, scale: 1.0, t, look: 1, rim: { color: '#7DD3FC', dir: [0, -1] } });

      // Tubarao simpatico surgindo da agua a direita dando OI logo que Zeca cai no Pacifico!
      const sharkIn = eBack(clamp((t - (tCai - 0.08)) / 0.36, 0, 1));
      const sharkY = lerp(1420, 1065, clamp(sharkIn, 0, 1.12));
      if (t >= tCai - 0.12) {
        drawShark(ctx, 725, sharkY, 1.05, t);
        if (t >= tCai + 0.12) {
          drawBalloon(ctx, 645, 760, '"OI, AMIGO!"', eBack(clamp((t - (tCai + 0.12)) / 0.18, 0, 1)), '#FFFFFF', '#0369A1', 38);
        }
      }

      // ondas de primeiro plano cobrindo a cintura do Zeca e base do tubarao
      ctx.fillStyle = '#0284C7';
      ctx.beginPath(); ctx.moveTo(-120, 1140);
      for (let x = -120; x <= W + 160; x += 130) {
        ctx.quadraticCurveTo(x + 65, 1095 + Math.cos(t * 6 + x * 0.02) * 22, x + 130, 1140);
      }
      ctx.lineTo(W + 160, 1980); ctx.lineTo(-120, 1980); ctx.closePath();
      ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();

      // respingos brancos no impacto da agua
      const spK = clamp((t - tCai) / 0.5, 0, 1);
      if (spK > 0 && spK < 1) {
        ctx.fillStyle = '#E0F2FE'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          const ang = -Math.PI * 0.15 - (i / 7) * Math.PI * 0.7;
          const dist = 80 + spK * 190;
          ctx.beginPath(); ctx.arc(355 + Math.cos(ang) * dist, 1110 + Math.sin(ang) * dist, 14 * (1 - spK * 0.6), 0, Math.PI * 2);
          ctx.fill(); ctx.stroke();
        }
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 8. ESPIRRO 6 (CLIMAX: VULCAO ATIVO - 15.400 KM!)
  SC.espirro6 = {
    keys(S) {
      return [
        { t: S.start('espirro6'), pose: 'high_jump_arch', expr: 'scream', dur: 0.12, ease: 'back' },
        { t: S.c('espirro6', 'lava'), pose: 'freefall_scream', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('espirro6', 'pés'), pose: 'high_jump_arch', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('espirro6', 'aparece'), S.c('espirro6', 'vulcão'), S.c('espirro6', 'lava'), S.c('espirro6', 'pés')]; },
    hud(S) {
      const s0 = S.start('espirro6'), tVul = S.c('espirro6', 'vulcão');
      return {
        bar: null, ruler: null,
        alert: { t0: s0 + 0.08, text: 'PERIGO: VULCÃO ATIVO!' },
        customHud: teleportHud({
          badge: 'ESPIRRO 6', badgeT: s0,
          label: 'CRATERA DE LAVA',
          km: t => HUD.roll(t, s0, tVul + 0.35, 12600, 15400, 'lin'),
          alert: true, vibrate: true, blocks: 8
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('espirro6'), s1 = S.end('espirro6');
      const tLav = S.c('espirro6', 'lava');
      const shake = 8 + hits(t, [{ t: s0, a: 30, d: 0.4 }, { t: tLav, a: 34, d: 0.45 }]);

      // Ceu vulcanico infernal com brilho de lava
      fillScreen(ctx, vGrad(ctx, [[0, '#1C0A0A'], [0.45, '#7F1D1D'], [0.78, '#EA580C'], [1, '#FACC15']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.02], [tLav, 1.14, eBack], [s1, 1.08]]), shake }, t);

      speedLines(ctx, 500, 960, 26, 220, 1120, '#FB923C', 0.34, t * 1.1);

      // Paredes rochosas da cratera nas bordas
      ctx.beginPath(); ctx.moveTo(-120, 520); ctx.lineTo(240, 1160); ctx.lineTo(-120, 1450); ctx.closePath(); outlined(ctx, '#292524', 8);
      ctx.beginPath(); ctx.moveTo(1200, 490); ctx.lineTo(800, 1160); ctx.lineTo(1200, 1450); ctx.closePath(); outlined(ctx, '#292524', 8);

      // Lago de lava borbulhante!
      glow(ctx, 500, 1240, 480, 'rgba(251,146,60,A)', 0.65);
      ctx.fillStyle = vGrad(ctx, [[0, '#FACC15'], [0.45, '#F97316'], [1, '#DC2626']], 1130, 1520);
      ctx.fillRect(-120, 1140, W + 240, 820);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(-120, 1140); ctx.lineTo(W + 120, 1140); ctx.stroke();

      // bolhas de lava e jatos subindo nos lados
      for (let i = 0; i < 6; i++) {
        const bx = 175 + i * 130;
        const ph = (t * 2.2 + hash(i * 17)) % 1;
        const br = 18 + Math.sin(ph * Math.PI) * 34;
        ctx.beginPath(); ctx.arc(bx, 1185 - Math.sin(ph * Math.PI) * 35, br, 0, Math.PI * 2);
        outlined(ctx, '#FEF08A', 5);
      }
      // jatos laterais de magma
      for (const jx of [235, 755]) {
        const jh = 160 + Math.abs(Math.sin(t * 7 + jx)) * 180;
        ctx.beginPath();
        ctx.moveTo(jx - 32, 1150); ctx.quadraticCurveTo(jx, 1150 - jh, jx + 32, 1150); ctx.closePath();
        outlined(ctx, '#FACC15', 5);
      }

      // pedrinha minuscula no meio da lava onde Zeca pula de calor!
      ctx.beginPath(); ctx.ellipse(495, 1175, 125, 42, 0, 0, Math.PI * 2); outlined(ctx, '#44403C', 7);
      const hotHop = Math.abs(Math.sin(t * 16)) * 68;
      drawZeca(ctx, st, {
        x: 495, y: pelvisFromFeet(1155 - hotHop, 1.02), scale: 1.02, t,
        rim: { color: '#FEF08A', dir: [0, 1] }
      });

      // brasas subindo
      ctx.fillStyle = '#FEF08A';
      for (let i = 0; i < 24; i++) {
        const ex = hash(i * 29) * W;
        const ey = (1320 - ((t * 340 + hash(i * 43) * 900) % 900));
        ctx.beginPath(); ctx.arc(ex, ey, 4 + hash(i * 11) * 5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 9. TRAVA (VOLTA PRA CASA 0 KM + PRENDEDOR + BOLHA!)
  SC.trava = {
    keys(S) {
      return [
        { t: S.start('trava'), pose: 'land', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('trava', 'prendedor'), pose: 'idle', expr: 'focus', dur: 0.14, ease: 'back' },
        { t: S.c('trava', 'nariz'), pose: 'flex', expr: 'determined', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('trava', 'volta'), S.c('trava', 'casa'), S.c('trava', 'prendedor'), S.c('trava', 'nariz'), S.c('trava', 'bolha')]; },
    hud(S) {
      const s0 = S.start('trava'), tCas = S.c('trava', 'casa'), tNar = S.c('trava', 'nariz');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ESPIRRO 7', badgeT: tCas, badgeCol: '#2ED573',
          label: t => t < tNar ? 'DE VOLTA PRA CASA!' : 'BOLHA ANTIESPIRRO',
          value: '0 KM',
          km: t => t < tCas ? HUD.roll(t, s0, tCas, 15400, 0, 'lin') : 0,
          blocks: 1
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('trava'), s1 = S.end('trava');
      const tPre = S.c('trava', 'prendedor'), tNar = S.c('trava', 'nariz'), tBol = S.c('trava', 'bolha');

      // Sala segura em tons azul-petroleo calmantes
      fillScreen(ctx, vGrad(ctx, [[0, '#082F49'], [0.55, '#0F766E'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tBol, 1.08, eBack], [s1, 1.04]]), shake: hits(t, [{ t: tPre, a: 14, d: 0.25 }, { t: tNar, a: 16, d: 0.3 }]) }, t);

      ctx.fillStyle = '#1E293B'; ctx.fillRect(-120, 1210, W + 240, 760);

      // portal fechando atras do Zeca voltando pra casa
      const pClose = clamp(1 - (t - s0) / 0.65, 0, 1);
      if (pClose > 0.02) drawPortal(ctx, 505, 860, 220 * pClose, 260 * pClose, t, pClose);

      const bx = 505, scZ = 0.98, by = pelvisFromFeet(1210, scZ);
      contactShadow(ctx, bx, 1214, 130, 0.34);
      drawZeca(ctx, st, { x: bx, y: by, scale: scZ, t, rim: { color: '#5EEAD4', dir: [0, -1] } });

      // Prendedor amarelo gigante no nariz do Zeca!
      if (t >= tPre - 0.05) {
        const pinSc = eBack(clamp((t - (tPre - 0.05)) / 0.2, 0, 1));
        const noseY = by - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * scZ + 26 * scZ;
        drawClothespin(ctx, bx + 4, noseY, 0.88 * pinSc, 0.08);
      }

      // Bolha de vidro blindada fechando ao redor do Zeca logo apos prender o nariz!
      if (t >= tNar - 0.05) {
        const bubK = eBack(clamp((t - (tNar - 0.05)) / 0.30, 0, 1));
        ctx.save(); ctx.translate(bx, 945); ctx.scale(bubK, bubK); ctx.translate(-bx, -945);
        drawGlassBubble(ctx, bx, 945, 305, t, 0);
        ctx.restore();
        pill(ctx, 505, 435, 580, 82, '#082F49', '#5EEAD4', '100% PROTEGIDO!', '#5EEAD4', 42);
      } else {
        pill(ctx, 505, 435, 560, 82, '#0B0F19', '#2ED573', 'VOLTOU PRA CASA!', '#2ED573', 42);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 10. SUSPENSE (GATO + PIMENTA NA ENTRADA DE AR!)
  SC.suspense = {
    keys(S) {
      return [
        { t: S.start('suspense'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'inout' },
        { t: S.c('suspense', 'gato'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('suspense', 'pimenta'), pose: 'shock_closeup', expr: 'shock', dur: 0.12, ease: 'back' },
        { t: S.c('suspense', 'ar'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('suspense', 'salvo'), S.c('suspense', 'gato'), S.c('suspense', 'pote'), S.c('suspense', 'pimenta'), S.c('suspense', 'ar')]; },
    hud(S) {
      const tGat = S.c('suspense', 'gato'), tPim = S.c('suspense', 'pimenta');
      return {
        bar: null, ruler: null,
        alert: { t0: tPim, text: 'PIMENTA NO FILTRO DE AR!' },
        customHud: teleportHud({
          badge: t => t < tPim ? 'SALVO?' : 'PERIGO!', badgeT: tPim,
          badgeCol: t => t < tPim ? '#2ED573' : '#FF2E3B',
          label: 'BOLHA DE VIDRO',
          value: t => t < tPim ? '0 KM' : 'PIMENTA!',
          km: 0,
          alert: t => t >= tPim,
          vibrate: true,
          blocks: t => t < tGat ? 1 : (t < tPim ? 4 : 9)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('suspense'), s1 = S.end('suspense');
      const tGat = S.c('suspense', 'gato'), tPim = S.c('suspense', 'pimenta'), tAr = S.c('suspense', 'ar');
      const dangerK = clamp((t - tPim) / 0.45, 0, 1);

      // Iluminacao vai do seguro ao vermelho suspense!
      fillScreen(ctx, vGrad(ctx, [
        [0, dangerK > 0.3 ? '#450A0A' : '#0F172A'],
        [0.55, dangerK > 0.3 ? '#7F1D1D' : '#1E293B'],
        [1, '#09090B']
      ]));
      ctx.save();
      camApply(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPim, 1.08], [tAr, 1.18, eIn], [s1, 1.22]]),
        shake: dangerK > 0.1 ? 8 * dangerK : 0
      }, t);

      ctx.fillStyle = '#18181B'; ctx.fillRect(-120, 1215, W + 240, 760);

      // Zeca dentro da bolha (a direita do centro para abrir palco pro gato + duto a esquerda!)
      const bx = 595, scZ = 0.94, by = pelvisFromFeet(1210, scZ);
      drawZeca(ctx, st, { x: bx, y: by, scale: scZ, t, look: t >= tGat ? -1 : 0, rim: { color: dangerK > 0.2 ? '#FCA5A5' : '#5EEAD4', dir: [-1, -0.4] } });
      const noseY = by - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * scZ + 24 * scZ;
      drawClothespin(ctx, bx + 2, noseY, 0.84, 0.06);

      // Bolha de vidro com duto de entrada de ar em (bx - 315*1.15 ~ 230, y ~ 705)
      drawGlassBubble(ctx, bx, 955, 295, t, dangerK);

      // Prateleira na parede acima do duto de entrada de ar!
      rr(ctx, 35, 655, 275, 24, 8); outlined(ctx, '#78350F', 5);

      // Gato laranja travesso na prateleira empurrando o pote de PIMENTA!
      const pawPush = clamp((t - tGat) / 0.45, 0, 1);
      drawCat(ctx, 135, 608, 0.86, t, pawPush);

      // Pote de PIMENTA tombando exatamente sobre o funil da entrada de ar!
      const fallK = clamp((t - (tPim - 0.18)) / 0.42, 0, 1);
      const jarX = lerp(248, 255, fallK);
      const jarY = lerp(598, 655, eOut(fallK));
      const jarRot = lerp(0, 2.35, eOut(fallK));
      drawPepperJar(ctx, jarX, jarY, 0.86, jarRot);

      // Nuvem de po de pimenta entrando pelo funil e enchendo a bolha!
      if (fallK > 0.25) {
        const spill = clamp((t - tPim) / 0.65, 0, 1);
        for (let i = 0; i < 26; i++) {
          const prog = (spill * 1.4 + hash(i * 19) * 0.6) % 1;
          const px = lerp(255, bx - 40 + (hash(i * 31) - 0.5) * 180, prog);
          const py = lerp(705, 860 + (hash(i * 41) - 0.5) * 160, prog);
          ctx.globalAlpha = 0.78 * (1 - prog * 0.3);
          ctx.fillStyle = i % 2 ? '#DC2626' : '#991B1B';
          ctx.beginPath(); ctx.arc(px, py, 7 + hash(i * 13) * 11, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (t >= tAr - 0.15) {
        drawBalloon(ctx, 595, 555, '"A-A-ATCHIM..."', eBack(clamp((t - (tAr - 0.15)) / 0.2, 0, 1)), '#FFD400', '#991B1B', 42);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 11. PAYOFF (5 ESPIRROS SEGUIDOS -> ESPIRRO 12 NA LUA!)
  SC.payoff = {
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'freefall_scream', expr: 'scream', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'trezentos'), pose: 'space_float_panic', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'bandeira'), pose: PLANT_FLAG, expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('payoff', 'Cinco'), S.c('payoff', 'seguidos'), S.c('payoff', 'trezentos'), S.c('payoff', 'bandeira'), S.c('payoff', 'Lua')]; },
    hud(S) {
      const s0 = S.start('payoff'), tTre = S.c('payoff', 'trezentos'), tBan = S.c('payoff', 'bandeira');
      return {
        bar: null, ruler: null,
        alert: { t0: tTre, text: 'LUA: 384.400 KM!' },
        customHud: teleportHud({
          badge: t => {
            if (t >= tTre) return 'ESPIRRO 12';
            const step = clamp(Math.floor(((t - s0) / Math.max(0.2, tTre - s0)) * 5), 0, 4);
            return 'ESPIRRO ' + (8 + step);
          },
          badgeT: tTre,
          label: t => t < tTre ? 'CRISE DE ESPIRROS!' : 'DISTÂNCIA: ESPAÇO',
          km: t => t < tTre
            ? HUD.roll(t, s0, tTre, 1200, 19500, 'lin')
            : HUD.roll(t, tTre, tBan, 19500, 384400, 'lin'),
          alert: true, vibrate: true, blocks: 10
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tTre = S.c('payoff', 'trezentos'), tBan = S.c('payoff', 'bandeira');
      const onMoon = t >= tTre;
      const shake = hits(t, [{ t: s0, a: 32, d: 0.45 }, { t: tTre, a: 40, d: 0.55 }, { t: tBan, a: 28, d: 0.4 }]) + (onMoon ? 3 : 14);

      if (!onMoon) {
        // Beat 1: Crise frenetica de 5 espirros seguidos! Flashes de biomas + portais explodindo!
        const flashIdx = Math.floor((t - s0) * 9) % 5;
        const bgs = ['#0C4A6E', '#C2410C', '#14532D', '#4C1D95', '#7F1D1D'];
        fillScreen(ctx, bgs[flashIdx]);
        ctx.save();
        camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.04], [tTre, 1.28, eIn]]), shake }, t);
        speedLines(ctx, 505, 920, 38, 130, 1150, '#FFD400', 0.6, t * 3.5);
        drawPortal(ctx, 505, 910, 310 + Math.sin(t * 28) * 35, 310 + Math.cos(t * 28) * 35, t * 2.2, 0.95);
        drawZeca(ctx, st, {
          x: 505, y: 960, scale: 1.06, rot: Math.sin(t * 24) * 0.25, t,
          rim: { color: '#FFD400', dir: [0, -1] }
        });
        drawBalloon(ctx, 505, 480, '"ATCHIM! x5!"', 1.08 + Math.sin(t * 25) * 0.08, '#FFD400', '#DC2626', 48);
        ctx.restore();
        return;
      }

      // Beat 2: SUPERFICIE DA LUA (384.400 KM) COM A TERRA NO CEU E BANDEIRA DO ZECA!
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.6, '#0F172A'], [1, '#1E293B']]));
      drawStars(ctx, 64, 1320, t);

      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[tTre, 1.14, eBack], [tBan, 1.05], [s1, 1.1]]), shake }, t);

      // Planeta Terra brilhando no ceu negro da Lua (limpo abaixo do alerta y=400!)
      drawEarthGlobe(ctx, 220, 610, 112, t * 0.4, false, t);
      label(ctx, 'CASA', 220, 755, 28, '#7DD3FC');

      // Horizonte cinza curvo da Lua com crateras
      ctx.beginPath();
      ctx.ellipse(500, 1520, 740, 420, 0, Math.PI, Math.PI * 2);
      ctx.lineTo(1240, 1980); ctx.lineTo(-240, 1980); ctx.closePath();
      outlined(ctx, '#94A3B8', 8);
      // crateras
      for (const [cx, cy, rx, ry] of [[240, 1215, 78, 22], [725, 1190, 92, 26], [470, 1265, 58, 16]]) {
        ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); outlined(ctx, '#64748B', 5);
      }

      // Travesseiro flutuando em gravidade zero!
      drawPillow(ctx, 215, 960 + Math.sin(t * 3.2) * 26, 0.85, Math.sin(t * 1.8) * 0.35);

      // Zeca de moletom vermelho na Lua + capacete bolha transparente (mantendo 100% o rosto!)
      const zx = 450, zy = pelvisFromFeet(1185, 1.02);
      contactShadow(ctx, zx, 1190, 125, 0.36);
      drawZeca(ctx, st, { x: zx, y: zy, scale: 1.02, t, rim: { color: '#E2E8F0', dir: [-0.8, -0.6] } });
      // capacete espacial translucido ao redor da cabeca
      const headY = zy - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * 1.02;
      ctx.save();
      ctx.beginPath(); ctx.arc(zx, headY - 6, 116, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186,230,253,0.16)'; ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#E2E8F0'; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.72)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(zx, headY - 6, 98, -Math.PI * 0.78, -Math.PI * 0.52); ctx.stroke();
      ctx.restore();

      // Bandeira do Zeca fincada bem ao lado da mao direita do Zeca na Lua!
      const flagK = eBack(clamp((t - (tBan - 0.15)) / 0.28, 0, 1));
      if (flagK > 0.02) {
        drawMoonFlag(ctx, 590, 1178, 1.02 * flagK, t);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 12. CTA ZECA (TRAVA 2: ESCOLHA A OU B - 2 CARDS!)
  SC.cta_zeca = {
    keys(S) {
      return [
        { t: S.start('cta_zeca'), pose: 'shrug_question', expr: 'curious', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'mente'), pose: POINT_CARD_LEFT, expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'invisível'), pose: POINT_CARD_RIGHT, expr: 'smug', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'Comenta'), pose: 'point_hook', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'ideia'), pose: 'flex', expr: 'determined', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('cta_zeca', 'Zeca'),
        S.c('cta_zeca', 'mente'),
        S.c('cta_zeca', 'escola'),
        S.c('cta_zeca', 'invisível'),
        S.c('cta_zeca', 'Comenta'),
        S.c('cta_zeca', '1'),
        S.c('cta_zeca', '2'),
        S.c('cta_zeca', 'ideia')
      ];
    },
    hud(S) {
      const s0 = S.start('cta_zeca');
      return {
        bar: null, ruler: null, alert: null,
        customHud: teleportHud({
          badge: 'ZECA', badgeT: s0, badgeCol: '#FFD400',
          label: 'PRÓXIMO EPISÓDIO', value: 'ESCOLHE 1 OU 2!',
          km: 0, blocks: 10, hideGauge: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('cta_zeca'), s1 = S.end('cta_zeca');
      const tMen = S.c('cta_zeca', 'mente'), tInv = S.c('cta_zeca', 'invisível');
      const tCom = S.c('cta_zeca', 'Comenta'), t1 = S.c('cta_zeca', '1'), t2 = S.c('cta_zeca', '2');

      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.5, '#1D4ED8'], [1, '#0F172A']]));
      drawStars(ctx, 28, 1250, t);
      speedLines(ctx, 540, 1020, 26, 220, 1120, '#FFD400', 0.2, t * 0.6);

      // Pill de chamada limpa abaixo do HUD (y = 282)
      pill(ctx, 540, 348, 660, 74, '#0B0F19', '#FFD400', 'QUAL VOCÊ QUER NO PRÓXIMO?', '#FFD400', 38);

      // Determinar destaque dinamico nos dois cards (1: LER MENTES vs 2: INVISIVEL)
      const act1 = (t >= tMen && t < tInv) || (t >= t1 && t < t2);
      const act2 = (t >= tInv && t < tCom) || (t >= t2);

      // CARD 1 (ESQUERDA): 1: LER MENTES (x = 55..500, y = 418..838)
      const c1Enter = eBack(clamp((t - s0) / 0.24, 0, 1));
      const c1Scale = c1Enter * (act1 ? 1.04 + 0.02 * Math.sin(t * 14) : 0.98);
      ctx.save();
      ctx.translate(277, 628); ctx.scale(c1Scale, c1Scale);
      if (act1) glow(ctx, 0, 0, 270, 'rgba(192,132,252,A)', 0.48);
      rr(ctx, -222, -208, 444, 416, 28);
      ctx.fillStyle = act1 ? 'rgba(30,27,75,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act1 ? 8 : 5;
      ctx.strokeStyle = act1 ? '#FFD400' : '#C084FC'; ctx.stroke();

      // selo circular numero 1
      ctx.beginPath(); ctx.arc(-162, -148, 38, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
      label(ctx, '1', -162, -145, 50, INK);

      // icone vetorial de telepatia / ler mentes
      drawMindIcon(ctx, 10, -48, 1.02, t);

      // texto super legivel do Card 1
      label(ctx, 'LER MENTES', 0, 102, 54, '#FFFFFF');
      label(ctx, 'DA ESCOLA', 0, 158, 34, '#E9D5FF');
      ctx.restore();

      // CARD 2 (DIREITA): 2: INVISIVEL (x = 580..1025, y = 418..838)
      const c2Enter = eBack(clamp((t - (s0 + 0.08)) / 0.24, 0, 1));
      const c2Scale = c2Enter * (act2 ? 1.04 + 0.02 * Math.sin(t * 14) : 0.98);
      ctx.save();
      ctx.translate(803, 628); ctx.scale(c2Scale, c2Scale);
      if (act2) glow(ctx, 0, 0, 270, 'rgba(34,211,238,A)', 0.48);
      rr(ctx, -222, -208, 444, 416, 28);
      ctx.fillStyle = act2 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.92)'; ctx.fill();
      ctx.lineWidth = act2 ? 8 : 5;
      ctx.strokeStyle = act2 ? '#FFD400' : '#22D3EE'; ctx.stroke();

      // selo circular numero 2
      ctx.beginPath(); ctx.arc(-162, -148, 38, 0, Math.PI * 2); outlined(ctx, '#22D3EE', 5);
      label(ctx, '2', -162, -145, 50, INK);

      // icone vetorial de silhueta pontilhada invisivel
      drawInvisibleIcon(ctx, 10, -48, 1.02, t);

      // texto super legivel do Card 2
      label(ctx, 'INVISÍVEL', 0, 102, 54, '#FFFFFF');
      label(ctx, 'SEM QUERER', 0, 158, 34, '#A5F3FC');
      ctx.restore();

      // Badge central "OU" entre os dois cards
      ctx.save();
      ctx.beginPath(); ctx.arc(540, 628, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
      label(ctx, 'OU', 540, 631, 34, INK);
      ctx.restore();

      // Zeca no centro-baixo apontando (totalmente abaixo dos cards y=838 e acima das legendas y=1340!)
      const shake = hits(t, [{ t: s0, a: 12, d: 0.28 }, { t: tCom, a: 16, d: 0.3 }]);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tCom, 1.04, eBack], [s1, 1.02]]), shake }, t);
      glow(ctx, 540, 1090, 240, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, 540, 1278, 120, 0.36);
      drawZeca(ctx, st, {
        x: 540, y: pelvisFromFeet(1275, 0.88), scale: 0.88, t,
        look: act1 ? -1 : (act2 ? 1 : 0),
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
