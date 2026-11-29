/*
 * ep08_mentira_tamanho/scenes.js : Episodio 8 ("E se cada mentira do Zeca dobrasse o tamanho dele?")
 * 12 cenarios originais de ritmo ultra-rapido (~63s) em HTML5 Canvas 2D (1080x1920, 30fps).
 *
 * Reusa 100% do motor visual Opus (window.Beto e window.HUD) sem altera-los.
 * Protagonista oficial do canal: Zeca (moletom vermelho).
 * Traz HUD de escala exponencial (1,7 M -> 28.500 KM) com barra de crescimento em 10 blocos,
 * regua logaritmica vertical na borda direita e 12 cenarios comicos de alto impacto visual.
 * Contrato: funcao pura do tempo t. Zero estado mutavel, zero Math.random, zero emoji/travessao.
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
  B.POSES.hold_phone = Object.assign({}, B.POSES.idle, {
    lean: 4, head: 8, ua_r: 52, la_r: -92, hand_r: 1, ua_l: 18, la_l: 8
  });
  B.POSES.cover_mouth_tape = Object.assign({}, B.POSES.idle, {
    crouch: 6, lean: -4, head: 2, ua_r: 44, la_r: -128, hand_r: 0, ua_l: 44, la_l: -128, hand_l: 0
  });
  B.POSES.dribble_earth = Object.assign({}, B.POSES.idle, {
    crouch: 14, lean: 10, head: 8,
    ua_r: 86, la_r: 42, hand_r: 0,
    ua_l: 112, la_l: 138, hand_l: 0,
    th_r: 26, sh_r: -6, th_l: 22, sh_l: 4
  });

  const HOLD_PHONE = 'hold_phone';
  const COVER_MOUTH_TAPE = 'cover_mouth_tape';
  const DRIBBLE_EARTH = 'dribble_earth';

  // -------------------------------------------------------- pinceis e helpers
  function vGrad(ctx, stops, y0, y1) {
    const g = ctx.createLinearGradient(0, y0 === undefined ? 0 : y0, 0, y1 === undefined ? H : y1);
    stops.forEach(s => g.addColorStop(s[0], s[1]));
    return g;
  }
  function fillScreen(ctx, style) { ctx.fillStyle = style; ctx.fillRect(-100, -100, W + 200, H + 200); }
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
      const r0 = innerR + hash(i * 19) * 90;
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
      ctx.globalAlpha = 0.32 + 0.62 * hash(i * 41);
      ctx.beginPath();
      ctx.arc(hash(i * 17) * W, hash(i * 29) * (maxY || H), 2 + hash(i * 53) * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---------------------------------------- HUD custom (Tamanho do Zeca: 1,7m -> 28.500 km)
  const SIZE_MARKS = [
    { m: 1.7, txt: '1,7m' },
    { m: 20, txt: '20m' },
    { m: 200, txt: '200m' },
    { m: 10000, txt: '10km' },
    { m: 28500000, txt: '28k km' }
  ];
  function sizeColor(m) {
    if (m >= 10000) return '#FF2E3B';
    if (m >= 200) return '#FF7A29';
    if (m >= 10) return '#FFD400';
    return '#2ED573';
  }
  function fmtSize(m) {
    if (m < 10) return HUD.fmtNum(m, 1) + ' M';
    if (m < 1000) return HUD.fmtNum(Math.round(m), 0) + ' M';
    const km = m / 1000;
    if (km < 10) return HUD.fmtNum(km, 1) + ' KM';
    return HUD.fmtNum(Math.round(km), 0) + ' KM';
  }
  function sizeHud(opts) {
    return function drawSizeHud(ctx, t) {
      const m = Math.max(1.7, typeof opts.m === 'function' ? opts.m(t) : opts.m);
      const isAlert = !!opts.alert || m >= 10000;
      const pulse = isAlert ? 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.6) : 0;

      // 1. PAINEL SUPERIOR (y=124, h=158, borda completa nos 4 lados)
      if (!opts.hideTop) {
        const y = 124, h = 158, padX = 24, gap = 22;
        const badgeTxt = opts.badge || 'MENTIRA 1';
        const labTxt = opts.label || 'ALTURA DO ZECA';
        const valTxt = opts.value !== undefined
          ? (typeof opts.value === 'function' ? opts.value(t) : opts.value)
          : fmtSize(m);

        ctx.save();
        ctx.font = `52px ${HUD.FONT_DISPLAY}`;
        const bw = Math.max(ctx.measureText('MENTIRA 24').width, ctx.measureText(badgeTxt).width) + 40;
        ctx.font = `30px ${HUD.FONT_DISPLAY}`;
        const lw = ctx.measureText(labTxt).width;
        ctx.font = `62px ${HUD.FONT_DISPLAY}`;
        const vw = Math.max(ctx.measureText(valTxt).width, 260);
        const rightW = Math.max(lw, vw, 300);
        const totalW = Math.min(960, padX + bw + gap + rightW + padX);
        const x = (W - totalW) / 2;

        rr(ctx, x, y, totalW, h, 28);
        ctx.fillStyle = 'rgba(11,15,25,0.86)'; ctx.fill();
        ctx.lineWidth = isAlert ? 6 : 4;
        ctx.strokeStyle = isAlert ? `rgba(255,46,59,${0.65 + 0.35 * pulse})` : 'rgba(255,255,255,0.88)';
        ctx.stroke();

        // selo esquerdo com pop
        const pk = clamp((t - (opts.badgeT || -9)) / 0.26, 0, 1);
        const ps = pk < 1 ? 0.65 + 0.35 * eBack(pk) : 1;
        const bx = x + padX, by = y + 20, bh = h - 40;
        ctx.save();
        ctx.translate(bx + bw / 2, by + bh / 2); ctx.scale(ps, ps);
        rr(ctx, -bw / 2, -bh / 2, bw, bh, 18);
        ctx.fillStyle = opts.badgeCol || (isAlert ? '#FF2E3B' : '#FFD400'); ctx.fill();
        ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.stroke();
        ctx.fillStyle = isAlert && !opts.badgeCol ? '#FFFFFF' : INK;
        ctx.font = `50px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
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
        const lMin = Math.log10(1.7), lMax = Math.log10(30000000);
        const normM = clamp((Math.log10(m) - lMin) / (lMax - lMin), 0, 1);
        const activeCount = Math.max(1, Math.round(normM * segs));
        for (let i = 0; i < segs; i++) {
          const sx = rx + i * (segW + segGap);
          const col = i < 3 ? '#2ED573' : (i < 6 ? '#FFD400' : (i < 8 ? '#FF7A29' : '#FF2E3B'));
          rr(ctx, sx, barY, segW, barH, 4);
          ctx.fillStyle = i < activeCount ? col : 'rgba(255,255,255,0.14)';
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. REGUA LOGARITMICA VERTICAL DE TAMANHO (borda direita x=1012, y=420..1080)
      if (!opts.hideGauge) {
        const x = 1012, y0 = 1080, y1 = 420;
        const lMin = Math.log10(1.7), lMax = Math.log10(30000000);
        const yOf = v => y0 - ((clamp(Math.log10(Math.max(1.7, v)), lMin, lMax) - lMin) / (lMax - lMin)) * (y0 - y1);
        const vib = (opts.vibrate && m >= 20) ? vnoise(t * 46) * clamp(Math.log10(m / 5), 1, 6.5) : 0;

        ctx.save();
        ctx.translate(vib, 0);
        rr(ctx, x - 14, y1 - 24, 28, y0 - y1 + 48, 14);
        ctx.fillStyle = 'rgba(11,15,25,0.78)'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,0.82)'; ctx.stroke();

        const ym = yOf(m);
        const fillH = Math.max(4, y0 + 10 - ym);
        rr(ctx, x - 7, ym, 14, fillH, 7);
        ctx.fillStyle = sizeColor(m); ctx.fill();

        ctx.font = `22px ${HUD.FONT_DISPLAY}`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        for (const mk of SIZE_MARKS) {
          const yy = yOf(mk.m);
          ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(x - 14, yy); ctx.lineTo(x - 26, yy); ctx.stroke();
          ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(11,15,25,0.92)'; ctx.lineJoin = 'round';
          ctx.strokeText(mk.txt, x - 32, yy + 1);
          ctx.fillStyle = mk.m >= 10000 ? '#FF6B6B' : 'rgba(255,255,255,0.96)';
          ctx.fillText(mk.txt, x - 32, yy + 1);
        }

        // losango indicador
        ctx.save(); ctx.translate(x, ym);
        ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(18, 0); ctx.lineTo(0, 18); ctx.lineTo(-18, 0); ctx.closePath();
        ctx.fillStyle = sizeColor(m); ctx.fill();
        ctx.lineWidth = 5; ctx.strokeStyle = '#FFFFFF'; ctx.stroke();
        ctx.restore();
        ctx.restore();
      }
    };
  }

  // ------------------------------------------------ props e efeitos 2D tematicos
  /** Balao de fala explosivo estilo quadrinho. */
  function drawBalloon(ctx, x, y, txt, scale, bgCol, txtCol) {
    if (scale <= 0.02) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
    ctx.font = `44px ${HUD.FONT_DISPLAY}`;
    const bw = ctx.measureText(txt).width + 58, bh = 80;
    rr(ctx, -bw / 2, -bh / 2, bw, bh, 22);
    outlined(ctx, bgCol || '#FFD400', 7);
    label(ctx, txt, 0, 3, 40, txtCol || INK);
    ctx.restore();
  }

  /** Planeta Terra vibrante (usado no hook, na borda do espaco, basquete e CTA). */
  function drawEarth(ctx, cx, cy, r, rot) {
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot || 0);
    glow(ctx, 0, 0, r * 1.38, 'rgba(56,189,248,A)', 0.34);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); outlined(ctx, '#0284C7', Math.max(5, r * 0.06));
    ctx.save(); ctx.beginPath(); ctx.arc(0, 0, Math.max(4, r - 3), 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = '#22C55E'; ctx.strokeStyle = INK; ctx.lineWidth = Math.max(3, r * 0.04);
    ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.2, r * 0.36, r * 0.25, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r * 0.36, r * 0.14, r * 0.3, r * 0.36, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(-r * 0.14, r * 0.48, r * 0.24, r * 0.16, 0.1, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // nuvens brancas leves
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.beginPath(); ctx.ellipse(r * 0.1, -r * 0.56, r * 0.32, r * 0.1, 0.1, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-r * 0.45, r * 0.28, r * 0.26, r * 0.09, -0.15, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.restore();
  }

  /** Helicoptero de resgate/imprensa com helice girando. */
  function drawHelicopter(ctx, x, y, s, flip, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale((flip ? -1 : 1) * s, s);
    // cauda
    rr(ctx, -110, -14, 72, 16, 6); outlined(ctx, '#E11D48', 5);
    rr(ctx, -116, -34, 16, 36, 5); outlined(ctx, '#F43F5E', 5);
    // esqui de pouso
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-34, 34); ctx.lineTo(42, 34); ctx.moveTo(-14, 18); ctx.lineTo(-14, 34); ctx.moveTo(22, 18); ctx.lineTo(22, 34); ctx.stroke();
    // cabine
    ctx.beginPath(); ctx.ellipse(6, 0, 48, 28, 0, 0, Math.PI * 2); outlined(ctx, '#E11D48', 6);
    ctx.beginPath(); ctx.arc(24, -4, 22, -Math.PI * 0.5, Math.PI * 0.45); ctx.lineTo(8, 12); ctx.closePath();
    outlined(ctx, '#BAE6FD', 4);
    // rotor principal girando
    const rW = 68 * (0.45 + 0.55 * Math.abs(Math.sin((t || 0) * 34)));
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(6, -28); ctx.lineTo(6, -42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6 - rW, -42); ctx.lineTo(6 + rW, -42); ctx.stroke();
    ctx.restore();
  }

  /** Aviao comercial desviando em panico com rastro branco. */
  function drawPlane(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // cauda
    ctx.beginPath(); ctx.moveTo(-88, -10); ctx.lineTo(-118, -56); ctx.lineTo(-76, -56); ctx.lineTo(-56, -12); ctx.closePath();
    outlined(ctx, '#2563EB', 5);
    // fuselagem
    rr(ctx, -96, -20, 196, 40, 20); outlined(ctx, '#F8FAFC', 6);
    // faixa azul + janelinhas
    ctx.fillStyle = '#2563EB'; ctx.fillRect(-82, 2, 160, 10);
    for (let wx = -58; wx <= 44; wx += 22) {
      ctx.beginPath(); ctx.arc(wx, -6, 5, 0, Math.PI * 2); ctx.fillStyle = '#38BDF8'; ctx.fill();
    }
    // asa principal
    ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(-42, 54); ctx.lineTo(14, 54); ctx.lineTo(28, 4); ctx.closePath();
    outlined(ctx, '#CBD5E1', 5);
    ctx.restore();
  }

  /** Prato de pudim vazio com colher e migalha de calda! */
  function drawEmptyPudding(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    // prato redondo branco
    ctx.beginPath(); ctx.ellipse(0, 10, 88, 34, 0, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 6);
    // resto de calda de caramelo no centro
    ctx.beginPath(); ctx.ellipse(0, 8, 52, 16, 0, 0, Math.PI * 2); outlined(ctx, '#B45309', 4);
    // colherinha lambida
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(84, -32); ctx.stroke();
    ctx.strokeStyle = '#CBD5E1'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(22, 6); ctx.lineTo(84, -32); ctx.stroke();
    label(ctx, 'SUMIU!', 0, -44, 30, '#FFD400');
    ctx.restore();
  }

  /** Fita adesiva prateada em X colada na boca do Zeca. */
  function drawSilverTape(ctx, x, y, s, rotOffset) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    for (const ang of [-0.28 + (rotOffset || 0), 0.28 - (rotOffset || 0)]) {
      ctx.save(); ctx.rotate(ang);
      rr(ctx, -56, -13, 112, 26, 4); outlined(ctx, '#D1D5DB', 5);
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-42, -5); ctx.lineTo(42, -5); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Radio/Megafone transmitindo a voz da mae ate o espaco! */
  function drawRadioMegaphone(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const vib = Math.sin((t || 0) * 32) * 0.08;
    ctx.rotate(-0.18 + vib);
    // cabo
    rr(ctx, -44, 16, 22, 54, 8); outlined(ctx, '#334155', 6);
    // cone do megafone
    ctx.beginPath();
    ctx.moveTo(-58, -14); ctx.lineTo(54, -56); ctx.lineTo(54, 48); ctx.lineTo(-58, 12); ctx.closePath();
    outlined(ctx, '#E8322A', 7);
    rr(ctx, 44, -58, 18, 108, 8); outlined(ctx, '#F8FAFC', 6);
    // ondas sonoras saindo
    ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const r = 46 + i * 28 + ((t * 90) % 28);
      ctx.beginPath(); ctx.arc(62, -4, r, -0.55, 0.55); ctx.stroke();
    }
    ctx.restore();
  }

  /** Celular com balao de mensagem de mentira. */
  function drawPhone(ctx, x, y, s, rot) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.scale(s, s);
    rr(ctx, -24, -42, 48, 84, 10); outlined(ctx, '#1E293B', 5);
    rr(ctx, -18, -32, 36, 60, 4); outlined(ctx, '#22C55E', 3);
    ctx.restore();
  }

  // ============================================================== 12 CENAS
  const SC = {};

  // ----------------------------------------------------------------- 1. HOOK
  SC.hook = {
    keys(S) {
      return [
        { t: S.start('hook'), pose: 'smug' in B.POSES ? 'idle' : 'shrug_question', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'Zeca'), pose: 'shock_closeup', expr: 'shock', dur: 0.14, ease: 'back' },
        { t: S.c('hook', 'maior'), pose: DRIBBLE_EARTH, expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('hook', 'mentirinha'), S.c('hook', 'Zeca'), S.c('hook', 'maior'), S.c('hook', 'Terra')]; },
    hud(S) {
      const s0 = S.start('hook'), tMai = S.c('hook', 'maior'), tTer = S.c('hook', 'Terra');
      return {
        bar: null, ruler: null,
        alert: { t0: tMai, text: 'MAIOR QUE A TERRA!' },
        customHud: sizeHud({
          badge: 'ZECA', badgeT: s0,
          label: 'ALTURA DO ZECA',
          m: t => t < tMai ? 1.7 : HUD.roll(t, tMai, tTer + 0.45, 1.7, 28500000),
          alert: false, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('hook'), s1 = S.end('hook');
      const tMai = S.c('hook', 'maior'), tTer = S.c('hook', 'Terra');
      const cosmic = t >= tMai;
      const shake = hits(t, [{ t: tMai, a: 32, d: 0.5 }, { t: tTer, a: 28, d: 0.5 }]) + (cosmic ? 6 : 0);

      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.55, '#0F172A'], [1, '#1E1B4B']]));
      drawStars(ctx, 42, 1500);

      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tMai, 1.15, eBack], [s1, 1.06]]), shake }, t);

      if (cosmic) speedLines(ctx, 510, 930, 32, 200, 1100, '#38BDF8', 0.4, t * 1.2);

      // Zeca crescendo de normal para gigante cosmico acima do planeta Terra!
      const scZ = kf(t, [[s0, 0.72], [tMai, 1.16, eBack], [s1, 1.22]]);
      drawZeca(ctx, st, { x: 510, y: 970, scale: scZ, t, rim: { color: cosmic ? '#FFD400' : '#38BDF8', dir: [0, -1] } });

      // planeta Terra pequeno nas maos do Zeca gigante!
      const earthR = kf(t, [[s0, 48], [tMai, 145, eBack], [s1, 138]]);
      if (cosmic) {
        drawEarth(ctx, 510, 1140 + Math.sin(t * 9) * 18, earthR, t * 0.7);
      } else {
        drawBalloon(ctx, 510, 560, '"SÓ UMA MENTIRINHA..."', eBack(clamp((t - s0) / 0.2, 0, 1)), '#FFFFFF', '#0B0F19');
      }
      ctx.restore();
    }
  };

  // ----------------------------------------------------------------- 2. REGRA
  SC.regra = {
    keys(S) {
      return [
        { t: S.start('regra'), pose: 'point_hook', expr: 'amazed', dur: 0.16, ease: 'back' },
        { t: S.c('regra', 'setenta'), pose: 'flex', expr: 'smug', dur: 0.16, ease: 'back' },
        { t: S.c('regra', 'dobra'), pose: 'jump_up', expr: 'shock', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('regra', 'Zeca'), S.c('regra', 'setenta'), S.c('regra', 'mentira'), S.c('regra', 'dobra')]; },
    hud(S) {
      const s0 = S.start('regra'), tDob = S.c('regra', 'dobra');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'MENTIRA 0', badgeT: s0, badgeCol: '#2ED573',
          label: 'ALTURA INICIAL',
          m: t => t < tDob ? 1.7 : HUD.roll(t, tDob, tDob + 0.4, 1.7, 3.4)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('regra'), s1 = S.end('regra');
      const tDob = S.c('regra', 'dobra');

      fillScreen(ctx, vGrad(ctx, [[0, '#1E293B'], [0.6, '#334155'], [1, '#0F172A']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tDob, 1.1, eBack], [s1, 1.04]]), shake: hits(t, [{ t: tDob, a: 18, d: 0.28 }]) }, t);

      // parede de medicao policial/estudio
      ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 4;
      for (let ry = 560; ry <= 1200; ry += 80) {
        ctx.beginPath(); ctx.moveTo(140, ry); ctx.lineTo(860, ry); ctx.stroke();
      }
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-100, 1210, W + 200, 800);

      pill(ctx, 510, 460, 560, 86, '#0B0F19', '#FFD400', t < tDob ? 'ESSE É O ZECA (1,70M)' : '1 MENTIRA = TAMANHO x2', '#FFD400', 40);

      const scZ = kf(t, [[s0, 0.96], [tDob, 0.96], [tDob + 0.35, 1.24, eBack], [s1, 1.24]]);
      contactShadow(ctx, 510, 1215, 125 * scZ, 0.32);
      drawZeca(ctx, st, { x: 510, y: pelvisFromFeet(1215, scZ), scale: scZ, t, rim: { color: '#FFD400', dir: [-0.7, -0.7] } });
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 3. MENTIRA 1 (3,4M - FURANDO O TETO!)
  SC.mentira1 = {
    keys(S) {
      return [
        { t: S.start('mentira1'), pose: HOLD_PHONE, expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('mentira1', 'furando'), pose: 'shock_closeup', expr: 'shock', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira1', 'saindo'), S.c('mentira1', 'quarenta'), S.c('mentira1', 'furando'), S.c('mentira1', 'teto')]; },
    hud(S) {
      const s0 = S.start('mentira1'), tFur = S.c('mentira1', 'furando');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'MENTIRA 1', badgeT: s0, badgeCol: '#2ED573',
          label: 'ALTURA DO ZECA',
          m: t => HUD.roll(t, s0, tFur + 0.3, 1.7, 3.4)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira1'), s1 = S.end('mentira1');
      const tFur = S.c('mentira1', 'furando');
      const burst = t >= tFur;
      const shake = hits(t, [{ t: tFur, a: 28, d: 0.4 }]);

      fillScreen(ctx, vGrad(ctx, [[0, '#312E81'], [0.5, '#4F46E5'], [1, '#1E1B4B']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tFur, 1.12, eBack], [s1, 1.06]]), shake }, t);

      // quarto: piso + cama + parede
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-100, 1210, W + 200, 760);
      rr(ctx, 60, 1020, 290, 195, 16); outlined(ctx, '#7C2D12', 7);
      rr(ctx, 74, 1070, 260, 90, 12); outlined(ctx, '#38BDF8', 5);

      // Zeca crescendo ate furar a laje do teto (y = 780) com celular na mao!
      const scZ = kf(t, [[s0, 0.85], [tFur, 1.32, eBack], [s1, 1.35]]);
      drawZeca(ctx, st, { x: 520, y: pelvisFromFeet(1215, scZ), scale: scZ, t, rim: { color: '#FFD400', dir: [-0.8, -0.5] } });
      drawPhone(ctx, 635, 965, 1.0, -0.2);

      // laje do teto em primeiro plano quebrando ao redor da cabeca/pescoco do Zeca!
      if (!burst) {
        rr(ctx, -60, 740, 1200, 56, 8); outlined(ctx, '#CBD5E1', 7);
      } else {
        rr(ctx, -60, 740, 440, 56, 8); outlined(ctx, '#CBD5E1', 7);
        rr(ctx, 665, 740, 480, 56, 8); outlined(ctx, '#CBD5E1', 7);
        // pedacos de gesso voando pra cima!
        const dt = clamp((t - tFur) / 0.85, 0, 1);
        for (let i = 0; i < 8; i++) {
          const rx = 380 + hash(i * 17) * 290 + (i % 2 ? 1 : -1) * dt * 110;
          const ry = 740 - dt * (170 + hash(i * 23) * 110) + dt * dt * 130;
          rr(ctx, rx, ry, 34, 24, 6); outlined(ctx, '#E2E8F0', 4);
        }
      }

      drawBalloon(ctx, 515, 480, '"TÔ SAINDO AGORA!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFFFFF', '#0B0F19');
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 4. MENTIRA 2 (6,8M - EXPLODINDO O TELHADO!)
  SC.mentira2 = {
    keys(S) {
      return [
        { t: S.start('mentira2'), pose: 'shrug_question', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('mentira2', 'explodindo'), pose: 'jump_up', expr: 'shock', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira2', 'quarto'), S.c('mentira2', 'sete'), S.c('mentira2', 'explodindo'), S.c('mentira2', 'telhado')]; },
    hud(S) {
      const s0 = S.start('mentira2'), tExp = S.c('mentira2', 'explodindo');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'MENTIRA 2', badgeT: s0, badgeCol: '#2ED573',
          label: 'ALTURA DO ZECA',
          m: t => HUD.roll(t, s0, tExp + 0.35, 3.4, 6.8)
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira2'), s1 = S.end('mentira2');
      const tExp = S.c('mentira2', 'explodindo');
      const expK = clamp((t - tExp) / 0.65, 0, 1);
      const shake = hits(t, [{ t: tExp, a: 34, d: 0.45 }]);

      fillScreen(ctx, vGrad(ctx, [[0, '#0284C7'], [0.6, '#7DD3FC'], [1, '#15803D']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tExp, 1.14, eBack], [s1, 1.06]]), shake }, t);

      // gramado + casinha de bairro
      ctx.fillStyle = '#16A34A'; ctx.fillRect(-100, 1180, W + 200, 780);

      // Zeca estourando por dentro da casa!
      const scZ = kf(t, [[s0, 0.92], [tExp, 1.32, eBack], [s1, 1.35]]);
      drawZeca(ctx, st, { x: 510, y: pelvisFromFeet(1205, scZ), scale: scZ, t, rim: { color: '#FFD400', dir: [0, -1] } });

      // fachada da casa na frente das pernas do Zeca (mostrando a escala real!)
      rr(ctx, 270, 910, 480, 295, 12); outlined(ctx, '#FEF3C7', 8);
      rr(ctx, 460, 1055, 100, 150, 8); outlined(ctx, '#92400E', 6); // porta
      for (const wx of [315, 610]) {
        rr(ctx, wx, 970, 95, 85, 8); outlined(ctx, '#BAE6FD', 6);
      }

      // duas metades do telhado de barro voando para os lados quando explode!
      const flyX = eOut(expK) * 230, flyY = eOut(expK) * 190, rot = eOut(expK) * 0.9;
      ctx.save(); ctx.translate(390 - flyX, 910 - flyY); ctx.rotate(-rot);
      ctx.beginPath(); ctx.moveTo(-160, 0); ctx.lineTo(120, -160); ctx.lineTo(120, 0); ctx.closePath();
      outlined(ctx, '#DC2626', 7);
      ctx.restore();
      ctx.save(); ctx.translate(630 + flyX, 910 - flyY); ctx.rotate(rot);
      ctx.beginPath(); ctx.moveTo(160, 0); ctx.lineTo(-120, -160); ctx.lineTo(-120, 0); ctx.closePath();
      outlined(ctx, '#DC2626', 7);
      ctx.restore();

      drawBalloon(ctx, 510, 465, '"JÁ ARRUMEI O QUARTO!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFD400', '#0B0F19');
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. MENTIRA 4 (27M - MAIOR QUE O PREDIO!)
  SC.mentira4 = {
    keys(S) {
      return [
        { t: S.start('mentira4'), pose: HOLD_PHONE, expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('mentira4', 'maior'), pose: 'shrug_question', expr: 'shock', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira4', 'trânsito'), S.c('mentira4', 'parou'), S.c('mentira4', 'maior'), S.c('mentira4', 'prédio')]; },
    hud(S) {
      const s0 = S.start('mentira4'), tMai = S.c('mentira4', 'maior');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'MENTIRA 4', badgeT: s0, badgeCol: '#FFD400',
          label: 'ALTURA DO ZECA',
          m: t => HUD.roll(t, s0, tMai + 0.35, 6.8, 27),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira4'), s1 = S.end('mentira4');
      const tMai = S.c('mentira4', 'maior');

      fillScreen(ctx, vGrad(ctx, [[0, '#2563EB'], [0.6, '#93C5FD'], [1, '#1E293B']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tMai, 1.12, eBack], [s1, 1.06]]), shake: hits(t, [{ t: tMai, a: 24, d: 0.35 }]) }, t);

      // asfalto + carrinhos minusculos no transito
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-100, 1185, W + 200, 780);
      for (const [cx, col] of [[120, '#EF4444'], [260, '#FACC15'], [760, '#10B981']]) {
        rr(ctx, cx, 1152, 92, 34, 10); outlined(ctx, col, 4);
      }

      // predio comercial de 6 andares a esquerda (menor que o Zeca!)
      rr(ctx, 130, 770, 240, 420, 12); outlined(ctx, '#475569', 7);
      for (let wy = 805; wy <= 1110; wy += 64) {
        for (const wx of [162, 224, 286]) {
          rr(ctx, wx, wy, 44, 42, 6); outlined(ctx, '#BAE6FD', 4);
        }
      }
      label(ctx, 'PRÉDIO', 250, 745, 32, '#FFFFFF');

      // Zeca maior que o predio inteiro!
      const scZ = kf(t, [[s0, 0.96], [tMai, 1.32, eBack], [s1, 1.34]]);
      contactShadow(ctx, 590, 1205, 165, 0.34);
      drawZeca(ctx, st, { x: 590, y: pelvisFromFeet(1205, scZ), scale: scZ, t, rim: { color: '#FFD400', dir: [-0.8, -0.5] } });

      drawBalloon(ctx, 510, 465, '"O TRÂNSITO PAROU!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFFFFF', '#0B0F19');
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. MENTIRA 7 (217M - HELICOPTEROS + ARRANHA-CEUS!)
  SC.mentira7 = {
    keys(S) {
      return [
        { t: S.start('mentira7'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('mentira7', 'cercado'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira7', 'dieta'), S.c('mentira7', 'duzentos'), S.c('mentira7', 'cercado'), S.c('mentira7', 'helicópteros')]; },
    hud(S) {
      const s0 = S.start('mentira7'), tDuz = S.c('mentira7', 'duzentos');
      return {
        bar: null, ruler: null,
        alert: { t0: tDuz, text: 'GIGANTE NA CIDADE!' },
        customHud: sizeHud({
          badge: 'MENTIRA 7', badgeT: s0, badgeCol: '#FF7A29',
          label: 'ALTURA DO ZECA',
          m: t => HUD.roll(t, s0, tDuz + 0.4, 27, 217),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira7'), s1 = S.end('mentira7');
      const tDuz = S.c('mentira7', 'duzentos'), tCer = S.c('mentira7', 'cercado');

      fillScreen(ctx, vGrad(ctx, [[0, '#EA580C'], [0.55, '#F59E0B'], [1, '#1E1B4B']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tCer, 1.12, eBack], [s1, 1.06]]), shake: hits(t, [{ t: tCer, a: 22, d: 0.35 }]) + 4 }, t);

      // silhueta de arranha-ceus na base para dar escala monumental de 217m!
      for (const [bx, bw, bh] of [[40, 130, 380], [185, 110, 440], [310, 100, 310], [670, 120, 420], [805, 135, 350]]) {
        rr(ctx, bx, 1230 - bh, bw, bh, 8); outlined(ctx, '#1E293B', 6);
        for (let wy = 1230 - bh + 28; wy < 1190; wy += 44) {
          rr(ctx, bx + 18, wy, bw - 36, 16, 4); ctx.fillStyle = '#FDE047'; ctx.fill();
        }
      }

      // Zeca colossal no meio dos arranha-ceus!
      drawZeca(ctx, st, { x: 510, y: pelvisFromFeet(1235, 1.24), scale: 1.24, t, rim: { color: '#FDE047', dir: [0, -1] } });

      // 3 helicopteros circulando a cabeca do Zeca!
      const h1x = 205 + Math.sin(t * 2.8) * 45, h1y = 650 + Math.cos(t * 3.4) * 28;
      const h2x = 805 + Math.cos(t * 2.5) * 42, h2y = 690 + Math.sin(t * 3.1) * 32;
      const h3x = 250 + Math.cos(t * 3.2) * 55, h3y = 850 + Math.sin(t * 2.4) * 24;
      drawHelicopter(ctx, h1x, h1y, 0.92, false, t);
      drawHelicopter(ctx, h2x, h2y, 0.92, true, t + 0.5);
      drawHelicopter(ctx, h3x, h3y, 0.78, false, t + 1.1);

      if (t < tDuz) {
        drawBalloon(ctx, 510, 520, '"SEGUNDA COMEÇO A DIETA!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFFFFF', '#0B0F19');
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 7. MENTIRA 10 (1,7 KM - AVIAO DESVIANDO DO NARIZ!)
  SC.mentira10 = {
    keys(S) {
      return [
        { t: S.start('mentira10'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'inout' },
        { t: S.c('mentira10', 'avião'), pose: 'dodge_lean', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira10', 'termos'), S.c('mentira10', 'avião'), S.c('mentira10', 'desviando'), S.c('mentira10', 'nariz')]; },
    hud(S) {
      const s0 = S.start('mentira10'), tAvi = S.c('mentira10', 'avião');
      return {
        bar: null, ruler: null,
        alert: { t0: tAvi, text: 'TRÁFEGO AÉREO EM PÂNICO!' },
        customHud: sizeHud({
          badge: 'MENTIRA 10', badgeT: s0, badgeCol: '#FF7A29',
          label: 'ALTURA DO ZECA',
          m: t => HUD.roll(t, s0, tAvi + 0.4, 217, 1740),
          vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira10'), s1 = S.end('mentira10');
      const tAvi = S.c('mentira10', 'avião');

      fillScreen(ctx, vGrad(ctx, [[0, '#0369A1'], [0.55, '#38BDF8'], [1, '#E0F2FE']]));
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tAvi, 1.1, eBack], [s1, 1.04]]), shake: hits(t, [{ t: tAvi, a: 24, d: 0.4 }]) }, t);

      // Zeca gigantesco surgindo nitido acima do mar de nuvens!
      drawZeca(ctx, st, { x: 525, y: 1085, scale: 1.32, t, wind: [40, 0], rim: { color: '#FFFFFF', dir: [0, -1] } });

      // camada fofa de nuvens brancas na altura da cintura (limpa acima das legendas!)
      for (const [cx, cy, r] of [[115, 1100, 96], [285, 1118, 108], [490, 1122, 105], [695, 1114, 108], [875, 1098, 96]]) {
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 6);
      }

      // aviao comercial rasgando a tela e desviando bem na frente do nariz do Zeca!
      const flyK = clamp((t - (tAvi - 0.35)) / Math.max(0.4, s1 - (tAvi - 0.35)), 0, 1);
      const px = lerp(-90, 860, eIO(flyK));
      const py = lerp(840, 560, eIn(flyK)) - Math.sin(flyK * Math.PI) * 70;
      const pRot = -0.45 * clamp(flyK * 1.4, 0, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.78)'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-100, 850); ctx.quadraticCurveTo(360, 810, px - 60, py + 15); ctx.stroke();
      drawPlane(ctx, px, py, 1.04, pRot);

      if (t < tAvi) {
        drawBalloon(ctx, 480, 520, '"LI E ACEITO OS TERMOS!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFD400', '#0B0F19');
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 8. MENTIRA 14 (28 KM - BORDA DO ESPACO + PUDIM!)
  SC.mentira14 = {
    keys(S) {
      return [
        { t: S.start('mentira14'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('mentira14', 'espaço'), pose: 'space_float_panic', expr: 'panic', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mentira14', 'pudim'), S.c('mentira14', 'encostando'), S.c('mentira14', 'espaço')]; },
    hud(S) {
      const s0 = S.start('mentira14'), tEsp = S.c('mentira14', 'espaço');
      return {
        bar: null, ruler: null,
        alert: { t0: tEsp, text: 'LIMITE DA ATMOSFERA!' },
        customHud: sizeHud({
          badge: 'MENTIRA 14', badgeT: s0,
          label: 'ESCALA CÓSMICA',
          m: t => HUD.roll(t, s0, tEsp + 0.4, 1740, 28000),
          alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mentira14'), s1 = S.end('mentira14');
      const tEsp = S.c('mentira14', 'espaço');

      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.55, '#0F172A'], [0.82, '#0369A1'], [1, '#38BDF8']]));
      drawStars(ctx, 46, 1150);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.0], [tEsp, 1.12, eBack], [s1, 1.06]]), shake: hits(t, [{ t: tEsp, a: 26, d: 0.4 }]) + 4 }, t);

      // horizonte azul curvo da Terra na parte inferior
      glow(ctx, 540, 1520, 680, 'rgba(56,189,248,A)', 0.52);
      ctx.beginPath(); ctx.arc(540, 1780, 680, Math.PI * 1.1, Math.PI * 1.9); outlined(ctx, '#0284C7', 8);

      // Zeca na estratosfera encostando a cabeca no espaco!
      drawZeca(ctx, st, { x: 470, y: 1120, scale: 1.18, t, rim: { color: '#38BDF8', dir: [0, 1] } });

      // prato de pudim vazio flutuando em gravidade zero ao lado direito do Zeca!
      drawEmptyPudding(ctx, 780, 820 + Math.sin(t * 4) * 24, 1.05, Math.sin(t * 2.5) * 0.14);
      if (t < tEsp) {
        drawBalloon(ctx, 475, 520, '"NÃO COMI O PUDIM!"', eBack(clamp((t - s0) / 0.18, 0, 1)), '#FFFFFF', '#0B0F19');
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 9. FITA NA BOCA (SILENCIO TOTAL!)
  SC.fita = {
    keys(S) {
      return [
        { t: S.start('fita'), pose: COVER_MOUTH_TAPE, expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('fita', 'boca'), pose: 'idle', expr: 'determined', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('fita', 'pânico'), S.c('fita', 'fita'), S.c('fita', 'boca'), S.c('fita', 'mentir')]; },
    hud(S) {
      const s0 = S.start('fita'), tBoc = S.c('fita', 'boca');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'BOCA SELADA', badgeT: tBoc, badgeCol: '#38BDF8',
          label: 'ZERO MENTIRAS', value: '28 KM',
          m: 28000, alert: false, hideGauge: false
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fita'), s1 = S.end('fita');
      const tFit = S.c('fita', 'fita'), tBoc = S.c('fita', 'boca');

      fillScreen(ctx, vGrad(ctx, [[0, '#082F49'], [0.6, '#0E7490'], [1, '#020617']]));
      drawStars(ctx, 30, 1200);
      ctx.save();
      camApply(ctx, { x: 540, y: 940, z: kf(t, [[s0, 1.04], [tBoc, 1.18, eBack], [s1, 1.1]]), shake: hits(t, [{ t: tBoc, a: 18, d: 0.28 }]) }, t);

      // Zeca em close-up firme colando fita prateada na boca
      const bx = 510, by = 1090, scZ = 1.16;
      const mouthY = by - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * scZ + 44;
      drawZeca(ctx, st, { x: bx, y: by, scale: scZ, t, rim: { color: '#7DD3FC', dir: [0, -1] } });

      if (t >= tFit) {
        const tapeSc = eBack(clamp((t - tFit) / 0.18, 0, 1));
        drawSilverTape(ctx, bx, mouthY, 0.96 * tapeSc, 0);
        pill(ctx, 510, 465, 420, 80, '#082F49', '#7DD3FC', 'SILÊNCIO TOTAL!', '#7DD3FC', 40);
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 10. MAE NO RADIO ("ZECA, LAVOU A LOUCA?")
  SC.mae_nasa = {
    keys(S) {
      return [
        { t: S.start('mae_nasa'), pose: 'idle', expr: 'determined', dur: 0.14, ease: 'inout' },
        { t: S.c('mae_nasa', 'rádio'), pose: 'shock_closeup', expr: 'shock', dur: 0.12, ease: 'back' },
        { t: S.c('mae_nasa', 'louça'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('mae_nasa', 'salvo'), S.c('mae_nasa', 'mãe'), S.c('mae_nasa', 'rádio'), S.c('mae_nasa', 'lavou'), S.c('mae_nasa', 'louça')]; },
    hud(S) {
      const s0 = S.start('mae_nasa'), tRad = S.c('mae_nasa', 'rádio');
      return {
        bar: null, ruler: null,
        alert: { t0: tRad, text: 'CHAMADA DA MÃE NO RÁDIO!' },
        customHud: sizeHud({
          badge: 'PERIGO', badgeT: tRad,
          label: 'FREQUÊNCIA DA MÃE', value: 'A LOUÇA?!',
          m: 28000, alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('mae_nasa'), s1 = S.end('mae_nasa');
      const tRad = S.c('mae_nasa', 'rádio'), tLou = S.c('mae_nasa', 'louça');

      fillScreen(ctx, vGrad(ctx, [[0, '#18181B'], [0.55, '#450A0A'], [1, '#09090B']]));
      drawStars(ctx, 32, 1300);
      ctx.save();
      camApply(ctx, { x: 540, y: 940, z: kf(t, [[s0, 1.02], [tRad, 1.12], [tLou, 1.24, eIn], [s1, 1.28]]), shake: t >= tRad ? 8 : 0 }, t);

      // Zeca a direita em panico absoluto com a fita tremendo na boca!
      const bx = 665, by = 1110, scZ = 1.02;
      const mouthY = by - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82) * scZ + 38;
      drawZeca(ctx, st, { x: bx, y: by, scale: scZ, look: -1, t, rim: { color: '#FFD400', dir: [-1, -0.4] } });
      drawSilverTape(ctx, bx, mouthY, 0.85, t >= tRad ? Math.sin(t * 42) * 0.08 : 0);

      // megafone/radio da mae disparando ondas de choque do lado esquerdo!
      if (t >= tRad - 0.15) {
        const scM = eBack(clamp((t - (tRad - 0.15)) / 0.2, 0, 1));
        drawRadioMegaphone(ctx, 215, 860, 1.32 * scM, t);
        const scTxt = eBack(clamp((t - tRad) / 0.2, 0, 1));
        drawBalloon(ctx, 445, 585, '"ZECA, LAVOU A LOUÇA?"', scTxt, '#FFD400', '#0B0F19');
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 11. PLANETA (MENTIRA 24: BASQUETE COM A TERRA!)
  SC.planeta = {
    keys(S) {
      return [
        { t: S.start('planeta'), pose: 'shock_closeup', expr: 'scream', dur: 0.12, ease: 'back' },
        { t: S.c('planeta', 'jogando'), pose: DRIBBLE_EARTH, expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('planeta', 'susto'), S.c('planeta', 'desculpas'), S.c('planeta', 'jogando'), S.c('planeta', 'basquete'), S.c('planeta', 'Terra')]; },
    hud(S) {
      const s0 = S.start('planeta'), tJog = S.c('planeta', 'jogando');
      return {
        bar: null, ruler: null,
        alert: { t0: tJog, text: 'BASQUETE PLANETÁRIO!' },
        customHud: sizeHud({
          badge: 'MENTIRA 24', badgeT: tJog,
          label: 'ESCALA CÓSMICA',
          m: t => HUD.roll(t, s0, tJog + 0.35, 28000, 28500000),
          alert: true, vibrate: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('planeta'), s1 = S.end('planeta');
      const tDes = S.c('planeta', 'desculpas'), tJog = S.c('planeta', 'jogando'), tTer = S.c('planeta', 'Terra');
      const hoop = t >= tJog;
      const shake = hits(t, [{ t: s0, a: 28, d: 0.4 }, { t: tJog, a: 40, d: 0.55 }, { t: tTer, a: 28, d: 0.45 }]) + (hoop ? 6 : 12);

      if (!hoop) {
        // Beat 1: Fita voa longe e Zeca solta 10 desculpas em rajada crescendo explosivamente!
        fillScreen(ctx, vGrad(ctx, [[0, '#7F1D1D'], [0.55, '#EA580C'], [1, '#0F172A']]));
        ctx.save();
        camApply(ctx, { x: 540, y: 960, z: kf(t, [[s0, 1.04], [tJog, 1.24, eBack]]), shake }, t);
        speedLines(ctx, 510, 940, 34, 150, 1100, '#FFD400', 0.5, t * 2.1);
        drawZeca(ctx, st, { x: 510, y: 1110, scale: kf(t, [[s0, 1.02], [tJog, 1.32, eOut]]), t, rim: { color: '#FFD400', dir: [0, -1] } });
        // fita rasgada voando pro lado
        const ripK = clamp((t - s0) / 0.5, 0, 1);
        drawSilverTape(ctx, 510 + ripK * 280, 910 - ripK * 210, 0.8, ripK * 5);
        // rajada de baloes de desculpas
        if (t >= tDes - 0.1) {
          drawBalloon(ctx, 275, 550, '"TAVA DE MOLHO!"', 0.85, '#FFD400', '#0B0F19');
          drawBalloon(ctx, 700, 650, '"ACABOU O SABÃO!"', 0.85, '#FFFFFF', '#DC2626');
          drawBalloon(ctx, 320, 740, '"FOI O GATO!"', 0.82, '#FFD400', '#0B0F19');
        }
        ctx.restore();
        return;
      }

      // Beat 2: Zeca gigante de 28.500 km no espaco quicando a Terra feito bola de basquete!
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.5, '#1E1B4B'], [1, '#09090B']]));
      drawStars(ctx, 56, 1650);
      ctx.save();
      camApply(ctx, { x: 540, y: 960, z: kf(t, [[tJog, 1.15, eBack], [tTer, 1.04], [s1, 1.1]]), shake }, t);

      speedLines(ctx, 510, 930, 30, 210, 1150, '#38BDF8', 0.32, t * 0.9);
      drawZeca(ctx, st, { x: 430, y: 1025, scale: 1.06, t, rim: { color: '#38BDF8', dir: [1, -0.4] } });

      // planeta Terra quicando em movimento de drible de basquete sob a mao direita do Zeca!
      const bounce = Math.abs(Math.sin((t - tJog) * 6.8));
      const ex = 690, ey = 960 + bounce * 185;
      // arcos de drible brilhantes
      ctx.strokeStyle = 'rgba(255,212,0,0.68)'; ctx.lineWidth = 7; ctx.setLineDash([16, 12]);
      ctx.beginPath(); ctx.moveTo(ex, 840); ctx.lineTo(ex, ey - 100); ctx.stroke();
      ctx.setLineDash([]);
      // linhas de bola de basquete sobre a Terra!
      drawEarth(ctx, ex, ey, 116, t * 2.4);
      ctx.save(); ctx.translate(ex, ey);
      ctx.strokeStyle = 'rgba(255,212,0,0.85)'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.ellipse(0, 128, 70 * (1 - bounce * 0.4), 16, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 12. CTA ZECA (ENCERRAMENTO PERMANENTE!)
  SC.cta_zeca = {
    keys(S) {
      return [
        { t: S.start('cta_zeca'), pose: 'shrug_question', expr: 'curious', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'comentários'), pose: 'point_hook', expr: 'smug', dur: 0.16, ease: 'back' },
        { t: S.c('cta_zeca', 'próximo'), pose: 'flex', expr: 'amazed', dur: 0.16, ease: 'back' }
      ];
    },
    ev(S) { return [S.c('cta_zeca', 'Coitado'), S.c('cta_zeca', 'comentários'), S.c('cta_zeca', 'fazer'), S.c('cta_zeca', 'próximo')]; },
    hud(S) {
      const s0 = S.start('cta_zeca');
      return {
        bar: null, ruler: null, alert: null,
        customHud: sizeHud({
          badge: 'ZECA', badgeT: s0, badgeCol: '#FFD400',
          label: 'PRÓXIMO EPISÓDIO', value: 'COMENTE AÍ!',
          m: 1.7, alert: false, hideGauge: true
        })
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('cta_zeca'), s1 = S.end('cta_zeca');
      const tCom = S.c('cta_zeca', 'comentários'), tPro = S.c('cta_zeca', 'próximo');

      fillScreen(ctx, vGrad(ctx, [[0, '#1D4ED8'], [0.55, '#1E3A8A'], [1, '#0F172A']]));
      speedLines(ctx, 540, 920, 28, 200, 1080, '#FFD400', 0.25, t * 0.7);

      const z = kf(t, [[s0, 1.24], [tCom, 1.38, eBack], [tPro, 1.48, eBack], [s1, 1.54]]);
      const shake = hits(t, [{ t: s0, a: 14, d: 0.3 }, { t: tCom, a: 18, d: 0.3 }]) + 2;
      const bx = 540, by = 1170;
      const headY = by - (B.DIM.torso + B.DIM.neck + B.DIM.headR * 0.82);

      ctx.save();
      camApply(ctx, { x: bx, y: headY + (960 - 760) / z + 150 / z, z, shake }, t);
      glow(ctx, bx, by - 120, 340, 'rgba(255,212,0,A)', 0.34);
      drawZeca(ctx, st, { x: bx, y: by, scale: 1.0, t, rim: { color: '#FFD400', dir: [0.8, -0.6] } });
      ctx.restore();

      pill(ctx, 540, 365, 720, 84, '#0B0F19', '#FFD400', 'O QUE O ZECA FAZ NO PRÓXIMO?', '#FFD400', 38);

      // mini Terra + prato de pudim vazio nos flancos
      drawEarth(ctx, 175, 1040 + Math.sin(t * 6) * 20, 62, t * 0.9);
      drawEmptyPudding(ctx, 895, 1050 + Math.cos(t * 6) * 20, 0.72, Math.sin(t * 3) * 0.12);
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
