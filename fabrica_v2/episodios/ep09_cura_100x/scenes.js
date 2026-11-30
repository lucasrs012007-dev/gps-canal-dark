/*
 * ep09_cura_100x/scenes.js : Episodio 9 ("E se o corpo do Zeca se curasse 100x mais rapido?")
 * 12 cenarios originais de ritmo ultra-rapido (~63s) em HTML5 Canvas 2D (1080x1920, 30fps).
 *
 * Reusa 100% do motor visual Opus (window.Beto e window.HUD) sem altera-los.
 * Protagonista oficial do canal: Zeca (moletom vermelho).
 * Trava 1: Frame 0.0s no Caos (gesso explodindo + aura verde-dourada + titulo gigante ja em t=0.0s).
 * Trava 2: CTA de Escolha A/B em cta_zeca (1: CONGELAR TUDO vs 2: IMA GIGANTE com Zeca apontando).
 * HUD customizado: Velocidade de Regeneracao (1x -> 10.000x) + barra 10 blocos + regua logaritmica direita.
 * Contrato: funcao pura e deterministica do tempo t. Zero estado mutavel, zero aleatoriedade, zero relogio, zero emoji/travessao.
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
    ctx.translate(W / 2 + s * vnoise(t * 28 + 3.1), H / 2 + s * vnoise(t * 28 + 17.7));
    ctx.rotate((c.r || 0) + s * 0.0012 * vnoise(t * 19 + 9.3));
    ctx.scale(c.z, c.z);
    ctx.translate(-c.x, -c.y);
  }
  function drawZeca(ctx, st, o) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, o));
  }
  const pelvisFromFeet = (feetY, s) => feetY - B.STAND_PELVIS * s;

  // ------------------------------------------------------- poses customizadas
  B.POSES.cast_burst = Object.assign({}, B.POSES.idle, {
    crouch: 8, lean: -6, head: 4,
    ua_r: 112, la_r: 158, hand_r: 1,
    ua_l: 68, la_l: 36, hand_l: 0,
    th_r: 20, sh_r: -4, th_l: 16, sh_l: 4
  });
  B.POSES.pushup_pump = Object.assign({}, B.POSES.idle, {
    crouch: 26, lean: 14, head: -6,
    ua_r: 58, la_r: -18, hand_r: 1,
    ua_l: 58, la_l: -18, hand_l: 1,
    th_r: 52, sh_r: -12, th_l: 52, sh_l: -12
  });
  B.POSES.eat_pizza = Object.assign({}, B.POSES.idle, {
    crouch: 6, lean: 4, head: -4,
    ua_r: 46, la_r: -116, hand_r: 1,
    ua_l: 46, la_l: -116, hand_l: 1,
    th_r: 14, sh_r: 0, th_l: 14, sh_l: 0
  });
  B.POSES.cta_left = Object.assign({}, B.POSES.idle, {
    lean: -4, head: -6,
    ua_l: 86, la_l: 98, hand_l: 2,
    ua_r: 34, la_r: 18, hand_r: 0
  });
  B.POSES.cta_right = Object.assign({}, B.POSES.idle, {
    lean: 4, head: 6,
    ua_r: 86, la_r: 98, hand_r: 2,
    ua_l: 34, la_l: 18, hand_l: 0
  });
  B.POSES.cta_both = Object.assign({}, B.POSES.idle, {
    lean: 0, head: 0,
    ua_l: 78, la_l: 92, hand_l: 2,
    ua_r: 78, la_r: 92, hand_r: 2
  });

  const CAST_BURST = 'cast_burst';
  const PUSHUP_PUMP = 'pushup_pump';
  const EAT_PIZZA = 'eat_pizza';
  const CTA_LEFT = 'cta_left';
  const CTA_RIGHT = 'cta_right';
  const CTA_BOTH = 'cta_both';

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
      ctx.strokeStyle = borderCol; ctx.lineWidth = 3.5;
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
      const r0 = innerR + hash(i * 19) * 85;
      const r1 = outerR + hash(i * 23) * 140;
      ctx.lineWidth = 4 + (i % 3) * 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0);
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawStars(ctx, count, maxY) {
    ctx.save(); ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < count; i++) {
      ctx.globalAlpha = 0.28 + 0.65 * hash(i * 41);
      ctx.beginPath();
      ctx.arc(hash(i * 17) * W, hash(i * 29) * (maxY || H), 2 + hash(i * 53) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------- HUD custom (Regeneracao: 1x -> 10.000x)
  const REGEN_MARKS = [
    { v: 1, txt: '1x' },
    { v: 10, txt: '10x' },
    { v: 100, txt: '100x' },
    { v: 1000, txt: '1.000x' },
    { v: 10000, txt: '10.000x' }
  ];
  function regenColor(v) {
    if (v >= 1000) return '#FF2E3B';
    if (v >= 250) return '#FF7A29';
    if (v >= 50) return '#FFD400';
    return '#22C55E';
  }
  function fmtMult(v) {
    const r = Math.max(1, Math.round(v));
    return HUD.fmtNum(r, 0) + 'X';
  }
  function regenHud(opts) {
    return function drawRegenHud(ctx, t) {
      const v = Math.max(1, typeof opts.v === 'function' ? opts.v(t) : opts.v);
      const isAlert = !!opts.alert || v >= 1000;
      const pulse = isAlert ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.6) : 0;

      // 1. PAINEL SUPERIOR (y=124, h=158, borda completa nos 4 lados)
      if (!opts.hideTop) {
        const y = 124, h = 158, padX = 24, gap = 22;
        const badgeTxt = opts.badge || 'CURA 100X';
        const labTxt = opts.label || 'REGENERAÇÃO';
        const valTxt = opts.value !== undefined
          ? (typeof opts.value === 'function' ? opts.value(t) : opts.value)
          : fmtMult(v);

        ctx.save();
        ctx.font = `50px ${HUD.FONT_DISPLAY}`;
        const bw = Math.max(ctx.measureText('SOBRECARGA').width, ctx.measureText(badgeTxt).width) + 38;
        ctx.font = `28px ${HUD.FONT_DISPLAY}`;
        const lw = ctx.measureText(labTxt).width;
        ctx.font = `60px ${HUD.FONT_DISPLAY}`;
        const vw = Math.max(ctx.measureText(valTxt).width, 250);
        const rightW = Math.max(lw, vw, 290);
        const totalW = Math.min(960, padX + bw + gap + rightW + padX);
        const x = (W - totalW) / 2;

        rr(ctx, x, y, totalW, h, 28);
        ctx.fillStyle = 'rgba(11,15,25,0.88)'; ctx.fill();
        ctx.lineWidth = isAlert ? 6 : 4;
        ctx.strokeStyle = isAlert ? `rgba(255,46,59,${0.65 + 0.35 * pulse})` : 'rgba(255,255,255,0.88)';
        ctx.stroke();

        // selo esquerdo com pop
        const pk = clamp((t - (opts.badgeT !== undefined ? opts.badgeT : -9)) / 0.26, 0, 1);
        const ps = pk < 1 ? 0.68 + 0.32 * eBack(pk) : 1;
        const bx = x + padX, by = y + 20, bh = h - 40;
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(ps, ps);
        rr(ctx, -bw / 2, -bh / 2, bw, bh, 18);
        const bFill = opts.badgeCol || (isAlert ? '#FF2E3B' : '#22C55E');
        ctx.fillStyle = bFill; ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = (bFill === '#FF2E3B') ? '#FFFFFF' : INK;
        ctx.font = `48px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(badgeTxt, 0, 3);
        ctx.restore();

        // coluna direita: rotulo + valor + barra logaritmica em 10 blocos
        const rx = bx + bw + gap;
        ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
        ctx.font = `28px ${HUD.FONT_DISPLAY}`;
        ctx.fillStyle = isAlert ? '#FF8A92' : '#A9BCE0';
        ctx.fillText(labTxt, rx, y + 40);

        ctx.font = `60px ${HUD.FONT_DISPLAY}`;
        ctx.fillStyle = isAlert ? (pulse > 0.5 ? '#FFFFFF' : '#FFD0D4') : '#FFFFFF';
        ctx.fillText(valTxt, rx, y + 104);

        const segs = 10, segGap = 6, barW = rightW - 6, segW = (barW - segGap * (segs - 1)) / segs;
        const barY = y + 122, barH = 18;
        const lMin = 0, lMax = 4; // log10(1) .. log10(10000)
        const normV = clamp((Math.log10(v) - lMin) / (lMax - lMin), 0, 1);
        const activeCount = Math.max(1, Math.round(normV * segs));
        for (let i = 0; i < segs; i++) {
          const sx = rx + i * (segW + segGap);
          const col = i < 3 ? '#22C55E' : (i < 6 ? '#FFD400' : (i < 8 ? '#FF7A29' : '#FF2E3B'));
          rr(ctx, sx, barY, segW, barH, 4);
          ctx.fillStyle = i < activeCount ? col : 'rgba(255,255,255,0.14)';
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. REGUA LOGARITMICA VERTICAL DE REGENERACAO (borda direita x=1012, y=420..1080)
      if (!opts.hideGauge) {
        const x = 1012, y0 = 1080, y1 = 420;
        const lMin = 0, lMax = 4;
        const yOf = val => y0 - ((clamp(Math.log10(Math.max(1, val)), lMin, lMax) - lMin) / (lMax - lMin)) * (y0 - y1);
        const vib = (opts.vibrate && v >= 50) ? vnoise(t * 48) * clamp(Math.log10(v), 1, 5.5) : 0;

        ctx.save();
        ctx.translate(vib, 0);
        rr(ctx, x - 14, y1 - 24, 28, y0 - y1 + 48, 14);
        ctx.fillStyle = 'rgba(11,15,25,0.80)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.stroke();

        const ym = yOf(v);
        const fillH = Math.max(4, y0 + 10 - ym);
        rr(ctx, x - 7, ym, 14, fillH, 7);
        ctx.fillStyle = regenColor(v); ctx.fill();

        ctx.font = `22px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (const mk of REGEN_MARKS) {
          const yy = yOf(mk.v);
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x - 14, yy); ctx.lineTo(x - 26, yy); ctx.stroke();
          ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(11,15,25,0.92)'; ctx.lineJoin = 'round';
          ctx.strokeText(mk.txt, x - 32, yy + 1);
          ctx.fillStyle = mk.v >= 1000 ? '#FF6B6B' : 'rgba(255,255,255,0.96)';
          ctx.fillText(mk.txt, x - 32, yy + 1);
        }

        // losango indicador
        ctx.save(); ctx.translate(x, ym);
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(18, 0); ctx.lineTo(0, 18); ctx.lineTo(-18, 0); ctx.closePath();
        ctx.fillStyle = regenColor(v); ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
        ctx.restore();
        ctx.restore();
      }
    };
  }

  // ------------------------------------------------ props e efeitos 2D tematicos
  /** Aura pulsante verde-dourada de regeneracao + faiscas celulares. */
  function drawRegenAura(ctx, cx, cy, r, t, intensity, colMain) {
    const p = 0.5 + 0.5 * Math.sin(t * 14);
    const main = colMain || 'rgba(34,197,94,A)';
    glow(ctx, cx, cy, r * (1.15 + 0.14 * p), main, 0.55 * intensity);
    glow(ctx, cx, cy, r * 0.72, 'rgba(255,212,0,A)', 0.42 * intensity);
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const k = ((t * 1.4 + i / 3) % 1);
      const rrRing = r * (0.42 + k * 0.85);
      ctx.globalAlpha = (1 - k) * 0.65 * intensity;
      ctx.strokeStyle = i % 2 === 0 ? '#4ADE80' : '#FFD400';
      ctx.lineWidth = 7 * (1 - k) + 2;
      ctx.beginPath(); ctx.arc(cx, cy, rrRing, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  /** Faiscas celulares e particulas de cura voando ao redor. */
  function drawCellSparks(ctx, cx, cy, count, rMin, rMax, t, colA, colB) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const ang = hash(i * 19 + 3) * Math.PI * 2 + t * (0.9 + hash(i * 7) * 1.1) * (i % 2 ? 1 : -1);
      const dist = lerp(rMin, rMax, (hash(i * 31) + t * 0.45) % 1);
      const x = cx + Math.cos(ang) * dist;
      const y = cy + Math.sin(ang) * dist * 1.08;
      const rad = 6 + hash(i * 43) * 12;
      ctx.fillStyle = i % 3 === 0 ? (colB || '#FFD400') : (colA || '#4ADE80');
      ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
      if (i % 4 === 0) {
        // mini cruz medica / celula brilhante
        ctx.save(); ctx.translate(x, y); ctx.rotate(t * 2 + i);
        rr(ctx, -rad * 0.35, -rad, rad * 0.7, rad * 2, 3); ctx.fill(); ctx.stroke();
        rr(ctx, -rad, -rad * 0.35, rad * 2, rad * 0.7, 3); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(x, y, rad, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(x - rad * 0.28, y - rad * 0.28, rad * 0.3, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /** Pedaco de gesso quebrado voando em explosao. */
  function drawCastShard(ctx, x, y, w, h, rot, hasCross) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -h * 0.35);
    ctx.lineTo(w * 0.35, -h * 0.5);
    ctx.lineTo(w * 0.52, h * 0.25);
    ctx.lineTo(-w * 0.2, h * 0.5);
    ctx.lineTo(-w * 0.55, h * 0.15);
    ctx.closePath();
    outlined(ctx, '#F8FAFC', 6);
    // linhas de textura de atadura/gesso
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-w * 0.3, -h * 0.1); ctx.lineTo(w * 0.28, -h * 0.2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-w * 0.24, h * 0.16); ctx.lineTo(w * 0.32, h * 0.06); ctx.stroke();
    if (hasCross) {
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-5, -14, 10, 28);
      ctx.fillRect(-14, -5, 28, 10);
    }
    ctx.restore();
  }

  /** Helice de DNA holografica limpa para a cena regra. */
  function drawDnaHelix(ctx, x, y, h, w, t) {
    ctx.save(); ctx.translate(x, y);
    const steps = 11;
    for (let i = 0; i < steps; i++) {
      const k = i / (steps - 1);
      const yy = -h / 2 + k * h;
      const ph = k * Math.PI * 2.6 + t * 4.5;
      const dx = Math.sin(ph) * (w / 2);
      ctx.strokeStyle = 'rgba(255,212,0,0.85)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-dx, yy); ctx.lineTo(dx, yy); ctx.stroke();
      ctx.beginPath(); ctx.arc(-dx, yy, 11, 0, Math.PI * 2); outlined(ctx, '#4ADE80', 4);
      ctx.beginPath(); ctx.arc(dx, yy, 11, 0, Math.PI * 2); outlined(ctx, '#38BDF8', 4);
    }
    ctx.restore();
  }

  /** Seringa de vacina gigante cuja agulha entorta contra a pele do Zeca! */
  function drawSyringe(ctx, x, y, s, rot, bentK) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
    // embolo traseiro
    rr(ctx, 115, -10, 56, 20, 6); outlined(ctx, '#CBD5E1', 5);
    rr(ctx, 165, -30, 16, 60, 6); outlined(ctx, '#94A3B8', 5);
    // corpo transparente + liquido azul
    rr(ctx, -40, -28, 155, 56, 12); outlined(ctx, '#F8FAFC', 6);
    rr(ctx, -32, -20, 96, 40, 6); ctx.fillStyle = '#38BDF8'; ctx.fill();
    // marcacoes de ml
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    for (let mx = -18; mx <= 90; mx += 22) {
      ctx.beginPath(); ctx.moveTo(mx, -26); ctx.lineTo(mx, -10); ctx.stroke();
    }
    // bico da seringa
    rr(ctx, -64, -12, 26, 24, 5); outlined(ctx, '#94A3B8', 5);
    // agulha (reta ou entortada em zigue-zague!)
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    if (bentK < 0.05) {
      ctx.lineTo(-150, 0);
    } else {
      const b = clamp(bentK, 0, 1);
      ctx.lineTo(-92, 0);
      ctx.lineTo(-112, -32 * b);
      ctx.lineTo(-128, 36 * b);
      ctx.lineTo(-148, -26 * b);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.stroke();
    ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 6; ctx.stroke();
    ctx.restore();
  }

  /** Caixa de pizza empilhada e fatia de pizza fumegante. */
  function drawPizzaBox(ctx, x, y, w, h, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
    rr(ctx, -w / 2, -h / 2, w, h, 6); outlined(ctx, '#FDE68A', 5);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-w * 0.36, -h * 0.24, w * 0.72, h * 0.48);
    label(ctx, 'PIZZA', 0, 1, Math.min(22, h * 0.72), '#FFFFFF');
    ctx.restore();
  }
  function drawPizzaSlice(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // crosta
    ctx.beginPath(); ctx.moveTo(-42, -32); ctx.quadraticCurveTo(0, -50, 42, -32);
    ctx.lineTo(36, -14); ctx.quadraticCurveTo(0, -28, -36, -14); ctx.closePath();
    outlined(ctx, '#D97706', 5);
    // queijo triangulo
    ctx.beginPath(); ctx.moveTo(-36, -16); ctx.lineTo(36, -16); ctx.lineTo(0, 56); ctx.closePath();
    outlined(ctx, '#FACC15', 5);
    // pepperonis
    for (const [px, py] of [[-12, -2], [13, 4], [-2, 24]]) {
      ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); outlined(ctx, '#DC2626', 3.5);
    }
    ctx.restore();
  }

  /** Termometro gigante fervendo a 42 graus. */
  function drawThermometer(ctx, x, y, s, fillK, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const vib = fillK > 0.7 ? Math.sin(t * 48) * 3 : 0;
    ctx.translate(vib, 0);
    // haste externa
    rr(ctx, -28, -210, 56, 300, 28); outlined(ctx, '#F8FAFC', 7);
    ctx.beginPath(); ctx.arc(0, 108, 54, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 7);
    // mercurio vermelho
    const topY = lerp(65, -182, clamp(fillK, 0, 1));
    rr(ctx, -14, topY, 28, 108 - topY, 12); ctx.fillStyle = '#EF4444'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 108, 38, 0, Math.PI * 2); ctx.fillStyle = '#EF4444'; ctx.fill();
    // brilho no bulbo
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath(); ctx.arc(-14, 96, 11, 0, Math.PI * 2); ctx.fill();
    // graduacoes
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    for (let gy = -160; gy <= 35; gy += 32) {
      ctx.beginPath(); ctx.moveTo(12, gy); ctx.lineTo(28, gy); ctx.stroke();
    }
    ctx.restore();
  }

  /** Chaleira apitando na cozinha. */
  function drawKettle(ctx, x, y, s, t, flip) {
    ctx.save(); ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * s, s);
    const vib = Math.sin(t * 44) * 3.5;
    ctx.translate(vib, Math.abs(Math.sin(t * 22)) * -4);
    // alca superior
    ctx.beginPath(); ctx.arc(0, -34, 56, Math.PI, Math.PI * 2);
    ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.stroke();
    ctx.strokeStyle = '#334155'; ctx.lineWidth = 10; ctx.stroke();
    // bico
    ctx.beginPath(); ctx.moveTo(52, 8); ctx.lineTo(96, -34); ctx.lineTo(84, -46); ctx.lineTo(42, -16); ctx.closePath();
    outlined(ctx, '#CBD5E1', 6);
    // corpo metalico vermelho
    ctx.beginPath(); ctx.ellipse(0, 22, 68, 52, 0, 0, Math.PI * 2); outlined(ctx, '#EF4444', 7);
    // tampa
    ctx.beginPath(); ctx.ellipse(0, -24, 34, 12, 0, 0, Math.PI * 2); outlined(ctx, '#E2E8F0', 5);
    // jato de vapor saindo do bico
    for (let i = 0; i < 4; i++) {
      const k = (t * 2.2 + i * 0.25) % 1;
      ctx.save(); ctx.globalAlpha = (1 - k) * 0.85;
      ctx.beginPath(); ctx.arc(98 + k * 55, -48 - k * 90, 12 + k * 24, 0, Math.PI * 2);
      outlined(ctx, '#FFFFFF', 4);
      ctx.restore();
    }
    ctx.restore();
  }

  /** Nuvem de vapor saindo das orelhas/cabeca do Zeca. */
  function drawSteamJet(ctx, x, y, dirX, dirY, t, seed) {
    for (let i = 0; i < 5; i++) {
      const k = (t * 2.4 + i * 0.2 + seed) % 1;
      const sx = x + dirX * k * 145 + Math.sin(t * 14 + i) * 10;
      const sy = y + dirY * k * 125 - k * 35;
      const r = 14 + k * 34;
      ctx.save(); ctx.globalAlpha = (1 - k) * 0.88;
      ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2);
      outlined(ctx, '#F8FAFC', 4);
      ctx.restore();
    }
  }

  /** Estrela de impacto em quadrinho (NHAC!, CRACK!, TOC!). */
  function drawComicBurst(ctx, x, y, r, txt, bgCol, txtCol, s, rot) {
    if (s <= 0.02) return;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    ctx.beginPath();
    const pts = 12;
    for (let i = 0; i < pts * 2; i++) {
      const a = (i / (pts * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.62;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    outlined(ctx, bgCol || '#FFD400', 7);
    if (txt) label(ctx, txt, 0, 3, Math.round(r * 0.36), txtCol || INK);
    ctx.restore();
  }

  /** Cristal de gelo / floco geometrico (Card 1 da CTA). */
  function drawIceCrystal(ctx, cx, cy, r, t) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 2.2) * 0.08);
    glow(ctx, 0, 0, r * 1.45, 'rgba(56,189,248,A)', 0.45);
    // 6 bracos simetricos de cristal
    for (let i = 0; i < 6; i++) {
      ctx.save(); ctx.rotate((i * Math.PI) / 3);
      // haste principal
      ctx.beginPath();
      ctx.moveTo(0, -10); ctx.lineTo(-10, -r * 0.72); ctx.lineTo(0, -r); ctx.lineTo(10, -r * 0.72); ctx.closePath();
      outlined(ctx, '#BAE6FD', 5);
      // pontas laterais
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.48);
        ctx.lineTo(side * r * 0.34, -r * 0.68);
        ctx.lineTo(side * r * 0.24, -r * 0.76);
        ctx.lineTo(0, -r * 0.6);
        ctx.closePath();
        outlined(ctx, '#E0F2FE', 4);
      }
      ctx.restore();
    }
    // hexagono central brilhante
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 6;
      const hx = Math.cos(a) * r * 0.32, hy = Math.sin(a) * r * 0.32;
      if (i === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
    }
    ctx.closePath(); outlined(ctx, '#38BDF8', 5);
    ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
    ctx.restore();
  }

  /** Ima gigante em formato de U com arcos magneticos (Card 2 da CTA). */
  function drawMagnetIcon(ctx, cx, cy, r, t) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t * 2.6 + 1.2) * 0.08);
    glow(ctx, 0, 0, r * 1.45, 'rgba(239,68,68,A)', 0.40);
    // arcos de campo magnetico acima das pontas
    ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const rrArc = r * (0.34 + i * 0.22) + ((t * 28) % 14);
      ctx.globalAlpha = 0.85 - i * 0.22;
      ctx.beginPath(); ctx.arc(0, -r * 0.42, rrArc, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // corpo em U (arco grosso vermelho)
    ctx.lineCap = 'butt';
    ctx.beginPath();
    ctx.moveTo(-r * 0.56, -r * 0.34);
    ctx.lineTo(-r * 0.56, r * 0.22);
    ctx.arc(0, r * 0.22, r * 0.56, Math.PI, 0, true);
    ctx.lineTo(r * 0.56, -r * 0.34);
    ctx.strokeStyle = INK; ctx.lineWidth = r * 0.48 + 14; ctx.stroke();
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = r * 0.48; ctx.stroke();
    // pontas prateadas nos dois polos
    for (const side of [-1, 1]) {
      const px = side * r * 0.56;
      rr(ctx, px - r * 0.26, -r * 0.62, r * 0.52, r * 0.34, 8);
      outlined(ctx, '#E2E8F0', 6);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(px - r * 0.18, -r * 0.52, r * 0.36, r * 0.08);
    }
    // parafuso metalico sendo puxado
    ctx.save(); ctx.translate(0, -r * 0.66 + Math.sin(t * 9) * 8);
    rr(ctx, -20, -10, 40, 20, 6); outlined(ctx, '#94A3B8', 4);
    ctx.restore();
    ctx.restore();
  }

  /** Card de escolha da CTA (borda completa nos 4 lados, zero barra lateral). */
  function drawChoiceCard(ctx, o) {
    const { x, y, w, h, num, line1, line2, bgTop, bgBot, borderCol, active, iconFn, t } = o;
    const sc = active ? 1.04 + 0.02 * Math.sin(t * 10) : 1.0;
    const cx = x + w / 2, cy = y + h / 2;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(sc, sc); ctx.translate(-cx, -cy);

    // brilho externo quando ativo
    if (active) {
      glow(ctx, cx, cy, w * 0.82, borderCol === '#38BDF8' ? 'rgba(56,189,248,A)' : 'rgba(255,212,0,A)', 0.42);
    }
    rr(ctx, x, y, w, h, 30);
    ctx.fillStyle = vGrad(ctx, [[0, bgTop], [1, bgBot]], y, y + h);
    ctx.fill();
    ctx.lineWidth = active ? 10 : 7;
    ctx.strokeStyle = active ? '#FFD400' : borderCol;
    ctx.stroke();

    // borda interna fina nos 4 lados
    rr(ctx, x + 10, y + 10, w - 20, h - 20, 22);
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.stroke();

    // selo numerico no topo do card ("OPCAO 1" / "OPCAO 2")
    pill(ctx, cx, y + 54, w - 68, 62, active ? '#FFD400' : '#0B0F19', borderCol, `OPÇÃO ${num}`, active ? INK : '#FFD400', 36);

    // icone vetorial central
    iconFn(ctx, cx, y + 245, 92, t);

    // texto grande em 2 linhas
    label(ctx, line1, cx, y + 412, 54, '#FFFFFF');
    label(ctx, line2, cx, y + 474, 54, '#FFD400');
    ctx.restore();
  }

  // ============================================================== 12 CENAS
  const SC = {};

  // ----------------------------------------------------------------- 1. HOOK (TRAVA 1: FRAME 0.0s NO CAOS!)
  SC.hook = {
    keys(S) {
      return [
        { t: -1, pose: CAST_BURST, expr: 'shock', dur: 0.01, ease: 'inout' },
        { t: S.c('hook', 'explodiu'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'três'), pose: 'super_launch', expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('hook'), S.c('hook', 'quebrou'), S.c('hook', 'braço'),
        S.c('hook', 'explodiu'), S.c('hook', 'gesso'), S.c('hook', 'três'), S.c('hook', 'segundos')
      ];
    },
    hud(S) {
      const tExp = S.c('hook', 'explodiu'), tTre = S.c('hook', 'três');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'CURA 100X', badgeT: -9, badgeCol: '#22C55E',
          label: 'REGENERAÇÃO',
          v: t => t < tExp ? 100 : HUD.roll(t, tExp, tTre + 0.35, 100, 100),
          value: '100X',
          alert: false, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tExp = S.c('hook', 'explodiu'), tGes = S.c('hook', 'gesso'), tTre = S.c('hook', 'três');
      const expK = clamp((t - tExp) / Math.max(0.45, s1 - tExp), 0, 1);
      // Camera JA treme em t=0.0s (caos imediato!) e ganha pico na explosao
      const shake = 10 + hits(t, [{ t: s0, a: 18, d: 0.35 }, { t: tExp, a: 34, d: 0.5 }, { t: tGes, a: 24, d: 0.4 }]);

      fillScreen(ctx, vGrad(ctx, [[0, '#022C22'], [0.5, '#065F46'], [1, '#0B0F19']]));

      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.05], [tExp, 1.15, eBack], [s1, 1.08]]), shake }, t);

      // Linhas de velocidade e aura verde-dourada JA explodindo em t=0.0s!
      speedLines(ctx, 455, 895, 36, 175, 1120, '#4ADE80', 0.46, t * 1.6);
      speedLines(ctx, 455, 895, 18, 220, 1050, '#FFD400', 0.34, -t * 1.1);
      drawRegenAura(ctx, 455, 905, 310, t, 1.05);

      // Piso rachado pelo impacto
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-120, 1210, W + 240, 800);
      contactShadow(ctx, 455, 1215, 185, 0.42);

      // Zeca no centro-esquerdo ja em pose explosiva no quadro 0.0s!
      drawZeca(ctx, st, {
        x: 455, y: pelvisFromFeet(1215, 1.16), scale: 1.16, t,
        rim: { color: '#4ADE80', dir: [0.6, -0.8] }
      });

      // Faiscas celulares voando em alta velocidade desde t=0.0s (fora do rosto)
      drawCellSparks(ctx, 455, 875, 18, 175, 395, t + 0.35, '#4ADE80', '#FFD400');

      // Pedacos de gesso JA explodindo para fora ao redor do braco direito desde t=0.0s (sem tampar rosto!)
      const blast = 1.0 + eOut(expK) * 0.72;
      const armX = 595, armY = 850;
      const shardAngles = [-1.25, -0.85, -0.45, -0.05, 0.35, 0.75, 1.15, 1.55, 2.05, -2.05, -2.55, 2.55];
      for (let i = 0; i < shardAngles.length; i++) {
        const ang = shardAngles[i];
        const baseR = (Math.cos(ang) < 0) ? (225 + hash(i * 13) * 70) : (105 + hash(i * 13) * 95);
        const dist = baseR * blast + (t - s0) * 48;
        const sx = (Math.cos(ang) < 0 ? 440 : armX) + Math.cos(ang) * dist;
        const sy = armY + Math.sin(ang) * dist * 0.85;
        const w = 44 + hash(i * 29) * 30;
        const h = 30 + hash(i * 37) * 20;
        drawCastShard(ctx, sx, sy, w, h, ang + t * (i % 2 ? 4 : -4), i === 1 || i === 5);
      }

      // Selo "CRACK!" -> "3 SEG!" limpo a direita acima da explosao
      if (t >= tTre - 0.1) {
        const pop = eBack(clamp((t - (tTre - 0.1)) / 0.18, 0, 1));
        drawComicBurst(ctx, 730, 625, 106, '3 SEG!', '#FFD400', INK, pop, 0.1);
      } else {
        drawComicBurst(ctx, 730, 625, 96, 'CRACK!', '#FFD400', INK, 1.0, -0.08);
      }
      ctx.restore();

      // TITULO GIGANTE DE IMPACTO JA VISIVEL EM t=0.0s (limpo entre HUD y=282 e Zeca/regua!)
      const pulseT = 1 + 0.022 * Math.sin(t * 14);
      ctx.save();
      ctx.translate(486, 354); ctx.scale(pulseT, pulseT);
      rr(ctx, -408, -50, 816, 100, 22);
      ctx.fillStyle = 'rgba(6,24,18,0.94)'; ctx.fill();
      ctx.lineWidth = 7; ctx.strokeStyle = '#4ADE80'; ctx.stroke();
      rr(ctx, -400, -42, 800, 84, 16);
      ctx.lineWidth = 3; ctx.strokeStyle = '#FFD400'; ctx.stroke();
      label(ctx, 'CURA 100X MAIS RÁPIDA!', 0, 4, 64, '#FFD400');
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 2. REGRA
  SC.regra = {
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'point_hook', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('regra', 'cura'), pose: 'flex', expr: 'smug', dur: 0.16, ease: 'back' },
        { t: S.c('regra', '100'), pose: 'jump_up', expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('regra', 'Zeca'), S.c('regra', 'cura'), S.c('regra', 'celular'), S.c('regra', '100'), S.c('regra', 'rápida')]; },
    hud(S) {
      const s0 = S.start('regra'), t100 = S.c('regra', '100');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'NÍVEL BASE', badgeT: s0, badgeCol: '#22C55E',
          label: 'CURA CELULAR',
          v: t => t < t100 ? 1 : HUD.roll(t, t100, t100 + 0.45, 1, 100)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const t100 = S.c('regra', '100');

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.55, '#134E4A'], [1, '#090D16']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [t100, 1.1, eBack], [s1, 1.04]]), shake: hits(t, [{ t: t100, a: 18, d: 0.3 }]) }, t);

      // grade holografica de laboratorio
      ctx.strokeStyle = 'rgba(74,222,128,0.16)'; ctx.lineWidth = 3;
      for (let gx = 80; gx <= 880; gx += 100) { ctx.beginPath(); ctx.moveTo(gx, 430); ctx.lineTo(gx, 1210); ctx.stroke(); }
      for (let gy = 480; gy <= 1200; gy += 90) { ctx.beginPath(); ctx.moveTo(60, gy); ctx.lineTo(890, gy); ctx.stroke(); }
      ctx.fillStyle = '#0B1120'; ctx.fillRect(-120, 1210, W + 240, 800);

      // Aura e linha de scanner verde subindo no Zeca
      if (t >= t100 - 0.15) {
        drawRegenAura(ctx, 405, 930, 230, t, 0.85);
        drawCellSparks(ctx, 405, 920, 12, 115, 265, t, '#4ADE80', '#FFD400');
      }
      contactShadow(ctx, 405, 1215, 130, 0.36);
      drawZeca(ctx, st, { x: 405, y: pelvisFromFeet(1215, 1.06), scale: 1.06, t, rim: { color: '#4ADE80', dir: [0.8, -0.5] } });

      // Helice de DNA a direita do Zeca (antes da regua em x=900)
      drawDnaHelix(ctx, 730, 825, 380, 115, t);
      pill(ctx, 730, 1085, 220, 62, '#064E3B', '#4ADE80', t < t100 ? 'DNA 1X' : 'DNA 100X', '#FFD400', 34);
      ctx.restore();

      // Pill em espaco de tela: nunca corta atras do HUD ao dar zoom!
      pill(ctx, 485, 355, 640, 80, '#0B0F19', '#4ADE80', t < t100 ? 'ESSE É O ZECA (1X NORMAL)' : 'REGENERAÇÃO CELULAR: 100X!', '#4ADE80', 40);
    }
  };

  // ----------------------------------------------------------------- 3. CORTE 10X (AGULHA DA VACINA ENTORTA!)
  SC.corte_10x = {
    keys(S) {
      return [
        { t: S.start('corte_10x'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('corte_10x', 'fecha'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('corte_10x', 'entorta'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('corte_10x', 'arranhão'), S.c('corte_10x', 'fecha'), S.c('corte_10x', 'agulha'), S.c('corte_10x', 'vacina'), S.c('corte_10x', 'entorta')]; },
    hud(S) {
      const s0 = S.start('corte_10x'), tEnt = S.c('corte_10x', 'entorta');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'NÍVEL 10X', badgeT: s0, badgeCol: '#22C55E',
          label: 'CURA CELULAR',
          v: t => HUD.roll(t, s0, tEnt, 1, 10)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('corte_10x'), s1 = S.end('corte_10x');
      const tFec = S.c('corte_10x', 'fecha'), tAgu = S.c('corte_10x', 'agulha'), tEnt = S.c('corte_10x', 'entorta');
      const bentK = clamp((t - tEnt) / 0.16, 0, 1);

      fillScreen(ctx, vGrad(ctx, [[0, '#0C4A6E'], [0.55, '#0E7490'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tEnt, 1.1, eBack], [s1, 1.05]]), shake: hits(t, [{ t: tEnt, a: 26, d: 0.35 }]) }, t);

      // consultorio: armario de cruz medica + piso
      rr(ctx, 68, 560, 200, 250, 16); outlined(ctx, '#E0F2FE', 6);
      ctx.fillStyle = '#EF4444'; ctx.fillRect(150, 630, 36, 110); ctx.fillRect(113, 667, 110, 36);
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-120, 1210, W + 240, 800);

      // Zeca tranquilo no centro-esquerdo (espaco livre para seringa sem encostar na regua)
      drawRegenAura(ctx, 375, 910, 210, t, 0.55);
      contactShadow(ctx, 375, 1215, 130, 0.36);
      drawZeca(ctx, st, { x: 375, y: pelvisFromFeet(1215, 1.08), scale: 1.08, t, rim: { color: '#4ADE80', dir: [1, -0.4] } });

      // Lupa do arranhao fechando em 1 segundo (antes da agulha)
      if (t < tAgu) {
        const healK = clamp((t - tFec) / 0.35, 0, 1);
        ctx.save(); ctx.translate(690, 675);
        ctx.beginPath(); ctx.arc(0, 0, 114, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 8);
        const len = 70 * (1 - healK);
        if (len > 2) {
          ctx.strokeStyle = '#DC2626'; ctx.lineWidth = 10; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(-len, -len * 0.4); ctx.lineTo(len, len * 0.4); ctx.stroke();
        }
        drawCellSparks(ctx, 0, 0, 8, 12, 72, t * 2, '#4ADE80', '#FFD400');
        label(ctx, healK > 0.6 ? 'CURADO!' : 'ARRANHÃO', 0, 146, 34, healK > 0.6 ? '#4ADE80' : '#FFFFFF');
        ctx.restore();
      } else {
        // Seringa gigante voando contra o braco do Zeca e entortando (bem dentro de x <= 850!)
        const sx = kf(t, [[tAgu - 0.1, 700], [tEnt, 585, eOut], [s1, 600]]);
        drawSyringe(ctx, sx, 875, 1.0, -0.12, bentK);
        if (t >= tEnt) {
          const pop = eBack(clamp((t - tEnt) / 0.16, 0, 1));
          drawComicBurst(ctx, 560, 725, 92, 'TOING!', '#FFD400', INK, pop, -0.12);
          drawCellSparks(ctx, 470, 880, 10, 20, 105, t * 2.4, '#FFD400', '#4ADE80');
        }
      }
      ctx.restore();

      pill(ctx, 485, 355, 590, 78, '#0B0F19', '#22C55E', t < tEnt ? 'ARRANHÃO FECHA EM 1 SEG!' : 'ATÉ A AGULHA ENTORTA!', '#FFD400', 38);
    }
  };

  // ----------------------------------------------------------------- 4. ACADEMIA 50X (1 FLEXAO = MUSCULO DOBRA E RASGA CAMISA!)
  SC.academia_50x = {
    keys(S) {
      return [
        { t: S.start('academia_50x'), pose: PUSHUP_PUMP, expr: 'focus', dur: 0.14, ease: 'back' },
        { t: S.c('academia_50x', 'dobra'), pose: 'flex', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('academia_50x', 'rasga'), pose: 'flex', expr: 'shock', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('academia_50x', 'flexão'), S.c('academia_50x', 'dobra'), S.c('academia_50x', 'músculo'), S.c('academia_50x', 'rasga'), S.c('academia_50x', 'camisa')]; },
    hud(S) {
      const s0 = S.start('academia_50x'), tDob = S.c('academia_50x', 'dobra');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'NÍVEL 50X', badgeT: s0, badgeCol: '#FFD400',
          label: 'HIPERTROFIA',
          v: t => HUD.roll(t, s0, tDob + 0.35, 10, 50),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('academia_50x'), s1 = S.end('academia_50x');
      const tDob = S.c('academia_50x', 'dobra'), tRas = S.c('academia_50x', 'rasga');
      const hulk = t >= tDob;
      const ripK = clamp((t - tRas) / 0.65, 0, 1);
      const shake = hits(t, [{ t: tDob, a: 28, d: 0.38 }, { t: tRas, a: 32, d: 0.42 }]);

      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.55, '#3730A3'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tDob, 1.12, eBack], [tRas, 1.16, eBack], [s1, 1.08]]), shake }, t);

      // academia: espelhos + rack de halteres + tatame emborrachado
      for (const mx of [90, 360, 630]) { rr(ctx, mx, 500, 230, 540, 12); outlined(ctx, 'rgba(186,230,253,0.16)', 5); }
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-120, 1210, W + 240, 800);
      rr(ctx, 110, 1155, 140, 22, 8); outlined(ctx, '#94A3B8', 5);
      rr(ctx, 98, 1132, 30, 68, 8); outlined(ctx, '#334155', 5);
      rr(ctx, 232, 1132, 30, 68, 8); outlined(ctx, '#334155', 5);

      if (hulk) {
        speedLines(ctx, 480, 910, 28, 190, 1050, '#FFD400', 0.35, t * 1.4);
        drawRegenAura(ctx, 480, 910, 275, t, 0.9);
      }

      const scZ = kf(t, [[s0, 1.04], [tDob, 1.24, eBack], [s1, 1.26]]);
      const bx = 480, by = pelvisFromFeet(1215, scZ);
      contactShadow(ctx, bx, 1215, 160, 0.4);
      drawZeca(ctx, st, { x: bx, y: by, scale: scZ, t, rim: { color: '#FFD400', dir: [0, -1] } });

      // Super biceps cartoon alinhados exatamente nos bracos flexionados!
      if (hulk) {
        const bPop = eBack(clamp((t - tDob) / 0.22, 0, 1));
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(bx + side * 98, by - 130);
          ctx.scale(bPop, bPop);
          ctx.beginPath(); ctx.ellipse(0, 0, 48, 36, side * -0.15, 0, Math.PI * 2);
          outlined(ctx, '#E8322A', 7);
          ctx.beginPath(); ctx.arc(side * -6, -12, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#FF6A55'; ctx.fill();
          ctx.restore();
        }
      }

      // Retalhos de camisa rasgada voando pra fora!
      if (t >= tRas) {
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          const dist = 140 + eOut(ripK) * (230 + hash(i * 19) * 140);
          const rx = bx + Math.cos(ang) * dist;
          const ry = (by - 95) + Math.sin(ang) * dist * 0.8;
          ctx.save(); ctx.translate(rx, ry); ctx.rotate(ang + ripK * 5);
          ctx.beginPath(); ctx.moveTo(-26, -14); ctx.lineTo(28, -20); ctx.lineTo(18, 18); ctx.lineTo(-22, 12); ctx.closePath();
          outlined(ctx, i % 2 === 0 ? '#E8322A' : '#FFFFFF', 4);
          ctx.restore();
        }
        drawComicBurst(ctx, 735, 625, 96, 'RASGOU!', '#FFD400', INK, eBack(clamp((t - tRas) / 0.16, 0, 1)), 0.12);
      }
      ctx.restore();

      pill(ctx, 485, 355, 590, 78, '#0B0F19', '#FFD400', hulk ? '1 FLEXÃO = MÚSCULO x2!' : 'FLEXÃO NÚMERO 1...', '#FFD400', 40);
    }
  };

  // ----------------------------------------------------------------- 5. FOME 100X (15 PIZZAS POR HORA!)
  SC.fome_100x = {
    keys(S) {
      return [
        { t: S.start('fome_100x'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('fome_100x', 'devora'), pose: EAT_PIZZA, expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('fome_100x', 'energia'), S.c('fome_100x', 'some'), S.c('fome_100x', 'devora'), S.c('fome_100x', '15'), S.c('fome_100x', 'pizzas')]; },
    hud(S) {
      const s0 = S.start('fome_100x'), tDev = S.c('fome_100x', 'devora');
      return {
        bar: null, ruler: null,
        alert: { t0: tDev, text: 'FOME EXTREMA: 15 PIZZAS/H!' },
        customHud: regenHud({
          badge: 'NÍVEL 100X', badgeT: s0, badgeCol: '#FFD400',
          label: 'GASTO CALÓRICO',
          v: t => HUD.roll(t, s0, tDev + 0.35, 50, 100),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fome_100x'), s1 = S.end('fome_100x');
      const tDev = S.c('fome_100x', 'devora');
      const eat = t >= tDev;
      const boxCount = Math.max(3, Math.round(kf(t, [[s0, 4], [tDev, 8], [s1, 15]])));

      fillScreen(ctx, vGrad(ctx, [[0, '#7C2D12'], [0.55, '#B45309'], [1, '#1C1917']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tDev, 1.1, eBack], [s1, 1.05]]), shake: hits(t, [{ t: tDev, a: 22, d: 0.35 }]) + (eat ? 4 : 0) }, t);

      // balcao de pizzaria
      ctx.fillStyle = '#292524'; ctx.fillRect(-120, 1140, W + 240, 860);
      rr(ctx, -60, 1120, W + 120, 48, 8); outlined(ctx, '#DC2626', 6);

      // Pilhas gigantes de caixas de pizza nas laterais
      const leftN = Math.min(8, Math.ceil(boxCount / 2));
      const rightN = Math.min(7, Math.floor(boxCount / 2));
      for (let i = 0; i < leftN; i++) {
        drawPizzaBox(ctx, 160 + Math.sin(i * 1.9) * 8, 1098 - i * 44, 192, 38, Math.sin(i * 2.3) * 0.04);
      }
      for (let i = 0; i < rightN; i++) {
        drawPizzaBox(ctx, 760 + Math.cos(i * 1.7) * 8, 1098 - i * 44, 192, 38, Math.cos(i * 2.1) * 0.04);
      }

      // Zeca devorando pizzas atras do balcao
      drawZeca(ctx, st, { x: 465, y: 1020, scale: 1.1, t, rim: { color: '#FACC15', dir: [0, -1] } });

      // Bateria zerada antes de devorar / fatias limpas nas maos e acima do cabelo (sem cobrir rosto!)
      if (!eat) {
        const blink = Math.sin(t * 18) > 0;
        ctx.save(); ctx.translate(465, 535);
        rr(ctx, -95, -42, 180, 84, 16); outlined(ctx, '#0B0F19', 6);
        rr(ctx, 85, -18, 18, 36, 6); outlined(ctx, '#94A3B8', 5);
        rr(ctx, -82, -28, 30, 56, 6); ctx.fillStyle = blink ? '#EF4444' : '#7F1D1D'; ctx.fill();
        label(ctx, '2%!', 18, 3, 44, blink ? '#EF4444' : '#FCA5A5');
        ctx.restore();
      } else {
        const chomp = Math.sin(t * 24) * 14;
        // fatias nas maos abaixo do rosto (y=932) apontando pra boca sem cobrir olhos!
        drawPizzaSlice(ctx, 355 + chomp, 932, 0.88, -0.55);
        drawPizzaSlice(ctx, 575 - chomp, 932, 0.88, 0.55);
        // fatias orbitando no arco superior bem acima da cabeca do Zeca (y=560..660)
        for (let i = 0; i < 4; i++) {
          const ang = Math.PI + (i / 3) * Math.PI + Math.sin(t * 4 + i) * 0.14;
          const fx = 465 + Math.cos(ang) * 235;
          const fy = 710 + Math.sin(ang) * 145;
          drawPizzaSlice(ctx, fx, fy, 0.72, Math.sin(t * 6 + i) * 0.5);
        }
      }
      ctx.restore();

      if (eat) {
        pill(ctx, 470, 450, 350, 72, '#0B0F19', '#FFD400', `${boxCount} PIZZAS / HORA`, '#FFD400', 38);
      }
    }
  };

  // ----------------------------------------------------------------- 6. FEBRE 250X (42 GRAUS IGUAL CHALEIRA!)
  SC.febre_250x = {
    keys(S) {
      return [
        { t: S.start('febre_250x'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('febre_250x', 'vapor'), pose: 'freefall_scream', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('febre_250x', 'ferve'), S.c('febre_250x', '42'), S.c('febre_250x', 'graus'), S.c('febre_250x', 'vapor'), S.c('febre_250x', 'chaleira')]; },
    hud(S) {
      const s0 = S.start('febre_250x'), t42 = S.c('febre_250x', '42');
      return {
        bar: null, ruler: null,
        alert: { t0: t42, text: 'FEBRE DE 42 GRAUS!' },
        customHud: regenHud({
          badge: 'NÍVEL 250X', badgeT: s0, badgeCol: '#FF7A29',
          label: 'METABOLISMO',
          v: t => HUD.roll(t, s0, t42 + 0.35, 100, 250),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('febre_250x'), s1 = S.end('febre_250x');
      const tVap = S.c('febre_250x', 'vapor');
      const hotK = clamp((t - s0) / Math.max(0.5, tVap - s0 + 0.3), 0, 1);

      fillScreen(ctx, vGrad(ctx, [[0, '#7F1D1D'], [0.55, '#EA580C'], [1, '#1C1917']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tVap, 1.12, eBack], [s1, 1.06]]), shake: hits(t, [{ t: tVap, a: 24, d: 0.4 }]) + 6 }, t);

      // bancada da cozinha
      ctx.fillStyle = '#292524'; ctx.fillRect(-120, 1140, W + 240, 860);
      rr(ctx, -60, 1115, W + 120, 38, 6); outlined(ctx, '#475569', 6);

      // calor radiante atras do Zeca
      glow(ctx, 470, 860, 360, 'rgba(255,90,31,A)', 0.52);
      drawZeca(ctx, st, { x: 470, y: 1030, scale: 1.12, t, wind: [0, -55], rim: { color: '#FDE047', dir: [0, -1] } });

      // Vapor jorrando das orelhas e topo da cabeca igual chaleira!
      const headX = 470, headY = 748;
      drawSteamJet(ctx, headX - 96, headY, -1, -0.35, t, 0.1);
      drawSteamJet(ctx, headX + 96, headY, 1, -0.35, t, 0.5);
      if (t >= tVap - 0.15) {
        drawSteamJet(ctx, headX, headY - 95, 0, -1.2, t * 1.25, 0.3);
      }

      // Termometro gigante a esquerda fervendo em 42 graus!
      drawThermometer(ctx, 165, 815, 0.96, 0.35 + 0.65 * hotK, t);
      pill(ctx, 165, 1020, 168, 66, '#0B0F19', '#EF4444', `${Math.round(lerp(37, 42, hotK))}°C!`, '#FFD400', 40);

      // Chaleira virada para a esquerda apitando na bancada (vapor longe da regua x=900!)
      drawKettle(ctx, 735, 1055, 0.96, t, true);
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 7. OSSO 500X (ARMADURA DE PEDRA PESADA!)
  SC.osso_500x = {
    keys(S) {
      return [
        { t: S.start('osso_500x'), pose: 'idle', expr: 'curious', dur: 0.14, ease: 'inout' },
        { t: S.c('osso_500x', 'batida'), pose: 'dodge_lean', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('osso_500x', 'armadura'), pose: 'look_down', expr: 'panic', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('osso_500x', 'batida'), S.c('osso_500x', 'cria'), S.c('osso_500x', 'osso'), S.c('osso_500x', 'armadura'), S.c('osso_500x', 'pedra')]; },
    hud(S) {
      const s0 = S.start('osso_500x'), tArm = S.c('osso_500x', 'armadura');
      return {
        bar: null, ruler: null,
        alert: { t0: tArm, text: 'OSSO FORA DE CONTROLE!' },
        customHud: regenHud({
          badge: 'NÍVEL 500X', badgeT: s0, badgeCol: '#FF7A29',
          label: 'CALCIFICAÇÃO',
          v: t => HUD.roll(t, s0, tArm + 0.35, 250, 500),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('osso_500x'), s1 = S.end('osso_500x');
      const tBat = S.c('osso_500x', 'batida'), tArm = S.c('osso_500x', 'armadura');
      const growK = clamp((t - tBat) / Math.max(0.4, tArm - tBat + 0.25), 0, 1);
      const shake = hits(t, [{ t: tBat, a: 22, d: 0.3 }, { t: tArm, a: 34, d: 0.45 }]);

      fillScreen(ctx, vGrad(ctx, [[0, '#334155'], [0.55, '#475569'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tArm, 1.1, eBack], [s1, 1.05]]), shake }, t);

      // piso rachando pelo peso da armadura de osso
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-120, 1210, W + 240, 800);
      if (t >= tArm - 0.1) {
        ctx.strokeStyle = INK; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(410, 1218); ctx.lineTo(540, 1235); ctx.lineTo(665, 1212); ctx.lineTo(755, 1246); ctx.stroke();
      }

      // mesa de madeira a esquerda onde ele bateu o braco
      rr(ctx, 50, 960, 200, 32, 8); outlined(ctx, '#92400E', 6);
      rr(ctx, 82, 992, 28, 218, 6); outlined(ctx, '#78350F', 6);
      rr(ctx, 192, 992, 28, 218, 6); outlined(ctx, '#78350F', 6);

      const bx = 425, by = pelvisFromFeet(1215, 1.08);
      contactShadow(ctx, 495, 1218, 195, 0.44);
      drawZeca(ctx, st, { x: bx, y: by, scale: 1.08, t, rim: { color: '#E2E8F0', dir: [1, -0.5] } });

      // Braco direito crescendo em camadas gigantes de osso/pedra acoplado ao ombro direito!
      const armSc = 0.25 + eBack(growK) * 0.95;
      ctx.save();
      ctx.translate(528, 948 + growK * 85);
      ctx.scale(armSc, armSc);
      rr(ctx, -64, -125, 138, 92, 24); outlined(ctx, '#E2E8F0', 7);
      rr(ctx, -82, -45, 174, 118, 28); outlined(ctx, '#CBD5E1', 8);
      rr(ctx, -96, 56, 202, 116, 32); outlined(ctx, '#94A3B8', 8);
      ctx.strokeStyle = '#475569'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-45, -10); ctx.lineTo(0, 18); ctx.lineTo(38, -6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-50, 96); ctx.lineTo(15, 126); ctx.lineTo(68, 92); ctx.stroke();
      label(ctx, '180 KG', 5, 115, 40, '#FFD400');
      ctx.restore();

      if (t >= tBat && t < tArm) {
        drawComicBurst(ctx, 250, 830, 78, 'TOC!', '#FFD400', INK, eBack(clamp((t - tBat) / 0.16, 0, 1)), -0.15);
      }
      if (t >= tArm) {
        drawCellSparks(ctx, 545, 985, 12, 70, 195, t * 2, '#E2E8F0', '#4ADE80');
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 8. CELULA 1.000X (CLIMAX: REATOR NUCLEAR BIOLOGICO!)
  SC.celula_1000x = {
    keys(S) {
      return [
        { t: S.start('celula_1000x'), pose: 'space_float_panic', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('celula_1000x', 'brilha'), pose: 'freefall_scream', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('celula_1000x', 'células'), S.c('celula_1000x', 'multiplicam'), S.c('celula_1000x', 'Zeca'), S.c('celula_1000x', 'brilha'), S.c('celula_1000x', 'reator')]; },
    hud(S) {
      const s0 = S.start('celula_1000x'), tBri = S.c('celula_1000x', 'brilha');
      return {
        bar: null, ruler: null,
        alert: { t0: tBri, text: 'REATOR BIOLÓGICO!' },
        customHud: regenHud({
          badge: 'SOBRECARGA', badgeT: s0,
          label: 'MITOSE SEM FREIO',
          v: t => HUD.roll(t, s0, tBri + 0.4, 500, 1000),
          alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('celula_1000x'), s1 = S.end('celula_1000x');
      const tBri = S.c('celula_1000x', 'brilha');
      const shake = hits(t, [{ t: tBri, a: 30, d: 0.45 }]) + 8;

      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.48, '#052E16'], [1, '#020617']]));
      drawStars(ctx, 36, 1200);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tBri, 1.14, eBack], [s1, 1.08]]), shake }, t);

      // Silhueta escura de casas/predios iluminados de verde neon na base
      for (const [bx, bw, bh] of [[40, 145, 255], [200, 115, 310], [635, 130, 290], [778, 100, 235]]) {
        rr(ctx, bx, 1245 - bh, bw, bh, 8); outlined(ctx, '#0F172A', 6);
        for (let wy = 1245 - bh + 26; wy < 1215; wy += 42) {
          rr(ctx, bx + 18, wy, bw - 36, 14, 3);
          ctx.fillStyle = ((wy + bx) % 84 === 0) ? '#FFD400' : 'rgba(74,222,128,0.65)';
          ctx.fill();
        }
      }

      // Aura de reator nuclear + raios de energia + celulas se dividindo em aneis!
      speedLines(ctx, 475, 860, 38, 165, 1140, '#A3E635', 0.48, t * 2.2);
      drawRegenAura(ctx, 475, 860, 360, t * 1.4, 1.15, 'rgba(132,204,22,A)');

      // Celulas em mitose orbitando em 2 camadas
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + t * 1.6;
        const rOrb = 255 + Math.sin(t * 5 + i) * 28;
        const cx = 475 + Math.cos(ang) * rOrb;
        const cy = 860 + Math.sin(ang) * rOrb * 0.92;
        const split = 6 + Math.abs(Math.sin(t * 7 + i)) * 16;
        ctx.beginPath(); ctx.arc(cx - split * 0.5, cy, 24, 0, Math.PI * 2); outlined(ctx, '#4ADE80', 4);
        ctx.beginPath(); ctx.arc(cx + split * 0.5, cy, 24, 0, Math.PI * 2); outlined(ctx, '#A3E635', 4);
        ctx.beginPath(); ctx.arc(cx - split * 0.5, cy, 8, 0, Math.PI * 2); ctx.fillStyle = '#064E3B'; ctx.fill();
        ctx.beginPath(); ctx.arc(cx + split * 0.5, cy, 8, 0, Math.PI * 2); ctx.fillStyle = '#064E3B'; ctx.fill();
      }

      // Zeca flutuando energizado no centro do nucleo!
      const floatY = 930 + Math.sin(t * 7) * 24;
      drawZeca(ctx, st, { x: 475, y: floatY, scale: 1.12, rot: Math.sin(t * 5) * 0.08, t, wind: [0, -70], rim: { color: '#A3E635', dir: [0, -1] } });

      // Raios eletricos verde-amarelos saindo do Zeca
      ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let b = 0; b < 4; b++) {
        const ba = b * Math.PI * 0.5 + 0.4 + Math.sin(t * 16 + b) * 0.3;
        ctx.beginPath();
        ctx.moveTo(475 + Math.cos(ba) * 90, floatY - 70 + Math.sin(ba) * 90);
        ctx.lineTo(475 + Math.cos(ba + 0.14) * 180, floatY - 70 + Math.sin(ba + 0.14) * 180);
        ctx.lineTo(475 + Math.cos(ba - 0.1) * 270, floatY - 70 + Math.sin(ba - 0.1) * 270);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 9. TRAVA (BANHEIRA DE GELO!)
  SC.trava = {
    keys(S) {
      return [
        { t: S.start('trava'), pose: 'freezing_hug', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('trava', 'gelo'), pose: 'freezing_hug', expr: 'freezing', dur: 0.16, ease: 'inout' },
        { t: S.c('trava', 'jura'), pose: 'freezing_hug', expr: 'determined', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('trava', 'pânico'), S.c('trava', 'banheira'), S.c('trava', 'gelo'), S.c('trava', 'jura'), S.c('trava', 'machucar')]; },
    hud(S) {
      const tGel = S.c('trava', 'gelo');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'MODO GELO', badgeT: tGel, badgeCol: '#38BDF8',
          label: 'CONTENÇÃO', value: '1.000X',
          v: 1000, alert: false, vibrate: false
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('trava'), s1 = S.end('trava');
      const tGel = S.c('trava', 'gelo');

      fillScreen(ctx, vGrad(ctx, [[0, '#082F49'], [0.55, '#0369A1'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.02], [tGel, 1.1, eBack], [s1, 1.06]]), shake: hits(t, [{ t: tGel, a: 16, d: 0.25 }]) }, t);

      // azulejos gelados do banheiro + piso
      ctx.strokeStyle = 'rgba(186,230,253,0.16)'; ctx.lineWidth = 3;
      for (let gx = 60; gx <= 880; gx += 110) { ctx.beginPath(); ctx.moveTo(gx, 420); ctx.lineTo(gx, 1210); ctx.stroke(); }
      for (let gy = 480; gy <= 1200; gy += 110) { ctx.beginPath(); ctx.moveTo(40, gy); ctx.lineTo(890, gy); ctx.stroke(); }
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-120, 1210, W + 240, 800);

      // Fundo interno da banheira
      rr(ctx, 175, 920, 610, 270, 48); outlined(ctx, '#0284C7', 7);

      // Zeca encolhido dentro da banheira de gelo (ombros do moletom visiveis!)
      drawZeca(ctx, st, { x: 480, y: 975, scale: 1.06, t, rim: { color: '#BAE6FD', dir: [0, -1] } });

      // Cubos de gelo empilhados em volta do Zeca!
      for (let i = 0; i < 11; i++) {
        const ix = 215 + i * 52 + Math.sin(i * 3.1) * 12;
        const iy = 936 + Math.cos(i * 2.4) * 16 + Math.sin(t * 6 + i) * 3;
        ctx.save(); ctx.translate(ix, iy); ctx.rotate(Math.sin(i * 1.7) * 0.3);
        rr(ctx, -28, -24, 56, 48, 10); outlined(ctx, i % 2 ? '#BAE6FD' : '#E0F2FE', 5);
        ctx.restore();
      }

      // Frente branca da banheira por cima das pernas do Zeca
      rr(ctx, 165, 965, 630, 230, 42); outlined(ctx, '#F8FAFC', 8);
      rr(ctx, 145, 945, 670, 34, 16); outlined(ctx, '#E2E8F0', 7);
      rr(ctx, 215, 1192, 48, 28, 8); outlined(ctx, '#94A3B8', 5);
      rr(ctx, 695, 1192, 48, 28, 8); outlined(ctx, '#94A3B8', 5);
      ctx.restore();

      // Pill em espaco de tela: sempre limpa abaixo do HUD!
      pill(ctx, 485, 355, 620, 78, '#082F49', '#7DD3FC', 'MODO GELO: ZERO ARRANHÕES!', '#7DD3FC', 38);
    }
  };

  // ----------------------------------------------------------------- 10. SUSPENSE (MORDE A PROPRIA LINGUA!)
  SC.suspense = {
    keys(S) {
      return [
        { t: S.start('suspense'), pose: 'freezing_hug', expr: 'determined', dur: 0.14, ease: 'inout' },
        { t: S.c('suspense', 'morder'), pose: 'shock_closeup', expr: 'shock', dur: 0.10, ease: 'back' },
        { t: S.c('suspense', 'língua'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('suspense', 'seguro'), S.c('suspense', 'morder'), S.c('suspense', 'própria'), S.c('suspense', 'língua'), S.c('suspense', 'querer')]; },
    hud(S) {
      const tMor = S.c('suspense', 'morder');
      return {
        bar: null, ruler: null,
        alert: { t0: tMor, text: 'MORDEU A LÍNGUA!' },
        customHud: regenHud({
          badge: 'PERIGO', badgeT: tMor,
          label: 'DANO DETECTADO', value: 'A LÍNGUA?!',
          v: 1000, alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('suspense'), s1 = S.end('suspense');
      const tMor = S.c('suspense', 'morder'), tLin = S.c('suspense', 'língua');
      const bit = t >= tMor;

      if (!bit) {
        fillScreen(ctx, vGrad(ctx, [[0, '#082F49'], [0.6, '#0E7490'], [1, '#0F172A']]));
      } else {
        fillScreen(ctx, vGrad(ctx, [[0, '#18181B'], [0.5, '#7F1D1D'], [1, '#09090B']]));
      }

      ctx.save();
      camApply(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.04], [tMor, 1.15, eBack], [tLin, 1.22, eIn], [s1, 1.25]]),
        shake: bit ? (10 + hits(t, [{ t: tMor, a: 30, d: 0.38 }, { t: tLin, a: 26, d: 0.35 }])) : 0
      }, t);

      if (bit) {
        speedLines(ctx, 485, 860, 32, 165, 1100, '#FF2E3B', 0.42, t * 2.0);
        drawRegenAura(ctx, 485, 860, 290, t * 1.8, 0.95);
      }

      // Close-up dramatico no Zeca dentro da banheira com cubos de gelo visiveis
      drawZeca(ctx, st, { x: 485, y: 1055, scale: 1.16, t, rim: { color: bit ? '#4ADE80' : '#7DD3FC', dir: [0, -1] } });
      for (let i = 0; i < 9; i++) {
        const ix = 225 + i * 64;
        const iy = 1045 + Math.cos(i * 2.1) * 12;
        ctx.save(); ctx.translate(ix, iy); ctx.rotate(Math.sin(i * 1.9) * 0.25);
        rr(ctx, -28, -22, 56, 44, 10); outlined(ctx, i % 2 ? '#BAE6FD' : '#E0F2FE', 5);
        ctx.restore();
      }
      rr(ctx, 180, 1068, 610, 130, 32); outlined(ctx, '#F8FAFC', 8);
      rr(ctx, 162, 1054, 646, 28, 14); outlined(ctx, '#E2E8F0', 7);

      if (bit) {
        const pop = eBack(clamp((t - tMor) / 0.16, 0, 1));
        drawComicBurst(ctx, 720, 665, 98, 'NHAC!', '#FFD400', '#DC2626', pop, 0.1);
        drawCellSparks(ctx, 485, 815, 14, 75, 240, t * 2.6, '#4ADE80', '#FFD400');
      }
      ctx.restore();

      // Pill limpa em espaco de tela abaixo do alerta (y=452)
      if (!bit) {
        pill(ctx, 485, 365, 340, 76, '#082F49', '#7DD3FC', '"UFA... SALVO!"', '#7DD3FC', 40);
      } else {
        pill(ctx, 485, 452, 480, 72, '#0B0F19', '#4ADE80', 'CURA EM CADEIA ATIVADA!', '#4ADE80', 36);
      }
    }
  };

  // ----------------------------------------------------------------- 11. PAYOFF (10.000X: GIGANTE DE ENERGIA VERDE NA CIDADE!)
  SC.payoff = {
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'gigante'), pose: 'super_launch', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('payoff', 'cidade'), pose: 'flex', expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('payoff', '10.000'), S.c('payoff', 'Zeca'), S.c('payoff', 'gigante'), S.c('payoff', 'energia'), S.c('payoff', 'iluminando'), S.c('payoff', 'cidade')]; },
    hud(S) {
      const s0 = S.start('payoff'), tGig = S.c('payoff', 'gigante');
      return {
        bar: null, ruler: null,
        alert: { t0: tGig, text: 'CURA 10.000X NA CIDADE!' },
        customHud: regenHud({
          badge: 'TURBO MAX', badgeT: tGig,
          label: 'SOBRECARGA TOTAL',
          v: t => HUD.roll(t, s0, tGig + 0.4, 1000, 10000),
          alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tGig = S.c('payoff', 'gigante'), tCid = S.c('payoff', 'cidade');
      const giant = t >= tGig;
      const shake = hits(t, [{ t: s0, a: 34, d: 0.4 }, { t: tGig, a: 42, d: 0.55 }, { t: tCid, a: 26, d: 0.4 }]) + (giant ? 7 : 12);

      if (!giant) {
        // Beat 1: Banheira explode em cacos de gelo num feixe verde vertical!
        fillScreen(ctx, vGrad(ctx, [[0, '#022C22'], [0.5, '#15803D'], [1, '#020617']]));
        ctx.save();
        camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.05], [tGig, 1.24, eBack]]), shake }, t);
        ctx.fillStyle = 'rgba(74,222,128,0.42)'; ctx.fillRect(320, 0, 320, H);
        ctx.fillStyle = 'rgba(255,212,0,0.28)'; ctx.fillRect(400, 0, 160, H);
        speedLines(ctx, 480, 920, 36, 150, 1120, '#4ADE80', 0.55, t * 2.5);
        drawZeca(ctx, st, { x: 480, y: 1030, scale: kf(t, [[s0, 1.08], [tGig, 1.36, eOut]]), t, rim: { color: '#FFD400', dir: [0, -1] } });
        const rk = clamp((t - s0) / Math.max(0.35, tGig - s0), 0, 1);
        for (let i = 0; i < 10; i++) {
          const ang = (i / 10) * Math.PI * 2;
          const ix = 480 + Math.cos(ang) * (130 + rk * 320);
          const iy = 980 + Math.sin(ang) * (100 + rk * 260);
          ctx.save(); ctx.translate(ix, iy); ctx.rotate(ang + rk * 6);
          rr(ctx, -26, -22, 52, 44, 8); outlined(ctx, '#BAE6FD', 5);
          ctx.restore();
        }
        ctx.restore();
        return;
      }

      // Beat 2: Gigante de energia verde erguido atras dos arranha-ceus iluminados!
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.42, '#064E3B'], [0.85, '#15803D'], [1, '#052E16']]));
      drawStars(ctx, 48, 860);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[tGig, 1.12, eBack], [tCid, 1.04], [s1, 1.08]]), shake }, t);

      drawRegenAura(ctx, 470, 810, 480, t * 1.3, 1.25, 'rgba(74,222,128,A)');
      speedLines(ctx, 470, 810, 34, 210, 1180, '#A3E635', 0.36, t * 1.1);

      // Zeca colossal de energia verde erguido atras do horizonte de arranha-ceus!
      drawZeca(ctx, st, { x: 470, y: 970, scale: 1.32, t, wind: [0, -65], rim: { color: '#A3E635', dir: [0, -1] } });
      drawCellSparks(ctx, 470, 790, 20, 165, 440, t * 1.5, '#A3E635', '#FFD400');

      // Horizonte completo de arranha-ceus em primeiro plano (limpo da regua x<=875!)
      const towers = [
        [24, 116, 305], [148, 106, 360], [262, 96, 250],
        [366, 96, 175], [470, 102, 195],
        [580, 105, 290], [692, 108, 355], [806, 72, 260]
      ];
      for (const [tx, tw, th] of towers) {
        rr(ctx, tx, 1255 - th, tw, th, 8); outlined(ctx, '#0F172A', 6);
        for (let wy = 1255 - th + 24; wy < 1225; wy += 36) {
          rr(ctx, tx + 14, wy, tw - 28, 14, 3);
          ctx.fillStyle = ((wy + tx) % 72 === 0) ? '#FFD400' : '#4ADE80';
          ctx.fill();
        }
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 12. CTA ZECA (TRAVA 2: ESCOLHA 1 VS 2!)
  SC.cta_zeca = {
    keys(S) {
      return [
        { t: S.start('cta_zeca'), pose: CTA_BOTH, expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'congelando'), pose: CTA_LEFT, expr: 'curious', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'ímã'), pose: CTA_RIGHT, expr: 'smug', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'Comenta'), pose: CTA_BOTH, expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.c('cta_zeca', 'Zeca'), S.c('cta_zeca', 'congelando'), S.c('cta_zeca', 'ímã'),
        S.c('cta_zeca', 'Comenta'), S.c('cta_zeca', '1'), S.c('cta_zeca', '2'),
        S.c('cta_zeca', 'ideia'), S.w('cta_zeca', 'embaixo').t0
      ];
    },
    hud(S) {
      const s0 = S.start('cta_zeca');
      return {
        bar: null, ruler: null, alert: null,
        customHud: regenHud({
          badge: 'ESCOLHA', badgeT: s0, badgeCol: '#FFD400',
          label: 'PRÓXIMO VÍDEO', value: '1 OU 2?',
          v: 100, alert: false, hideGauge: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('cta_zeca'), s1 = S.end('cta_zeca');
      const tCon = S.c('cta_zeca', 'congelando');
      const tIma = S.c('cta_zeca', 'ímã');
      const tCom = S.c('cta_zeca', 'Comenta');

      const active1 = (t >= tCon && t < tIma) || t >= tCom;
      const active2 = (t >= tIma && t < tCom) || t >= tCom;
      const lookDir = (t >= tCon && t < tIma) ? -1 : ((t >= tIma && t < tCom) ? 1 : 0);

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#1E3A8A'], [1, '#090D16']]));
      speedLines(ctx, 540, 880, 28, 220, 1120, '#FFD400', 0.22, t * 0.6);

      // Banner superior limpo abaixo do HUD (y=282) e acima dos cards (y=585)
      pill(ctx, 540, 355, 760, 78, '#0B0F19', '#FFD400', 'QUAL PODER PRO ZECA?', '#FFD400', 42);

      // Zeca no centro apontando com folga limpa para os dois cards (sem encostar nas bordas!)
      const shake = hits(t, [{ t: s0, a: 10, d: 0.25 }, { t: tCom, a: 14, d: 0.28 }]);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tCom, 1.02, eBack], [s1, 1.01]]), shake }, t);

      glow(ctx, 540, 860, 230, 'rgba(255,212,0,A)', 0.30);
      contactShadow(ctx, 540, 1085, 105, 0.34);
      drawZeca(ctx, st, {
        x: 540, y: pelvisFromFeet(1085, 0.78), scale: 0.78, look: lookDir, t,
        rim: { color: '#FFD400', dir: [0, -1] }
      });

      // CARD 1 A ESQUERDA (x=34..374, y=585..1135) + CARD 2 A DIREITA (x=706..1046, y=585..1135)
      drawChoiceCard(ctx, {
        x: 34, y: 585, w: 340, h: 550,
        num: '1', line1: 'CONGELAR', line2: 'TUDO',
        bgTop: '#0C4A6E', bgBot: '#082F49', borderCol: '#38BDF8',
        active: active1, iconFn: drawIceCrystal, t
      });
      drawChoiceCard(ctx, {
        x: 706, y: 585, w: 340, h: 550,
        num: '2', line1: 'ÍMÃ', line2: 'GIGANTE',
        bgTop: '#7F1D1D', bgBot: '#1E293B', borderCol: '#F87171',
        active: active2, iconFn: drawMagnetIcon, t
      });

      // Selo "COMENTA 1, 2 OU SUA IDEIA!" centralizado bem acima das legendas (y=1440)
      pill(ctx, 540, 1218, 540, 74, '#0B0F19', '#FFD400', 'COMENTA 1, 2 OU SUA IDEIA!', '#FFD400', 36);
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
