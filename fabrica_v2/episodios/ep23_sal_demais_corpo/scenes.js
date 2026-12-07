/*
 * ep23_sal_demais_corpo/scenes.js : "E se voce virasse um saleiro humano?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 63 palavras,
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



  /** Saleiro gigante: corpo branco, tampa de metal com furinhos e graos caindo. */
  function drawSaltShaker(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    // Graos de sal caindo da tampa (deterministicos)
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 8; i++) {
      const ph = ((t * 0.8 - i * 0.13) % 1 + 1) % 1;
      const gx = -60 + hash(i * 7) * 120;
      const gy = -190 + ph * 260;
      ctx.globalAlpha = 0.95 * (1 - ph * 0.5);
      ctx.beginPath(); ctx.arc(gx, gy, 5 + hash(i * 13) * 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Corpo do saleiro
    rr(ctx, -70, -120, 140, 240, 26);
    outlined(ctx, '#FFFFFF', 7);
    // Rotulo
    label(ctx, 'SAL', 0, 30, 52, '#EF4444');
    // Tampa de metal com furinhos
    rr(ctx, -78, -170, 156, 58, 16);
    outlined(ctx, '#94A3B8', 7);
    ctx.fillStyle = INK;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(-52 + i * 26, -141, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  /** Celulas secando: circulos murchos com rugas, flutuando ao redor do Zeca. */
  function drawDryCells(ctx, cx, cy, t) {
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + 0.6;
      const r = 300 + hash(i * 31) * 120;
      const x = cx + Math.cos(ang) * r * 0.9;
      const y = cy - 260 + Math.sin(ang) * 180 + Math.sin(t * 2 + i) * 10;
      const s = 0.5 + hash(i * 17) * 0.4;
      ctx.save();
      ctx.translate(x, y); ctx.scale(s, s);
      ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2);
      outlined(ctx, '#F59E0B', 5);
      ctx.strokeStyle = '#B45309'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-22, -8); ctx.quadraticCurveTo(0, 6, 22, -10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-18, 14); ctx.quadraticCurveTo(4, 2, 20, 16); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  /** Copo vazio com X vermelho: a agua nao chega. */
  function drawEmptyGlass(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-55, -110); ctx.lineTo(55, -110); ctx.lineTo(42, 110); ctx.lineTo(-42, 110); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-70, -130); ctx.lineTo(70, 130); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(70, -130); ctx.lineTo(-70, 130); ctx.stroke();
    ctx.restore();
  }

  /** Sino de alarme vermelho tocando. */
  function drawAlarmBell(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    const wob = Math.sin(t * 14) * 0.12;
    ctx.rotate(wob);
    ctx.beginPath();
    ctx.moveTo(0, -110);
    ctx.quadraticCurveTo(90, -100, 95, 10);
    ctx.quadraticCurveTo(96, 60, 70, 60);
    ctx.lineTo(-70, 60);
    ctx.quadraticCurveTo(-96, 60, -95, 10);
    ctx.quadraticCurveTo(-90, -100, 0, -110);
    ctx.closePath();
    outlined(ctx, '#EF4444', 7);
    ctx.beginPath(); ctx.arc(0, -118, 16, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 5);
    ctx.beginPath(); ctx.arc(0, 82, 22, 0, Math.PI * 2); outlined(ctx, '#F59E0B', 5);
    ctx.restore();
    // Ondas do alarme
    ctx.save();
    ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 8; ctx.lineCap = 'round';
    for (let i = 0; i < 2; i++) {
      const ph = ((t * 1.1 - i * 0.4) % 1 + 1) % 1;
      ctx.globalAlpha = 0.9 * (1 - ph);
      ctx.beginPath(); ctx.arc(x, y, 130 + ph * 90, -0.7, 0.7); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 130 + ph * 90, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke();
    }
    ctx.restore();
  }

  /** Copo de agua cheio, pronto para beber. */
  function drawFullGlass(ctx, x, y, s, t) {
    ctx.save();
    ctx.translate(x, y); ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-55, -110); ctx.lineTo(55, -110); ctx.lineTo(42, 110); ctx.lineTo(-42, 110); ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.lineWidth = 7; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-48, -70); ctx.lineTo(48, -70); ctx.lineTo(38, 100); ctx.lineTo(-38, 100); ctx.closePath();
    ctx.fillStyle = '#38BDF8'; ctx.fill();
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'TACA SAL EM TUDO?');
    label(ctx, 'TACA SAL EM TUDO?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: TACO SAL EM TUDO -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: TACO SAL EM TUDO');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'TACO SAL', 0, 40, 44, '#FFD400');
    label(ctx, 'EM TUDO', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: COMIDA LEVE -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: COMIDA LEVE');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'COMIDA', 0, 40, 44, '#FCA5A5');
    label(ctx, 'LEVE', 0, 94, 44, '#FFFFFF');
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


  // ------------------------------------------------------------- 1. GANCHO (EXAGEROU NO SAL + CELULAS SECANDO NO FRAME 0!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'exagerou'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'células'), pose: 'crouch_charge', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('gancho', 'secar'), pose: 'look_down', expr: 'dizzy', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'exagerou'),
        S.c('gancho', 'células'),
        S.c('gancho', 'secar')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'SAL DEMAIS', badgeT: S.start('gancho'),
          label: 'CELULAS', value: 'SECANDO', progress: 0.9, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tExa = S.c('gancho', 'exagerou'), tCel = S.c('gancho', 'células'), tSec = S.c('gancho', 'secar');
      if (root.FX.impactFrame(ctx, t, tCel, 2)) return;
      drawRoom(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tExa, 1.0], [tCel, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tCel, a: 30, d: 0.34 }])
      }, [
        { t: tCel, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Zeca no centro, olhos arregalados: o sal exagerado secou as celulas
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tCel, 0.32, 0.28);
      contactShadow(ctx, zx, 1268, 130, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#FFD400', dir: [1, -0.4] }
      });
      // Saleiro gigante surge quando as celulas comecam a secar
      const shK = eBack(clamp((t - (tCel - 0.1)) / 0.22, 0, 1));
      if (shK > 0.05) {
        drawSaltShaker(ctx, 540, 700, Math.max(0.05, shK) * 1.0, t);
      }
      // Celulas secando flutuando ao redor
      drawDryCells(ctx, 540, 960, t);
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 860, 126, '#FFD400', 'SUAS CELULAS SECANDO!', '#FFD400', 54, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (BOCA SECA + A AGUA NAO CHEGA!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'sente'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'sede'), pose: 'freezing_hug', expr: 'dizzy', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'chega'), pose: 'shrug_question', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'sente'),
        S.c('pressao', 'sede'),
        S.c('pressao', 'chega')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'BOCA SECA', badgeT: S.start('pressao'),
          label: 'AGUA', value: 'ZERO', progress: 0.1, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tSen = S.c('pressao', 'sente'), tChe = S.c('pressao', 'chega');
      drawRoom(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tChe, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tChe, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tSen, a: 22, d: 0.28 }, { t: tChe, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);
      // Zeca com a boca seca, copo vazio ao lado
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tChe, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      // Copo vazio com X vermelho: a agua nao chega
      drawEmptyGlass(ctx, 830, 1060, 1.0, t);
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'A AGUA NAO CHEGA!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (VIRA UVA-PASSA + O CORPO DISPARA O ALARME!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'vira'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'alarme'), pose: 'jump_up', expr: 'scream', dur: 0.12, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'vira'),
        S.c('caos_social', 'alarme')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'UVA-PASSA!', badgeT: S.start('caos_social'),
          label: 'CORPO', value: 'ALARME', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tVir = S.c('caos_social', 'vira'), tAla = S.c('caos_social', 'alarme');
      drawRoom(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tAla, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tVir, a: 20, d: 0.28 }, { t: tAla, a: 22, d: 0.3 }])
      }, t);
      const zx = 560, scZ = 1.06;
      const sq = B.squashPop(t, tVir, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 140, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      // Uva-passa murcha: celulas secas flutuando e o alarme tocando
      drawDryCells(ctx, 540, 960, t);
      const alK = eBack(clamp((t - (tAla - 0.08)) / 0.2, 0, 1));
      if (alK > 0.05) {
        drawAlarmBell(ctx, 540, 640, Math.max(0.05, alK), t);
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'VIRA UVA-PASSA!', '#FFFFFF', 66, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (O CORPO PUXA AGUA DAS CELULAS PRA DILUIR O SAL!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'corpo'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'células'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'sal'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'corpo'),
        S.c('fatos_insanos', 'células'),
        S.c('fatos_insanos', 'sal')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'PUXA AGUA', badgeT: S.start('fatos_insanos'),
          label: 'CELULAS', value: 'SECAS', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tCor = S.c('fatos_insanos', 'corpo'), tCel = S.c('fatos_insanos', 'células'), tSal = S.c('fatos_insanos', 'sal');
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#0C4A6E'], [1, '#082F49']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSal, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tCel, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: celula murcha puxa agua para diluir o sal
      const flow = clamp((t - tCor) / Math.max(0.5, tSal - tCor), 0, 1);
      // Celula murcha (voce, secando)
      ctx.save();
      ctx.translate(300, 980);
      ctx.beginPath(); ctx.arc(0, 0, 120, 0, Math.PI * 2);
      outlined(ctx, '#F59E0B', 7);
      ctx.beginPath(); ctx.arc(-30, -20, 26, 0, Math.PI * 2); ctx.fillStyle = '#B45309'; ctx.fill();
      ctx.beginPath(); ctx.arc(34, 30, 20, 0, Math.PI * 2); ctx.fillStyle = '#B45309'; ctx.fill();
      ctx.restore();
      label(ctx, 'CELULA', 300, 980, 38, '#FFFFFF');
      label(ctx, 'MURCHA', 300, 1160, 38, '#FFFFFF');
      // Seta para a gota de agua
      ctx.strokeStyle = '#38BDF8'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(450, 980); ctx.lineTo(620, 980); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(590, 950); ctx.lineTo(640, 980); ctx.lineTo(590, 1010); ctx.closePath();
      outlined(ctx, '#38BDF8', 6);
      // Gota de agua (o corpo puxa agua das celulas)
      const dropK = eBack(clamp(flow, 0, 1));
      ctx.save(); ctx.translate(800, 980); ctx.scale(Math.max(0.05, dropK), Math.max(0.05, dropK));
      ctx.beginPath();
      ctx.moveTo(0, -130);
      ctx.quadraticCurveTo(110, 0, 90, 70);
      ctx.quadraticCurveTo(60, 130, 0, 130);
      ctx.quadraticCurveTo(-60, 130, -90, 70);
      ctx.quadraticCurveTo(-110, 0, 0, -130);
      ctx.closePath();
      outlined(ctx, '#38BDF8', 7);
      ctx.restore();
      label(ctx, 'AGUA', 800, 980, 38, '#FFFFFF');
      label(ctx, 'DILUI O SAL', 800, 1160, 34, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 540, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#38BDF8', 'O CORPO PUXA AGUA!', '#FFFFFF', 54, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + BEBE AGUA E O SAL DESCE!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'bebe'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'hora'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'bebe'),
        S.c('payoff', 'sal'),
        S.c('payoff', 'hora')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'AGUA CHEGOU', badgeT: S.start('payoff'),
          label: 'SAL', value: 'DESCEU', progress: 1.0, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tBeb = S.c('payoff', 'bebe'), tHor = S.c('payoff', 'hora');
      drawRoom(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tBeb, 1.04], [tHor, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tHor, a: 28, d: 0.36 }])
      }, [
        { t: tHor, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tHor, 0.3, 0.26);
      contactShadow(ctx, zx, 1268, 132, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#84CC16', dir: [0, -1] }
      });
      // Copo de agua cheio na mao do Zeca, o sal desce na mesma hora
      const glK = eBack(clamp((t - (tBeb - 0.08)) / 0.2, 0, 1));
      if (glK > 0.05) {
        drawFullGlass(ctx, 800, 1060, Math.max(0.05, glK), t);
      }
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'O SAL DESCEU!', '#FFFFFF', 70, 0);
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
        { t: S.c('fecho_enquete', 'exagerou'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'sal'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'exagerou'),
        S.c('fecho_enquete', 'sal')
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
      const tExa = S.c('fecho_enquete', 'exagerou'), tSal = S.c('fecho_enquete', 'sal');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#3B0764'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#FFD400', 0.22, t * 0.9);
      // Piso firme para ancorar o Zeca
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, tSal);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tExa, 0.24, 0.14) * B.squashPop(t, tSal, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tSal, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tSal, a: 12, d: 0.24 }])
      }, t);
      const zx = 540;
      glow(ctx, zx, 1085, 225, 'rgba(255,212,0,A)', 0.28);
      contactShadow(ctx, zx, 1270, 122, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, 0.88), scale: 0.88, squash: sq, t,
        lipSync: { seg: 'fecho_enquete' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      ctx.restore();
    }
  };

  root.SCENES = SC;

})(typeof window !== 'undefined' ? window : globalThis);
