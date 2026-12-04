/*
 * ep16_segurar_puns/scenes.js : "E se voce segurasse todos os puns da sua vida?"
 *
 * Fabrica Zeca v3.1 ultra-curto (20s-25s, 6 segmentos, 58 palavras,
 * Frame 0.0s no Caos, HUD TV-First, props 100% ancorados, silencio_pre real,
 * enquete visual muda 1 vs 2 com entrada instantanea no fecho_enquete,
 * loop invisivel: fecho "E esse pesadelo todo comecou porque..." emenda no
 * gancho "Voce travou o pum no elevador!").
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

  // ===================================================================== PROPS E CENARIO DO ELEVADOR

  /** Interior do elevador: paredes metalicas, porta central, piso, luz de teto e painel de botoes ancorado na parede direita. */
  function drawElevator(ctx, t, opts) {
    const o = opts || {};
    fillScreen(ctx, vGrad(ctx, [[0, '#475569'], [0.5, '#334155'], [1, '#0F172A']]));
    // Paredes laterais metalicas
    ctx.fillStyle = '#64748B'; ctx.fillRect(-160, 0, 220, H);
    ctx.fillStyle = '#475569'; ctx.fillRect(W - 60, 0, 220, H);
    ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(60, 0); ctx.lineTo(60, H); ctx.moveTo(W - 60, 0); ctx.lineTo(W - 60, H); ctx.stroke();
    // Porta central fechada (fenda vertical no meio)
    ctx.fillStyle = '#94A3B8'; ctx.fillRect(180, 180, 720, 1080);
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(180, 180, 720, 1080);
    ctx.beginPath(); ctx.moveTo(540, 180); ctx.lineTo(540, 1260); ctx.stroke();
    // Luz de teto
    ctx.fillStyle = '#FEF9C3';
    rr(ctx, 380, 60, 320, 54, 18); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    glow(ctx, 540, 90, 260, 'rgba(254,249,195,A)', 0.25);
    // Piso do elevador
    ctx.fillStyle = '#1E293B'; ctx.fillRect(-160, 1260, W + 320, 660);
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-160, 1260); ctx.lineTo(W + 160, 1260); ctx.stroke();
    // Painel de botoes ancorado na parede direita (x=920..1010, y=760..1080)
    ctx.save();
    rr(ctx, 920, 760, 92, 320, 16);
    ctx.fillStyle = '#0B0F19'; ctx.fill();
    ctx.lineWidth = 6; ctx.strokeStyle = '#FFD400'; ctx.stroke();
    for (let i = 0; i < 4; i++) {
      ctx.beginPath(); ctx.arc(966, 810 + i * 72, 22, 0, Math.PI * 2);
      outlined(ctx, i === 1 ? '#EF4444' : '#334155', 4);
      label(ctx, String(4 - i), 966, 812 + i * 72, 34, '#FFFFFF');
    }
    ctx.restore();
    if (o.shake > 0.2) {
      // Tremor leve nas paredes quando a pressao sobe
      ctx.save(); ctx.globalAlpha = 0.12;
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

  /** Nuvem verde de gas saindo da boca do Zeca (ancorada na cabeca). */
  function drawGasCloud(ctx, x, y, r, t) {
    ctx.save();
    ctx.globalAlpha = 0.92;
    const puffs = [[0, 0, 1.0], [62, -28, 0.72], [-58, -34, 0.66], [28, -64, 0.55], [-30, -70, 0.5]];
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      const wob = Math.sin(t * 6 + i * 1.7) * 6;
      ctx.beginPath(); ctx.arc(x + p[0] + wob, y + p[1], r * p[2], 0, Math.PI * 2);
      ctx.fillStyle = i % 2 === 0 ? '#84CC16' : '#65A30D'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke();
    }
    ctx.restore();
  }

  /** Cards mudos da enquete 1 vs 2, com entrada INSTANTANEA no inicio do fecho_enquete (sem pop-in, sem atraso). */
  function drawSilentPollCards(ctx, t, tPollStart, tSwitch) {
    const act1 = t < tSwitch;
    const act2 = t >= tSwitch;

    // Titulo da pergunta acima dos cards (zona segura, y=372, abaixo do HUD que termina em 310)
    if (HUD.registerBox) HUD.registerBox('banner', 540 - 360, 344, 720, 56, 'O QUE VOCE FAZ?');
    label(ctx, 'O QUE VOCE FAZ?', 540, 372, 44, '#FFD400', 'center', HUD.FONT_DISPLAY);

    // CARD 1 (ESQUERDA): 1: SOLTO NO SIGILO -> x=62..438, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 62, 420, 376, 380, '1: SOLTO NO SIGILO');
    ctx.save();
    ctx.translate(250, 610);
    if (act1) glow(ctx, 0, 0, 230, 'rgba(34,211,238,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act1 ? 'rgba(8,47,73,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act1 ? 8 : 5;
    ctx.strokeStyle = act1 ? '#FFD400' : '#22D3EE'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#FFD400', 5);
    label(ctx, '1', -132, -131, 48, INK);
    label(ctx, 'SOLTO', 0, 40, 44, '#FFD400');
    label(ctx, 'NO SIGILO', 0, 94, 44, '#FFFFFF');
    ctx.restore();

    // CARD 2 (DIREITA): 2: SEGURO PRO BAFO -> x=516..892, y=420..800
    if (HUD.registerBox) HUD.registerBox('poll', 516, 420, 376, 380, '2: SEGURO PRO BAFO');
    ctx.save();
    ctx.translate(704, 610);
    if (act2) glow(ctx, 0, 0, 230, 'rgba(239,68,68,A)', 0.45);
    rr(ctx, -188, -190, 376, 380, 28);
    ctx.fillStyle = act2 ? 'rgba(69,10,10,0.96)' : 'rgba(15,23,42,0.94)'; ctx.fill();
    ctx.lineWidth = act2 ? 8 : 5;
    ctx.strokeStyle = act2 ? '#FFD400' : '#EF4444'; ctx.stroke();
    ctx.beginPath(); ctx.arc(-132, -134, 36, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
    label(ctx, '2', -132, -131, 48, '#FFFFFF');
    label(ctx, 'SEGURO', 0, 40, 44, '#FCA5A5');
    label(ctx, 'PRO BAFO', 0, 94, 44, '#FFFFFF');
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

  // ------------------------------------------------------------- 1. GANCHO (t=0.0s ELEVADOR LOTADO + ZECA ROXO SEGURANDO!)
  SC.gancho = {
    transition: 'cut',
    keys(S) {
      return [
        { t: -0.20, pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.001, ease: 'inout' },
        { t: S.c('gancho', 'travou'), pose: 'shock_closeup', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('gancho', 'pum'), pose: 'crouch_charge', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('gancho'),
        S.c('gancho', 'travou'),
        S.c('gancho', 'pum'),
        S.c('gancho', 'elevador')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'PUM TRAVADO', badgeT: S.start('gancho'),
          label: 'PRESSAO', value: '40 PSI', progress: 0.4, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('gancho'), s1 = S.end('gancho');
      const tTrav = S.c('gancho', 'travou'), tPum = S.c('gancho', 'pum');
      if (root.FX.impactFrame(ctx, t, tPum, 2)) return;
      drawElevator(ctx, t, { shake: 0 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.02], [tTrav, 1.0], [tPum, 1.12, eBack], [s1, 1.06]]),
        shake: hits(t, [{ t: s0, a: 14, d: 0.22 }, { t: tPum, a: 30, d: 0.34 }])
      }, [
        { t: tPum, dur: 0.24, x: 540, y: 900, z: 1.24, shake: 18 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      speedLines(ctx, 540, 960, 28, 190, 1180, '#FEF08A', 0.30, t * 1.2);
      // Passageiros olhando para o Zeca
      drawPassenger(ctx, 230, 1264, 0.88, t, { shirt: '#475569', look: 8 });
      drawPassenger(ctx, 850, 1264, 0.88, t, { shirt: '#334155', look: -8 });
      // Zeca no centro, roxo de esforco, pernas fechadas
      const zx = 540, scZ = 1.14;
      const sq = B.squashPop(t, tPum, 0.32, 0.28);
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
      drawTopSafeBanner(ctx, 540, 408, 760, 126, '#FFD400', 'PUM TRAVADO!', '#FFD400', 76, -0.015);
      ctx.restore();
    }
  };

  // ------------------------------------------------------------- 2. PRESSAO (PORTA FECHA + PANELA DE PRESSAO!)
  SC.pressao = {
    transition: 'whip_up',
    keys(S) {
      return [
        { t: S.start('pressao'), pose: 'crouch_charge', expr: 'determined', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'porta'), pose: 'shock_closeup', expr: 'panic', dur: 0.14, ease: 'back' },
        { t: S.c('pressao', 'panela'), pose: 'flex', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('pressao', 'pressão'), pose: 'flex', expr: 'bug_eyes', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('pressao'),
        S.c('pressao', 'porta'),
        S.c('pressao', 'panela'),
        S.c('pressao', 'pressão')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'PRESSAO: 95 PSI', badgeT: S.start('pressao'),
          label: 'PRESSAO', value: '95 PSI', progress: 0.95, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('pressao'), s1 = S.end('pressao');
      const tPor = S.c('pressao', 'porta'), tPan = S.c('pressao', 'panela');
      drawElevator(ctx, t, { shake: 6 });
      ctx.save();
      root.FX.punchIn(ctx, t, tPan, 0.24, 590, 960, 1.24);
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPan, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tPor, a: 22, d: 0.28 }, { t: tPan, a: 26, d: 0.34 }])
      }, t);
      speedLines(ctx, 600, 880, 28, 220, 1180, '#FFD400', 0.26, t * 1.1);
      // Zeca com a barriga virando panela de pressao (ancorada no tronco)
      const zx = 540, scZ = 1.04;
      const sq = B.squashPop(t, tPan, 0.28, 0.22);
      contactShadow(ctx, zx, 1270, 148, 0.40);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, squash: sq, t,
        lipSync: { seg: 'pressao' },
        rim: { color: '#EF4444', dir: [0, -1] }
      });
      // Panela de pressao desenhada na barriga do Zeca (pino chiando vapor)
      const panK = eBack(clamp((t - (tPan - 0.12)) / 0.22, 0, 1));
      if (panK > 0.05) {
        ctx.save();
        ctx.translate(zx, 1080); ctx.scale(panK, panK);
        rr(ctx, -150, -70, 300, 140, 28);
        outlined(ctx, '#94A3B8', 7);
        ctx.beginPath(); ctx.arc(0, -70, 26, 0, Math.PI * 2); outlined(ctx, '#EF4444', 5);
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        for (let i = 0; i < 3; i++) {
          const wy = -110 - i * 34 + Math.sin(t * 8 + i) * 8;
          ctx.beginPath(); ctx.moveTo(-18 + i * 18, -92);
          ctx.quadraticCurveTo(-30 + i * 18, wy, -6 + i * 18, wy - 22); ctx.stroke();
        }
        label(ctx, '95 PSI', 0, 8, 52, '#FFFFFF');
        ctx.restore();
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'PANELA DE PRESSAO!', '#FFFFFF', 64, 0);
    }
  };

  // ------------------------------------------------------------- 3. CAOS_SOCIAL (SEGURA FIRME... O GAS NAO SOME, ELE SOBE!)
  SC.caos_social = {
    transition: 'whip_left',
    keys(S) {
      return [
        { t: S.start('caos_social'), pose: 'crouch_charge', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'segura'), pose: 'freezing_hug', expr: 'bug_eyes', dur: 0.14, ease: 'back' },
        { t: S.c('caos_social', 'gás'), pose: 'dodge_lean', expr: 'panic', dur: 0.12, ease: 'back' },
        { t: S.c('caos_social', 'sobe'), pose: 'look_down', expr: 'curious', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('caos_social'),
        S.c('caos_social', 'segura'),
        S.c('caos_social', 'gás'),
        S.c('caos_social', 'sobe')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'GAS SUBINDO', badgeT: S.start('caos_social'),
          label: 'PRESSAO', value: '100 PSI', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('caos_social'), s1 = S.end('caos_social');
      const tSeg = S.c('caos_social', 'segura'), tSob = S.c('caos_social', 'sobe');
      drawElevator(ctx, t, { shake: 4 });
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
      // Seta verde subindo da barriga para o peito (o gas nao some, ele sobe)
      const arrK = eBack(clamp((t - (tSob - 0.2)) / 0.24, 0, 1));
      if (arrK > 0.05) {
        ctx.save();
        ctx.globalAlpha = clamp(arrK, 0, 1);
        ctx.strokeStyle = '#84CC16'; ctx.lineWidth = 12; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(zx, 1120); ctx.lineTo(zx, 880); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(zx - 28, 920); ctx.lineTo(zx, 868); ctx.lineTo(zx + 28, 920); ctx.closePath();
        outlined(ctx, '#84CC16', 6);
        ctx.restore();
      }
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'ELE SOBE!', '#FFFFFF', 72, 0);
    }
  };

  // ------------------------------------------------------------- 4. FATOS_INSANOS (SANGUE ABSORVE E DESPACHA PROS PULMOES!)
  SC.fatos_insanos = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('fatos_insanos'), pose: 'look_down', expr: 'curious', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'sangue'), pose: 'idle', expr: 'amazed', dur: 0.14, ease: 'back' },
        { t: S.c('fatos_insanos', 'despacha'), pose: 'point_hook', expr: 'amazed', dur: 0.12, ease: 'back' },
        { t: S.c('fatos_insanos', 'pulmões'), pose: 'jump_up', expr: 'amazed', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fatos_insanos'),
        S.c('fatos_insanos', 'sangue'),
        S.c('fatos_insanos', 'despacha'),
        S.c('fatos_insanos', 'pulmões')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'NO SANGUE', badgeT: S.start('fatos_insanos'),
          label: 'GAS', value: 'PULMOES', progress: 0.8, alert: false
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('fatos_insanos'), s1 = S.end('fatos_insanos');
      const tSan = S.c('fatos_insanos', 'sangue'), tDes = S.c('fatos_insanos', 'despacha'), tPul = S.c('fatos_insanos', 'pulmões');
      fillScreen(ctx, vGrad(ctx, [[0, '#0F172A'], [0.5, '#7F1D1D'], [1, '#450A0A']]));
      ctx.save();
      applyCam(ctx, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tPul, 1.05, eBack], [s1, 1.03]]),
        shake: hits(t, [{ t: tDes, a: 16, d: 0.26 }])
      }, t);
      speedLines(ctx, 540, 960, 24, 200, 1100, '#FCA5A5', 0.22, t * 0.9);
      // Diagrama: intestino (verde) -> sangue (vermelho) -> pulmoes (rosa), com fluxo subindo
      const flow = clamp((t - tSan) / Math.max(0.5, tPul - tSan), 0, 1);
      // Intestino
      ctx.beginPath(); ctx.ellipse(540, 1180, 190, 80, 0, 0, Math.PI * 2);
      outlined(ctx, '#84CC16', 7);
      label(ctx, 'INTESTINO', 540, 1180, 38, '#FFFFFF');
      // Vaso sanguineo subindo
      ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 34; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(540, 1100); ctx.lineTo(540, 760); ctx.stroke();
      ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(540, 1100); ctx.lineTo(540, 760); ctx.stroke();
      // Bolhas verdes subindo pelo vaso (deterministico, sem aleatoriedade)
      for (let i = 0; i < 4; i++) {
        const ph = ((flow * 1.2 - i * 0.25) % 1 + 1) % 1;
        const by = 1080 - ph * 300;
        ctx.beginPath(); ctx.arc(540 + Math.sin(ph * 9) * 10, by, 18, 0, Math.PI * 2);
        outlined(ctx, '#84CC16', 4);
      }
      // Pulmoes
      ctx.beginPath(); ctx.ellipse(440, 660, 110, 150, -0.25, 0, Math.PI * 2);
      outlined(ctx, '#FCA5A5', 7);
      ctx.beginPath(); ctx.ellipse(640, 660, 110, 150, 0.25, 0, Math.PI * 2);
      outlined(ctx, '#FCA5A5', 7);
      label(ctx, 'PULMOES', 540, 500, 44, '#FFFFFF');
      // Zeca pequeno apontando o diagrama no canto inferior
      const zx = 820, scZ = 0.62;
      contactShadow(ctx, zx, 1270, 90, 0.35);
      drawZeca(ctx, st, {
        x: zx, y: pelvisFromFeet(1264, scZ), scale: scZ, t,
        lipSync: { seg: 'fatos_insanos' },
        rim: { color: '#FCA5A5', dir: [-1, -0.4] }
      });
      ctx.restore();
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#EF4444', 'DIRETO PROS PULMOES!', '#FFFFFF', 58, 0);
    }
  };

  // ------------------------------------------------------------- 5. PAYOFF (SILENCIO 0.22s + BOM DIA... SAIU NO BAFO!)
  SC.payoff = {
    transition: 'cut',
    keys(S) {
      return [
        { t: S.start('payoff'), pose: 'shock_closeup', expr: 'jaw_drop', dur: 0.12, ease: 'back' },
        { t: S.c('payoff', 'boca'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' },
        { t: S.c('payoff', 'bafo'), pose: 'jump_up', expr: 'scream', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('payoff'),
        S.c('payoff', 'boca'),
        S.c('payoff', 'bom'),
        S.c('payoff', 'bafo')
      ];
    },
    hud(S) {
      return {
        barTV: {
          badge: 'SAIU NO BAFO', badgeT: S.start('payoff'),
          label: 'BAFO', value: '100%', progress: 1.0, alert: true
        }
      };
    },
    draw(ctx, t, S, st) {
      const s0 = S.start('payoff'), s1 = S.end('payoff');
      const tBoc = S.c('payoff', 'boca'), tBaf = S.c('payoff', 'bafo');
      drawElevator(ctx, t, { shake: 8 });
      const cam = root.FX.punchCam(t, {
        x: 540, y: 940,
        z: kf(t, [[s0, 1.0], [tBoc, 1.04], [tBaf, 1.16, eBack], [s1, 1.08]]),
        shake: hits(t, [{ t: tBaf, a: 28, d: 0.36 }])
      }, [
        { t: tBaf, dur: 0.26, x: 540, y: 900, z: 1.26, shake: 20 }
      ]);
      ctx.save();
      applyCam(ctx, cam, t);
      // Passageiros caindo tontos quando o bafo sai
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
      // Nuvem verde sai da boca em "bafo"
      const cloudK = clamp((t - tBaf) / 0.22, 0, 1);
      if (cloudK > 0) {
        drawGasCloud(ctx, zx + 60, 920 - cloudK * 40, 46 * (0.6 + cloudK * 0.6), t);
      }
      ctx.restore();
      const pulse = 1 + 0.03 * Math.sin(t * 10);
      ctx.save();
      ctx.translate(540, 408); ctx.scale(pulse, pulse); ctx.translate(-540, -408);
      drawTopSafeBanner(ctx, 540, 408, 820, 126, '#84CC16', 'SAIU NO BAFO!', '#FFFFFF', 70, 0);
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
        { t: S.c('fecho_enquete', 'pesadelo'), pose: 'flex', expr: 'curious', dur: 0.14, ease: 'back' },
        { t: S.c('fecho_enquete', 'porque'), pose: 'flex', expr: 'smug', dur: 0.14, ease: 'back' }
      ];
    },
    ev(S) {
      return [
        S.start('fecho_enquete'),
        S.c('fecho_enquete', 'pesadelo'),
        S.c('fecho_enquete', 'porque')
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
      const tPes = S.c('fecho_enquete', 'pesadelo'), tPor = S.c('fecho_enquete', 'porque');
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
