/*
 * ep14_rola_bosta/scenes.js : "E se voce virasse um besouro rola-bosta?"
 * Fabrica Zeca v3.1 (34s-38s, 7 segmentos, Frame 0.0s no Caos, HUD TV-First,
 * props 100% ancorados, silencio_pre real, enquete visual muda 1 vs 2 >= 2.8s).
 * Seguranca de texto em tela: sempre usa B*STA nos banners/placas do Canvas.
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

  function drawHeart(ctx, x, y, r, col) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.25, r * 0.1, -r * 1.15, -r * 0.95, 0, -r * 0.35);
    ctx.bezierCurveTo(r * 1.15, -r * 0.95, r * 1.25, r * 0.1, 0, r * 0.85);
    ctx.closePath();
    outlined(ctx, col || '#EF4444', 4.5);
    ctx.restore();
  }

  /** Banner seguro em espaco de tela abaixo do HUD superior (sempre registrado no auditLayout). */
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

  // ===================================================================== PROPS & PERSONAGEM BESOURO

  /** Bola gigante de estrume com textura cartoon, brilho dourado opcional e nuvem de cheiro opcional. */
  function drawDungBall(ctx, cx, cy, R, rot, t, opts) {
    const o = opts || {};
    ctx.save();
    ctx.translate(cx, cy);
    if (o.aura > 0.05) {
      glow(ctx, 0, 0, R * 1.95, 'rgba(255,212,0,A)', 0.52 * o.aura);
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2 + t * 1.4;
        const dist = R * 1.18 + Math.sin(t * 7 + i) * 14;
        drawSparkle(ctx, Math.cos(ang) * dist, Math.sin(ang) * dist, 16 + (i % 2) * 8, i % 2 === 0 ? '#FFD400' : '#FEF08A');
      }
    }
    ctx.rotate(rot || 0);
    // Esfera principal texturizada marrom-chocolate
    const g = ctx.createRadialGradient(-R * 0.28, -R * 0.28, R * 0.12, 0, 0, R);
    g.addColorStop(0, '#B45309');
    g.addColorStop(0.55, '#78350F');
    g.addColorStop(1, '#451A03');
    ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 9; ctx.strokeStyle = INK; ctx.stroke();

    // Relevos organicos e espirais para leitura instantanea de bola moldada
    ctx.strokeStyle = '#3B1404'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-R * 0.22, -R * 0.18, R * 0.34, 0.4, 2.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(R * 0.26, R * 0.22, R * 0.28, 3.2, 5.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(-R * 0.32, R * 0.34, R * 0.16, 0.2, 3.8); ctx.stroke();
    // Pontinhos de palha/textura
    const spots = [[-0.45, -0.35, 11], [0.42, -0.32, 13], [0.10, 0.48, 12], [-0.48, 0.12, 9], [0.46, 0.12, 10]];
    for (let i = 0; i < spots.length; i++) {
      ctx.beginPath(); ctx.arc(spots[i][0] * R, spots[i][1] * R, spots[i][2], 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#92400E' : '#451A03'; ctx.fill();
    }
    // Brilho especular
    ctx.fillStyle = 'rgba(254,240,138,0.28)';
    ctx.beginPath(); ctx.ellipse(-R * 0.34, -R * 0.38, R * 0.24, R * 0.11, -0.55, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Ondas verdes estilizadas de cheiro quando solicitado
    if (o.stink > 0.05) {
      ctx.save();
      ctx.globalAlpha = clamp(o.stink, 0, 0.9);
      ctx.strokeStyle = '#84CC16'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) {
        const bx = cx + i * (R * 0.46);
        const by = cy - R - 18;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - 22, by - 40 + Math.sin(t * 8 + i) * 10, bx + 12, by - 80);
        ctx.quadraticCurveTo(bx + 28, by - 115, bx - 6, by - 145);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * Desenha o Zeca com acessorios ancorados de besouro rola-bosta (casco roxo brilhante,
   * antenas, chifrinho, olhos de coracao, oculos escuros, babador ou talheres).
   */
  function drawZecaBeetle(ctx, st, opts, gear) {
    const g = gear || {};
    const t = opts.t || 0;
    const sc = opts.scale || 1;
    const sq = opts.squash || 1;
    const sx = sc / Math.sqrt(sq), sy = sc * sq;
    const pose = st.pose || B.POSES.idle;
    const breath = Math.sin(t * Math.PI * 2 / 2.6);
    const tl = B.DIM.torso * (1 + breath * 0.012);
    const leanRad = (pose.lean || 0) * Math.PI / 180;

    // 1. Casco brilhante roxo-escuro atras do tronco (ancorado a pelve/ombros!)
    if (g.beetle) {
      ctx.save();
      ctx.translate(opts.x, opts.y);
      ctx.rotate(opts.rot || 0);
      ctx.scale(sx, sy);
      ctx.translate(0, pose.crouch || 0);
      ctx.rotate(leanRad);
      // Casco ovalado brilhante com divisao central das asas
      const sg = ctx.createLinearGradient(-72, -120, 72, 20);
      sg.addColorStop(0, '#581C87');
      sg.addColorStop(0.5, '#3B0764');
      sg.addColorStop(1, '#1E1B4B');
      ctx.beginPath();
      ctx.ellipse(0, -tl * 0.52, 74, 72, 0, 0, Math.PI * 2);
      outlined(ctx, sg, 7);
      // Reflexo iridescente roxo/ciano no casco
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(-18, -tl * 0.60, 44, Math.PI * 1.1, Math.PI * 1.65); ctx.stroke();
      ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(16, -tl * 0.44, 38, -0.3, 0.7); ctx.stroke();
      ctx.restore();
    }

    // 2. Corpo principal do Zeca via engine Beto.draw
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));

    // 3. Acessorios ancorados diretamente a cabeca/tronco/maos!
    ctx.save();
    ctx.translate(opts.x, opts.y);
    ctx.rotate(opts.rot || 0);
    ctx.scale(sx, sy);
    ctx.translate(0, pose.crouch || 0);
    ctx.rotate(leanRad);

    // Babador branco amarrado no pescoco (Payoff jantar)
    if (g.bib) {
      ctx.save();
      ctx.translate(0, -tl + 10);
      ctx.beginPath();
      ctx.moveTo(-36, -6); ctx.quadraticCurveTo(0, 12, 36, -6);
      ctx.lineTo(46, 56); ctx.quadraticCurveTo(0, 82, -46, 56); ctx.closePath();
      outlined(ctx, '#F8FAFC', 6);
      // Desenho simpatico de bolinha dourada no centro do babador
      ctx.beginPath(); ctx.arc(0, 32, 13, 0, Math.PI * 2); outlined(ctx, '#B45309', 4);
      ctx.restore();
    }

    // Coordenada exata do centro da cabeca no rig do Zeca
    const headY = -tl - B.DIM.neck - B.DIM.headR * 0.82 + (pose.headDY || 0) + breath * 1.5;
    ctx.save();
    ctx.translate(0, headY);
    ctx.rotate((pose.head || 0) * Math.PI / 180);

    // Olhos de coracao no t=0.0s (Gancho!)
    if (g.heartEyes) {
      const pulse = 1 + 0.10 * Math.sin(t * 14);
      ctx.save(); ctx.scale(pulse, pulse);
      drawHeart(ctx, -26, -6, 22, '#FF2E3B');
      drawHeart(ctx, 26, -6, 22, '#FF2E3B');
      ctx.restore();
    }

    // Oculos escuros estilosos ancorados nos olhos (Cena 5 - refrescando na bola)
    if (g.shades) {
      rr(ctx, -56, -24, 50, 34, 10); outlined(ctx, '#0F172A', 5);
      rr(ctx, 6, -24, 50, 34, 10); outlined(ctx, '#0F172A', 5);
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(6, -10); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-46, -14); ctx.lineTo(-24, -2); ctx.moveTo(16, -14); ctx.lineTo(38, -2); ctx.stroke();
    }

    // Antenas brilhantes + chifre curvo de besouro rola-bosta emergindo da cabeca!
    if (g.beetle) {
      const wob = Math.sin(t * 13) * 7;
      for (const side of [-1, 1]) {
        ctx.strokeStyle = INK; ctx.lineWidth = 13; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(side * 24, -B.DIM.headR - 8);
        ctx.quadraticCurveTo(side * 56, -B.DIM.headR - 64, side * (74 + wob * 0.4), -B.DIM.headR - 72 + wob);
        ctx.stroke();
        ctx.strokeStyle = '#7E22CE'; ctx.lineWidth = 6;
        ctx.stroke();
        // Ponta em leque/bolinha da antena de besouro
        ctx.beginPath();
        ctx.arc(side * (76 + wob * 0.4), -B.DIM.headR - 74 + wob, 13, 0, Math.PI * 2);
        outlined(ctx, '#A855F7', 5);
      }
      // Pequeno chifre brilhante central de besouro na testa
      ctx.beginPath();
      ctx.moveTo(-12, -B.DIM.headR + 8);
      ctx.quadraticCurveTo(0, -B.DIM.headR - 46, 12, -B.DIM.headR + 8);
      ctx.closePath();
      outlined(ctx, '#581C87', 5);
    }

    ctx.restore();
    ctx.restore();
  }

  /** Zeca plantando bananeira (maos ancoradas no chao, empurrando a bola com as patas traseiras!). */
  function drawHandstandZecaBeetle(ctx, handX, floorY, sc, t, kickPhase) {
    ctx.save();
    ctx.translate(handX, floorY);
    ctx.scale(sc, sc);
    const bob = Math.sin(kickPhase) * 8;

    // Bracos esticados plantados firmemente no chao em (0, 0)!
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const sx of [-26, 26]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 34;
      ctx.beginPath(); ctx.moveTo(sx, -12); ctx.lineTo(sx * 1.1, -112 + bob); ctx.stroke();
      ctx.strokeStyle = '#E8322A'; ctx.lineWidth = 22;
      ctx.stroke();
      // Maos plantadas no chao
      ctx.beginPath(); ctx.ellipse(sx, -8, 22, 13, 0, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 5);
    }

    // Casco roxo-escuro nas costas voltado pra cima-esquerda
    ctx.save();
    ctx.translate(-12, -172 + bob);
    ctx.rotate(-0.22);
    ctx.beginPath(); ctx.ellipse(0, 0, 62, 54, 0, 0, Math.PI * 2); outlined(ctx, '#4C1D95', 7);
    ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-12, -10, 32, 2.2, 4.6); ctx.stroke();
    ctx.restore();

    // Tronco moletom vermelho invertido
    ctx.save();
    ctx.translate(8, -162 + bob);
    ctx.rotate(0.28);
    rr(ctx, -42, -52, 84, 102, 26); outlined(ctx, '#E8322A', 7);
    rr(ctx, -22, -32, 44, 28, 10); outlined(ctx, '#B01E19', 5);
    ctx.restore();

    // Pernas traseiras estendidas para a direita empurrando a bola com os tenis!
    const kickA = Math.sin(kickPhase) * 26;
    const kickB = Math.sin(kickPhase + Math.PI) * 26;
    const drawLeg = (ky, footX, footY) => {
      ctx.strokeStyle = INK; ctx.lineWidth = 38;
      ctx.beginPath(); ctx.moveTo(32, -214 + bob); ctx.lineTo(92, ky); ctx.lineTo(footX, footY); ctx.stroke();
      ctx.strokeStyle = '#2A3658'; ctx.lineWidth = 26; ctx.stroke();
      ctx.save(); ctx.translate(footX, footY); ctx.rotate(0.2);
      ctx.beginPath(); ctx.ellipse(10, 0, 28, 16, 0, 0, Math.PI * 2); outlined(ctx, '#F5F2EA', 6);
      ctx.restore();
    };
    drawLeg(-255 + bob + kickA * 0.4, 152 + kickA * 0.5, -226 + bob);
    drawLeg(-205 + bob + kickB * 0.4, 156 + kickB * 0.5, -168 + bob);

    // Cabeca sorridente determinada invertida perto das maos (olhando pra frente/bola)
    ctx.save();
    ctx.translate(-32, -88 + bob);
    ctx.rotate(-0.35);
    ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 7);
    // Cabelo + antenas
    ctx.beginPath(); ctx.arc(0, 12, 54, 0.25, Math.PI - 0.25); outlined(ctx, '#3A2416', 6);
    for (const sd of [-1, 1]) {
      ctx.strokeStyle = INK; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(sd * 18, 52); ctx.quadraticCurveTo(sd * 44, 82, sd * 58, 76); ctx.stroke();
      ctx.beginPath(); ctx.arc(sd * 60, 76, 10, 0, Math.PI * 2); outlined(ctx, '#A855F7', 4);
    }
    // Olhos determinados e sorriso de esforco
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(-18, -8, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(18, -8, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-15, -10, 6, 0, Math.PI * 2); ctx.arc(21, -10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(2, -32, 14, 0.2, Math.PI - 0.2); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  /** Onibus amarelo detalhado para a pilha de 6 onibus sobre as maos do Zeca (Superpoder). */
  function drawStackedBus(ctx, cx, bottomY, w, h, num) {
    ctx.save();
    ctx.translate(cx, bottomY);
    // Pneus apoiados exatamente em y = 0 (tocando o teto do onibus de baixo ou a mao do Zeca!)
    ctx.beginPath(); ctx.arc(-w * 0.30, -12, 13, 0, Math.PI * 2); outlined(ctx, '#1E293B', 4.5);
    ctx.beginPath(); ctx.arc(w * 0.30, -12, 13, 0, Math.PI * 2); outlined(ctx, '#1E293B', 4.5);
    // Carroceria amarela
    rr(ctx, -w / 2, -h, w, h - 10, 12); outlined(ctx, '#FACC15', 5.5);
    // Faixa preta lateral
    ctx.fillStyle = '#1E293B'; ctx.fillRect(-w / 2 + 4, -h * 0.42, w - 8, 9);
    // Janelas azuis
    for (let i = 0; i < 4; i++) {
      const jx = -w / 2 + 18 + i * ((w - 48) / 4);
      rr(ctx, jx, -h + 10, 42, 24, 5); outlined(ctx, '#38BDF8', 3.5);
    }
    // Farol
    ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(w / 2 - 10, -24, 6, 0, Math.PI * 2); ctx.fill();
    // Etiqueta discreta do numero no vidro/lateral
    ctx.restore();
  }

  /** Besouro rival usando mascara preta de bandido (Assalto). */
  function drawRivalBeetle(ctx, x, y, s, rot, t, stunned) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot || 0);
    ctx.scale(s, s);
    // Casco verde-escuro metalico
    ctx.beginPath(); ctx.ellipse(0, -56, 72, 68, 0, 0, Math.PI * 2); outlined(ctx, '#14532D', 7);
    ctx.strokeStyle = '#22C55E'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(-16, -66, 38, 2.8, 5.2); ctx.stroke();
    // Pernas
    ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, 4); ctx.lineTo(-34, 72); ctx.moveTo(24, 4); ctx.lineTo(34, 72); ctx.stroke();
    // Bracos levantados
    ctx.beginPath(); ctx.moveTo(-54, -46); ctx.lineTo(-104, -84); ctx.moveTo(54, -46); ctx.lineTo(104, -84); ctx.stroke();
    // Cabeca
    ctx.beginPath(); ctx.arc(0, -148, 52, 0, Math.PI * 2); outlined(ctx, '#86EFAC', 7);
    // Antenas pontudas
    ctx.strokeStyle = INK; ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-20, -196); ctx.lineTo(-56, -242);
    ctx.moveTo(20, -196); ctx.lineTo(56, -242);
    ctx.stroke();
    // MASCARA DE BANDIDO PRETA sobre os olhos!
    rr(ctx, -50, -168, 100, 34, 14); outlined(ctx, '#0F172A', 5);
    // Olhos malandros (ou espirais tontas quando voa no golpe de sumo!)
    if (stunned) {
      for (const ex of [-20, 20]) {
        ctx.beginPath(); ctx.arc(ex, -151, 13, 0, Math.PI * 2); outlined(ctx, '#FFFFFF', 4);
        ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.moveTo(ex - 6, -157); ctx.lineTo(ex + 6, -145); ctx.moveTo(ex + 6, -157); ctx.lineTo(ex - 6, -145); ctx.stroke();
      }
      // Estrelinhas girando na cabeca do bandido voando
      for (let i = 0; i < 3; i++) {
        const a = t * 10 + i * 2.1;
        drawSparkle(ctx, Math.cos(a) * 64, -218 + Math.sin(a) * 18, 14, '#FFD400');
      }
    } else {
      ctx.fillStyle = '#FFD400';
      ctx.beginPath(); ctx.ellipse(-20, -151, 12, 9, 0.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(20, -151, 12, 9, -0.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-20, -151, 4.5, 0, Math.PI * 2); ctx.arc(20, -151, 4.5, 0, Math.PI * 2); ctx.fill();
    }
    // Sorriso malandro / boca aberta de susto
    if (stunned) {
      ctx.beginPath(); ctx.ellipse(0, -118, 16, 18, 0, 0, Math.PI * 2); outlined(ctx, '#4A0F12', 4);
    } else {
      ctx.strokeStyle = INK; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-22, -120); ctx.quadraticCurveTo(0, -108, 24, -124); ctx.stroke();
    }
    ctx.restore();
  }

  /** Icone vetorial de BRACO MUSCULOSO (Card 1 da enquete muda - Sim, pela forca). */
  function drawFlexBicepIcon(ctx, cx, cy, s, t) {
    const pulse = 1 + 0.06 * Math.sin(t * 10);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(s * pulse, s * pulse);
    // Braco flexionado robusto
    ctx.beginPath();
    ctx.moveTo(-66, 36);
    ctx.quadraticCurveTo(-58, -14, -12, -26);
    ctx.quadraticCurveTo(22, -46, 48, -14);
    ctx.quadraticCurveTo(66, -42, 46, -68);
    ctx.lineTo(14, -64);
    ctx.quadraticCurveTo(18, -42, 6, -30);
    ctx.quadraticCurveTo(-18, -58, -46, -24);
    ctx.quadraticCurveTo(-78, 8, -66, 36);
    ctx.closePath();
    // Forma limpa de biceps cartoon
    ctx.beginPath();
    ctx.moveTo(-64, 34);
    ctx.bezierCurveTo(-72, -6, -34, -44, 6, -24);
    ctx.bezierCurveTo(28, -12, 34, -48, 22, -66);
    ctx.lineTo(58, -64);
    ctx.bezierCurveTo(78, -32, 72, 22, 24, 38);
    ctx.bezierCurveTo(-18, 48, -54, 48, -64, 34);
    ctx.closePath();
    outlined(ctx, '#F4B98C', 6.5);
    // Punho fechado no topo
    ctx.beginPath(); ctx.arc(40, -64, 24, 0, Math.PI * 2); outlined(ctx, '#F4B98C', 6);
    // Raio dourado de superforca
    drawSparkle(ctx, -44, -44, 18, '#FFD400');
    drawSparkle(ctx, 64, 22, 14, '#22D3EE');
    ctx.restore();
  }

  /** Icone vetorial de BOLA PROIBIDA (Card 2 da enquete muda - Nem ferrando). */
  function drawNoBallIcon(ctx, cx, cy, s, t) {
    const shake = Math.sin(t * 12) * 0.04;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(shake); ctx.scale(s, s);
    drawDungBall(ctx, 0, 0, 56, 0.2, t, { aura: 0, stink: 0 });
    // Simbolo vermelho PROIBIDO sobre a bola
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 15;
    ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-52, -52); ctx.lineTo(52, 52); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(0, 0, 82, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  /** Desenha os 2 cards mudos da enquete 1 vs 2 na zona segura (reusado na cauda do payoff e no fecho_enquete!). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // CARD 1 (ESQUERDA): 1: SIM, PELA FORCA -> x=62..438, y=372..792 (100% na zona segura!)
    const c1In = eBack(clamp((t - tPollStart) / 0.16, 0, 1));
    const c1Sc = c1In * (act1 ? 1.02 + 0.012 * Math.sin(t * 14) : 0.99);
    if (HUD.registerBox) HUD.registerBox('poll', 62, 372, 376, 420, '1: SIM, PELA FORÇA');
    ctx.save();
    ctx.translate(250, 582); ctx.scale(c1Sc, c1Sc);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -210, 376, 420, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();

    ctx.beginPath(); ctx.arc(-132, -154, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -151, 48, INK);
    drawFlexBicepIcon(ctx, 8, -32, 0.96, t);
    label(ctx, 'SIM,', 0, 100, 44, '#FFD400');
    label(ctx, 'PELA FORÇA', 0, 154, 46, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: NEM FERRANDO -> x=516..892, y=372..792 (100% na zona segura!)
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
    drawNoBallIcon(ctx, 4, -36, 0.90, t);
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
    const wParede = S.w('payoff', 'parede');
    // Se fecho_enquete ja for >= 2.95s, inicia em fStart; caso contrario, entra na pausa pos-payoff (0.06s apos "parede.")
    if (fEnd - fStart >= 2.95) return fStart;
    return Math.min(fStart, Math.max(wParede.t1 + 0.04, fEnd - 3.05));
  }

  // ===================================================================== CENAS (7 SEGMENTOS)
  const SC = {};

  // ------------------------------------------------------------- 1. GANCHO (t=0.0s OLHOS DE CORACAO + BOLA BRILHANDO -> IMPACT FRAME BESOURO!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'amazed', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'Calma'), pose: 'shrug_question', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'virou'), pose: 'flex', expr: 'amazed', dur: 0.10, ease: 'back' },
        { t: S.c('gancho', 'besouro'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'ama'),
        S.c('gancho', 'Calma'),
        S.c('gancho', 'virou'),
        S.c('gancho', 'besouro'),
        S.c('gancho', 'rola-bosta')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: S.start('gancho'),
          label: 'BOLA', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tCal = S.c('gancho', 'Calma'), tVir = S.c('gancho', 'virou');
      const isBeetle = t >= tVir;

      // Impact Frame P&B seco de 2 quadros na transformacao "virou"!
      if (root.FX.impactFrame(ctx, t, tVir, 2)) return;

      fillScreen(ctx, vGrad(ctx, isBeetle
        ? [[0, '#3B0764'], [0.48, '#6D28D9'], [1, '#1E1B4B']]
        : [[0, '#F59E0B'], [0.46, '#D97706'], [1, '#451A03']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tCal, 1.0], [tVir, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tVir, a: 30, d: 0.34 }])
      }, [
        { t: tVir, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      speedLines(ctx, 540, 960, 28, 190, 1180, isBeetle ? '#A855F7' : '#FEF08A', 0.30, t * 1.2);

      // Chao quente de savana/deserto (acima das legendas y=1440)
      ctx.fillStyle = '#78350F'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Bola marrom gigante brilhando ancorada no chao (x=540 quando abraca; abre espaco pro Zeca-besouro!)
      const ballX = isBeetle ? 710 : 625;
      const ballR = isBeetle ? 158 : 172;
      const ballY = 1255 - ballR;
      contactShadow(ctx, ballX, 1262, ballR * 0.9, 0.38);
      drawDungBall(ctx, ballX, ballY, ballR, t * 0.6, t, { aura: 1.0 });

      // Zeca abracando a bola com olhos de coracao em t=0.0s -> ganha casco roxo e antenas em "virou"!
      const zx = isBeetle ? 385 : 435;
      const scZ = 1.14;
      const sq = B.squashPop(t, tVir, 0.32, 0.28);
      contactShadow(ctx, zx, 1262, 130, 0.38);
      drawZecaBeetle(ctx, st, {
        x: zx, y: pelvisFromFeet(1258, scZ), scale: scZ, squash: sq, t,
        rim: { color: isBeetle ? '#C084FC' : '#FFD400', dir: [1, -0.4] }
      }, { beetle: isBeetle, heartEyes: !isBeetle });

      // Coracoes subindo no abraco de t=0.0s
      if (!isBeetle) {
        for (let i = 0; i < 3; i++) {
          const ph = ((t * 1.4 + i * 0.33) % 1);
          drawHeart(ctx, 495 + (i - 1) * 78, 860 - ph * 180, 24 * (1 - ph * 0.3), '#FF2E3B');
        }
      }
      ctx.restore();

      // Banner seguro no topo (com B*STA mascarado, fora do zoom da camera!)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 760, 126, isBeetle ? '#A855F7' : '#FFD400', 'VOCÊ AMA B*STA!', '#FFD400', 76, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. SUPERPODER (PUNCH-IN + ZECA ERGUENDO PILHA DE 6 ONIBUS AMARELOS!)
  SC.superpoder = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('superpoder'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('superpoder', 'carrega'), pose: 'super_launch', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('superpoder', 'mil'), pose: 'super_launch', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('superpoder', 'ônibus'), pose: 'super_launch', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('superpoder'),
        S.c('superpoder', 'você'),
        S.c('superpoder', 'nada'),
        S.c('superpoder', 'carrega'),
        S.c('superpoder', 'mil'),
        S.c('superpoder', 'próprio'),
        S.c('superpoder', 'peso'),
        S.c('superpoder', 'seis'),
        S.c('superpoder', 'ônibus')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: S.start('superpoder'),
          label: 'BOLA', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('superpoder'), s1 = S.end('superpoder');
      const tCar = S.c('superpoder', 'carrega'), tMil = S.c('superpoder', 'mil'), tOni = S.c('superpoder', 'ônibus');

      fillScreen(ctx, vGrad(ctx, [[0, '#1E1B4B'], [0.5, '#312E81'], [1, '#0F172A']]));

      ctx.save();
      root.FX.punchIn(ctx, t, tCar, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tOni, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tCar, a: 22, d: 0.28 }, { t: tOni, a: 26, d: 0.34 }])
      }, t);

      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);

      // Chao firme
      ctx.fillStyle = '#334155'; ctx.fillRect(-160, 1265, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1265); ctx.lineTo(W + 160, 1265); ctx.stroke();

      // Zeca-besouro bombado erguendo os bracos (pes em y=1264, maos erguidas exatamente em y=898!)
      const zx = 610, scZ = 1.04;
      const sq = B.squashPop(t, tCar, 0.28, 0.22) * B.squashPop(t, tOni, 0.28, -0.16);
      const liftY = lerp(920, 898, eBack(clamp((t - (tCar - 0.06)) / 0.24, 0, 1)));
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZecaBeetle(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        rim: { color: '#FFD400', dir: [0, -1] }
      }, { beetle: true });

      // PILHA DE 6 ONIBUS AMARELOS fisicamente empilhados uns sobre os outros direto nas maos do Zeca!
      const busW = 290, busH = 74;
      const busCount = Math.min(6, Math.max(1, Math.floor(lerp(1, 6.99, clamp((t - (s0 + 0.15)) / Math.max(0.5, tOni - s0), 0, 1)))));
      // Prancha de apoio invisivel/contato exato no nivel das maos erguidas (liftY = 868 -> 6 onibus sobem ate 868 - 6*74 = 424, limpo abaixo do HUD y=310!)
      for (let i = 0; i < busCount; i++) {
        const bBottom = liftY - i * (busH - 4);
        const sway = Math.sin(t * 7 + i * 0.45) * (i * 2.2);
        drawStackedBus(ctx, zx + sway, bBottom, busW, busH, i + 1);
      }

      // Placa lateral ancorada por chave/cota vertical amarela medindo a pilha de 6 onibus: "1.141x O PESO"
      const plK = eBack(clamp((t - (tMil - 0.12)) / 0.22, 0, 1));
      if (plK > 0.05) {
        const stackTop = liftY - busCount * (busH - 4);
        ctx.save();
        ctx.globalAlpha = clamp(plK, 0, 1);
        ctx.strokeStyle = '#FFD400'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(418, stackTop + 8); ctx.lineTo(385, stackTop + 8);
        ctx.lineTo(385, liftY); ctx.lineTo(418, liftY);
        ctx.moveTo(385, 650); ctx.lineTo(335, 650);
        ctx.stroke();

        ctx.translate(198, 650); ctx.scale(plK, plK);
        rr(ctx, -142, -96, 284, 192, 24);
        ctx.fillStyle = 'rgba(11,15,25,0.95)'; ctx.fill();
        ctx.lineWidth = 7; ctx.strokeStyle = '#FFD400'; ctx.stroke();
        label(ctx, '1.141x', 0, -32, 66, '#FFD400');
        label(ctx, 'O PESO', 0, 38, 46, '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 3. TRABALHO (PLANTANDO BANANEIRA EMPURRANDO OURO MARROM!)
  SC.trabalho = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('trabalho'), pose: 'idle', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('trabalho', 'bola'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('trabalho', 'tesouro'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('trabalho'),
        S.c('trabalho', 'trabalho'),
        S.c('trabalho', 'Moldar'),
        S.c('trabalho', 'bola'),
        S.c('trabalho', 'rolar'),
        S.c('trabalho', 'costas'),
        S.c('trabalho', 'tesouro')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: S.start('trabalho'),
          label: 'BOLA', value: '100%', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S) {
      const s0 = S.start('trabalho'), s1 = S.end('trabalho');
      const tRol = S.c('trabalho', 'rolar'), tTes = S.c('trabalho', 'tesouro');
      const isGold = t >= tTes - 0.10;

      fillScreen(ctx, vGrad(ctx, isGold
        ? [[0, '#78350F'], [0.48, '#D97706'], [1, '#451A03']]
        : [[0, '#0C4A6E'], [0.46, '#0284C7'], [1, '#78350F']]));

      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tTes, 1.08, eBack], [s1, 1.05]]),
        shake: hits(t, [{ t: tRol, a: 12, d: 0.24 }, { t: tTes, a: 22, d: 0.30 }])
      }, t);

      if (isGold) speedLines(ctx, 645, 1020, 28, 220, 1140, '#FFD400', 0.34, t * 1.4);

      // Estrada de terra rolando pra esquerda enquanto Zeca empurra a bola!
      ctx.fillStyle = '#92400E'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();
      // Pedrinhas deslizando no chao para sensacao real de deslocamento
      for (let i = 0; i < 8; i++) {
        const rx = ((1200 - t * 380 + i * 175) % 1300 + 1300) % 1300 - 80;
        ctx.fillStyle = '#451A03';
        ctx.beginPath(); ctx.ellipse(rx, 1288 + (i % 2) * 18, 22, 8, 0, 0, Math.PI * 2); ctx.fill();
      }

      // Bola gigante de estrume com aura dourada de tesouro e faiscas!
      const rollProgress = clamp((t - s0) / Math.max(0.5, s1 - s0), 0, 1);
      const ballX = lerp(635, 695, eIO(rollProgress));
      const ballR = 178;
      const ballY = 1255 - ballR;
      const auraVal = lerp(0.55, 1.0, clamp((t - tRol) / 0.6, 0, 1));
      contactShadow(ctx, ballX, 1264, ballR * 0.92, 0.40);
      drawDungBall(ctx, ballX, ballY, ballR, t * 3.8, t, { aura: auraVal });

      // Zeca plantando bananeira com maos ancoradas no chao e tenis encostados empurrando a bola!
      const handX = ballX - ballR - 172;
      contactShadow(ctx, handX, 1264, 108, 0.36);
      drawHandstandZecaBeetle(ctx, handX, 1258, 1.05, t, t * 13);

      // Poeira de tracao levantando nos pes/bola
      for (let i = 0; i < 4; i++) {
        const ph = ((t * 2.8 + i * 0.25) % 1);
        ctx.save(); ctx.globalAlpha = (1 - ph) * 0.65;
        ctx.beginPath(); ctx.arc(ballX - ballR + 18 - ph * 65, 1242 - ph * 55, 16 + ph * 18, 0, Math.PI * 2);
        outlined(ctx, '#FDE68A', 4);
        ctx.restore();
      }
      ctx.restore();

      // Placa segura no topo abaixo do HUD (muda de TRABALHO DE B*STA para OURO MARROM no tesouro!)
      drawTopSafeBanner(
        ctx, 540, 404, isGold ? 600 : 720, 108,
        isGold ? '#FFD400' : '#F97316',
        isGold ? 'OURO MARROM!' : 'TRABALHO DE B*STA',
        isGold ? '#FFD400' : '#FFFFFF',
        62, 0
      );
    }
  };

  // ------------------------------------------------------------- 4. ASSALTO (BESOURO RIVAL DE MASCARA + NUVEM VERDE + GOLPE DE SUMO!)
  SC.assalto = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('assalto'), pose: 'shock_closeup', expr: 'bug_eyes', dur: 0.10, ease: 'back' },
        { t: S.c('assalto', 'fede'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('assalto', 'golpe'), pose: 'flex', expr: 'scream', dur: 0.10, ease: 'back' },
        { t: S.c('assalto', 'foge'), pose: 'soar_spread', expr: 'smug', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('assalto'),
        S.c('assalto', 'besouro'),
        S.c('assalto', 'roubar'),
        S.c('assalto', 'fede'),
        S.c('assalto', 'golpe'),
        S.c('assalto', 'sumô'),
        S.c('assalto', 'foge')
      ];
    },
    hud(S, t) {
      const s0 = S.start('assalto'), tGol = S.c('assalto', 'golpe');
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: s0,
          label: 'BOLA', value: '100%', progress: 1.0, alert: t < tGol
        },
        alert: t < tGol ? { t0: s0, text: 'LADRÃO NA ÁREA!', y: 332 } : null
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('assalto'), s1 = S.end('assalto');
      const tFed = S.c('assalto', 'fede'), tGol = S.c('assalto', 'golpe'), tFog = S.c('assalto', 'foge');
      const hitNow = t >= tGol;

      // Impact Frame P&B seco no golpe de sumo!
      if (root.FX.impactFrame(ctx, t, tGol, 2)) return;

      fillScreen(ctx, vGrad(ctx, hitNow
        ? [[0, '#7F1D1D'], [0.5, '#DC2626'], [1, '#1E1B4B']]
        : [[0, '#14532D'], [0.48, '#3F6212'], [1, '#1C1917']]));

      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tGol, 1.12, eBack], [tFog, 1.04], [s1, 1.04]]),
        shake: hits(t, [{ t: s0, a: 16, d: 0.24 }, { t: tGol, a: 36, d: 0.40 }, { t: tFog, a: 18, d: 0.28 }])
      }, [
        { t: tGol, dur: 0.26, x: 580, y: 900, z: 1.24, shake: 24 }
      ]);

      ctx.save();
      applyCam(ctx, cam, t);

      if (hitNow) speedLines(ctx, 560, 920, 32, 180, 1200, '#FFD400', 0.36, t * 2.4);

      // Chao
      ctx.fillStyle = '#78350F'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Bola no centro -> Zeca arranca fugindo com ela pra esquerda/frente apos o golpe!
      const fleeK = eIn(clamp((t - tFog) / Math.max(0.35, s1 - tFog), 0, 1));
      const ballX = lerp(470, 290, fleeK);
      const ballR = 148;
      contactShadow(ctx, ballX, 1262, ballR * 0.88, 0.36);
      drawDungBall(ctx, ballX, 1255 - ballR, ballR, -fleeK * 6, t, { aura: 0.35, stink: hitNow ? 0 : 0.9 });

      // Nuvem verde estilizada "O CLIMA FEDEU!" subindo do confronto (silhueta limpa sem riscos internos!)
      if (t >= tFed - 0.14 && !hitNow) {
        const fk = eBack(clamp((t - (tFed - 0.14)) / 0.20, 0, 1));
        ctx.save(); ctx.translate(540, 575); ctx.scale(fk, fk);
        const puffs = [[-138, 12, 62], [-46, -24, 76], [62, -20, 74], [142, 12, 60], [0, 26, 78]];
        // Passo 1: contorno externo preto grosso
        ctx.fillStyle = INK;
        for (let i = 0; i < puffs.length; i++) {
          ctx.beginPath(); ctx.arc(puffs[i][0], puffs[i][1], puffs[i][2] + 8, 0, Math.PI * 2); ctx.fill();
        }
        // Passo 2: preenchimento verde limpo unificado sem linhas internas!
        ctx.fillStyle = '#84CC16';
        for (let i = 0; i < puffs.length; i++) {
          ctx.beginPath(); ctx.arc(puffs[i][0], puffs[i][1], puffs[i][2], 0, Math.PI * 2); ctx.fill();
        }
        label(ctx, 'O CLIMA FEDEU!', 0, 6, 52, '#FEF08A', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }

      // Zeca-besouro aplicando o golpe de sumo com FX.smearTrail!
      const lungeK = eOut(clamp((t - tGol) / 0.22, 0, 1));
      const zx = hitNow ? lerp(430, 415 - fleeK * 120, clamp(lungeK, 0, 1)) : 255;
      const scZ = 1.06;
      const sq = B.squashPop(t, tGol, 0.28, 0.26);
      contactShadow(ctx, zx, 1262, 130, 0.38);

      const drawHero = (c) => {
        drawZecaBeetle(c, st, {
          x: zx, y: pelvisFromFeet(1258, scZ), scale: scZ, squash: sq,
          rot: hitNow && t < tFog ? 0.18 : 0, t,
          rim: { color: '#FFD400', dir: [1, -0.3] }
        }, { beetle: true });
      };
      if (hitNow && t < tGol + 0.45) {
        root.FX.smearTrail(ctx, (c) => drawHero(c), 3, 74, 0, 0.42);
      } else {
        drawHero(ctx);
      }

      // Besouro rival de mascara bandida -> mandado VOANDO visivel no quadro durante o golpe de sumo com smearTrail!
      const flyK = clamp((t - tGol) / 0.92, 0, 1);
      const rx = hitNow ? lerp(695, 1140, eOut(flyK)) : lerp(920, 745, eBack(clamp((t - s0) / 0.26, 0, 1)));
      const ry = hitNow ? (1145 - Math.sin(flyK * Math.PI * 0.72) * 340 - flyK * 150) : 1184;
      const rRot = hitNow ? flyK * 7.0 : -0.08;
      if (!hitNow) contactShadow(ctx, rx, 1262, 118, 0.36);

      if (hitNow && flyK < 0.96) {
        root.FX.smearTrail(ctx, (c) => drawRivalBeetle(c, rx, ry, 0.96, rRot, t, true), 3, 62, -36, 0.40);
      } else if (!hitNow) {
        drawRivalBeetle(ctx, rx, ry, 0.96, rRot, t, false);
      }

      // Starburst "SUMO!!" no ponto exato do impacto!
      if (hitNow && t < tFog + 0.15) {
        const pk = eBack(clamp((t - tGol) / 0.14, 0, 1));
        ctx.save(); ctx.translate(540, 595); ctx.scale(pk, pk);
        drawStarburst(ctx, 0, 0, 14, 172, 118, '#FFD400', INK, Math.sin(t * 20) * 0.08);
        label(ctx, 'SUMÔ!!', 0, 6, 72, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 5. FATOS_INSANOS (60 C NA AREIA -> CORTE SECO VIA LACTEA GPS!)
  SC.fatos_insanos = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'idle', expr: 'smug', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'refrescar'), pose: 'flex', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'Via'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'GPS'), pose: 'point_hook', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'sessenta'),
        S.c('fatos_insanos', 'sobe'),
        S.c('fatos_insanos', 'refrescar'),
        S.c('fatos_insanos', 'Via'),
        S.c('fatos_insanos', 'Láctea'),
        S.c('fatos_insanos', 'GPS')
      ];
    },
    hud(S, t) {
      const s0 = S.start('fatos_insanos'), tVia = S.c('fatos_insanos', 'Via');
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: s0,
          label: 'CHÃO', value: '60 °C',
          progress: t < tVia ? 0.92 : 0.28, alert: t < tVia
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tSob = S.c('fatos_insanos', 'sobe'), tVia = S.c('fatos_insanos', 'Via');

      // METADE 1: AREIA VERMELHA FERVENDO (60 C) + ZECA DE OCULOS ESCUROS RELAXANDO EM CIMA DA BOLA!
      if (t < tVia - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#7F1D1D'], [0.48, '#EA580C'], [1, '#F59E0B']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.0], [tSob, 1.06, eBack], [tVia, 1.04]]),
          shake: hits(t, [{ t: tSob, a: 12, d: 0.22 }])
        }, t);

        // Sol escaldante no canto direito
        glow(ctx, 845, 515, 230, 'rgba(254,240,138,A)', 0.55);
        ctx.beginPath(); ctx.arc(845, 515, 76, 0, Math.PI * 2); outlined(ctx, '#FEF08A', 6);

        // Areia vermelha fervendo com ondas de calor subindo!
        ctx.fillStyle = '#B91C1C'; ctx.fillRect(-160, 1225, W + 320, 760);
        ctx.strokeStyle = INK; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.moveTo(-160, 1225); ctx.lineTo(W + 160, 1225); ctx.stroke();

        // Ondas de calor subindo da areia vermelha
        ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        for (let i = 0; i < 7; i++) {
          const hx = 120 + i * 140;
          const off = (t * 140 + i * 35) % 120;
          ctx.globalAlpha = clamp(1 - off / 120, 0.1, 0.78);
          ctx.beginPath();
          ctx.moveTo(hx, 1220 - off);
          ctx.quadraticCurveTo(hx - 18, 1175 - off, hx + 12, 1135 - off);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Bola gigante ancorada na areia quente servindo de ventilador natural!
        const ballR = 172, ballY = 1225 - ballR;
        contactShadow(ctx, 540, 1234, ballR * 0.92, 0.40);
        drawDungBall(ctx, 540, ballY, ballR, 0.15, t, { aura: 0.2 });

        // Zeca-besouro de oculos escuros sentado relaxando bem em cima da bola!
        const hopK = eBack(clamp((t - (tSob - 0.12)) / 0.26, 0, 1));
        const scZ = 0.92;
        const feetOnBallY = ballY - ballR + 18;
        const zy = pelvisFromFeet(feetOnBallY, scZ) - Math.sin(clamp(hopK, 0, 1) * Math.PI) * 38;
        drawZecaBeetle(ctx, st, {
          x: 540, y: zy, scale: scZ, t,
          rim: { color: '#38BDF8', dir: [0, -1] }
        }, { beetle: true, shades: true });

        // Ondinhas azuis refrescantes ao redor do Zeca no topo da bola
        ctx.strokeStyle = '#7DD3FC'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        for (const sd of [-1, 1]) {
          const wx = 540 + sd * 175;
          ctx.beginPath();
          ctx.moveTo(wx - sd * 30, 740);
          ctx.quadraticCurveTo(wx, 725 + Math.sin(t * 10) * 10, wx + sd * 40, 740);
          ctx.stroke();
        }
        ctx.restore();

        // Placa segura no topo abaixo do HUD (espaco de tela)
        drawTopSafeBanner(ctx, 540, 404, 650, 102, '#38BDF8', 'VENTILADOR NATURAL', '#7DD3FC', 56, 0);
        return;
      }

      // METADE 2 (CORTE SECO): CEU NOTURNO ESTRELADO + VIA LACTEA FORMANDO SETA GPS!
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.46, '#1E1B4B'], [1, '#0F172A']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[tVia, 1.0], [s1, 1.06, eIO]]),
        shake: 0
      }, t);

      // Estrelas cintilantes no ceu noturno
      ctx.fillStyle = '#E0F2FE';
      for (let i = 0; i < 55; i++) {
        const sx = hash(i * 19 + 5) * W;
        const sy = 260 + hash(i * 31 + 11) * 880;
        ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 3.5 + i));
        ctx.beginPath(); ctx.arc(sx, sy, 2 + (i % 3) * 1.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Faixa luminosa da VIA LACTEA atravessando o ceu e formando SETA GPS!
      ctx.save();
      const mwG = ctx.createLinearGradient(120, 400, 880, 760);
      mwG.addColorStop(0, 'rgba(168,85,247,0.45)');
      mwG.addColorStop(0.5, 'rgba(56,189,248,0.72)');
      mwG.addColorStop(1, 'rgba(255,212,0,0.92)');
      ctx.strokeStyle = mwG; ctx.lineWidth = 88; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(95, 515); ctx.quadraticCurveTo(460, 415, 765, 655); ctx.stroke();

      // Nucleo estelar brilhante da Via Lactea + ponta de seta luminosa estilo GPS!
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 14; ctx.setLineDash([24, 16]);
      ctx.beginPath(); ctx.moveTo(115, 515); ctx.quadraticCurveTo(460, 415, 765, 655); ctx.stroke();
      ctx.setLineDash([]);
      // Seta GPS gigante desenhada com brilho ciano-ouro apontando o caminho no chao!
      ctx.translate(775, 665); ctx.rotate(0.58);
      ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(-42, -52); ctx.lineTo(-18, 0); ctx.lineTo(-42, 52); ctx.closePath();
      outlined(ctx, '#22D3EE', 6);
      ctx.restore();

      // Badge GPS ancorado diretamente na trilha da Via Lactea
      rr(ctx, 290, 435, 310, 74, 18);
      ctx.fillStyle = 'rgba(11,15,25,0.92)'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#22D3EE'; ctx.stroke();
      label(ctx, 'GPS: VIA LÁCTEA', 445, 474, 38, '#22D3EE');

      // Deserto noturno + setas de rota GPS projetadas no chao!
      ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1235, W + 320, 760);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-160, 1235); ctx.lineTo(W + 160, 1235); ctx.stroke();

      // Setas luminosas GPS no chao guiando o Zeca!
      for (let i = 0; i < 3; i++) {
        const ax = 685 + i * 95 + Math.sin(t * 8) * 10;
        ctx.strokeStyle = '#22D3EE'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax - 22, 1270); ctx.lineTo(ax + 12, 1292); ctx.lineTo(ax - 22, 1314); ctx.stroke();
      }

      // Zeca-besouro apontando pra Via Lactea com a bola ao lado!
      contactShadow(ctx, 645, 1242, 128, 0.36);
      drawDungBall(ctx, 645, 1235 - 134, 134, t * 2.0, t, { aura: 0.45 });
      contactShadow(ctx, 365, 1242, 118, 0.36);
      drawZecaBeetle(ctx, st, {
        x: 365, y: pelvisFromFeet(1238, 1.0), scale: 1.0, t,
        rim: { color: '#38BDF8', dir: [0.6, -1] }
      }, { beetle: true });
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. PAYOFF (SILENCIO_PRE REAL -> ENTERRA BOLA -> JANTA A PAREDE!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'morar'), pose: 'idle', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'jantar'), pose: 'flex', expr: 'amazed', dur: 0.10, ease: 'back' },
        { t: S.c('payoff', 'parede'), pose: 'flex', expr: 'smug', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'enterrar'),
        S.c('payoff', 'bola'),
        S.c('payoff', 'morar'),
        S.c('payoff', 'casa'),
        S.c('payoff', 'jantar'),
        S.c('payoff', 'parede')
      ];
    },
    hud(S, t) {
      const s0 = S.start('payoff'), tMor = S.c('payoff', 'morar');
      const tPoll = getPollStart(S);
      if (t >= tPoll) {
        return {
          barTV: {
            badge: 'FORÇA: 1.141x', badgeT: s0,
            label: 'BOLA', value: '100%', alert: false
          }
        };
      }
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: t >= tMor ? tMor : s0,
          label: 'CASA', value: 'B*STA',
          progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tMor = S.c('payoff', 'morar'), tJan = S.c('payoff', 'jantar'), tPar = S.c('payoff', 'parede');
      const tPoll = getPollStart(S);

      // METADE 1: EMPURRANDO A BOLA PRA DENTRO DO TUNEL SUBTERRANEO!
      if (t < tMor - 0.04) {
        fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.38, '#1E293B'], [0.42, '#78350F'], [1, '#451A03']]));
        ctx.save();
        applyCam(ctx, {
          x: 540, y: 940,
          z: kf(t, [[s0, 1.0], [tMor, 1.08, eIn]]),
          shake: hits(t, [{ t: s0, a: 18, d: 0.24 }])
        }, t);

        // Superficie de terra + boca escura do tunel subterraneo descendo pro centro-direita!
        ctx.fillStyle = '#78350F'; ctx.fillRect(-160, 820, W + 320, 1180);
        ctx.strokeStyle = INK; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-160, 820); ctx.lineTo(W + 160, 820); ctx.stroke();

        // Tunel subterraneo escavado em corte transversal
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(420, 818); ctx.lineTo(790, 818);
        ctx.quadraticCurveTo(860, 1100, 740, 1340);
        ctx.lineTo(440, 1340);
        ctx.quadraticCurveTo(510, 1080, 420, 818);
        ctx.closePath();
        outlined(ctx, '#1C0A00', 8);
        ctx.restore();

        // Bola descendo para dentro do tunel subterraneo
        const digK = clamp((t - s0) / Math.max(0.4, tMor - s0), 0, 1);
        const bx = lerp(555, 610, eIO(digK));
        const by = lerp(745, 1105, eIO(digK));
        drawDungBall(ctx, bx, by, 148, digK * 4.2, t, { aura: 0.35 });

        // Zeca-besouro apoiado na superficie empurrando a bola pra dentro da toca!
        const zx = lerp(310, 385, digK);
        contactShadow(ctx, zx, 824, 112, 0.36);
        drawZecaBeetle(ctx, st, {
          x: zx, y: pelvisFromFeet(820, 0.96), scale: 0.96, rot: 0.16, t,
          rim: { color: '#FFD400', dir: [0, -1] }
        }, { beetle: true });
        ctx.restore();
        return;
      }

      // METADE 2 (CORTE SECO): INTERIOR DA CASA DE B*STA -> ZECA DE BABADOR, GARFO E FACA JANTANDO A PAREDE!
      const ateWall = t >= tJan - 0.04;
      fillScreen(ctx, vGrad(ctx, [[0, '#451A03'], [0.5, '#78350F'], [1, '#290E02']]));

      ctx.save();
      root.FX.punchIn(ctx, t, tPar, 0.26, 620, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[tMor, 1.0], [tJan, 1.06, eBack], [s1, 1.04]]),
        shake: hits(t, [{ t: tJan, a: 20, d: 0.26 }, { t: tPar, a: 28, d: 0.32 }])
      }, t);

      // Paredes curvas de terra marrom formando o interior da casa-bola!
      ctx.fillStyle = '#5C2406';
      ctx.beginPath(); ctx.ellipse(500, 930, 560, 620, 0, 0, Math.PI * 2); ctx.fill();

      // Parede marrom grossa a direita que o Zeca MORDISCA!
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(745, 360);
      ctx.lineTo(1140, 360); ctx.lineTo(1140, 1400); ctx.lineTo(745, 1400);
      if (ateWall) {
        // MARCA DE MORDIDA VISIVEL (arco dentado mordido direto na parede marrom!)
        ctx.lineTo(745, 1020);
        ctx.quadraticCurveTo(855, 995, 835, 955);
        ctx.quadraticCurveTo(885, 915, 832, 875);
        ctx.quadraticCurveTo(855, 830, 745, 810);
      }
      ctx.closePath();
      outlined(ctx, '#92400E', 9);
      // Textura de parede de estrume
      ctx.strokeStyle = '#451A03'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(920, 680, 48, 0.5, 3.2); ctx.stroke();
      ctx.beginPath(); ctx.arc(950, 1140, 56, 2.2, 5.1); ctx.stroke();
      ctx.restore();

      // Piso de terra firme da toca (acima das legendas y=1440)
      ctx.fillStyle = '#3B1404'; ctx.fillRect(-160, 1255, W + 320, 740);
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(-160, 1255); ctx.lineTo(W + 160, 1255); ctx.stroke();

      // Quadro rustico pregado fisicamente na parede do fundo com prego visivel: "CASA DE B*STA"
      if (t < tPoll) {
        ctx.save();
        ctx.translate(310, 565);
        // Cordinha e prego ancorando o quadro na parede!
        ctx.strokeStyle = '#FDE68A'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(-58, -54); ctx.lineTo(0, -92); ctx.lineTo(58, -54); ctx.stroke();
        ctx.beginPath(); ctx.arc(0, -94, 9, 0, Math.PI * 2); outlined(ctx, '#CBD5E1', 4);
        rr(ctx, -185, -56, 370, 112, 18); outlined(ctx, '#FEF3C7', 7);
        rr(ctx, -172, -44, 344, 88, 12); ctx.strokeStyle = '#92400E'; ctx.lineWidth = 5; ctx.stroke();
        label(ctx, 'CASA DE B*STA', 0, 5, 50, INK);
        ctx.restore();
      }

      // Banquinho de madeira apoiado no piso em x=455!
      rr(ctx, 395, 1165, 125, 24, 8); outlined(ctx, '#B45309', 6);
      rr(ctx, 412, 1189, 18, 68, 5); outlined(ctx, '#78350F', 5);
      rr(ctx, 484, 1189, 18, 68, 5); outlined(ctx, '#78350F', 5);

      // Zeca-besouro sentado de babador branco inclinando-se satisfeito para morder a parede!
      const leanBite = ateWall ? 0.16 + Math.sin(t * 22) * 0.04 : 0;
      const zx = ateWall ? 545 : 465;
      const scZ = 1.02;
      const sq = B.squashPop(t, tPar, 0.28, 0.22);
      drawZecaBeetle(ctx, st, {
        x: zx, y: pelvisFromFeet(1248, scZ), scale: scZ, squash: sq, rot: leanBite, t,
        rim: { color: '#FEF08A', dir: [-0.8, -0.5] }
      }, { beetle: true, bib: true });

      // Mesinha de madeira ancorada no piso (y=1255) com prato branco na frente do Zeca!
      rr(ctx, 515, 1118, 224, 28, 10); outlined(ctx, '#D97706', 6);
      rr(ctx, 536, 1146, 22, 110, 6); outlined(ctx, '#92400E', 6);
      rr(ctx, 696, 1146, 22, 110, 6); outlined(ctx, '#92400E', 6);
      // Prato pousado na mesa
      ctx.beginPath(); ctx.ellipse(628, 1114, 58, 14, 0, 0, Math.PI * 2); outlined(ctx, '#F8FAFC', 5);

      // Garfo e faca prateados fisicamente ancorados nas palmas das maos do Zeca!
      const forkX = zx - 108, forkY = 988;
      const knifeX = zx + 106, knifeY = 982;
      // Garfo na mao esquerda
      ctx.save(); ctx.translate(forkX, forkY); ctx.rotate(-0.18);
      ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, 36); ctx.lineTo(0, -56); ctx.stroke();
      ctx.strokeStyle = '#E2E8F0'; ctx.lineWidth = 7; ctx.stroke();
      // Dentes do garfo
      ctx.strokeStyle = INK; ctx.lineWidth = 7;
      for (const tx of [-12, 0, 12]) {
        ctx.beginPath(); ctx.moveTo(tx, -52); ctx.lineTo(tx, -82); ctx.stroke();
      }
      ctx.restore();
      // Faca na mao direita
      ctx.save(); ctx.translate(knifeX, knifeY); ctx.rotate(0.24);
      ctx.beginPath(); ctx.moveTo(-6, 34); ctx.lineTo(-6, -80); ctx.quadraticCurveTo(18, -68, 14, -18); ctx.lineTo(8, 34); ctx.closePath();
      outlined(ctx, '#E2E8F0', 5);
      ctx.restore();

      // Migalhas + starburst "NHAC!" na mordida da parede!
      if (ateWall && t < tPoll) {
        for (let i = 0; i < 6; i++) {
          const ph = ((t * 3.5 + i * 0.16) % 1);
          ctx.beginPath();
          ctx.arc(765 - ph * (45 + i * 18), 920 + (i - 2.5) * 26 + ph * 65, 8, 0, Math.PI * 2);
          outlined(ctx, '#B45309', 3.5);
        }
        const bk = eBack(clamp((t - tJan) / 0.16, 0, 1));
        ctx.save(); ctx.translate(650, 695); ctx.scale(bk, bk);
        drawStarburst(ctx, 0, 0, 12, 134, 92, '#FFD400', INK, 0.08);
        label(ctx, 'NHAC!', 0, 5, 58, '#DC2626', 'center', HUD.FONT_CAPTION);
        ctx.restore();
      }
      ctx.restore();

      // Durante a pausa silenciosa pos-payoff (t >= tPoll), os 2 cards mudos 1 vs 2 ja entram limpos!
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, S.c('fecho_enquete', 'superforça'));
      }
    }
  };

  // ------------------------------------------------------------- 7. FECHO_ENQUETE (ZECA SOBRANCELHA + BICEPS + BOLA + ENQUETE 1 VS 2 >= 2.8s!)
  SC.fecho_enquete = {
    transition: 'cut',
    pollRange(S) {
      return { t0: getPollStart(S), t1: S.end('fecho_enquete') };
    },
    keys(S) {
      return [
        { t: S.start('fecho_enquete'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'vida'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'superforça'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'Toparia'),
        S.c('fecho_enquete', 'vida'),
        S.c('fecho_enquete', 'pela'),
        S.c('fecho_enquete', 'superforça')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FORÇA: 1.141x', badgeT: S.start('fecho_enquete'),
          label: 'BOLA', value: '100%', alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_enquete'), s1 = S.end('fecho_enquete');
      const tVid = S.c('fecho_enquete', 'vida'), tSup = S.c('fecho_enquete', 'superforça');
      const tPoll = getPollStart(S);

      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#3B0764'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#FFD400', 0.22, t * 0.9);

      // Piso firme para ancorar Zeca-besouro e a bola lado a lado (sem nada flutuando!)
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();

      // Cards mudos da enquete 1 vs 2 na zona segura (100% continuos desde tPoll -> >= 2.8s!)
      drawSilentPollCards(ctx, t, tPoll, tSup);

      // Zeca-besouro olhando direto pra camera levantando a sobrancelha + braco musculoso de um lado e a bola do outro!
      const sq = B.squashPop(t, tVid, 0.24, 0.14) * B.squashPop(t, tSup, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tSup, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tSup, a: 12, d: 0.24 }])
      }, t);

      // Bola gigante apoiada no piso a esquerda do Zeca
      const ballR = 128;
      contactShadow(ctx, 215, 1270, ballR * 0.88, 0.40);
      drawDungBall(ctx, 215, 1266 - ballR, ballR, t * 0.8, t, { aura: 0.55 });

      // Zeca-besouro no centro-direita flexionando o braco musculoso (com brilho de biceps na direita!)
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZecaBeetle(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#FFD400', dir: [0, -1] }
      }, { beetle: true });

      // Brilho de forca piscando diretamente no braco musculoso flexionado a direita do Zeca!
      drawSparkle(ctx, zx + 115, 1020 + Math.sin(t * 10) * 6, 24, '#FFD400');
      drawSparkle(ctx, zx + 148, 1068 - Math.sin(t * 12) * 6, 16, '#22D3EE');
      ctx.restore();
    }
  };

  root.SCENES = SC;
})(typeof window !== 'undefined' ? window : globalThis);
