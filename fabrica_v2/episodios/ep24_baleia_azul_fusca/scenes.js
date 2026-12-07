/*
 * ep24_baleia_azul_fusca/scenes.js : "E se voce virasse uma baleia azul?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 65 palavras,
 * Frame 0.0s no Caos, HUD TV-First, props 100% ancorados, silencio_pre real,
 * enquete visual muda 1 vs 2 com entrada instantanea no fecho_enquete,
 * loop invisivel: fecho emenda no gancho).
 *
 * Estrutura copiada de fabrica_v2/episodios/ep17_sangue_azul/scenes.js:
 * mesmo IIFE, mesmos helpers, mesmo contrato SC (transition, keys, ev, hud,
 * draw) e mesmo root.SCENES = SC. Sem imports novos, sem aleatoriedade,
 * sem relogio, zero emojis, zero travessoes.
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

  // ===================================================================== PROPS E CENARIO DO QUARTO

  /** Quarto claro: parede azul, janela com sol, quadro e piso de madeira. */
  function drawRoom(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#E0F2FE'], [0.55, '#BAE6FD'], [1, '#7DD3FC']]));
    // Janela com sol
    ctx.fillStyle = '#FFFFFF';
    rr(ctx, 90, 180, 260, 300, 18); ctx.fill();
    ctx.fillStyle = '#38BDF8';
    rr(ctx, 106, 196, 228, 268, 12); ctx.fill();
    ctx.beginPath(); ctx.arc(280, 260, 34, 0, Math.PI * 2);
    ctx.fillStyle = '#FDE047'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    // Quadro na parede
    ctx.fillStyle = '#F59E0B';
    rr(ctx, 730, 200, 260, 200, 14); ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
    label(ctx, 'ZECA', 860, 300, 52, '#FFFFFF');
    // Piso de madeira
    ctx.fillStyle = '#D6A05A'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#0EA5E9'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Zeca via engine Beto.draw, com pose e expressao vindas de st (track). */
  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }



  /** Oceano: gradiente azul, ondas na superficie, raios de luz e bolhas. */
  function drawOcean(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#7DD3FC'], [0.4, '#0EA5E9'], [1, '#0C4A6E']]));
    // Raios de luz descendo da superficie
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 4; i++) {
      const x = 120 + i * 260 + Math.sin(t * 0.5 + i) * 20;
      ctx.beginPath();
      ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 200, 900); ctx.lineTo(x + 60, 900);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    // Ondas da superficie
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 40) {
        const y = 120 + i * 60 + Math.sin(x * 0.01 + t * 1.4 + i * 2) * 16;
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Bolhas subindo (deterministicas)
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < 10; i++) {
      const ph = ((t * 0.25 + i * 0.11) % 1 + 1) % 1;
      const bx = 60 + hash(i * 29) * 960;
      const by = 1500 - ph * 1300;
      ctx.beginPath(); ctx.arc(bx, by, 6 + hash(i * 41) * 10, 0, Math.PI * 2); ctx.fill();
    }
    // Fundo do mar
    ctx.fillStyle = '#FDE68A'; ctx.fillRect(-160, 1500, W + 320, 420);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1500); ctx.lineTo(W + 160, 1500); ctx.stroke();
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#0EA5E9'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Coracao em forma de Fusca: coracao vermelho com rodas e janelinha. */
  function drawFuscaHeart(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    const beat = 1 + 0.08 * Math.sin(t * 4);
    ctx.scale(beat, beat);
    // Corpo do coracao
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.bezierCurveTo(-190, -10, -150, -160, -60, -160);
    ctx.bezierCurveTo(-15, -160, 0, -120, 0, -100);
    ctx.bezierCurveTo(0, -120, 15, -160, 60, -160);
    ctx.bezierCurveTo(150, -160, 190, -10, 0, 130);
    ctx.closePath();
    outlined(ctx, '#EF4444', 8);
    // Janelinha do Fusca no lobo esquerdo
    rr(ctx, -110, -140, 80, 52, 12);
    ctx.fillStyle = '#BAE6FD'; ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    // Rodas do Fusca embaixo
    ctx.beginPath(); ctx.arc(-70, 118, 34, 0, Math.PI * 2); outlined(ctx, '#111827', 6);
    ctx.beginPath(); ctx.arc(70, 118, 34, 0, Math.PI * 2); outlined(ctx, '#111827', 6);
    ctx.beginPath(); ctx.arc(-70, 118, 12, 0, Math.PI * 2); ctx.fillStyle = '#E5E7EB'; ctx.fill();
    ctx.beginPath(); ctx.arc(70, 118, 12, 0, Math.PI * 2); ctx.fillStyle = '#E5E7EB'; ctx.fill();
    ctx.restore();
  }

  /** Baleia azul de boca aberta engolindo o cardume. */
  function drawWhale(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    // Corpo da baleia
    ctx.beginPath();
    ctx.ellipse(0, 0, 330, 150, 0, 0, Math.PI * 2);
    outlined(ctx, '#3B82F6', 8);
    // Barriga clara
    ctx.beginPath();
    ctx.ellipse(0, 60, 260, 80, 0, 0, Math.PI);
    ctx.fillStyle = '#DBEAFE'; ctx.fill();
    // Cauda
    ctx.beginPath();
    ctx.moveTo(-300, -20); ctx.quadraticCurveTo(-420, -110, -440, -40);
    ctx.quadraticCurveTo(-400, -10, -330, 20);
    ctx.closePath();
    outlined(ctx, '#3B82F6', 7);
    // Boca aberta (lado direito) com o cardume entrando
    ctx.beginPath();
    ctx.ellipse(250, 40, 110, 70, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#7F1D1D'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.stroke();
    // Peixinhos do cardume (deterministicos, nadando para a boca)
    ctx.fillStyle = '#FDE047';
    for (let i = 0; i < 7; i++) {
      const fx = 420 - ((t * 60 + i * 70) % 260);
      const fy = 40 + (hash(i * 43) - 0.5) * 90;
      ctx.beginPath(); ctx.ellipse(fx, fy, 26, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(fx - 24, fy); ctx.lineTo(fx - 40, fy - 12); ctx.lineTo(fx - 40, fy + 12); ctx.closePath(); ctx.fill();
    }
    // Olho
    ctx.beginPath(); ctx.arc(180, -70, 16, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    // Jato de agua no dorso
    ctx.strokeStyle = '#BAE6FD'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-40, -150); ctx.quadraticCurveTo(-60, -260, -20, -300); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-40, -150); ctx.quadraticCurveTo(-20, -260, 30, -290); ctx.stroke();
    ctx.restore();
  }

  /** Elefante simples de perfil para o diagrama dos fatos. */
  function drawElephant(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    // Corpo
    ctx.beginPath(); ctx.ellipse(0, 0, 130, 95, 0, 0, Math.PI * 2);
    outlined(ctx, '#9CA3AF', 7);
    // Cabeca e tromba
    ctx.beginPath(); ctx.arc(120, -30, 62, 0, Math.PI * 2);
    outlined(ctx, '#9CA3AF', 7);
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(170, -10); ctx.quadraticCurveTo(200, 40, 175, 90); ctx.stroke();
    // Orelha
    ctx.beginPath(); ctx.ellipse(80, -60, 34, 44, -0.4, 0, Math.PI * 2);
    outlined(ctx, '#D1D5DB', 6);
    // Pernas
    ctx.fillStyle = '#9CA3AF';
    ctx.fillRect(-95, 70, 34, 80); ctx.fillRect(-20, 80, 34, 70);
    ctx.fillRect(45, 80, 34, 70); ctx.fillRect(95, 70, 34, 80);
    // Olho
    ctx.beginPath(); ctx.arc(140, -50, 9, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'TOPARIA SER GIGANTE?');
    label(ctx, 'TOPARIA SER GIGANTE?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: TOPO SER GIGANTE -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: TOPO SER GIGANTE');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'TOPO SER', 0, 40, 44, '#FFD400');
    label(ctx, 'GIGANTE', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: PREFIRO TERRA FIRME -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: PREFIRO TERRA FIRME');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'PREFIRO', 0, 40, 44, '#FCA5A5');
    label(ctx, 'TERRA FIRME', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // Selo central "OU"
    ctx.save();
    ctx.beginPath(); ctx.arc(477, 610, 34, 0, Math.PI * 2); outlined(ctx, '#FFD400', 6);
    label(ctx, 'OU', 477, 613, 36, INK);
    ctx.restore();
  }

  /** Entrada instantanea: a enquete comeca exatamente em S.start('fecho_enquete'). */
  function getPollStart(S) {
    return S.start('fecho_enquete');
  }


  // ===================================================================== CENAS (6 SEGMENTOS)
  const SC = {};


  // ------------------------------------------------------------- 1. GANCHO (VIROU BALEIA AZUL + CORACAO E UM FUSCA NO FRAME 0!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'virou'), pose: 'super_launch', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'baleia'), pose: 'soar_spread', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('gancho', 'Fusca'), pose: 'flex', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'virou'),
        S.c('gancho', 'baleia'),
        S.c('gancho', 'Fusca')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'VIROU BALEIA', badgeT: S.start('gancho'),
          label: 'CORACAO', value: 'FUSCA', progress: 0.9, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tVir = S.c('gancho', 'virou'), tBal = S.c('gancho', 'baleia'), tFus = S.c('gancho', 'Fusca');
      if (root.FX.impactFrame(ctx, t, tBal, 2)) return;
      drawOcean(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tVir, 1.0], [tBal, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tBal, a: 30, d: 0.34 }])
      }, [
        { t: tBal, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Zeca no centro, flutuando gigante no mar
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tBal, 0.32, 0.28);
      contactShadow(ctx, zx, 1500, 150, 0.22);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#38BDF8', dir: [1, -0.4] }
      });
      // Coracao em forma de Fusca surge quando ele vira baleia
      const fhK = eBack(clamp((t - (tFus - 0.1)) / 0.22, 0, 1));
      if (fhK > 0.05) {
        drawFuscaHeart(ctx, 540, 640, Math.max(0.05, fhK) * 0.85, t);
      }
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 880, 126, '#EF4444', 'CORACAO E UM FUSCA!', '#FFFFFF', 54, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (NADA NO MAR + TODO MUNDO CABE NA SOMBRA!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'soar_spread', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'nada'), pose: 'soar_spread', expr: 'focus', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'sombra'), pose: 'look_down', expr: 'amazed', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'nada'),
        S.c('pressao', 'sombra')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'NA SOMBRA', badgeT: S.start('pressao'),
          label: 'MAR', value: 'GIGANTE', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tNad = S.c('pressao', 'nada'), tSom = S.c('pressao', 'sombra');
      drawOcean(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tSom, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSom, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tNad, a: 22, d: 0.28 }, { t: tSom, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#38BDF8', 0.26, t * 1.1);
      // Sombra gigante no fundo do mar: todo mundo cabe nela
      ctx.save();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#082F49';
      ctx.beginPath(); ctx.ellipse(540, 1500, 460, 60, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#FDE047';
      for (let i = 0; i < 6; i++) {
        const fx = 220 + i * 120 + Math.sin(t * 1.2 + i) * 14;
        ctx.beginPath(); ctx.ellipse(fx, 1490, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
      }
      // Zeca nadando por cima da propria sombra gigante
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tSom, 0.28, 0.22);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#38BDF8', dir: [0, -1] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 880, 126, '#0EA5E9', 'TODO MUNDO NA SOMBRA!', '#FFFFFF', 52, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (ABRE A BOCA + ENGOLIU O CARDUME SEM MASTIGAR!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'abre'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'cardume'), pose: 'flex', expr: 'bug_eyes', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'mastigar'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'abre'),
        S.c('caos_social', 'cardume'),
        S.c('caos_social', 'mastigar')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'ENGOLIU!', badgeT: S.start('caos_social'),
          label: 'CARDUME', value: 'INTEIRO', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tAbr = S.c('caos_social', 'abre'), tCar = S.c('caos_social', 'cardume');
      drawOcean(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tCar, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tAbr, a: 20, d: 0.28 }, { t: tCar, a: 22, d: 0.3 }])
      }, t);
      // Baleia de boca aberta engolindo o cardume inteiro
      const whK = eBack(clamp((t - (tAbr - 0.08)) / 0.2, 0, 1));
      drawWhale(ctx, 540, 900, Math.max(0.05, whK) * 0.95, t);
      // Zeca pequeno apontando a baleia no canto inferior
      const zx = 880, scZ = 0.7;
      const sq = B.squashPop(t, tAbr, 0.28, 0.22);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#FDE047', dir: [0, -1] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 880, 126, '#84CC16', 'ENGOLIU O CARDUME!', '#FFFFFF', 54, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (CORACAO BATE 2X + LINGUA PESA COMO UM ELEFANTE!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'coração'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'língua'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'elefante'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'coração'),
        S.c('fatos_insanos', 'língua'),
        S.c('fatos_insanos', 'elefante')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: '2X POR MINUTO', badgeT: S.start('fatos_insanos'),
          label: 'LINGUA', value: 'ELEFANTE', progress: 0.7, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tCor = S.c('fatos_insanos', 'coração'), tLin = S.c('fatos_insanos', 'língua'), tEle = S.c('fatos_insanos', 'elefante');
      fillScreen(ctx, vGrad(ctx, [[0, '#020617'], [0.5, '#0C4A6E'], [1, '#082F49']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tEle, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tLin, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: coracao-Fusca bate 2x por minuto, lingua pesa como elefante
      const flow = clamp((t - tCor) / Math.max(0.5, tEle - tCor), 0, 1);
      // Coracao em forma de Fusca (voce, o motor)
      drawFuscaHeart(ctx, 300, 950, 0.55, t);
      label(ctx, 'CORACAO', 300, 980, 38, '#FFFFFF');
      label(ctx, '2X POR MIN', 300, 1160, 38, '#FFFFFF');
      // Seta para o elefante
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(470, 980); ctx.lineTo(620, 980); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(590, 950); ctx.lineTo(640, 980); ctx.lineTo(590, 1010); ctx.closePath();
      outlined(ctx, '#38BDF8', 6);
      // Elefante (o peso da lingua)
      const elK = eBack(clamp(flow, 0, 1));
      drawElephant(ctx, 800, 980, Math.max(0.05, elK) * 0.85, t);
      label(ctx, 'LINGUA', 800, 980, 38, '#FFFFFF');
      label(ctx, 'PESA ELEFANTE', 800, 1160, 34, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 540, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'CORACAO BATE 2X!', '#FFFFFF', 60, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + DORME COM MEIO CEREBRO E ACORDA GIGANTE!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'dorme'), pose: 'freezing_hug', expr: 'freezing', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'gigante'), pose: 'super_launch', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'dorme'),
        S.c('payoff', 'cérebro'),
        S.c('payoff', 'gigante')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'MEIO CEREBRO', badgeT: S.start('payoff'),
          label: 'SONO', value: 'GIGANTE', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tDor = S.c('payoff', 'dorme'), tGig = S.c('payoff', 'gigante');
      drawOcean(ctx, t, { shake: 8 });
      // Noite no mar: escurece para o Zeca dormir
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#020617'; ctx.fillRect(0, 0, W, H); ctx.restore();
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tDor, 1.04], [tGig, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tGig, a: 28, d: 0.36 }])
      }, [
        { t: tGig, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tGig, 0.3, 0.26);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#38BDF8', dir: [0, -1] }
      });
      // Z de sono subindo (dorme com meio cerebro)
      for (let i = 0; i < 3; i++) {
        const zy = 760 - ((t * 50 + i * 90) % 320);
        ctx.save();
        ctx.globalAlpha = 0.9 - (760 - zy) / 400;
        label(ctx, 'Z', 660 + i * 40, zy, 52 + i * 10, '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 880, 126, '#38BDF8', 'DORME MEIO CEREBRO!', '#FFFFFF', 52, 0);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 6. FECHO_ENQUETE (ENQUETE MUDA 1 VS 2 INSTANTANEA + LOOP INVISIVEL!)
  SC.fecho_enquete = {
    transition: 'cut',
    pollRange(S) {
      return { t0: getPollStart(S), t1: S.end('fecho_enquete') };
    },
    keys(S) {
      return [
        { t: S.start('fecho_enquete'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'virou'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'baleia'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'virou'),
        S.c('fecho_enquete', 'baleia')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'E AGORA?', badgeT: S.start('fecho_enquete'),
          label: 'ENQUETE', value: '1 OU 2', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fecho_enquete'), s1 = S.end('fecho_enquete');
      const tVir = S.c('fecho_enquete', 'virou'), tBal = S.c('fecho_enquete', 'baleia');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#082F49'], [0.48, '#0C4A6E'], [1, '#020617']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#38BDF8', 0.22, t * 0.9);
      // Fundo do mar firme para ancorar o Zeca
      ctx.fillStyle = '#082F49'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, tBal);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tVir, 0.24, 0.14) * B.squashPop(t, tBal, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tBal, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tBal, a: 12, d: 0.24 }])
      }, t);
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(56,189,248,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#38BDF8', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;

})(typeof window !== 'undefined' ? window : globalThis);
