/*
 * ep15_lagartixa_olho/scenes.js : "E se voce virasse uma lagartixa?"
 * Fabrica Zeca v3.1 (34s-38s, 7 segmentos, Frame 0.0s no Caos, HUD TV-First,
 * props 100% ancorados, silencio_pre real, enquete visual muda 1 vs 2 >= 2.8s).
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

  function drawSparkle(ctx, x, y, r, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = col || '#FFD400'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
    ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
    ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
    ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawMusicNote(ctx, x, y, s, col) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(10, -44); ctx.lineTo(34, -52); ctx.lineTo(34, -10); ctx.stroke();
    ctx.strokeStyle = col || '#FFD400'; ctx.lineWidth = 5;
    ctx.stroke();
    ctx.beginPath(); ctx.ellipse(2, 4, 12, 9, -0.3, 0, Math.PI * 2); outlined(ctx, col || '#FFD400', 4);
    ctx.beginPath(); ctx.ellipse(26, -6, 12, 9, -0.3, 0, Math.PI * 2); outlined(ctx, col || '#FFD400', 4);
    ctx.restore();
  }

  /** Banner seguro em espaco de tela abaixo do HUD superior (registrado no auditLayout). */
  function drawTopSafeBanner(ctx, cx, cy, w, h, borderCol, txt, txtCol, sz, rot) {
    if (HUD.registerBox) HUD.registerBox('banner', cx - w / 2, cy - h / 2, w, h, txt);
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    rr(ctx, -w / 2, -h / 2, w, h, 24);
    ctx.fillStyle = 'rgba(11,15,25,0.94)'; ctx.fill();
    ctx.lineWidth = 8; ctx.strokeStyle = borderCol || '#FFD400'; ctx.stroke();
    rr(ctx, -w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 17);
    ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.stroke();
    label(ctx, txt, 0, 4, Math.max(38, sz || 64), txtCol || '#FFD400', 'center', HUD.FONT_DISPLAY);
    ctx.restore();
  }

  function pelvisFromFeet(feetY, scale) { return feetY - B.STAND_PELVIS * (scale || 1); }

  // ===================================================================== PROPS & PERSONAGEM LAGARTIXA

  /** Rabo verde pintado de lagartixa (ancorado no Zeca ou solto sambando/no prato). */
  function drawGeckoTailShape(ctx, len, baseR, wag, eaten) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, -baseR);
    ctx.bezierCurveTo(len * 0.34, -baseR * 0.9 + wag * 0.4, len * 0.72, -baseR * 0.45 - wag * 0.5, len, wag * 0.7);
    ctx.bezierCurveTo(len * 0.70, baseR * 0.50 - wag * 0.4, len * 0.34, baseR * 0.95 + wag * 0.4, 0, baseR);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, -baseR, len, baseR);
    g.addColorStop(0, '#4ADE80');
    g.addColorStop(0.55, '#16A34A');
    g.addColorStop(1, '#15803D');
    outlined(ctx, g, 7);

    // Listras/pintas verdes escuras no rabo
    ctx.fillStyle = '#14532D';
    const dots = [[0.22, -0.18, 11], [0.44, 0.14, 10], [0.64, -0.10, 8], [0.80, 0.08, 6]];
    for (let i = 0; i < dots.length; i++) {
      ctx.beginPath();
      ctx.arc(len * dots[i][0], baseR * dots[i][1] + wag * (i * 0.14 - 0.12), dots[i][2], 0, Math.PI * 2);
      ctx.fill();
    }
    // Marca de mordida comica no rabo quando jantado no payoff
    if (eaten) {
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.arc(len * 0.58, -baseR * 0.35, 18, 0, Math.PI * 2);
      ctx.arc(len * 0.72, -baseR * 0.15, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(len * 0.58, -baseR * 0.35, 18, 0.4, 2.7);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Desenha o Zeca com acessorios ancorados de lagartixa (rabo verde, lingua lambendo olho, olhos de reptil, babador). */
  function drawZecaGecko(ctx, st, opts, gear) {
    const g = gear || {};
    const t = opts.t || 0;
    const sc = opts.scale || 1;
    const sq = opts.squash || 1;
    const sx = sc / Math.sqrt(sq), sy = sc * sq;
    const pose = st.pose || B.POSES.idle;
    const breath = Math.sin(t * Math.PI * 2 / 2.6);
    const tl = B.DIM.torso * (1 + breath * 0.012);
    const leanRad = (pose.lean || 0) * Math.PI / 180;

    // 1. Rabo verde de lagartixa ancorado atras da pelve (some quando g.noTail = true!)
    if (g.gecko && !g.noTail) {
      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.rotate(opts.rot || 0);
      ctx.scale(sx, sy);
      ctx.translate(0, pose.crouch || 0);
      ctx.rotate(leanRad);
      const dir = g.tailRight ? 1 : -1;
      ctx.translate(dir * 26, -12);
      ctx.scale(dir, 1);
      ctx.rotate(-0.22 + Math.sin(t * 9) * 0.14);
      drawGeckoTailShape(ctx, 188, 30, Math.sin(t * 11) * 28, false);
      ctx.restore();
    }

    // 2. Corpo principal do Zeca via engine Beto.draw
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));

    // 3. Acessorios ancorados na cabeca/tronco do Zeca!
    ctx.save();
    ctx.translate(opts.x, opts.y);
    ctx.rotate(opts.rot || 0);
    ctx.scale(sx, sy);
    ctx.translate(0, pose.crouch || 0);
    ctx.rotate(leanRad);

    // Babador branco amarrado no pescoco (Payoff jantar o proprio rabo)
    if (g.bib) {
      ctx.save();
      ctx.translate(0, -tl + 10);
      ctx.beginPath();
      ctx.moveTo(-36, -6); ctx.quadraticCurveTo(0, 12, 36, -6);
      ctx.lineTo(46, 56); ctx.quadraticCurveTo(0, 82, -46, 56); ctx.closePath();
      outlined(ctx, '#F8FAFC', 6);
      // Desenho simpatico de rabinho verde no centro do babador
      ctx.save(); ctx.translate(-18, 32); ctx.rotate(0.1);
      drawGeckoTailShape(ctx, 42, 9, 4, false);
      ctx.restore();
      ctx.restore();
    }

    const headY = -tl - B.DIM.neck - B.DIM.headR * 0.82 + (pose.headDY || 0) + breath * 1.5;
    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate((pose.head || 0) * Math.PI / 180);

    // Escamas/cristinhas verdes de lagartixa nas laterais da cabeca/capuz
    if (g.gecko) {
      ctx.fillStyle = '#4ADE80'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.ellipse(sd * 58, 10, 13, 9, sd * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(sd * 48, 28, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      // Cristinha verde no topo da cabeca
      ctx.beginPath();
      ctx.moveTo(-26, -B.DIM.headR + 4);
      ctx.lineTo(-14, -B.DIM.headR - 22);
      ctx.lineTo(0, -B.DIM.headR - 2);
      ctx.lineTo(14, -B.DIM.headR - 26);
      ctx.lineTo(28, -B.DIM.headR + 4);
      ctx.closePath();
      outlined(ctx, '#22C55E', 5);
    }

    // Pupilas brilhantes noturnas (Cena 5 - visao de cores no breu total)
    if (g.nightVision) {
      for (const ex of [-25, 25]) {
        glow(ctx, ex, -4, 46, 'rgba(34,211,238,A)', 0.65);
        ctx.beginPath(); ctx.arc(ex, -4, 17, 0, Math.PI * 2); outlined(ctx, '#A3E635', 4.5);
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.ellipse(ex, -4, 5, 13, 0, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Lingua gigante rosa lambendo o proprio olho (Frame 0.0s no Caos!)
    if (g.lickEye) {
      const sweep = Math.sin(t * 14);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 32);
      ctx.bezierCurveTo(64, 42, 74 + sweep * 12, -26, 26 + sweep * 10, -14);
      ctx.bezierCurveTo(10, -8, 12, 18, -8, 26);
      ctx.closePath();
      const tg = ctx.createLinearGradient(0, 34, 44, -20);
      tg.addColorStop(0, '#EC4899');
      tg.addColorStop(1, '#F472B6');
      outlined(ctx, tg, 6);
      // Linha central e brilho umido da lingua
      ctx.strokeStyle = '#BE185D'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(12, 24); ctx.quadraticCurveTo(46, 12, 30 + sweep * 8, -8); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.beginPath(); ctx.ellipse(38 + sweep * 6, -4, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.restore();
    ctx.restore();
  }

  /** Rabo solto no chao sambando com notas musicais (Cena 4 - fuga) ou estatico no prato (Cena 6). */
  function drawDetachedTail(ctx, cx, cy, s, t, dancing, eaten) {
    ctx.save();
    ctx.translate(cx, cy);
    const hop = dancing ? Math.abs(Math.sin(t * 16)) * -32 : 0;
    const tilt = dancing ? Math.sin(t * 16) * 0.35 : 0;
    ctx.translate(0, hop);
    ctx.rotate(tilt);
    ctx.scale(s, s);
    drawGeckoTailShape(ctx, 175, 28, dancing ? Math.sin(t * 24) * 38 : 10, eaten);
    ctx.restore();

    if (dancing) {
      drawMusicNote(ctx, cx - 20 + Math.sin(t * 9) * 14, cy - 86 - ((t * 65) % 45), 0.72, '#FFD400');
      drawMusicNote(ctx, cx + 115 + Math.cos(t * 11) * 12, cy - 72 - (((t * 65) + 22) % 45), 0.64, '#22D3EE');
    }
  }

  /** Zeca-lagartixa grudado de cabeca pra baixo no teto dormindo com travesseiro colado (Cena 3). */
  function drawCeilingZecaGecko(ctx, cx, ceilY, sc, t) {
    ctx.save();
    ctx.translate(cx, ceilY);
    ctx.scale(sc, sc);
    const breath = Math.sin(t * 3.5) * 4;

    // Travesseiro branco colado no teto com fita/pelinhos!
    rr(ctx, -185, 6, 118, 56, 20); outlined(ctx, '#F8FAFC', 6);
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-162, 34); ctx.lineTo(-92, 34); ctx.stroke();

    // Brilho ciano nos pes aderidos ao teto!
    glow(ctx, 118, 12, 68, 'rgba(34,211,238,A)', 0.55);
    glow(ctx, 168, 12, 68, 'rgba(34,211,238,A)', 0.55);

    // Pernas dobradas grudadas no teto (pes apoiados exatamente em y=8!)
    ctx.strokeStyle = INK; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(42, 74 + breath); ctx.lineTo(108, 42); ctx.lineTo(124, 14);
    ctx.moveTo(64, 74 + breath); ctx.lineTo(146, 46); ctx.lineTo(170, 14);
    ctx.stroke();
    ctx.strokeStyle = '#2A3658'; ctx.lineWidth = 22;
    ctx.stroke();
    // Tenis colados no teto com pad verde/ciano
    for (const fx of [124, 170]) {
      rr(ctx, fx - 24, 2, 48, 22, 9); outlined(ctx, '#4ADE80', 5);
    }

    // Rabo verde balancando pra baixo do teto
    ctx.save();
    ctx.translate(82, 82 + breath);
    ctx.rotate(0.42 + Math.sin(t * 4) * 0.12);
    drawGeckoTailShape(ctx, 148, 22, Math.sin(t * 6) * 18, false);
    ctx.restore();

    // Tronco de moletom vermelho pendurado horizontalmente sob o teto
    rr(ctx, -64, 34 + breath, 138, 78, 28); outlined(ctx, '#E8322A', 7);
    rr(ctx, -20, 56 + breath, 52, 30, 10); outlined(ctx, '#B01E19', 5);

    // Braco apoiado na cabeca relaxando
    ctx.strokeStyle = INK; ctx.lineWidth = 28;
    ctx.beginPath(); ctx.moveTo(-48, 72 + breath); ctx.lineTo(-104, 114 + breath); ctx.lineTo(-132, 74 + breath); ctx.stroke();
    ctx.strokeStyle = '#E8322A'; ctx.lineWidth = 18; ctx.stroke();

    // Cabeca apoiada no travesseiro (olhos fechados sorrindo dormindo!)
    ctx.save();
    ctx.translate(-122, 62 + breath);
    ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    ctx.beginPath(); ctx.arc(0, -14, 48, Math.PI + 0.3, -0.3); outlined(ctx, '#3A2416', 6);
    // Olhos abertos (sem palpebra!) com sorrisinho de paz + Zzz
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(-16, 4, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(16, 4, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-16, 4, 5, 0, Math.PI * 2); ctx.arc(16, 4, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 22, 13, 0.2, Math.PI - 0.2); ctx.stroke();
    ctx.restore();

    // Zzz flutuando pra baixo (de ponta-cabeca)
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.9 + i * 0.33) % 1);
      ctx.save();
      ctx.globalAlpha = clamp(1 - ph, 0.15, 0.95);
      label(ctx, 'Z', -168 - ph * 34, 132 + ph * 115, 36 + i * 7, '#7DD3FC');
      ctx.restore();
    }
    ctx.restore();
  }

  /** Gato cartoon brabo avancando (Cena 4 - fuga). */
  function drawAngryCat(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const bounce = Math.sin(t * 18) * 8;
    // Rabo arrepiado
    ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-64, -18 + bounce); ctx.quadraticCurveTo(-132, -84, -104, -148); ctx.stroke();
    ctx.strokeStyle = '#EA580C'; ctx.lineWidth = 12; ctx.stroke();
    // Corpo laranja
    ctx.beginPath(); ctx.ellipse(0, -34 + bounce, 78, 54, -0.1, 0, Math.PI * 2); outlined(ctx, '#F97316', 7);
    // Patas correndo
    ctx.strokeStyle = INK; ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(-36, 12); ctx.lineTo(-56, 72);
    ctx.moveTo(42, 6); ctx.lineTo(86, 46);
    ctx.stroke();
    // Cabeca com orelhas pontudas
    ctx.beginPath();
    ctx.moveTo(12, -124 + bounce); ctx.lineTo(2, -184 + bounce); ctx.lineTo(44, -144 + bounce);
    ctx.lineTo(78, -144 + bounce); ctx.lineTo(106, -184 + bounce); ctx.lineTo(102, -120 + bounce);
    ctx.closePath(); outlined(ctx, '#F97316', 6);
    ctx.beginPath(); ctx.arc(58, -104 + bounce, 52, 0, Math.PI * 2); outlined(ctx, '#FB923C', 7);
    // Olhos amarelos furiosos + boca rosnando
    ctx.fillStyle = '#FEF08A'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(40, -110 + bounce, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(76, -110 + bounce, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.ellipse(42, -110 + bounce, 4, 10, 0, 0, Math.PI * 2); ctx.ellipse(78, -110 + bounce, 4, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(24, -128 + bounce); ctx.lineTo(54, -118 + bounce); ctx.moveTo(92, -128 + bounce); ctx.lineTo(62, -118 + bounce); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(58, -76 + bounce, 20, 14, 0, 0, Math.PI * 2); outlined(ctx, '#7F1D1D', 4);
    ctx.restore();
  }

  /** Monstro BOLETO VENCIDO com codigo de barras e dentes (Cena 4 - fuga). */
  function drawMonsterBoleto(ctx, x, y, s, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    const chomp = Math.abs(Math.sin(t * 20));
    const tilt = Math.sin(t * 14) * 0.06;
    ctx.rotate(tilt);

    // Folha de boleto branco gigante
    rr(ctx, -96, -148, 192, 268, 16); outlined(ctx, '#F8FAFC', 7);
    // Cabecalho vermelho VENCIDO
    rr(ctx, -84, -134, 168, 46, 8); outlined(ctx, '#DC2626', 4.5);
    label(ctx, 'BOLETO', 0, -110, 34, '#FFFFFF');
    // Olhos furiosos
    ctx.fillStyle = '#FEF08A'; ctx.strokeStyle = INK; ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(-34, -56, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(34, -56, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-30, -56, 6, 0, Math.PI * 2); ctx.arc(38, -56, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-56, -74); ctx.lineTo(-14, -62); ctx.moveTo(56, -74); ctx.lineTo(14, -62); ctx.stroke();

    // Boca com dentes afiados mordendo
    const mh = 18 + chomp * 24;
    rr(ctx, -64, -22, 128, mh + 20, 10); outlined(ctx, '#7F1D1D', 5);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 4; i++) {
      const tx = -48 + i * 32;
      ctx.beginPath(); ctx.moveTo(tx, -20); ctx.lineTo(tx + 12, -20 + 16); ctx.lineTo(tx + 24, -20); ctx.closePath(); ctx.fill();
    }

    // Codigo de barras na base do boleto
    ctx.fillStyle = INK;
    for (let i = 0; i < 16; i++) {
      const bw = (i % 3 === 0) ? 7 : 4;
      ctx.fillRect(-74 + i * 9.5, 58, bw, 46);
    }
    ctx.restore();
  }

  /** Icone vetorial Card 1 (1: SIM, ANDO NO TETO) : pata verde aderente + seta pro teto. */
  function drawCeilingPawIcon(ctx, cx, cy, s, t) {
    const pulse = 1 + 0.06 * Math.sin(t * 10);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s * pulse, s * pulse);
    // Linha do teto no topo do icone
    rr(ctx, -78, -74, 156, 18, 8); outlined(ctx, '#38BDF8', 5);
    // Pata de lagartixa com 4 dedos aderentes brilhando!
    ctx.beginPath(); ctx.ellipse(0, 14, 34, 30, 0, 0, Math.PI * 2); outlined(ctx, '#22C55E', 6);
    const toes = [[-44, -22, -0.45], [-16, -38, -0.15], [16, -38, 0.15], [44, -22, 0.45]];
    for (let i = 0; i < toes.length; i++) {
      ctx.save(); ctx.translate(toes[i][0], toes[i][1]); ctx.rotate(toes[i][2]);
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 24, 0, 0, Math.PI * 2); outlined(ctx, '#4ADE80', 5.5);
      ctx.restore();
    }
    drawSparkle(ctx, -64, 36, 16, '#FFD400');
    drawSparkle(ctx, 64, 24, 14, '#22D3EE');
    ctx.restore();
  }

  /** Icone vetorial Card 2 (2: NEM FERRANDO) : rabo no prato com simbolo vermelho proibido. */
  function drawNoTailPlateIcon(ctx, cx, cy, s, t) {
    const shake = Math.sin(t * 12) * 0.04;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(shake); ctx.scale(s, s);
    // Prato branco + rabinho verde
    ctx.beginPath(); ctx.arc(0, 6, 56, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 6);
    ctx.save(); ctx.translate(-36, 8); ctx.rotate(-0.12);
    drawGeckoTailShape(ctx, 78, 16, 8, false);
    ctx.restore();
    // Simbolo vermelho PROIBIDO
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.arc(0, 6, 72, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-50, -44); ctx.lineTo(50, 56); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 6, 80, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** Desenha os 2 cards mudos da enquete 1 vs 2 na zona segura (x=62..892, y=372..792). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // CARD 1 (ESQUERDA): 1: SIM, ANDO NO TETO -> x=62..438, y=372..792
    const c1In = eBack(clamp((t - tPollStart) / 0.16, 0, 1));
    const c1Sc = c1In * (act1 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
    if (HUD.registerBox) HUD.registerBox('poll', 62, 372, 376, 420, '1: SIM, ANDO NO TETO');
    ctx.save();
    ctx.translate(250, 582); ctx.scale(c1Sc, c1Sc);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -210, 376, 420, 28);
    ctx.fillStyle = act1 ? 'rgba(6,78,59,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22C55E'; ctx.stroke();

    ctx.beginPath(); ctx.arc(-132, -154, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -151, 48, INK);
    drawCeilingPawIcon(ctx, 6, -24, 0.96, t);
    label(ctx, 'SIM, ANDO', 0, 100, 44, '#FFD400');
    label(ctx, 'NO TETO', 0, 154, 46, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: NEM FERRANDO -> x=516..892, y=372..792
    const c2In = eBack(clamp((t - (tPollStart + 0.05)) / 0.16, 0, 1));
    const c2Sc = c2In * (act2 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
    if (HUD.registerBox) HUD.registerBox('poll', 516, 372, 376, 420, '2: NEM FERRANDO');
    ctx.save();
    ctx.translate(704, 582); ctx.scale(c2Sc, c2Sc);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -210, 376, 420, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();

    ctx.beginPath(); ctx.arc(-132, -154, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -151, 48, '#FFFFFF');
    drawNoTailPlateIcon(ctx, 4, -32, 0.90, t);
    label(ctx, 'NEM', 0, 100, 44, '#FCA5A5');
    label(ctx, 'FERRANDO', 0, 154, 46, '#FFFFFF');
    ctx.restore();

    // Selo central "OU"
    ctx.save();
    ctx.beginPath(); ctx.arc(477, 582, 34, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
    label(ctx, 'OU', 477, 585, 36, INK);
    ctx.restore();
  }

  /** Helper central: instante exato em que a enquete 1 vs 2 entra (garante >= 2.8s reais). */
  function getPollStart(S) {
    const fStart = S.start('fecho_enquete');
    const fEnd = S.end('fecho_enquete');
    const wRabo = S.w('payoff', 'rabo');
    if (fEnd - fStart >= 2.95) return fStart;
    return Math.min(fStart, Math.max(wRabo.t1 + 0.04, fEnd - 3.05));
  }

  // ===================================================================== CENAS (7 SEGMENTOS)
  const SC = {};

  // ------------------------------------------------------------- 1. GANCHO (t=0.0s LAMBENDO PROPRIO OLHO -> IMPACT FRAME LAGARTIXA!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'Bem-vindo'), pose: 'shrug_question', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'corpo'), pose: 'flex', expr: 'amazed', dur: 0.10, ease: 'back' },
        { t: S.c('gancho', 'lagartixa'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'lamber'),
        S.c('gancho', 'olho'),
        S.c('gancho', 'Bem-vindo'),
        S.c('gancho', 'corpo'),
        S.c('gancho', 'lagartixa')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: S.start('gancho'),
          label: 'PISCADAS', value: '0 / DIA', progress: 0.08, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tBem = S.c('gancho', 'Bem-vindo'), tCor = S.c('gancho', 'corpo');
      const isGecko = t >= tCor;

      // Impact Frame P&B seco de 2 quadros na transformacao "corpo"!
      if (root.FX.impactFrame(ctx, t, tCor, 2)) return;

      fillScreen(ctx, vGrad(ctx, isGecko
        ? [[0, '#064E3B'], [0.48, '#15803D'], [1, '#052E16']]
        : [[0, '#0F172A'], [0.46, '#1E3A8A'], [1, '#090D16']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.06], [tBem, 1.0], [tCor, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 16, d: 0.24 }, { t: tCor, a: 30, d: 0.34 }])
      }, [
        { t: tCor, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 540, 960, 28, 190, 1180, isGecko ? '#4ADE80' : '#38BDF8', 0.32, t * 1.2);

      // Chao da parede/quarto
      ctx.fillStyle = isGecko ? '#14532D' : '#1E293B';
      ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Zeca lambendo o proprio olho no segundo 0.0 -> vira Zeca-lagartixa verde com rabo!
      const scZ = isGecko ? 1.14 : 1.24;
      const sq = B.squashPop(t, tCor, 0.32, 0.28);
      contactShadow(ctx, 540, 1262, 146, 0.40);
      drawZecaGecko(ctx, st, {
        x: 540, y: pelvisFromFeet(1258, scZ), scale: scZ, squash: sq, t,
        rim: { color: isGecko ? '#4ADE80' : '#38BDF8', dir: [1, -0.4] }
      }, { gecko: isGecko, lickEye: !isGecko, tailRight: true });

      // Gotinhas brilhantes voando do olho lambido no t=0.0s
      if (!isGecko) {
        for (let i = 0; i < 4; i++) {
          const ph = ((t * 2.4 + i * 0.25) % 1);
          drawSparkle(ctx, 620 + i * 32 + ph * 48, 800 - i * 18 - ph * 55, 18 * (1 - ph * 0.3), '#38BDF8');
        }
      }
      ctx.restore();

      // Banner seguro no topo abaixo do HUD
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(
        ctx, 540, 408, 760, 122,
        isGecko ? '#4ADE80' : '#EF4444',
        isGecko ? 'CORPO DE LAGARTIXA!' : 'LAMBEU O OLHO!',
        '#FFD400', 68, -0.015
      );
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. SUPERPODER (OLHO GIGANTE + LINGUA VIRANDO RODO DE VIDRO!)
  SC.superpoder = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('superpoder'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('superpoder', 'língua'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('superpoder', 'rodo'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('superpoder', 'vidro'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('superpoder'),
        S.c('superpoder', 'pálpebra'),
        S.c('superpoder', 'piscar'),
        S.c('superpoder', 'língua'),
        S.c('superpoder', 'rodo'),
        S.c('superpoder', 'vidro'),
        S.c('superpoder', 'integral')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: S.start('superpoder'),
          label: 'PISCADAS', value: '0 / DIA', progress: 0.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('superpoder'), s1 = S.end('superpoder');
      const tLin = S.c('superpoder', 'língua'), tRod = S.c('superpoder', 'rodo'), tVid = S.c('superpoder', 'vidro');

      fillScreen(ctx, vGrad(ctx, [[0, '#0C4A6E'], [0.5, '#0369A1'], [1, '#082F49']]));

      ctx.save();
      root.FX.punchIn(ctx, t, tRod, 0.22, 540, 880, 1.18);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tRod, 1.06, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tLin, a: 14, d: 0.24 }, { t: tRod, a: 18, d: 0.26 }])
      }, t);

      speedLines(ctx, 540, 880, 26, 260, 1180, '#7DD3FC', 0.24, t * 0.9);

      // Enorme globo ocular de vidro brilhante no centro (close comico!)
      const eyeCX = 540, eyeCY = 885, eyeR = 265;
      glow(ctx, eyeCX, eyeCY, 370, 'rgba(125,211,252,A)', 0.38);
      const eg = ctx.createRadialGradient(eyeCX - 60, eyeCY - 60, 40, eyeCX, eyeCY, eyeR);
      eg.addColorStop(0, '#FFFFFF');
      eg.addColorStop(0.78, '#E0F2FE');
      eg.addColorStop(1, '#94A3B8');
      ctx.beginPath(); ctx.arc(eyeCX, eyeCY, eyeR, 0, Math.PI * 2); outlined(ctx, eg, 10);

      // Iris verde-esmeralda brilhante + pupila vertical de lagartixa
      ctx.beginPath(); ctx.arc(eyeCX, eyeCY, 138, 0, Math.PI * 2); outlined(ctx, '#22C55E', 7);
      ctx.beginPath(); ctx.arc(eyeCX, eyeCY, 108, 0, Math.PI * 2); ctx.fillStyle = '#4ADE80'; ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.ellipse(eyeCX, eyeCY, 32, 92, 0, 0, Math.PI * 2); ctx.fill();
      // Reflexo de janela no vidro do olho
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.beginPath(); ctx.ellipse(eyeCX - 62, eyeCY - 66, 36, 22, -0.5, 0, Math.PI * 2); ctx.fill();

      // Poeira grudada no olho antes do rodo passar!
      const wipeK = clamp((t - (tLin - 0.08)) / Math.max(0.4, tVid - tLin + 0.3), 0, 1);
      if (wipeK < 0.85) {
        ctx.save(); ctx.globalAlpha = clamp(1 - wipeK * 1.15, 0, 1);
        ctx.fillStyle = '#78350F';
        const dust = [[-130, -80, 12], [115, -60, 10], [-95, 95, 14], [125, 80, 11], [25, -145, 9]];
        for (let i = 0; i < dust.length; i++) {
          ctx.beginPath(); ctx.arc(eyeCX + dust[i][0], eyeCY + dust[i][1], dust[i][2], 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }

      // LINGUA ROSA GIGANTE COM CABO E LAMINA DE RODO DE VIDRO varrendo o olho!
      const swAng = Math.sin(t * 7.5) * 0.58;
      const rodIn = eBack(clamp((t - (tLin - 0.14)) / 0.24, 0, 1));
      if (rodIn > 0.02) {
        ctx.save();
        ctx.translate(eyeCX, 1340);
        ctx.rotate(swAng);
        ctx.scale(rodIn, rodIn);

        // Lingua rosa servindo de cabo do rodo (ancorada na base do quadro!)
        ctx.beginPath();
        ctx.moveTo(-42, 40);
        ctx.quadraticCurveTo(-36, -180, -24, -390);
        ctx.lineTo(24, -390);
        ctx.quadraticCurveTo(36, -180, 42, 40);
        ctx.closePath();
        outlined(ctx, '#F472B6', 8);
        ctx.strokeStyle = '#BE185D'; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, -370); ctx.stroke();

        // Cabeca do RODO DE VIDRO (azul + borracha preta encostada no olho!)
        rr(ctx, -185, -432, 370, 46, 12); outlined(ctx, '#2563EB', 7);
        rr(ctx, -196, -450, 392, 22, 6); outlined(ctx, '#1E293B', 6);
        // Espuminha branca de limpeza nas pontas do rodo
        for (const bx of [-160, -75, 0, 82, 160]) {
          ctx.beginPath(); ctx.arc(bx, -456 + Math.sin(t * 14 + bx) * 5, 16, 0, Math.PI * 2);
          outlined(ctx, '#FFFFFF', 4);
        }
        ctx.restore();
      }

      // Brilhos cintilantes quando o olho fica polido feito vidro!
      if (t >= tVid - 0.15) {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 + t * 1.5;
          drawSparkle(ctx, eyeCX + Math.cos(a) * 235, eyeCY + Math.sin(a) * 235, 22 + (i % 2) * 8, '#FFD400');
        }
      }

      // Mini-Zeca no canto inferior esquerdo observando com pose dinamica (ancorado numa plataforma)
      ctx.fillStyle = '#0F172A'; ctx.fillRect(-160, 1300, W + 320, 680);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-160, 1300); ctx.lineTo(W + 160, 1300); ctx.stroke();
      drawZecaGecko(ctx, st, {
        x: 185, y: pelvisFromFeet(1300, 0.72), scale: 0.72, t,
        rim: { color: '#7DD3FC', dir: [1, -1] }
      }, { gecko: true });
      ctx.restore();

      drawTopSafeBanner(ctx, 540, 404, 640, 106, '#38BDF8', 'RODO DE OLHO!', '#7DD3FC', 62, 0);
    }
  };

  // ------------------------------------------------------------- 3. TETO (ZOOM PELOS MICROSCOPICOS -> CORTE ZECA DORMINDO NO TETO!)
  SC.teto = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('teto'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('teto', 'grudam'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('teto', 'dorme'), pose: 'idle', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('teto'),
        S.c('teto', 'pés'),
        S.c('teto', 'milhões'),
        S.c('teto', 'pelos'),
        S.c('teto', 'grudam'),
        S.c('teto', 'teto'),
        S.c('teto', 'dorme'),
        S.c('teto', 'baixo')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: S.start('teto'),
          label: 'ADERÊNCIA', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S) {
      const s0 = S.start('teto'), s1 = S.end('teto');
      const tMil = S.c('teto', 'milhões'), tGru = S.c('teto', 'grudam');

      // METADE 1: LUPA MICROSCOPICA NOS PES MOSTRANDO MILHOES DE PELOS ADERENTES!
      if (t < tGru - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#022C22'], [0.5, '#065F46'], [1, '#0F172A']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.0], [tMil, 1.10, eBack], [tGru, 1.14]]),
          shake: hits(t, [{ t: tMil, a: 14, d: 0.22 }])
        }, t);

        // Superficie cinza do teto na base do microscopio
        ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1140, W + 320, 820);
        ctx.strokeStyle = INK; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-160, 1140); ctx.lineTo(W + 160, 1140); ctx.stroke();

        // Lente circular gigante de microscopio no centro!
        const cx = 540, cy = 890, R = 285;
        glow(ctx, cx, cy, 380, 'rgba(34,211,238,A)', 0.40);
        ctx.save();
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#0F172A'; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

        // Sola verde da pata de lagartixa descendo com MILHOES de micro-pelos ciano!
        const press = eIO(clamp((t - s0) / Math.max(0.4, tGru - s0), 0, 1));
        const soleY = lerp(740, 855, press);
        rr(ctx, cx - 260, soleY - 220, 520, 220, 48); outlined(ctx, '#16A34A', 8);

        // Fileiras de micro-pelos brilhantes grudando na superficie molecular abaixo!
        ctx.fillStyle = '#475569'; ctx.fillRect(cx - R, 1020, R * 2, 220);
        for (let i = 0; i < 14; i++) {
          const hx = cx - 235 + i * 36;
          const sway = Math.sin(t * 14 + i) * 5;
          ctx.strokeStyle = i % 2 === 0 ? '#4ADE80' : '#22D3EE';
          ctx.lineWidth = 8; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(hx, soleY - 6);
          ctx.quadraticCurveTo(hx + sway, (soleY + 1020) * 0.5, hx + sway * 0.4, 1020);
          ctx.stroke();
          // Pontinha molecular em ventosa luminosa
          ctx.fillStyle = '#FFD400';
          ctx.beginPath(); ctx.arc(hx + sway * 0.4, 1020, 8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();

        // Aro metalico da lupa microscopica + cabo
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.lineWidth = 18; ctx.strokeStyle = '#38BDF8'; ctx.stroke();
        ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
        ctx.restore();

        drawTopSafeBanner(ctx, 540, 404, 680, 106, '#22D3EE', 'MILHÕES DE PELOS!', '#22D3EE', 60, 0);
        return;
      }

      // METADE 2 (CORTE SECO): QUARTO COMPLETO COM ZECA DORMINDO DE CABECA PRA BAIXO NO TETO!
      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.46, '#312E81'], [1, '#0F172A']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[tGru, 1.0], [s1, 1.06, eIO]]),
        shake: hits(t, [{ t: tGru, a: 16, d: 0.24 }])
      }, t);

      // Laje do TETO firme em y=485 (com respiro limpo abaixo do HUD superior!)
      ctx.fillStyle = '#E2E8F0'; ctx.fillRect(-160, 375, W + 320, 110);
      ctx.strokeStyle = INK; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(-160, 485); ctx.lineTo(W + 160, 485); ctx.stroke();

      // Lustre pendurado no teto a direita ao lado do Zeca!
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(855, 485); ctx.lineTo(855, 610); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(785, 665); ctx.lineTo(820, 605); ctx.lineTo(890, 605); ctx.lineTo(925, 665); ctx.closePath();
      outlined(ctx, '#FACC15', 6);
      glow(ctx, 855, 680, 190, 'rgba(254,240,138,A)', 0.42);

      // Zeca-lagartixa dormindo confortavel de cabeca pra baixo colado no teto em y=485!
      drawCeilingZecaGecko(ctx, 475, 485, 1.18, t);

      // Janela noturna com lua no fundo da parede do quarto
      rr(ctx, 110, 815, 220, 250, 14); outlined(ctx, '#020617', 7);
      ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(220, 815); ctx.lineTo(220, 1065); ctx.moveTo(110, 940); ctx.lineTo(330, 940); ctx.stroke();
      ctx.beginPath(); ctx.arc(170, 875, 28, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 4);

      // Cama vazia la embaixo no chao (y=1270) enfatizando o absurdo de dormir no teto!
      ctx.fillStyle = '#475569'; ctx.fillRect(-160, 1270, W + 320, 720);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1270); ctx.lineTo(W + 160, 1270); ctx.stroke();
      // Cama vazia
      rr(ctx, 455, 1170, 385, 76, 16); outlined(ctx, '#2563EB', 6);
      rr(ctx, 455, 1110, 28, 160, 8); outlined(ctx, '#78350F', 6);
      rr(ctx, 812, 1140, 28, 130, 8); outlined(ctx, '#78350F', 6);
      rr(ctx, 488, 1148, 84, 28, 12); outlined(ctx, '#F8FAFC', 5);
      label(ctx, 'CAMA VAZIA', 648, 1212, 34, '#E0F2FE');
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 4. FUGA (GATO + MONSTRO BOLETO -> SOLTA RABO SAMBANDO + SMEAR TRAIL!)
  SC.fuga = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('fuga'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('fuga', 'boleto'), pose: 'freefall_scream', expr: 'panic', dur: 0.10, ease: 'back' },
        { t: S.c('fuga', 'solta'), pose: 'jump_up', expr: 'scream', dur: 0.10, ease: 'back' },
        { t: S.c('fuga', 'foge'), pose: 'soar_spread', expr: 'smug', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fuga'),
        S.c('fuga', 'gato'),
        S.c('fuga', 'boleto'),
        S.c('fuga', 'solta'),
        S.c('fuga', 'rabo'),
        S.c('fuga', 'sambando'),
        S.c('fuga', 'foge')
      ];
    },
    hud(S, t) {
      const s0 = S.start('fuga'), tSol = S.c('fuga', 'solta');
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: s0,
          label: 'RABO', value: t < tSol ? '100%' : 'EJETADO',
          progress: t < tSol ? 1.0 : 0.0, alert: true
        },
        alert: t < tSol ? { t0: s0, text: 'PERIGO NA COLA!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fuga'), s1 = S.end('fuga');
      const tBol = S.c('fuga', 'boleto'), tSol = S.c('fuga', 'solta'), tSam = S.c('fuga', 'sambando'), tFog = S.c('fuga', 'foge');
      const popped = t >= tSol;

      // Impact Frame P&B seco na ejecao do rabo!
      if (root.FX.impactFrame(ctx, t, tSol, 2)) return;

      fillScreen(ctx, vGrad(ctx, popped
        ? [[0, '#7F1D1D'], [0.48, '#DC2626'], [1, '#1E1B4B']]
        : [[0, '#450A0A'], [0.48, '#991B1B'], [1, '#1C1917']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tBol, 1.06, eBack], [tSol, 1.12, eBack], [s1, 1.04]]),
        shake: hits(t, [{ t: s0, a: 16, d: 0.24 }, { t: tBol, a: 22, d: 0.26 }, { t: tSol, a: 36, d: 0.40 }])
      }, [
        { t: tSol, dur: 0.26, x: 580, y: 920, z: 1.24, shake: 24 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      if (popped) speedLines(ctx, 560, 920, 32, 180, 1200, '#FFD400', 0.34, t * 2.4);

      // Chao
      ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Gato bravo avancando da esquerda!
      const catIn = eBack(clamp((t - s0) / 0.28, 0, 1));
      const catX = popped ? 185 : lerp(-80, 225, catIn);
      contactShadow(ctx, catX, 1262, 115, 0.36);
      drawAngryCat(ctx, catX, 1188, 1.05, t);

      // Monstro BOLETO VENCIDO entra em "boleto" logo atras/ao lado do gato!
      if (t >= tBol - 0.08) {
        const bk = eBack(clamp((t - (tBol - 0.08)) / 0.22, 0, 1));
        const bx = popped ? 345 : lerp(-120, 388, clamp(bk, 0, 1));
        contactShadow(ctx, bx, 1262, 92, 0.36);
        drawMonsterBoleto(ctx, bx, 1105, 0.88 * clamp(bk, 0.2, 1.1), t);
      }

      // RABO SOLTO SAMBANDO NO CHAO (no centro, distraindo o gato e o boleto!)
      if (popped) {
        contactShadow(ctx, 540, 1264, 92, 0.36);
        drawDetachedTail(ctx, 470, 1218, 0.94, t, true, false);
      }

      // Zeca-lagartixa ejetando o rabo e FUGINDO em smearTrail pra direita/parede!
      const fleeK = eIn(clamp((t - tFog) / Math.max(0.30, s1 - tFog), 0, 1));
      const zx = popped ? lerp(765, 975, fleeK) : 735;
      const zyFeet = popped ? lerp(1258, 720, fleeK) : 1258;
      const scZ = 1.04;
      const sq = B.squashPop(t, tSol, 0.28, 0.26);
      if (fleeK < 0.2) contactShadow(ctx, zx, 1262, 124, 0.38);

      const drawHero = (c) => {
        drawZecaGecko(c, st, {
          x: zx, y: pelvisFromFeet(zyFeet, scZ), scale: scZ, squash: sq,
          rot: popped ? -0.22 - fleeK * 0.45 : 0, t,
          rim: { color: '#4ADE80', dir: [-1, -0.3] }
        }, { gecko: true, noTail: popped });
      };
      if (popped) {
        root.FX.smearTrail(ctx, (c) => drawHero(c), 3, -58, 42 * fleeK, 0.42);
      } else {
        drawHero(ctx);
      }

      // Starburst "SAMBA!!" no rabo solto!
      if (t >= tSam - 0.06) {
        const pk = eBack(clamp((t - (tSam - 0.06)) / 0.14, 0, 1));
        ctx.save(); ctx.translate(605, 645); ctx.scale(pk, pk);
        drawStarburst(ctx, 0, 0, 14, 168, 114, '#FFD400', INK, Math.sin(t * 20) * 0.08);
        label(ctx, 'SAMBA!!', 0, 6, 66, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. FATOS_INSANOS (VISAO CORES NO BREU -> RAIO-X POUPANCA DE GORDURA!)
  SC.fatos_insanos = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'cores'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'rabo'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'gordura'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'enxerga'),
        S.c('fatos_insanos', 'cores'),
        S.c('fatos_insanos', 'breu'),
        S.c('fatos_insanos', 'rabo'),
        S.c('fatos_insanos', 'poupança'),
        S.c('fatos_insanos', 'gordura')
      ];
    },
    hud(S, t) {
      const s0 = S.start('fatos_insanos'), tRab = S.c('fatos_insanos', 'rabo');
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: t < tRab ? s0 : tRab,
          label: t < tRab ? 'VISÃO' : 'POUPANÇA',
          value: t < tRab ? '350x COR' : 'GORDURA',
          progress: t < tRab ? 1.0 : 0.32, alert: t >= tRab
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tCor = S.c('fatos_insanos', 'cores'), tRab = S.c('fatos_insanos', 'rabo');

      // METADE 1: BREU TOTAL -> ZECA LIGA FEIXES NEON DE VISAO NOTURNA COLORIDA!
      if (t < tRab - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.5, '#090D16'], [1, '#020617']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.0], [tCor, 1.06, eBack], [tRab, 1.04]]),
          shake: 0
        }, t);

        // Feixe triangular luminoso de arco-iris saindo dos olhos do Zeca revelando cores no breu!
        const beamK = eOut(clamp((t - s0) / 0.35, 0, 1));
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(310, 885);
        ctx.lineTo(1060, 560 - beamK * 80);
        ctx.lineTo(1060, 1245);
        ctx.closePath();
        const bg = ctx.createLinearGradient(310, 885, 1020, 885);
        bg.addColorStop(0, 'rgba(163,230,53,0.72)');
        bg.addColorStop(0.45, 'rgba(34,211,238,0.45)');
        bg.addColorStop(0.75, 'rgba(168,85,247,0.42)');
        bg.addColorStop(1, 'rgba(250,204,21,0.38)');
        ctx.fillStyle = bg; ctx.fill();
        ctx.restore();

        // Objetos coloridos revelados dentro do feixe no escuro (poltrona roxa, planta neon, quadro dourado)
        ctx.save(); ctx.globalAlpha = clamp(beamK, 0.25, 1);
        rr(ctx, 645, 975, 240, 260, 26); outlined(ctx, '#A855F7', 7);
        rr(ctx, 675, 1075, 180, 105, 16); outlined(ctx, '#C084FC', 5);
        // Vaso com planta neon verde
        rr(ctx, 905, 1115, 86, 120, 12); outlined(ctx, '#F97316', 6);
        ctx.beginPath(); ctx.ellipse(948, 1055, 48, 68, 0, 0, Math.PI * 2); outlined(ctx, '#4ADE80', 6);
        // Quadro brilhante no fundo
        rr(ctx, 690, 685, 180, 140, 14); outlined(ctx, '#FACC15', 6);
        drawSparkle(ctx, 780, 755, 36, '#38BDF8');
        ctx.restore();

        // Piso escuro
        ctx.fillStyle = '#0F172A'; ctx.fillRect(-160, 1245, W + 320, 720);
        ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-160, 1245); ctx.lineTo(W + 160, 1245); ctx.stroke();

        // Zeca-lagartixa (sem rabo!) iluminando o breu com os olhos brilhantes!
        contactShadow(ctx, 290, 1252, 122, 0.40);
        drawZecaGecko(ctx, st, {
          x: 290, y: pelvisFromFeet(1248, 1.06), scale: 1.06, t,
          rim: { color: '#A3E635', dir: [1, -0.4] }
        }, { gecko: true, noTail: true, nightVision: true });
        ctx.restore();

        drawTopSafeBanner(ctx, 540, 404, 680, 104, '#A3E635', 'VISÃO NO BREU TOTAL', '#A3E635', 56, 0);
        return;
      }

      // METADE 2 (CORTE SECO): RAIO-X DO RABO COMO COFRINHO PORQUINHO ("POUPANCA DE GORDURA")!
      fillScreen(ctx, vGrad(ctx, [[0, '#042F2E'], [0.5, '#115E59'], [1, '#0F172A']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[tRab, 1.0], [s1, 1.10, eIn]]),
        shake: hits(t, [{ t: tRab, a: 16, d: 0.22 }])
      }, t);

      speedLines(ctx, 540, 910, 26, 230, 1160, '#FFD400', 0.24, t * 1.1);

      // Enorme rabo verde em modo Raio-X no centro, contendo um COFRINHO DOURADO de gordura!
      glow(ctx, 540, 920, 340, 'rgba(255,212,0,A)', 0.42);
      ctx.save();
      ctx.translate(165, 920);
      drawGeckoTailShape(ctx, 760, 138, Math.sin(t * 9) * 18, false);
      ctx.restore();

      // Janela Raio-X no meio do rabo revelando o cofrinho porquinho + moedas douradas!
      rr(ctx, 280, 775, 450, 285, 120);
      ctx.fillStyle = 'rgba(11,15,25,0.90)'; ctx.fill();
      ctx.lineWidth = 8; ctx.strokeStyle = '#22D3EE'; ctx.stroke();

      // Cofrinho porquinho dourado dentro da janela Raio-X
      ctx.save(); ctx.translate(505, 932);
      ctx.beginPath(); ctx.ellipse(0, 0, 118, 86, 0, 0, Math.PI * 2); outlined(ctx, '#FACC15', 7);
      // Focinho do porquinho
      ctx.beginPath(); ctx.ellipse(112, 6, 24, 34, 0, 0, Math.PI * 2); outlined(ctx, '#FDE047', 6);
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(108, -4, 4.5, 0, Math.PI * 2); ctx.arc(118, 12, 4.5, 0, Math.PI * 2); ctx.fill();
      // Orelhinha + fenda de moeda no topo
      ctx.beginPath(); ctx.moveTo(28, -74); ctx.lineTo(54, -112); ctx.lineTo(74, -66); ctx.closePath(); outlined(ctx, '#F59E0B', 5);
      rr(ctx, -38, -78, 76, 14, 6); ctx.fillStyle = INK; ctx.fill();
      // Perninhas do cofrinho
      rr(ctx, -64, 68, 28, 30, 8); outlined(ctx, '#EAB308', 5);
      rr(ctx, 32, 68, 28, 30, 8); outlined(ctx, '#EAB308', 5);
      label(ctx, 'GORDURA', 0, 8, 42, INK);
      ctx.restore();

      // Moedas douradas caindo na fenda do cofrinho!
      for (let i = 0; i < 3; i++) {
        const ph = ((t * 2.2 + i * 0.33) % 1);
        const cy = lerp(635, 845, eIn(ph));
        ctx.beginPath(); ctx.arc(505 + (i - 1) * 18, cy, 24, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
        label(ctx, '$', 505 + (i - 1) * 18, cy + 2, 34, INK);
      }
      ctx.restore();

      drawTopSafeBanner(ctx, 540, 404, 700, 104, '#FFD400', 'POUPANÇA DE GORDURA', '#FFD400', 54, 0);
    }
  };

  // ------------------------------------------------------------- 6. PAYOFF (SILENCIO_PRE REAL -> VOLTA DE MADRUGADA -> JANTA O PROPRIO RABO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'chão'), pose: 'crouch_charge', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'janta'), pose: 'flex', expr: 'jaw_drop', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'rabo'), pose: 'flex', expr: 'smug', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'fome'),
        S.c('payoff', 'volta'),
        S.c('payoff', 'chão'),
        S.c('payoff', 'janta'),
        S.c('payoff', 'próprio'),
        S.c('payoff', 'rabo')
      ];
    },
    hud(S, t) {
      const s0 = S.start('payoff'), tJan = S.c('payoff', 'janta');
      const tPoll = getPollStart(S);
      if (t >= tPoll) {
        return {
          barTV: {
            badge: 'MODO LAGARTIXA', badgeT: s0,
            label: 'ADERÊNCIA', value: '100%', alert: false
          }
        };
      }
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: t >= tJan ? tJan : s0,
          label: 'JANTAR', value: t >= tJan ? 'SEU RABO' : 'FOME!',
          progress: t >= tJan ? 1.0 : 0.20, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tJan = S.c('payoff', 'janta'), tRab = S.c('payoff', 'rabo');
      const tPoll = getPollStart(S);

      // METADE 1: MADRUGADA -> ZECA SEM RABO VOLTANDO DE MANSINHO COM FOME PRO CHAO!
      if (t < tJan - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.46, '#1E1B4B'], [1, '#0F172A']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.0], [tJan, 1.08, eIn]]),
          shake: hits(t, [{ t: s0, a: 16, d: 0.24 }])
        }, t);

        // Holofote lunar apontando pro rabo no chao
        ctx.save();
        ctx.beginPath(); ctx.moveTo(690, 320); ctx.lineTo(525, 1255); ctx.lineTo(865, 1255); ctx.closePath();
        ctx.fillStyle = 'rgba(254,240,138,0.16)'; ctx.fill();
        ctx.restore();

        ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1255, W + 320, 740);
        ctx.strokeStyle = INK; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

        // Rabo solto no chao sob o holofote
        contactShadow(ctx, 695, 1262, 102, 0.38);
        drawDetachedTail(ctx, 620, 1222, 1.02, t, false, false);

        // Zeca-lagartixa (sem rabo) se esgueirando com barriga roncando!
        const walkK = clamp((t - s0) / Math.max(0.4, tJan - s0), 0, 1);
        const zx = lerp(245, 395, eIO(walkK));
        contactShadow(ctx, zx, 1262, 118, 0.38);
        drawZecaGecko(ctx, st, {
          x: zx, y: pelvisFromFeet(1258, 1.04), scale: 1.04, rot: 0.10, t,
          rim: { color: '#FEF08A', dir: [1, -0.5] }
        }, { gecko: true, noTail: true });
        ctx.restore();
        return;
      }

      // METADE 2 (CORTE SECO): MESA DE JANTAR -> ZECA DE BABADOR, GARFO E FACA JANTANDO O PROPRIO RABO!
      const bitNow = t >= tRab - 0.04;
      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.48, '#312E81'], [1, '#0F172A']]));

      ctx.save();
      root.FX.punchIn(ctx, t, tRab, 0.26, 540, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[tJan, 1.0], [tRab, 1.08, eBack], [s1, 1.04]]),
        shake: hits(t, [{ t: tJan, a: 18, d: 0.24 }, { t: tRab, a: 28, d: 0.34 }])
      }, t);

      // Piso da sala
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Zeca-lagartixa sentado de babador branco pronto pro jantar!
      const zx = 540, scZ = 1.02;
      const sq = B.squashPop(t, tRab, 0.28, 0.22);
      drawZecaGecko(ctx, st, {
        x: zx, y: pelvisFromFeet(1248, scZ), scale: scZ, squash: sq, t,
        rim: { color: '#FFD400', dir: [0, -1] }
      }, { gecko: true, noTail: true, bib: true });

      // Mesa de jantar ancorada no piso (y=1255) bem na frente do Zeca!
      rr(ctx, 285, 1110, 510, 32, 12); outlined(ctx, '#D97706', 7);
      rr(ctx, 320, 1142, 26, 114, 6); outlined(ctx, '#92400E', 6);
      rr(ctx, 734, 1142, 26, 114, 6); outlined(ctx, '#92400E', 6);

      // Prato branco gourmet no centro da mesa + PROPRIO RABO VERDE SERVIDO!
      ctx.beginPath(); ctx.ellipse(540, 1106, 128, 24, 0, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 6);
      ctx.save(); ctx.translate(458, 1094); ctx.rotate(-0.04);
      drawGeckoTailShape(ctx, 168, 24, 6, bitNow);
      ctx.restore();

      // Garfo e faca prateados ancorados nas maos do Zeca!
      ctx.save(); ctx.translate(444, 994); ctx.rotate(-0.14);
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(0, -56); ctx.stroke();
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 7; ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      for (const tx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.moveTo(tx, -52); ctx.lineTo(tx, -82); ctx.stroke();
      }
      ctx.restore();

      ctx.save(); ctx.translate(636, 994); ctx.rotate(0.16);
      ctx.beginPath(); ctx.moveTo(-6, 30); ctx.lineTo(-6, -80); ctx.quadraticCurveTo(18, -68, 14, -18); ctx.lineTo(8, 30); ctx.closePath();
      outlined(ctx, '#E2E8F0', 5);
      ctx.restore();

      // Starburst "NHAC!" na mordida do rabo (antes dos cards da enquete entrarem!)
      if (bitNow && t < tPoll) {
        const bk = eBack(clamp((t - tRab) / 0.16, 0, 1));
        ctx.save(); ctx.translate(770, 740); ctx.scale(bk, bk);
        drawStarburst(ctx, 0, 0, 12, 134, 92, '#FFD400', INK, 0.08);
        label(ctx, 'NHAC!', 0, 5, 58, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();

      if (t < tPoll) {
        drawTopSafeBanner(ctx, 540, 404, 680, 102, '#EF4444', 'JANTAR: PRÓPRIO RABO', '#FFD400', 54, 0);
      }

      // Na pausa pos-payoff (t >= tPoll), entram os 2 cards mudos 1 vs 2!
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, S.c('fecho_enquete', 'teto'));
      }
    }
  };

  // ------------------------------------------------------------- 7. FECHO_ENQUETE (ZECA-LAGARTIXA + ENQUETE MUDA 1 VS 2 >= 2.8s!)
  SC.fecho_enquete = {
    transition: 'cut',
    pollRange(S) {
      return { t0: getPollStart(S), t1: S.end('fecho_enquete') };
    },
    keys(S) {
      return [
        { t: S.start('fecho_enquete'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'rabo'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'teto'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'Toparia'),
        S.c('fecho_enquete', 'jantar'),
        S.c('fecho_enquete', 'rabo'),
        S.c('fecho_enquete', 'teto')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MODO LAGARTIXA', badgeT: S.start('fecho_enquete'),
          label: 'ADERÊNCIA', value: '100%', alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_enquete'), s1 = S.end('fecho_enquete');
      const tRab = S.c('fecho_enquete', 'rabo'), tTet = S.c('fecho_enquete', 'teto');
      const tPoll = getPollStart(S);

      fillScreen(ctx, vGrad(ctx, [[0, '#052E16'], [0.48, '#0F172A'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#4ADE80', 0.22, t * 0.9);

      // Piso firme ancorando Zeca-lagartixa e a bandeja do rabo (nada flutuando!)
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#4ADE80'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();

      // Cards mudos da enquete 1 vs 2 na zona segura (>= 2.8s continuos desde tPoll!)
      drawSilentPollCards(ctx, t, tPoll, tTet);

      const sq = B.squashPop(t, tRab, 0.24, 0.14) * B.squashPop(t, tTet, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tTet, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tTet, a: 12, d: 0.24 }])
      }, t);

      // Mesinha/bandeja lateral com o rabo no prato a esquerda do Zeca
      rr(ctx, 130, 1175, 195, 22, 8); outlined(ctx, '#D97706', 5);
      rr(ctx, 154, 1197, 18, 69, 5); outlined(ctx, '#92400E', 5);
      rr(ctx, 282, 1197, 18, 69, 5); outlined(ctx, '#92400E', 5);
      ctx.beginPath(); ctx.ellipse(228, 1170, 74, 15, 0, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 5);
      ctx.save(); ctx.translate(168, 1162); drawGeckoTailShape(ctx, 118, 18, 6, false); ctx.restore();

      // Zeca-lagartixa no centro-direita com lip-sync na pergunta final!
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(74,222,128,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZecaGecko(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#4ADE80', dir: [0, -1] }
      }, { gecko: true, tailRight: true });

      drawSparkle(ctx, zx + 118, 1020 + Math.sin(t * 10) * 6, 24, '#FFD400');
      drawSparkle(ctx, zx + 150, 1068 - Math.sin(t * 12) * 6, 16, '#22D3EE');
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
