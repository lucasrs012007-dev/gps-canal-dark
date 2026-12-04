/*
 * ep19_dentes_infinitos/scenes.js : "E se seus dentes nunca mais parassem de crescer, igual castor?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 62 palavras,
 * Frame 0.0s no Caos, HUD TV-First, props 100% ancorados, silencio_pre real,
 * enquete visual muda 1 vs 2 com entrada instantanea no fecho_enquete,
 * loop invisivel: fecho emenda no gancho).
 *
 * Estrutura copiada de fabrica_v2/episodios/ep14_rola_bosta/scenes.js:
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

  // ===================================================================== PROPS E CENARIO DO BANHEIRO

  /** Banheiro de casa: azulejos claros, espelho grande, pia ancorada na parede e piso firme. */
  function drawBathroom(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#E0F2FE'], [0.5, '#BAE6FD'], [1, '#0369A1']]));
    // Azulejos
    ctx.strokeStyle = 'rgba(11,15,25,0.25)'; ctx.lineWidth = 3;
    for (let y = 200; y < 1260; y += 130) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }
    for (let x = 0; x < W; x += 130) {
      ctx.beginPath(); ctx.moveTo(x, 180); ctx.lineTo(x, 1260); ctx.stroke();
    }
    // Espelho grande ancorado na parede
    ctx.fillStyle = '#F0FDFA'; ctx.fillRect(180, 220, 720, 620);
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(180, 220, 720, 620);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(260, 780); ctx.lineTo(420, 280); ctx.stroke();
    // Pia ancorada abaixo do espelho
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(330, 900, 420, 90);
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.strokeRect(330, 900, 420, 90);
    ctx.beginPath(); ctx.arc(540, 900, 34, 0, Math.PI * 2); outlined(ctx, '#94A3B8', 5);
    // Piso do banheiro
    ctx.fillStyle = '#075985'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    if (o.shake > 0.2) {
      ctx.save(); ctx.globalAlpha = 0.10;
      ctx.fillStyle = '#EF4444'; ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  }

  /** Passageiro silhueta olhando para o Zeca (ancorado no piso, sem flutuar). */
  function drawPassenger(ctx, x, feetY, scale, t, opts) {
    const o = opts || {};
    const sc = scale || 0.9;
    const bob = Math.sin(t * 3 + x) * 4;
    contactShadow(ctx, x, feetY + 4, 92 * sc, 0.32);
    ctx.save();
    ctx.translate(x, feetY + bob);
    ctx.scale(sc, sc);
    // Ombros e cabeca
    ctx.beginPath(); ctx.ellipse(0, -150, 86, 72, 0, 0, Math.PI * 2);
    outlined(ctx, o.shirt || '#475569', 6);
    ctx.beginPath(); ctx.arc(0, -268, 62, 0, Math.PI * 2);
    outlined(ctx, '#F4B98C', 6);
    // Olhos olhando para o Zeca (pupilas deslocadas)
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-20 + (o.look || 0), -272, 8, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(20 + (o.look || 0), -272, 8, 0, Math.PI * 2); ctx.fill();
    // Nariz tapado com a mao quando o cheiro sobe
    if (o.nose) {
      ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(58, -170); ctx.lineTo(28, -240); ctx.stroke();
      ctx.beginPath(); ctx.arc(22, -248, 20, 0, Math.PI * 2);
      outlined(ctx, '#F4B98C', 5);
    }
    ctx.restore();
  }

  /** Zeca via engine Beto.draw, com pose e expressao vindas de st (track). */
  function drawZeca(ctx, st, opts) {
    B.draw(ctx, Object.assign({ pose: st.pose, expr: st.expr, blink: st.blinkBoost }, opts));
  }

  /** Estrelas de impacto do dente (ancoradas na cabeca). */
  function drawGasCloud(ctx, x, y, r, t) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    const puffs = [[0, 0, 1.0], [62, -28, 0.72], [-58, -34, 0.66], [28, -64, 0.55], [-30, -70, 0.5]];
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const wob = Math.sin(t * 6 + i * 1.7) * 6;
      ctx.beginPath(); ctx.arc(x + p[0] + wob, y + p[1], r * p[2], 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FDE68A'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    }
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'ROIA TUDO?');
    label(ctx, 'ROIA TUDO?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: ROIA TUDO -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: ROIA TUDO');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'ROIA', 0, 40, 44, '#FFD400');
    label(ctx, 'TUDO', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: PREFIRO DENTISTA -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: PREFIRO DENTISTA');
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
    label(ctx, 'DENTISTA', 0, 94, 44, '#FFFFFF');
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

  // ------------------------------------------------------------- 1. GANCHO (t=0.0s VOCE ACORDA + DENTES CRESCENDO NO FRAME 0!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'acorda'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'dentes'), pose: 'crouch_charge', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'acorda'),
        S.c('gancho', 'dentes'),
        S.c('gancho', 'crescer')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DENTES CRESCENDO', badgeT: S.start('gancho'),
          label: 'DENTE', value: 'SEM FREIO', progress: 0.4, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tTrav = S.c('gancho', 'acorda'), tImp = S.c('gancho', 'dentes');
      if (root.FX.impactFrame(ctx, t, tImp, 2)) return;
      drawBathroom(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tTrav, 1.0], [tImp, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tImp, a: 30, d: 0.34 }])
      }, [
        { t: tImp, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Passageiros olhando para o Zeca
      drawPassenger(ctx, 230, 1264, 0.88, t, { shirt: '#475569', look: 8 });
      drawPassenger(ctx, 850, 1264, 0.88, t, { shirt: '#334155', look: -8 });
      // Zeca no centro, roxo de esforco, pernas fechadas
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tImp, 0.32, 0.28);
      contactShadow(ctx, zx, 1268, 130, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'gancho' },
        rim: { color: '#FFD400', dir: [1, -0.4] }
      });
      ctx.restore();
      // Banner seguro no topo (fora do zoom da camera)
      const pulse = 1 + 0.025 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 760, 126, '#FFD400', 'DENTES CRESCENDO!', '#FFD400', 76, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. DENTE (ESPELHO MOSTRA DOIS DENTOES SEM FREIO!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'espelho'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'dentões'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'boca'), pose: 'flex', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'espelho'),
        S.c('pressao', 'dentões'),
        S.c('pressao', 'boca')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DENTOES A VISTA', badgeT: S.start('pressao'),
          label: 'DENTE', value: 'SEM FREIO', progress: 0.95, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tPor = S.c('pressao', 'espelho'), tPan = S.c('pressao', 'dentões');
      drawBathroom(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tPan, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPan, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tPor, a: 22, d: 0.28 }, { t: tPan, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);
      // Zeca com dois dentoes na frente da boca (ancorados no tronco)
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tPan, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      // Dois dentoes brancos gigantes na frente da boca do Zeca, sem freio
      const denK = eBack(clamp((t - (tPan - 0.12)) / 0.22, 0, 1));
      if (denK > 0.05) {
        ctx.save();
        ctx.translate(zx, 1080); ctx.scale(denK, denK);
        rr(ctx, -110, -80, 100, 170, 30); outlined(ctx, '#FFFFFF', 7);
        rr(ctx, 10, -80, 100, 170, 30); outlined(ctx, '#FFFFFF', 7);
        ctx.strokeStyle = INK; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(0, 90); ctx.stroke();
        label(ctx, 'SEM FREIO', 0, 140, 40, '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'DOIS DENTOES!', '#FFFFFF', 64, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (TENTA FALAR, COMER E SORRIR... O DENTE SO AUMENTA!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'tenta'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'falar'), pose: 'dodge_lean', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'aumenta'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'tenta'),
        S.c('caos_social', 'falar'),
        S.c('caos_social', 'aumenta')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'DENTE SO AUMENTA', badgeT: S.start('caos_social'),
          label: 'DENTE', value: 'AUMENTA', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tSeg = S.c('caos_social', 'tenta'), tSob = S.c('caos_social', 'aumenta');
      drawBathroom(ctx, t, { shake: 4 });
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tSob, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tSeg, a: 20, d: 0.28 }, { t: tSob, a: 22, d: 0.3 }])
      }, t);
      // Passageiro se aproximando para abracar, Zeca recuando
      drawPassenger(ctx, 250, 1264, 0.9, t, { shirt: '#475569', look: 10 });
      drawPassenger(ctx, 830, 1264, 0.9, t, { shirt: '#334155', look: -10, nose: true });
      const zx = 560, scZ = 1.06;
      const sq = B.squashPop(t, tSeg, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 140, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'caos_social' },
        rim: { color: '#FFD400', dir: [0, -1] }
      });
      // Seta branca subindo da boca: o dente so aumenta
      const aumK = eBack(clamp((t - (tSob - 0.2)) / 0.24, 0, 1));
      if (aumK > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(aumK, 0, 1);
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(zx, 1020); ctx.lineTo(zx, 800); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(zx - 28, 840); ctx.lineTo(zx, 788); ctx.lineTo(zx + 28, 840); ctx.closePath();
        outlined(ctx, '#FFFFFF', 6);
        ctx.restore();
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'SO AUMENTA!', '#FFFFFF', 72, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (DENTE DE CASTOR CRESCE A VIDA TODA!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'castor'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'cresce'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'roer'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'castor'),
        S.c('fatos_insanos', 'cresce'),
        S.c('fatos_insanos', 'roer')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'IGUAL CASTOR', badgeT: S.start('fatos_insanos'),
          label: 'DENTE', value: 'ROER', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tSan = S.c('fatos_insanos', 'castor'), tDes = S.c('fatos_insanos', 'cresce'), tPul = S.c('fatos_insanos', 'roer');
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#7C2D12'], [1, '#431407']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPul, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tDes, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: dente de castor crescendo sem parar e tronco para roer
      const flow = clamp((t - tSan) / Math.max(0.5, tPul - tSan), 0, 1);
      // Tronco para roer
      ctx.fillStyle = '#92400E'; ctx.fillRect(180, 1060, 360, 120);
      ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.strokeRect(180, 1060, 360, 120);
      label(ctx, 'TRONCO', 360, 1120, 40, '#FFFFFF');
      // Dente crescendo para cima, com seta de crescimento
      const denH = 120 + flow * 260;
      rr(ctx, 700, 1120 - denH, 130, denH, 40); outlined(ctx, '#FFFFFF', 7);
      ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(765, 1100 - denH); ctx.lineTo(765, 900 - denH); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(737, 940 - denH); ctx.lineTo(765, 888 - denH); ctx.lineTo(793, 940 - denH); ctx.closePath();
      outlined(ctx, '#EF4444', 6);
      label(ctx, 'CASTOR', 765, 640, 44, '#FFFFFF');
      label(ctx, 'ROER SEM PARAR', 540, 500, 40, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 820, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'ROER SEM PARAR!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + O DENTE FURA O SEU QUEIXO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'roer'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'queixo'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'roer'),
        S.c('payoff', 'parar'),
        S.c('payoff', 'queixo')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'FURA O QUEIXO', badgeT: S.start('payoff'),
          label: 'QUEIXO', value: '100%', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tBoc = S.c('payoff', 'roer'), tBaf = S.c('payoff', 'queixo');
      drawBathroom(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tBoc, 1.04], [tBaf, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tBaf, a: 28, d: 0.36 }])
      }, [
        { t: tBaf, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      // Passageiros recuando quando o dente fura o queixo
      drawPassenger(ctx, 220, 1264, 0.86, t, { shirt: '#475569', look: 0, nose: true });
      drawPassenger(ctx, 860, 1264, 0.86, t, { shirt: '#334155', look: 0, nose: true });
      const zx = 540, scZ = 1.12;
      const sq = B.squashPop(t, tBaf, 0.3, 0.26);
      contactShadow(ctx, zx, 1268, 132, 0.38);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1262, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'payoff' },
        rim: { color: '#84CC16', dir: [0, -1] }
      });
      // Dente furando o queixo: dente longo descendo da boca ate o queixo, com alerta
      const queiK = clamp((t - tBaf) / 0.22, 0, 1);
      if (queiK > 0) {
        ctx.save();
        ctx.translate(zx, 980); ctx.scale(0.6 + queiK * 0.6, 0.6 + queiK * 0.6);
        rr(ctx, -46, -90, 92, 220 * queiK + 40, 34); outlined(ctx, '#FFFFFF', 7);
        ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-70, 150); ctx.lineTo(70, 150); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-46, 130); ctx.lineTo(0, 180); ctx.lineTo(46, 130); ctx.closePath();
        outlined(ctx, '#EF4444', 6);
        ctx.restore();
      }
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'FURA O QUEIXO!', '#FFFFFF', 70, 0);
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
        { t: S.c('fecho_enquete', 'manhã'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'crescendo'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'manhã'),
        S.c('fecho_enquete', 'crescendo')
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
      const tPes = S.c('fecho_enquete', 'manhã'), tPor = S.c('fecho_enquete', 'crescendo');
      const tPoll = getPollStart(S);
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.48, '#3B0764'], [1, '#09090B']]));
      speedLines(ctx, 477, 960, 26, 200, 1140, '#FFD400', 0.22, t * 0.9);
      // Piso firme para ancorar o Zeca
      ctx.fillStyle = '#0B1120'; ctx.fillRect(0, 1266, W, 660);
      ctx.strokeStyle = '#A855F7'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0, 1266); ctx.lineTo(W, 1266); ctx.stroke();
      // Cards mudos da enquete 1 vs 2 na zona segura (entrada instantanea em tPoll = inicio do segmento)
      if (t >= tPoll) {
        drawSilentPollCards(ctx, t, tPoll, tPor);
      }
      // Zeca no centro-direita olhando para a camera
      const sq = B.squashPop(t, tPes, 0.24, 0.14) * B.squashPop(t, tPor, 0.26, 0.20);
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 960,
        z: kf(t, [[s0, 1.0], [tPor, 1.04, eBack], [s1, 1.02]]),
        shake: hits(t, [{ t: tPor, a: 12, d: 0.24 }])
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
